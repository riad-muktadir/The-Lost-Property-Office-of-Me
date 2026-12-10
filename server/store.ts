import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { GameMeta } from '../src/data/types.ts';
import { hashPassword } from './auth.ts';
import type {
  InboxMessage,
  OfficeServerStore,
  ServerUserRecord,
  UserGameSnapshot,
} from './types.ts';

const DATA_DIR = process.env.OFFICE_DATA_DIR
  ? path.resolve(process.env.OFFICE_DATA_DIR)
  : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'office-store.json');

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialUserGame(clerkName: string): UserGameSnapshot {
  const meta: GameMeta = {
    id: 'singleton',
    startedDate: getTodayDateString(),
    lastCompletedNight: 0,
    lastCompletedDate: null,
    hasSeenIntro: false,
    clerkName: clerkName || 'Night Clerk',
    compassWords: null,
    devModeUnlocked: false,
    devSimulatedDayOffset: 0,
    devUnlockAll: false,
    reducedMotionOverride: null,
    bonusShiftsCompleted: 0,
    adminGrantedUpToNight: null,
    adminOpenShiftNight: null,
    adminEarlyShiftNote: null,
  };

  return {
    meta,
    entries: [],
    missions: [],
    complaints: [],
    inspections: [],
  };
}

export function createWelcomeInboxMessage(fullName: string): InboxMessage {
  return {
    id: `msg_welcome_${crypto.randomUUID()}`,
    kind: 'welcome',
    title: 'Welcome to the Night Shift',
    body: `Dear ${fullName}, your personal filing desk is ready. Each night brings one quiet parcel addressed to you alone. Surprises, reminders, and office notices will appear right here in your Inbox.`,
    senderName: 'Mr. Crumb · Office Supervisor',
    read: false,
    createdAt: new Date().toISOString(),
  };
}

function createEmptyStore(): OfficeServerStore {
  return {
    users: [],
    games: {},
    inbox: {},
    nightOverrides: {},
    notificationSettings: {
      enabled: true,
      sendHour: 20,
      sendMinute: 0,
      subjectTemplate: 'Mr. Crumb: A parcel is waiting at the office',
      messageTemplate:
        'Good evening, {{name}}. A quiet parcel is waiting on your desk tonight. Take your time—every question may be skipped.',
      lastAutoDispatchedDate: null,
    },
    emailLogs: [],
    littleThings: {},
  };
}

function syncEnvAdmin(store: OfficeServerStore): boolean {
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (!envEmail || !envPass) return false;

  const existing = store.users.find((u) => u.email.toLowerCase() === envEmail);
  const now = new Date().toISOString();

  if (existing) {
    existing.role = 'admin';
    existing.isPrimaryAdmin = true;
    existing.status = 'active';
    existing.passwordHash = hashPassword(envPass);
    existing.passwordUpdatedAt = now;
    existing.updatedAt = now;
    if (!store.games[existing.id]) {
      store.games[existing.id] = createInitialUserGame(existing.clerkName);
    }
    if (!store.inbox[existing.id]) {
      store.inbox[existing.id] = [createWelcomeInboxMessage(existing.fullName)];
    }
    return true;
  }

  const adminId = `usr_${crypto.randomUUID()}`;
  const adminUser: ServerUserRecord = {
    id: adminId,
    email: envEmail,
    firstName: 'Head',
    lastName: 'Archivist',
    fullName: 'Head Archivist (Admin)',
    clerkName: 'Chief Clerk',
    affiliation: 'The Lost Property Office',
    bio: 'Main office administrator.',
    preferredReminderTime: '20:00',
    emailNotificationsEnabled: true,
    role: 'admin',
    status: 'active',
    isPrimaryAdmin: true,
    passwordHash: hashPassword(envPass),
    passwordUpdatedAt: now,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: null,
  };

  store.users.push(adminUser);
  store.games[adminId] = createInitialUserGame(adminUser.clerkName);
  store.inbox[adminId] = [createWelcomeInboxMessage(adminUser.fullName)];
  return true;
}

const PRESET_TEST_EMAIL = 'test.clerk@lostproperty.office';
const PRESET_TEST_PASS = 'All28Nights!2026';

function syncPresetTestClerk(store: OfficeServerStore): boolean {
  if (process.env.OFFICE_DATA_DIR) return false;
  if (store.users.some((u) => u.email.toLowerCase() === PRESET_TEST_EMAIL)) {
    return false;
  }

  const now = new Date().toISOString();
  const testId = `usr_${crypto.randomUUID()}`;
  const testUser: ServerUserRecord = {
    id: testId,
    email: PRESET_TEST_EMAIL,
    firstName: 'Test',
    lastName: 'Clerk',
    fullName: 'Test Clerk',
    clerkName: 'Tester',
    affiliation: 'QA & Inspection Wing',
    bio: 'Full-access 28-night testing account.',
    preferredReminderTime: '20:00',
    emailNotificationsEnabled: false,
    role: 'player',
    status: 'active',
    passwordHash: hashPassword(PRESET_TEST_PASS),
    passwordUpdatedAt: now,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: null,
  };

  const game = createInitialUserGame(testUser.clerkName);
  game.meta.hasSeenIntro = true;
  game.meta.adminGrantedUpToNight = 28;
  game.meta.adminEarlyShiftNote = 'All 28 nights unlocked for full testing.';
  game.meta.devModeUnlocked = true;
  game.meta.devUnlockAll = true;

  store.users.push(testUser);
  store.games[testId] = game;
  store.inbox[testId] = [
    createWelcomeInboxMessage(testUser.fullName),
    {
      id: `msg_early_${crypto.randomUUID()}`,
      kind: 'announcement',
      title: 'All 28 Nights Unlocked',
      body: 'Every shift from Night 01 through Night 28 is open on your desk. You can play continuously or click Switch Night (1–28) at the top of the Night Desk to jump directly to any night.',
      senderName: 'Office Administration',
      read: false,
      createdAt: now,
    },
  ];
  return true;
}

let cachedStore: OfficeServerStore | null = null;

export function getStore(): OfficeServerStore {
  if (cachedStore) return cachedStore;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as OfficeServerStore;
      cachedStore = {
        ...createEmptyStore(),
        ...parsed,
        users: Array.isArray(parsed.users)
          ? parsed.users.map((u) => ({
              ...u,
              status:
                (u.status as string) === 'suspended'
                  ? 'paused'
                  : u.status === 'paused' || u.status === 'blocked'
                    ? u.status
                    : 'active',
            }))
          : [],
        nightOverrides: parsed.nightOverrides ?? {},
        littleThings: parsed.littleThings ?? {},
      };
    } catch {
      cachedStore = createEmptyStore();
    }
  } else {
    cachedStore = createEmptyStore();
  }

  const changedEnvAdmin = syncEnvAdmin(cachedStore);
  const changedPresetTest = syncPresetTestClerk(cachedStore);
  if (changedEnvAdmin || changedPresetTest) {
    saveStore();
  }

  return cachedStore;
}

export function saveStore(): void {
  if (!cachedStore) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(cachedStore, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function hasAnyAdmin(store: OfficeServerStore): boolean {
  return store.users.some((u) => u.role === 'admin');
}

export function isEnvAdminConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim()
  );
}
