import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  hashPassword,
  isValidEmail,
  signSessionToken,
  splitFullName,
  toPublicUser,
  verifyPassword,
  verifySessionToken,
} from './server/auth.ts';
import {
  deliverMessageToUser,
  dispatchNightlyReminders,
  startNightlyNotificationScheduler,
} from './server/mailer.ts';
import {
  createInitialUserGame,
  createWelcomeInboxMessage,
  getStore,
  hasAnyAdmin,
  isEnvAdminConfigured,
  saveStore,
} from './server/store.ts';
import type {
  NightScriptOverride,
  PlayerLittleThingsState,
  ServerUserRecord,
  UserGameSnapshot,
} from './server/types.ts';
import {
  createInitialLittleThingsState,
  recordObjectDiscovery,
  sanitizeLittleThingsState,
  startNewLittleThingsSession,
} from './server/littleThingsEngine.ts';
import { evaluateAnswerSemantic } from './server/littleThingsEvaluator.ts';
import { LITTLE_THINGS_BY_ID } from './shared/littleThingsCatalog.ts';

interface AuthenticatedRequest extends Request {
  authUser?: ServerUserRecord;
}

const PORT = Number(process.env.PORT || 3000);

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim() || null;
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const store = getStore();
  const user = store.users.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  if (user.status === 'blocked') {
    res.status(403).json({
      error: 'This account has been blocked by the office administrator.',
    });
    return;
  }
  if (user.status === 'paused') {
    res.status(403).json({
      error:
        'This account is currently paused by the office administrator. Your saved progress remains safe until resumed.',
    });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
}

