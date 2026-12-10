import type {
  ComplaintRecord,
  GameMeta,
  InspectionRecord,
  MissionRecord,
  NightScriptOverride,
  ShelfEntry,
} from '../data/types';

export type UserRole = 'admin' | 'player';
export type AccountStatus = 'active' | 'paused' | 'blocked';

export interface PublicUserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  clerkName: string;
  affiliation: string;
  bio: string;
  preferredReminderTime: string;
  emailNotificationsEnabled: boolean;
  role: UserRole;
  status: AccountStatus;
  passwordUpdatedAt: string | null;
  isPrimaryAdmin?: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface ServerGameSnapshot {
  meta: GameMeta;
  entries: ShelfEntry[];
  missions: MissionRecord[];
  complaints: ComplaintRecord[];
  inspections: InspectionRecord[];
}

export interface InboxMessage {
  id: string;
  kind: 'welcome' | 'nightly_reminder' | 'surprise' | 'announcement';
  title: string;
  body: string;
  senderName: string;
  surprisePrompt?: string;
  read: boolean;
  createdAt: string;
}

export interface AdminAccountRow extends PublicUserProfile {
  progress: {
    lastCompletedNight: number;
    entriesCount: number;
    missionsCount: number;
    complaintsCount: number;
    unreadInboxCount: number;
    adminGrantedUpToNight?: number | null;
    adminOpenShiftNight?: number | null;
    adminEarlyShiftNote?: string | null;
  };
}

export interface NightlyNotificationSettings {
  enabled: boolean;
  sendHour: number;
  sendMinute: number;
  subjectTemplate: string;
  messageTemplate: string;
  lastAutoDispatchedDate: string | null;
}

export interface EmailDispatchLog {
  id: string;
  toEmail: string;
  toName: string;
  subject: string;
  deliveryMode: 'smtp' | 'inbox_only';
  status: 'sent' | 'failed';
  error?: string;
  createdAt: string;
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    token?: string | null;
    body?: unknown;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const authApi = {
  getBootstrapStatus: () =>
    apiRequest<{
      adminClaimed: boolean;
      envAdminConfigured: boolean;
      totalUsers: number;
    }>('/api/auth/bootstrap-status'),

  claimAdmin: (payload: { email: string; password: string; fullName: string }) =>
    apiRequest<{ token: string; user: PublicUserProfile }>('/api/auth/claim-admin', {
      method: 'POST',
      body: payload,
    }),

  register: (payload: {
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
    nickname?: string;
    fullName?: string;
    clerkName?: string;
    affiliation?: string;
    bio?: string;
    preferredReminderTime?: string;
    emailNotificationsEnabled?: boolean;
  }) =>
    apiRequest<{ token: string; user: PublicUserProfile }>('/api/auth/register', {
      method: 'POST',
      body: payload,
    }),

  login: (payload: { email: string; password: string }) =>
    apiRequest<{ token: string; user: PublicUserProfile }>('/api/auth/login', {
      method: 'POST',
      body: payload,
    }),

  getMe: (token: string) =>
    apiRequest<{ user: PublicUserProfile; unreadCount: number }>('/api/auth/me', {
      token,
    }),

  updateProfile: (
    token: string,
    payload: Partial<
      Pick<
        PublicUserProfile,
        | 'firstName'
        | 'lastName'
        | 'fullName'
        | 'clerkName'
        | 'affiliation'
        | 'bio'
        | 'preferredReminderTime'
        | 'emailNotificationsEnabled'
      >
    >
  ) =>
    apiRequest<{ user: PublicUserProfile }>('/api/account/profile', {
      method: 'PATCH',
      token,
      body: payload,
    }),
};

export const gameApi = {
  load: (token: string) => apiRequest<ServerGameSnapshot>('/api/game', { token }),
  save: (token: string, snapshot: ServerGameSnapshot) =>
    apiRequest<{ ok: boolean }>('/api/game', {
      method: 'PUT',
      token,
      body: snapshot,
    }),
  wipe: (token: string) =>
    apiRequest<ServerGameSnapshot>('/api/game', {
      method: 'DELETE',
      token,
    }),
};

export const inboxApi = {
  list: (token: string) =>
    apiRequest<{ messages: InboxMessage[]; unreadCount: number }>('/api/inbox', {
      token,
    }),
  markRead: (token: string, messageId: string) =>
    apiRequest<{ ok: boolean }>(`/api/inbox/${encodeURIComponent(messageId)}/read`, {
      method: 'PATCH',
      token,
    }),
  markAllRead: (token: string) =>
    apiRequest<{ ok: boolean }>('/api/inbox/read-all', {
      method: 'POST',
      token,
    }),
  remove: (token: string, messageId: string) =>
    apiRequest<{ ok: boolean }>(`/api/inbox/${encodeURIComponent(messageId)}`, {
      method: 'DELETE',
      token,
    }),
};

export const nightsApi = {
  getOverrides: () =>
    apiRequest<{ nightOverrides: Record<number, NightScriptOverride> }>(
      '/api/nights/overrides'
    ),
};

export const adminApi = {
  getOverview: (token: string) =>
    apiRequest<{
      accounts: AdminAccountRow[];
      notificationSettings: NightlyNotificationSettings;
      emailLogs: EmailDispatchLog[];
      nightOverrides: Record<number, NightScriptOverride>;
      smtpConfigured: boolean;
    }>('/api/admin/overview', { token }),

  getUserGame: (token: string, userId: string) =>
    apiRequest<{
      user: PublicUserProfile;
      game: ServerGameSnapshot;
      inbox: InboxMessage[];
    }>(`/api/admin/users/${encodeURIComponent(userId)}/game`, { token }),

  updateUser: (
    token: string,
    userId: string,
    payload: Partial<
      Pick<
        PublicUserProfile,
        | 'email'
        | 'firstName'
        | 'lastName'
        | 'fullName'
        | 'clerkName'
        | 'affiliation'
        | 'bio'
        | 'preferredReminderTime'
        | 'emailNotificationsEnabled'
        | 'status'
      >
    > & { newPassword?: string }
  ) =>
    apiRequest<{ user: PublicUserProfile }>(
      `/api/admin/users/${encodeURIComponent(userId)}`,
      {
        method: 'PATCH',
        token,
        body: payload,
      }
    ),

  deleteUser: (token: string, userId: string) =>
    apiRequest<{ ok: boolean }>(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      token,
    }),

