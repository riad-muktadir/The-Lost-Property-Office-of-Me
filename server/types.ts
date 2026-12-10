import type {
  ComplaintRecord,
  GameMeta,
  InspectionRecord,
  MissionRecord,
  NightScriptOverride,
  ShelfEntry,
} from '../src/data/types.ts';
import type { LittleThingIllustrationId } from '../shared/littleThingsCatalog.ts';

export type { NightScriptOverride };

export type UserRole = 'admin' | 'player';
export type AccountStatus = 'active' | 'paused' | 'blocked';
export type InboxMessageKind =
  | 'welcome'
  | 'nightly_reminder'
  | 'surprise'
  | 'announcement';

export interface ServerUserRecord {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName: string;
  clerkName: string;
  affiliation: string;
  bio: string;
  preferredReminderTime: string; // HH:MM
  emailNotificationsEnabled: boolean;
  role: UserRole;
  status: AccountStatus;
  passwordHash: string;
  passwordUpdatedAt?: string | null;
  isPrimaryAdmin?: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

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

export interface UserGameSnapshot {
  meta: GameMeta;
  entries: ShelfEntry[];
  missions: MissionRecord[];
  complaints: ComplaintRecord[];
  inspections: InspectionRecord[];
}

export interface InboxMessage {
  id: string;
  kind: InboxMessageKind;
  title: string;
  body: string;
  senderName: string;
  surprisePrompt?: string;
  read: boolean;
  createdAt: string;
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

export interface LittleThingsAttempt {
  guess: string;
  closeness: number;
  feedback: string;
  createdAt: string;
}

export interface LittleThingsObjectProgress {
  hintsRevealed: number; // 1..3
  attempts: LittleThingsAttempt[];
  bestCloseness: number;
  discovered: boolean;
  discoveredCloseness: number | null;
  discoveredAt: string | null;
}

export interface LittleThingsSession {
  id: string;
  startedAt: string;
  completedAt: string | null;
  triggeredByNight: number | null;
  objectIds: string[];
  currentIndex: number;
  objectsState: Record<string, LittleThingsObjectProgress>;
  rewardsGranted: string[];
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

export interface PlayerLittleThingsState {
  activeSession: LittleThingsSession | null;
  collection: LittleThingsCollectionItem[];
  unlockedDecorationIds: string[];
  equippedDecorationIds: string[];
  recentObjectIds: string[];
  totalSessionsCompleted: number;
}

export interface OfficeServerStore {
  users: ServerUserRecord[];
  games: Record<string, UserGameSnapshot>;
  inbox: Record<string, InboxMessage[]>;
  nightOverrides: Record<number, NightScriptOverride>;
  notificationSettings: NightlyNotificationSettings;
  emailLogs: EmailDispatchLog[];
  littleThings?: Record<string, PlayerLittleThingsState>;
}