export async function createApp(options?: {
  enableFrontend?: boolean;
  enableScheduler?: boolean;
}) {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Initialize store & background nightly reminder scheduler
  getStore();
  if (options?.enableScheduler !== false) {
    startNightlyNotificationScheduler();
  }

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Bootstrap status (checks whether main admin has been claimed or configured via env)
  app.get('/api/auth/bootstrap-status', (_req, res) => {
    const store = getStore();
    res.json({
      adminClaimed: hasAnyAdmin(store),
      envAdminConfigured: isEnvAdminConfigured(),
      totalUsers: store.users.length,
    });
  });

  // One-time atomic claim of main admin account when env ADMIN_EMAIL/ADMIN_PASSWORD are unset
  app.post('/api/auth/claim-admin', (req, res) => {
    const store = getStore();
    if (isEnvAdminConfigured() || hasAnyAdmin(store)) {
      res.status(409).json({
        error: 'The main administrator account has already been initialized.',
      });
      return;
    }

    const { email, password, fullName } = req.body as {
      email?: string;
      password?: string;
      fullName?: string;
    };

    const cleanEmail = (email ?? '').trim().toLowerCase();
    const cleanPass = password ?? '';
    const cleanName = (fullName ?? '').trim() || 'Head Archivist';

    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (cleanPass.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (store.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const adminId = `usr_${crypto.randomUUID()}`;
    const nameParts = splitFullName(cleanName);
    const adminUser: ServerUserRecord = {
      id: adminId,
      email: cleanEmail,
      firstName: nameParts.firstName,
      lastName: nameParts.lastName,
      fullName: cleanName.slice(0, 80),
      clerkName: 'Chief Clerk',
      affiliation: 'The Lost Property Office',
      bio: 'Main office administrator.',
      preferredReminderTime: '20:00',
      emailNotificationsEnabled: true,
      role: 'admin',
      status: 'active',
      isPrimaryAdmin: true,
      passwordHash: hashPassword(cleanPass),
      passwordUpdatedAt: now,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };

    store.users.push(adminUser);
    store.games[adminId] = createInitialUserGame(adminUser.clerkName);
    store.inbox[adminId] = [createWelcomeInboxMessage(adminUser.fullName)];
    saveStore();

    const token = signSessionToken(adminUser.id, adminUser.role);
    res.status(201).json({
      token,
      user: toPublicUser(adminUser),
    });
  });

  // Create new player account
  app.post('/api/auth/register', (req, res) => {
    const store = getStore();
    const {
      email,
      password,
      firstName,
      lastName,
      nickname,
      fullName,
      clerkName,
      affiliation,
      bio,
      preferredReminderTime,
      emailNotificationsEnabled,
    } = req.body as {
      email?: string;
      password?: string;
      firstName?: string;
      lastName?: string;
      nickname?: string;
      fullName?: string;
      clerkName?: string;
      affiliation?: string;
      bio?: string;
      preferredReminderTime?: string;
      emailNotificationsEnabled?: boolean;
    };

    const cleanEmail = (email ?? '').trim().toLowerCase();
    const cleanPass = password ?? '';
    const cleanFirst = (firstName ?? '').trim();
    const cleanLast = (lastName ?? '').trim();
    const cleanFullName =
      cleanFirst || cleanLast
        ? `${cleanFirst} ${cleanLast}`.trim()
        : (fullName ?? '').trim();
    const derivedParts = splitFullName(cleanFullName);
    const finalFirstName = (cleanFirst || derivedParts.firstName).slice(0, 40);
    const finalLastName = (cleanLast || derivedParts.lastName).slice(0, 40);
    const cleanNickname =
      (nickname ?? clerkName ?? '').trim() || finalFirstName || 'Night Clerk';

    if (!cleanFullName || (!cleanFirst && !fullName?.trim())) {
      res.status(400).json({ error: 'First name and last name are required.' });
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (cleanPass.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (store.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const userId = `usr_${crypto.randomUUID()}`;
    const newUser: ServerUserRecord = {
      id: userId,
      email: cleanEmail,
      firstName: finalFirstName,
      lastName: finalLastName,
      fullName: cleanFullName.slice(0, 80),
      clerkName: cleanNickname.slice(0, 32),
      affiliation: (affiliation ?? '').trim().slice(0, 100),
      bio: (bio ?? '').trim().slice(0, 280),
      preferredReminderTime:
        typeof preferredReminderTime === 'string' && /^\d{2}:\d{2}$/.test(preferredReminderTime)
          ? preferredReminderTime
          : '20:00',
      emailNotificationsEnabled: emailNotificationsEnabled !== false,
      role: 'player',
      status: 'active',
      passwordHash: hashPassword(cleanPass),
      passwordUpdatedAt: now,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };

    store.users.push(newUser);
    store.games[userId] = createInitialUserGame(newUser.clerkName);
    store.inbox[userId] = [createWelcomeInboxMessage(newUser.fullName)];
    saveStore();

    const token = signSessionToken(newUser.id, newUser.role);
    res.status(201).json({
      token,
      user: toPublicUser(newUser),
    });
  });

  // Sign in (player or admin)
  app.post('/api/auth/login', (req, res) => {
    const store = getStore();
    const { email, password } = req.body as {
      email?: string;
      password?: string;
    };

    const cleanEmail = (email ?? '').trim().toLowerCase();
    const cleanPass = password ?? '';
    if (!cleanEmail || !cleanPass) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = store.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || !verifyPassword(cleanPass, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (user.status === 'blocked') {
      res.status(403).json({
        error: 'This account has been blocked by the office administrator.',
      });
      return;
    }
    if (user.status === 'paused') {
      res.status(403).json({
        error:
          'This account is currently paused by the office administrator. Your saved shelf remains intact until resumed.',
      });
      return;
    }

    user.lastLoginAt = new Date().toISOString();
    saveStore();

    const token = signSessionToken(user.id, user.role);
    res.json({
      token,
      user: toPublicUser(user),
    });
  });

  // Current user profile
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const user = req.authUser!;
    const messages = store.inbox[user.id] ?? [];
    const unreadCount = messages.filter((m) => !m.read).length;
    res.json({ user: toPublicUser(user), unreadCount });
  });

  // Update own profile
  app.patch('/api/account/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const user = req.authUser!;
    const {
      firstName,
      lastName,
      fullName,
      clerkName,
      affiliation,
      bio,
      preferredReminderTime,
      emailNotificationsEnabled,
    } = req.body as {
      firstName?: string;
      lastName?: string;
      fullName?: string;
      clerkName?: string;
      affiliation?: string;
      bio?: string;
      preferredReminderTime?: string;
      emailNotificationsEnabled?: boolean;
    };

    if (typeof firstName === 'string' || typeof lastName === 'string') {
      const nextFirst =
        typeof firstName === 'string'
          ? firstName.trim().slice(0, 40)
          : (user.firstName ?? splitFullName(user.fullName).firstName);
      const nextLast =
        typeof lastName === 'string'
          ? lastName.trim().slice(0, 40)
          : (user.lastName ?? splitFullName(user.fullName).lastName);
      if (nextFirst || nextLast) {
        user.firstName = nextFirst;
        user.lastName = nextLast;
        user.fullName = `${nextFirst} ${nextLast}`.trim().slice(0, 80);
      }
    } else if (typeof fullName === 'string' && fullName.trim()) {
      user.fullName = fullName.trim().slice(0, 80);
      const split = splitFullName(user.fullName);
      user.firstName = split.firstName;
      user.lastName = split.lastName;
    }

    if (typeof clerkName === 'string' && clerkName.trim()) {
      user.clerkName = clerkName.trim().slice(0, 32);
      if (store.games[user.id]) {
        store.games[user.id].meta.clerkName = user.clerkName;
      }
    }
    if (typeof affiliation === 'string') {
      user.affiliation = affiliation.trim().slice(0, 100);
    }
    if (typeof bio === 'string') {
      user.bio = bio.trim().slice(0, 280);
    }
    if (
      typeof preferredReminderTime === 'string' &&
      /^\d{2}:\d{2}$/.test(preferredReminderTime)
    ) {
      user.preferredReminderTime = preferredReminderTime;
    }
    if (typeof emailNotificationsEnabled === 'boolean') {
      user.emailNotificationsEnabled = emailNotificationsEnabled;
    }

    user.updatedAt = new Date().toISOString();
    saveStore();
    res.json({ user: toPublicUser(user) });
  });

  // Authenticated user's isolated game state
  app.get('/api/game', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const user = req.authUser!;
    if (!store.games[user.id]) {
      store.games[user.id] = createInitialUserGame(user.clerkName);
      saveStore();
    }
    res.json(store.games[user.id]);
  });

  app.put('/api/game', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const user = req.authUser!;
    const body = req.body as Partial<UserGameSnapshot>;

    if (!body || !body.meta || !Array.isArray(body.entries)) {
      res.status(400).json({ error: 'Invalid game snapshot payload.' });
      return;
    }

    store.games[user.id] = {
      meta: body.meta,
      entries: body.entries,
      missions: Array.isArray(body.missions) ? body.missions : [],
      complaints: Array.isArray(body.complaints) ? body.complaints : [],
      inspections: Array.isArray(body.inspections) ? body.inspections : [],
    };
    saveStore();
    res.json({ ok: true });
  });

  app.delete('/api/game', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const user = req.authUser!;
    store.games[user.id] = createInitialUserGame(user.clerkName);
    if (store.littleThings) {
      store.littleThings[user.id] = createInitialLittleThingsState();
    }
    saveStore();
    res.json(store.games[user.id]);
  });

  // ================= THE LITTLE THINGS MINI-GAME ROUTES =================
  const getOrInitLittleThings = (userId: string): PlayerLittleThingsState => {
    const store = getStore();
    if (!store.littleThings) {
      store.littleThings = {};
    }
    if (!store.littleThings[userId]) {
      store.littleThings[userId] = createInitialLittleThingsState();
      saveStore();
    }
    return store.littleThings[userId];
  };

  app.get('/api/little-things/state', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const state = getOrInitLittleThings(user.id);
    if (!state.activeSession) {
      const game = getStore().games[user.id];
      startNewLittleThingsSession(state, game?.meta.lastCompletedNight ?? null);
      saveStore();
    }
    res.json(sanitizeLittleThingsState(state));
  });

  app.post('/api/little-things/session/start', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const state = getOrInitLittleThings(user.id);
    const { forceNew, triggeredByNight } = (req.body ?? {}) as {
      forceNew?: boolean;
      triggeredByNight?: number;
    };

    if (!state.activeSession || forceNew || state.activeSession.completedAt) {
      const nightRef =
        typeof triggeredByNight === 'number'
          ? triggeredByNight
          : getStore().games[user.id]?.meta.lastCompletedNight ?? null;
      startNewLittleThingsSession(state, nightRef);
      saveStore();
    }

    res.json({
      state: sanitizeLittleThingsState(state),
      crumbGreeting:
        'Ah, another little mystery! Let’s see what you can discover tonight.',
    });
  });

  app.post(
    '/api/little-things/guess',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const state = getOrInitLittleThings(user.id);
      const session = state.activeSession;
      if (!session) {
        res.status(400).json({ error: 'Start a Little Things drawer session first.' });
        return;
      }

      const { objectId, guess } = (req.body ?? {}) as {
        objectId?: string;
        guess?: string;
      };

      if (typeof objectId !== 'string' || !session.objectIds.includes(objectId)) {
        res.status(400).json({ error: 'Object not found in your current drawer.' });
        return;
      }

      if (typeof guess !== 'string' || !guess.trim()) {
        res.status(400).json({
          error: 'Please enter a word or short phrase before submitting.',
        });
        return;
      }

      const trimmedGuess = guess.trim();
      if (trimmedGuess.length > 160) {
        res.status(400).json({
          error:
            'Please try a shorter phrase or single concept (under 160 characters).',
        });
        return;
      }

      const objDef = LITTLE_THINGS_BY_ID[objectId];
      const prog = session.objectsState[objectId];
      if (!objDef || !prog) {
        res.status(404).json({ error: 'Object entry missing from catalog.' });
        return;
      }

      const evaluation = await evaluateAnswerSemantic(objDef, trimmedGuess);
      const now = new Date().toISOString();

      prog.attempts.push({
        guess: trimmedGuess,
        closeness: evaluation.closeness,
        feedback: evaluation.feedback,
        createdAt: now,
      });
      if (prog.attempts.length > 40) {
        prog.attempts = prog.attempts.slice(-40);
      }

      prog.bestCloseness = Math.max(prog.bestCloseness, evaluation.closeness);

      let newlyDiscovered = false;
      let newlyGrantedRewards: string[] = [];
      if (evaluation.passed && !prog.discovered) {
        prog.discovered = true;
        prog.discoveredCloseness = evaluation.closeness;
        prog.discoveredAt = now;
        newlyDiscovered = true;
        newlyGrantedRewards = recordObjectDiscovery(
          state,
          objectId,
          evaluation.closeness
        );
      }

      saveStore();

      res.json({
        evaluation,
        newlyDiscovered,
        newlyGrantedRewards,
        state: sanitizeLittleThingsState(state),
      });
    }
  );

  app.post('/api/little-things/hint', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const state = getOrInitLittleThings(user.id);
    const session = state.activeSession;
    if (!session) {
      res.status(400).json({ error: 'No active Little Things session found.' });
      return;
    }

    const { objectId } = (req.body ?? {}) as { objectId?: string };
    if (typeof objectId !== 'string' || !session.objectIds.includes(objectId)) {
      res.status(400).json({ error: 'Object not found in your current drawer.' });
      return;
    }

    const prog = session.objectsState[objectId];
    if (!prog) {
      res.status(404).json({ error: 'Object progress missing.' });
      return;
    }

    if (prog.hintsRevealed < 3) {
      prog.hintsRevealed += 1;
      saveStore();
    }

    res.json({
      state: sanitizeLittleThingsState(state),
      crumbLine: 'Let me give you another little clue.',
    });
  });

  app.post('/api/little-things/advance', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const state = getOrInitLittleThings(user.id);
    const session = state.activeSession;
    if (!session) {
      res.status(400).json({ error: 'No active Little Things session found.' });
      return;
    }

    const { targetIndex } = (req.body ?? {}) as { targetIndex?: number };
    if (
      typeof targetIndex === 'number' &&
      Number.isInteger(targetIndex) &&
      targetIndex >= 0 &&
      targetIndex < session.objectIds.length
    ) {
      // Allow jumping back to any already-discovered object or the first undiscovered object
      const targetId = session.objectIds[targetIndex];
      const firstUndiscoveredIdx = session.objectIds.findIndex(
        (id) => !session.objectsState[id]?.discovered
      );
      if (
        session.objectsState[targetId]?.discovered ||
        targetIndex === firstUndiscoveredIdx ||
        firstUndiscoveredIdx === -1
      ) {
        session.currentIndex = targetIndex;
      }
    } else if (session.currentIndex + 1 < session.objectIds.length) {
      const currId = session.objectIds[session.currentIndex];
      if (session.objectsState[currId]?.discovered) {
        session.currentIndex += 1;
      }
    }

    saveStore();
    res.json({ state: sanitizeLittleThingsState(state) });
  });

  app.put(
    '/api/little-things/decorations/equip',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const state = getOrInitLittleThings(user.id);
      const { decorationIds } = (req.body ?? {}) as { decorationIds?: string[] };

      if (!Array.isArray(decorationIds)) {
        res.status(400).json({ error: 'decorationIds must be an array.' });
        return;
      }

      const unlockedSet = new Set(state.unlockedDecorationIds);
      state.equippedDecorationIds = decorationIds
        .filter((id) => typeof id === 'string' && unlockedSet.has(id))
        .slice(0, 3);
      saveStore();

      res.json({ state: sanitizeLittleThingsState(state) });
    }
  );

  // Per-account Inbox routes
  app.get('/api/inbox', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const user = req.authUser!;
    const messages = store.inbox[user.id] ?? [];
    res.json({
      messages,
      unreadCount: messages.filter((m) => !m.read).length,
    });
  });

  app.patch(
    '/api/inbox/:messageId/read',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const user = req.authUser!;
      const messages = store.inbox[user.id] ?? [];
      const target = messages.find((m) => m.id === req.params.messageId);
      if (!target) {
        res.status(404).json({ error: 'Message not found.' });
        return;
      }
      target.read = true;
      saveStore();
      res.json({ ok: true });
    }
  );

  app.post('/api/inbox/read-all', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const user = req.authUser!;
    const messages = store.inbox[user.id] ?? [];
    for (const m of messages) {
      m.read = true;
    }
    saveStore();
    res.json({ ok: true });
  });

  app.delete(
    '/api/inbox/:messageId',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const user = req.authUser!;
      const messages = store.inbox[user.id] ?? [];
      store.inbox[user.id] = messages.filter((m) => m.id !== req.params.messageId);
      saveStore();
      res.json({ ok: true });
    }
  );

  // Public read-only story line overrides (e.g. Night 28 customized wording)
  app.get('/api/nights/overrides', (_req, res) => {
    const store = getStore();
    res.json({ nightOverrides: store.nightOverrides ?? {} });
  });

  // ================= ADMIN ROUTES =================
  app.get(
    '/api/admin/overview',
    requireAuth,
    requireAdmin,
    (_req: AuthenticatedRequest, res) => {
      const store = getStore();
      const accounts = store.users.map((u) => {
        const game = store.games[u.id];
        const msgs = store.inbox[u.id] ?? [];
        return {
          ...toPublicUser(u),
          progress: {
            lastCompletedNight: game?.meta.lastCompletedNight ?? 0,
            entriesCount: game?.entries.length ?? 0,
            missionsCount: game?.missions.length ?? 0,
            complaintsCount: game?.complaints.length ?? 0,
            unreadInboxCount: msgs.filter((m) => !m.read).length,
            adminGrantedUpToNight: game?.meta.adminGrantedUpToNight ?? null,
            adminOpenShiftNight: game?.meta.adminOpenShiftNight ?? null,
            adminEarlyShiftNote: game?.meta.adminEarlyShiftNote ?? null,
          },
        };
      });

      res.json({
        accounts,
        notificationSettings: store.notificationSettings,
        emailLogs: store.emailLogs,
        nightOverrides: store.nightOverrides ?? {},
        smtpConfigured: Boolean(
          process.env.SMTP_HOST?.trim() &&
            process.env.SMTP_USER?.trim() &&
            process.env.SMTP_PASS?.trim()
        ),
      });
    }
  );

  app.get(
    '/api/admin/users/:userId/game',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const targetUser = store.users.find((u) => u.id === req.params.userId);
      if (!targetUser) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      res.json({
        user: toPublicUser(targetUser),
        game: store.games[targetUser.id] ?? createInitialUserGame(targetUser.clerkName),
        inbox: store.inbox[targetUser.id] ?? [],
      });
    }
  );

  app.patch(
    '/api/admin/users/:userId',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const targetUser = store.users.find((u) => u.id === req.params.userId);
      if (!targetUser) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      const {
        email,
        firstName,
        lastName,
        fullName,
        clerkName,
        affiliation,
        bio,
        preferredReminderTime,
        emailNotificationsEnabled,
        status,
        newPassword,
      } = req.body as {
        email?: string;
        firstName?: string;
        lastName?: string;
        fullName?: string;
        clerkName?: string;
        affiliation?: string;
        bio?: string;
        preferredReminderTime?: string;
        emailNotificationsEnabled?: boolean;
        status?: 'active' | 'paused' | 'blocked';
        newPassword?: string;
      };

      if (typeof email === 'string' && email.trim()) {
        const cleanEmail = email.trim().toLowerCase();
        if (!isValidEmail(cleanEmail)) {
          res.status(400).json({ error: 'Invalid email format.' });
          return;
        }
        const duplicate = store.users.find(
          (u) => u.id !== targetUser.id && u.email.toLowerCase() === cleanEmail
        );
        if (duplicate) {
          res.status(409).json({ error: 'Another account already uses that email.' });
          return;
        }
        targetUser.email = cleanEmail;
      }

      if (typeof firstName === 'string' || typeof lastName === 'string') {
        const nextFirst =
          typeof firstName === 'string'
            ? firstName.trim().slice(0, 40)
            : (targetUser.firstName ?? splitFullName(targetUser.fullName).firstName);
        const nextLast =
          typeof lastName === 'string'
            ? lastName.trim().slice(0, 40)
            : (targetUser.lastName ?? splitFullName(targetUser.fullName).lastName);
        if (nextFirst || nextLast) {
          targetUser.firstName = nextFirst;
          targetUser.lastName = nextLast;
          targetUser.fullName = `${nextFirst} ${nextLast}`.trim().slice(0, 80);
        }
      } else if (typeof fullName === 'string' && fullName.trim()) {
        targetUser.fullName = fullName.trim().slice(0, 80);
        const split = splitFullName(targetUser.fullName);
        targetUser.firstName = split.firstName;
        targetUser.lastName = split.lastName;
      }
      if (typeof clerkName === 'string' && clerkName.trim()) {
        targetUser.clerkName = clerkName.trim().slice(0, 32);
        if (store.games[targetUser.id]) {
          store.games[targetUser.id].meta.clerkName = targetUser.clerkName;
        }
      }
      if (typeof affiliation === 'string') {
        targetUser.affiliation = affiliation.trim().slice(0, 100);
      }
      if (typeof bio === 'string') {
        targetUser.bio = bio.trim().slice(0, 280);
      }
      if (
        typeof preferredReminderTime === 'string' &&
        /^\d{2}:\d{2}$/.test(preferredReminderTime)
      ) {
        targetUser.preferredReminderTime = preferredReminderTime;
      }
      if (typeof emailNotificationsEnabled === 'boolean') {
        targetUser.emailNotificationsEnabled = emailNotificationsEnabled;
      }
      if (
        status === 'active' ||
        status === 'paused' ||
        status === 'blocked'
      ) {
        if (targetUser.isPrimaryAdmin || targetUser.id === req.authUser!.id) {
          if (status !== 'active') {
            res.status(400).json({
              error: 'The primary administrator account cannot be paused or blocked.',
            });
            return;
          }
        } else {
          targetUser.status = status;
        }
      }
      if (typeof newPassword === 'string' && newPassword.length > 0) {
        if (newPassword.length < 8) {
          res
            .status(400)
            .json({ error: 'New password must be at least 8 characters long.' });
          return;
        }
        targetUser.passwordHash = hashPassword(newPassword);
        targetUser.passwordUpdatedAt = new Date().toISOString();
      }

      targetUser.updatedAt = new Date().toISOString();
      saveStore();
      res.json({ user: toPublicUser(targetUser) });
    }
  );

  app.delete(
    '/api/admin/users/:userId',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const targetUser = store.users.find((u) => u.id === req.params.userId);
      if (!targetUser) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      if (targetUser.isPrimaryAdmin || targetUser.id === req.authUser!.id) {
        res.status(400).json({
          error: 'The primary administrator account cannot be deleted.',
        });
        return;
      }

      store.users = store.users.filter((u) => u.id !== targetUser.id);
      delete store.games[targetUser.id];
      delete store.inbox[targetUser.id];
      if (store.littleThings) {
        delete store.littleThings[targetUser.id];
      }
      saveStore();
      res.json({ ok: true });
    }
  );

  // Admin: grant or revoke early shift access for any clerk account
  app.put(
    '/api/admin/users/:userId/early-shift',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const targetUser = store.users.find((u) => u.id === req.params.userId);
      if (!targetUser) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      const { action, nightNumber, note, notifyInbox } = req.body as {
        action?: 'grant_next' | 'unlock_up_to' | 'open_specific' | 'unlock_all' | 'reset';
        nightNumber?: number;
        note?: string;
        notifyInbox?: boolean;
      };

      if (!store.games[targetUser.id]) {
        store.games[targetUser.id] = createInitialUserGame(targetUser.clerkName);
      }

      const game = store.games[targetUser.id];
      const cleanNote =
        typeof note === 'string' && note.trim() ? note.trim().slice(0, 240) : null;

      let inboxSummary = '';

      if (action === 'grant_next') {
        const nextSequential = Math.min(28, Math.max(1, game.meta.lastCompletedNight + 1));
        const currentGrant = game.meta.adminGrantedUpToNight ?? 0;
        const targetUpTo =
          currentGrant >= nextSequential
            ? Math.min(28, currentGrant + 1)
            : nextSequential;
        game.meta.adminGrantedUpToNight = targetUpTo;
        game.meta.adminEarlyShiftNote =
          cleanNote ?? `Early access opened through Night ${String(targetUpTo).padStart(2, '0')}.`;
        inboxSummary = `Night ${String(targetUpTo).padStart(2, '0')} has been opened early on your desk. You do not need to wait for tomorrow to open your next parcel.`;
      } else if (action === 'unlock_up_to') {
        const target = Number(nightNumber);
        if (!Number.isInteger(target) || target < 1 || target > 28) {
          res.status(400).json({ error: 'Night number must be between 1 and 28.' });
          return;
        }
        game.meta.adminGrantedUpToNight = target;
        game.meta.adminOpenShiftNight = null;
        game.meta.adminEarlyShiftNote =
          cleanNote ?? `Early shifts unlocked up through Night ${String(target).padStart(2, '0')}.`;
        inboxSummary = `Office Administration has opened sequential shifts up through Night ${String(target).padStart(2, '0')} early for your account.`;
      } else if (action === 'open_specific') {
        const target = Number(nightNumber);
        if (!Number.isInteger(target) || target < 1 || target > 28) {
          res.status(400).json({ error: 'Night number must be between 1 and 28.' });
          return;
        }
        game.meta.adminOpenShiftNight = target;
        game.meta.adminEarlyShiftNote =
          cleanNote ?? `Special early shift granted: Night ${String(target).padStart(2, '0')} is open now.`;
        inboxSummary = `Night ${String(target).padStart(2, '0')} has been placed directly on your desk for early play.`;
      } else if (action === 'unlock_all') {
        game.meta.adminGrantedUpToNight = 28;
        game.meta.adminOpenShiftNight = null;
        game.meta.adminEarlyShiftNote =
          cleanNote ?? 'Full 28-night early shift access granted by Office Administration.';
        inboxSummary =
          'All 28 shifts are now open on your desk without daily calendar waiting.';
      } else if (action === 'reset') {
        game.meta.adminGrantedUpToNight = null;
        game.meta.adminOpenShiftNight = null;
        game.meta.adminEarlyShiftNote = null;
      } else {
        res.status(400).json({ error: 'Invalid early shift action.' });
        return;
      }

      if (action !== 'reset' && notifyInbox !== false && inboxSummary) {
        await deliverMessageToUser(targetUser, {
          kind: 'announcement',
          title: 'Early Shift Access Granted',
          body: cleanNote ? `${inboxSummary} Note: ${cleanNote}` : inboxSummary,
          senderName: req.authUser!.fullName || 'Office Administration',
          sendEmailCopy: false,
        });
      }

      saveStore();
      res.json({
        user: toPublicUser(targetUser),
        game,
      });
    }
  );

  app.put(
    '/api/admin/notifications/settings',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const { enabled, sendHour, sendMinute, subjectTemplate, messageTemplate } =
        req.body as {
          enabled?: boolean;
          sendHour?: number;
          sendMinute?: number;
          subjectTemplate?: string;
          messageTemplate?: string;
        };

      if (typeof enabled === 'boolean') {
        store.notificationSettings.enabled = enabled;
      }
      if (typeof sendHour === 'number' && sendHour >= 0 && sendHour <= 23) {
        store.notificationSettings.sendHour = Math.floor(sendHour);
      }
      if (typeof sendMinute === 'number' && sendMinute >= 0 && sendMinute <= 59) {
        store.notificationSettings.sendMinute = Math.floor(sendMinute);
      }
      if (typeof subjectTemplate === 'string' && subjectTemplate.trim()) {
        store.notificationSettings.subjectTemplate = subjectTemplate.trim().slice(0, 140);
      }
      if (typeof messageTemplate === 'string' && messageTemplate.trim()) {
        store.notificationSettings.messageTemplate = messageTemplate.trim().slice(0, 600);
      }

      saveStore();
      res.json({ notificationSettings: store.notificationSettings });
    }
  );

  app.post(
    '/api/admin/notifications/dispatch',
    requireAuth,
    requireAdmin,
    async (_req: AuthenticatedRequest, res) => {
      const result = await dispatchNightlyReminders();
      res.json(result);
    }
  );

  app.post(
    '/api/admin/inbox/send',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const store = getStore();
      const { targetUserId, kind, title, body, surprisePrompt, sendEmailCopy } =
        req.body as {
          targetUserId?: string; // 'all' or specific user id
          kind?: 'surprise' | 'announcement' | 'nightly_reminder';
          title?: string;
          body?: string;
          surprisePrompt?: string;
          sendEmailCopy?: boolean;
        };

      const cleanTitle = (title ?? '').trim();
      const cleanBody = (body ?? '').trim();
      if (!cleanTitle || !cleanBody) {
        res.status(400).json({ error: 'Title and message body are required.' });
        return;
      }

      const recipients =
        !targetUserId || targetUserId === 'all'
          ? store.users.filter((u) => u.status === 'active')
          : store.users.filter((u) => u.id === targetUserId);

      if (recipients.length === 0) {
        res.status(404).json({ error: 'No matching recipient account found.' });
        return;
      }

      for (const recipient of recipients) {
        await deliverMessageToUser(recipient, {
          kind: kind ?? 'surprise',
          title: cleanTitle.slice(0, 140),
          body: cleanBody.slice(0, 800),
          senderName: req.authUser!.fullName || 'Office Administration',
          surprisePrompt: surprisePrompt?.trim()
            ? surprisePrompt.trim().slice(0, 240)
            : undefined,
          sendEmailCopy: Boolean(sendEmailCopy),
        });
      }
      saveStore();
      res.json({ deliveredCount: recipients.length });
    }
  );

  // Admin: update or reset story lines for any night (1..28)
  app.put(
    '/api/admin/nights/:nightNumber',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const nightNumber = Number(req.params.nightNumber);
      if (!Number.isInteger(nightNumber) || nightNumber < 1 || nightNumber > 28) {
        res.status(400).json({ error: 'Night number must be an integer between 1 and 28.' });
        return;
      }

      const {
        title,
        parcelLabel,
        question,
        questionHelper,
        openingLine,
        closingLine,
        pidgeClosing,
        stampText,
      } = req.body as Partial<NightScriptOverride>;

      const clean = (val: unknown, max: number): string | undefined => {
        if (typeof val !== 'string') return undefined;
        const trimmed = val.trim();
        return trimmed ? trimmed.slice(0, max) : undefined;
      };

      const override: NightScriptOverride = {
        nightNumber,
        title: clean(title, 120),
        parcelLabel: clean(parcelLabel, 80),
        question: clean(question, 300),
        questionHelper: clean(questionHelper, 300),
        openingLine: clean(openingLine, 400),
        closingLine: clean(closingLine, 400),
        pidgeClosing: clean(pidgeClosing, 400),
        stampText: clean(stampText, 60),
        updatedAt: new Date().toISOString(),
        updatedBy: req.authUser!.email,
      };

      const hasContent = Boolean(
        override.title ||
          override.parcelLabel ||
          override.question ||
          override.questionHelper ||
          override.openingLine ||
          override.closingLine ||
          override.pidgeClosing ||
          override.stampText
      );

      const store = getStore();
      if (!store.nightOverrides) {
        store.nightOverrides = {};
      }
      if (hasContent) {
        store.nightOverrides[nightNumber] = override;
      } else {
        delete store.nightOverrides[nightNumber];
      }
      saveStore();

      res.json({
        override: store.nightOverrides[nightNumber] ?? null,
        nightOverrides: store.nightOverrides,
      });
    }
  );

  app.delete(
    '/api/admin/nights/:nightNumber',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const nightNumber = Number(req.params.nightNumber);
      if (!Number.isInteger(nightNumber) || nightNumber < 1 || nightNumber > 28) {
        res.status(400).json({ error: 'Night number must be an integer between 1 and 28.' });
        return;
      }
      const store = getStore();
      if (store.nightOverrides) {
        delete store.nightOverrides[nightNumber];
        saveStore();
      }
      res.json({ nightOverrides: store.nightOverrides ?? {} });
    }
  );

  if (options?.enableFrontend !== false) {
    const isProd = process.env.NODE_ENV === 'production';
    const distDir = path.resolve(process.cwd(), 'dist');

    if (!isProd || !fs.existsSync(distDir)) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

const isEntryPoint =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntryPoint) {
  void createApp().then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`The Lost Property Office of Me server listening on port ${PORT}`);
    });
  });
}