  setEarlyShift: (
    token: string,
    userId: string,
    payload: {
      action: 'grant_next' | 'unlock_up_to' | 'open_specific' | 'unlock_all' | 'reset';
      nightNumber?: number;
      note?: string;
      notifyInbox?: boolean;
    }
  ) =>
    apiRequest<{ user: PublicUserProfile; game: ServerGameSnapshot }>(
      `/api/admin/users/${encodeURIComponent(userId)}/early-shift`,
      {
        method: 'PUT',
        token,
        body: payload,
      }
    ),

  updateNotificationSettings: (
    token: string,
    settings: Partial<NightlyNotificationSettings>
  ) =>
    apiRequest<{ notificationSettings: NightlyNotificationSettings }>(
      '/api/admin/notifications/settings',
      {
        method: 'PUT',
        token,
        body: settings,
      }
    ),

  dispatchRemindersNow: (token: string) =>
    apiRequest<{ deliveredCount: number; smtpConfigured: boolean }>(
      '/api/admin/notifications/dispatch',
      {
        method: 'POST',
        token,
      }
    ),

  sendInboxMessage: (
    token: string,
    payload: {
      targetUserId: string;
      kind: 'surprise' | 'announcement' | 'nightly_reminder';
      title: string;
      body: string;
      surprisePrompt?: string;
      sendEmailCopy: boolean;
    }
  ) =>
    apiRequest<{ deliveredCount: number }>('/api/admin/inbox/send', {
      method: 'POST',
      token,
      body: payload,
    }),

  saveNightOverride: (
    token: string,
    nightNumber: number,
    payload: Partial<NightScriptOverride>
  ) =>
    apiRequest<{
      override: NightScriptOverride | null;
      nightOverrides: Record<number, NightScriptOverride>;
    }>(`/api/admin/nights/${nightNumber}`, {
      method: 'PUT',
      token,
      body: payload,
    }),

  resetNightOverride: (token: string, nightNumber: number) =>
    apiRequest<{ nightOverrides: Record<number, NightScriptOverride> }>(
      `/api/admin/nights/${nightNumber}`,
      {
        method: 'DELETE',
        token,
      }
    ),
};

export type LittleThingDifficulty = 'easy' | 'medium' | 'hard';

export type LittleThingIllustrationId =
  | 'teddy_bear'
  | 'old_photograph'
  | 'handwritten_letter'
  | 'wooden_boat'
  | 'broken_toy_car'
  | 'pocket_watch'
  | 'music_box'
  | 'empty_birdcage'
  | 'school_lunchbox'
  | 'worn_shoes'
  | 'chipped_teacup'
  | 'pressed_flower'
  | 'half_candle'
  | 'skeleton_key'
  | 'snow_globe'
  | 'paper_crane'
  | 'knit_sweater'
  | 'seashell'
  | 'violin_bow'
  | 'library_card'
  | 'silver_locket'
  | 'chalk_eraser'
  | 'marble_jar'
  | 'train_ticket';

export interface DeskDecorationReward {
  id: string;
  name: string;
  description: string;
  svgKind: 'robin' | 'inkwell' | 'lavender' | 'crane' | 'lighthouse' | 'compass_rose';
}

export interface LittleThingsAttempt {
  guess: string;
  closeness: number;
  feedback: string;
  createdAt: string;
}

export interface LittleThingsCollectionItem {
  objectId: string;
  title: string;
  illustrationId: LittleThingIllustrationId;
  primaryConcept: string;
  description: string;
  completionMessage: string;
  bestCloseness: number;
  discoveredAt: string;
}

export interface SanitizedObjectView {
  id: string;
  title: string;
  illustrationId: LittleThingIllustrationId;
  imageCaption: string;
  description: string;
  difficulty: LittleThingDifficulty;
  hintsRevealed: number;
  revealedHints: string[];
  attempts: LittleThingsAttempt[];
  bestCloseness: number;
  discovered: boolean;
  discoveredCloseness: number | null;
  discoveredAt: string | null;
  primaryConcept: string | null;
  secondaryConcepts: string[] | null;
  completionMessage: string | null;
}

export interface SanitizedLittleThingsState {
  activeSession: {
    id: string;
    startedAt: string;
    completedAt: string | null;
    triggeredByNight: number | null;
    currentIndex: number;
    objects: SanitizedObjectView[];
    summary: {
      discoveredCount: number;
      totalObjects: number;
      totalAttempts: number;
      totalHintsRequested: number;
      averageCloseness: number;
      rewardsGranted: string[];
    };
  } | null;
  collection: LittleThingsCollectionItem[];
  unlockedDecorationIds: string[];
  equippedDecorationIds: string[];
  allDecorations: DeskDecorationReward[];
  totalSessionsCompleted: number;
  totalCatalogSize: number;
}

export type MatchCategory =
  | 'direct'
  | 'synonym'
  | 'related'
  | 'contextual'
  | 'weak'
  | 'unrelated';

export interface EvaluationResult {
  closeness: number;
  passed: boolean;
  category: MatchCategory;
  feedback: string;
  crumbLine: string;
  engine: 'deterministic' | 'gemini_semantic';
}

export const littleThingsApi = {
  getState: (token: string) =>
    apiRequest<SanitizedLittleThingsState>('/api/little-things/state', { token }),

  startSession: (
    token: string,
    payload?: { forceNew?: boolean; triggeredByNight?: number }
  ) =>
    apiRequest<{ state: SanitizedLittleThingsState; crumbGreeting: string }>(
      '/api/little-things/session/start',
      {
        method: 'POST',
        token,
        body: payload ?? {},
      }
    ),

  submitGuess: (token: string, payload: { objectId: string; guess: string }) =>
    apiRequest<{
      evaluation: EvaluationResult;
      newlyDiscovered: boolean;
      newlyGrantedRewards: string[];
      state: SanitizedLittleThingsState;
    }>('/api/little-things/guess', {
      method: 'POST',
      token,
      body: payload,
    }),

  revealHint: (token: string, objectId: string) =>
    apiRequest<{ state: SanitizedLittleThingsState; crumbLine: string }>(
      '/api/little-things/hint',
      {
        method: 'POST',
        token,
        body: { objectId },
      }
    ),

  advance: (token: string, targetIndex?: number) =>
    apiRequest<{ state: SanitizedLittleThingsState }>('/api/little-things/advance', {
      method: 'POST',
      token,
      body: targetIndex !== undefined ? { targetIndex } : {},
    }),

  equipDecorations: (token: string, decorationIds: string[]) =>
    apiRequest<{ state: SanitizedLittleThingsState }>(
      '/api/little-things/decorations/equip',
      {
        method: 'PUT',
        token,
        body: { decorationIds },
      }
    ),
};

