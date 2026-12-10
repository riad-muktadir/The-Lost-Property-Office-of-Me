import {
  Ban,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FastForward,
  KeyRound,
  Mail,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { INSPECTION_SCRIPTS } from '../data/characters';
import { DECISION_LABELS } from '../data/ethics';
import { NIGHTS, NIGHTS_BY_NUMBER } from '../data/nights';
import type { NightScriptOverride } from '../data/types';
import type {
  AccountStatus,
  AdminAccountRow,
  EmailDispatchLog,
  NightlyNotificationSettings,
  PublicUserProfile,
  ServerGameSnapshot,
} from '../utils/apiClient';
import { adminApi } from '../utils/apiClient';

type AdminSection = 'users' | 'early_shift' | 'stories' | 'dispatches';

interface AdminDashboardProps {
  token: string;
  currentAdminId: string;
  onNightOverridesUpdated?: (overrides: Record<number, NightScriptOverride>) => void;
  onOpenNightInDesk?: (nightNumber: number) => void;
}

function StatusLabel({ status }: { status: AccountStatus }) {
  if (status === 'blocked') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A6382D] dark:text-[#F28B82]">
        <Ban className="w-3.5 h-3.5" />
        <span>Blocked</span>
      </span>
    );
  }
  if (status === 'paused') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B87C24] dark:text-[#E8B86D]">
        <PauseCircle className="w-3.5 h-3.5" />
        <span>Paused</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#246A4D] dark:text-[#52B788]">
      <CheckCircle2 className="w-3.5 h-3.5" />
      <span>Active</span>
    </span>
  );
}

export function AdminDashboard({
  token,
  currentAdminId,
  onNightOverridesUpdated,
  onOpenNightInDesk,
}: AdminDashboardProps) {
  const [activeSection, setActiveSection] = useState<AdminSection>('users');
  const [accounts, setAccounts] = useState<AdminAccountRow[]>([]);
  const [settings, setSettings] = useState<NightlyNotificationSettings | null>(null);
  const [emailLogs, setEmailLogs] = useState<EmailDispatchLog[]>([]);
  const [nightOverrides, setNightOverrides] = useState<Record<number, NightScriptOverride>>({});
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Clerks directory search & filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  // Early shift manager state
  const [earlyShiftUserId, setEarlyShiftUserId] = useState<string>('');
  const [earlyUpToNight, setEarlyUpToNight] = useState<number>(2);
  const [earlySpecificNight, setEarlySpecificNight] = useState<number>(7);
  const [earlyNote, setEarlyNote] = useState<string>('');
  const [earlyNotifyInbox, setEarlyNotifyInbox] = useState<boolean>(true);
  const [earlySaving, setEarlySaving] = useState(false);

  // Night Script Editor (defaults to Night 28)
  const [weekFilter, setWeekFilter] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [selectedEditNight, setSelectedEditNight] = useState<number>(28);
  const [nightTitle, setNightTitle] = useState('');
  const [nightParcelLabel, setNightParcelLabel] = useState('');
  const [nightOpeningLine, setNightOpeningLine] = useState('');
  const [nightQuestion, setNightQuestion] = useState('');
  const [nightClosingLine, setNightClosingLine] = useState('');
  const [nightPidgeClosing, setNightPidgeClosing] = useState('');
  const [nightStampText, setNightStampText] = useState('');

  // Edit account modal state
  const [editingUser, setEditingUser] = useState<AdminAccountRow | null>(null);
  const [editEmail, setEditEmail] = useState('');
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editClerkName, setEditClerkName] = useState('');
  const [editAffiliation, setEditAffiliation] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editReminderTime, setEditReminderTime] = useState('20:00');
  const [editStatus, setEditStatus] = useState<AccountStatus>('active');
  const [editNewPassword, setEditNewPassword] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);

  // Inspect user's full game modal
  const [inspectedUser, setInspectedUser] = useState<{
    user: PublicUserProfile;
    game: ServerGameSnapshot;
  } | null>(null);

  // Surprise / Announcement composer
  const [msgTarget, setMsgTarget] = useState('all');
  const [msgKind, setMsgKind] = useState<'surprise' | 'announcement' | 'nightly_reminder'>('surprise');
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgPrompt, setMsgPrompt] = useState('');
  const [msgEmailCopy, setMsgEmailCopy] = useState(true);

  const syncEditorFields = useCallback(
    (nightNum: number, overridesMap: Record<number, NightScriptOverride>) => {
      const base = NIGHTS_BY_NUMBER[nightNum];
      const ov = overridesMap[nightNum];
      const insp =
        nightNum === 7 || nightNum === 14 || nightNum === 21 || nightNum === 28
          ? INSPECTION_SCRIPTS[nightNum]
          : undefined;
      setNightTitle(ov?.title ?? base?.title ?? '');
      setNightParcelLabel(ov?.parcelLabel ?? base?.parcelLabel ?? '');
      setNightOpeningLine(ov?.openingLine ?? base?.introLines[0]?.text ?? '');
      setNightQuestion(ov?.question ?? base?.question ?? '');
      setNightClosingLine(ov?.closingLine ?? base?.closingLines.default.text ?? '');
      setNightPidgeClosing(ov?.pidgeClosing ?? insp?.pidgeClosing ?? '');
      setNightStampText(ov?.stampText ?? insp?.stampText ?? '');
    },
    []
  );

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getOverview(token);
      setAccounts(data.accounts);
      setSettings(data.notificationSettings);
      setEmailLogs(data.emailLogs);
      const ovMap = data.nightOverrides ?? {};
      setNightOverrides(ovMap);
      onNightOverridesUpdated?.(ovMap);
      syncEditorFields(selectedEditNight, ovMap);
      setSmtpConfigured(data.smtpConfigured);
      setEarlyShiftUserId((prev) => {
        if (prev && data.accounts.some((a) => a.id === prev)) return prev;
        const firstPlayer = data.accounts.find((a) => a.role !== 'admin') ?? data.accounts[0];
        return firstPlayer?.id ?? '';
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, [token, onNightOverridesUpdated, selectedEditNight, syncEditorFields]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (statusFilter !== 'all' && acc.status !== statusFilter) return false;
      if (!q) return true;
      return (
        acc.id.toLowerCase().includes(q) ||
        acc.fullName.toLowerCase().includes(q) ||
        acc.firstName.toLowerCase().includes(q) ||
        acc.lastName.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.clerkName.toLowerCase().includes(q) ||
        acc.affiliation.toLowerCase().includes(q)
      );
    });
  }, [accounts, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const active = accounts.filter((a) => a.status === 'active').length;
    const restricted = accounts.filter((a) => a.status !== 'active').length;
    const totalObjects = accounts.reduce((sum, a) => sum + a.progress.entriesCount, 0);
    return { total: accounts.length, active, restricted, totalObjects };
  }, [accounts]);

  const selectedEarlyUser = useMemo(
    () => accounts.find((a) => a.id === earlyShiftUserId) ?? null,
    [accounts, earlyShiftUserId]
  );

  const filteredNights = useMemo(
    () => (weekFilter === 0 ? NIGHTS : NIGHTS.filter((n) => n.week === weekFilter)),
    [weekFilter]
  );

  const handleSelectEditNight = (nightNum: number) => {
    setSelectedEditNight(nightNum);
    syncEditorFields(nightNum, nightOverrides);
  };

  const handleSaveNightScript = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      const res = await adminApi.saveNightOverride(token, selectedEditNight, {
        title: nightTitle,
        parcelLabel: nightParcelLabel,
        openingLine: nightOpeningLine,
        question: nightQuestion,
        closingLine: nightClosingLine,
        pidgeClosing: nightPidgeClosing,
        stampText: nightStampText,
      });
      setNightOverrides(res.nightOverrides);
      onNightOverridesUpdated?.(res.nightOverrides);
      setFeedback(`Saved Night ${String(selectedEditNight).padStart(2, '0')} story lines.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save night lines.');
    }
  };

  const handleResetNightScript = async () => {
    setError(null);
    setFeedback(null);
    try {
      const res = await adminApi.resetNightOverride(token, selectedEditNight);
      setNightOverrides(res.nightOverrides);
      onNightOverridesUpdated?.(res.nightOverrides);
      syncEditorFields(selectedEditNight, res.nightOverrides);
      setFeedback(`Restored default wording for Night ${String(selectedEditNight).padStart(2, '0')}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset night lines.');
    }
  };

  const startEdit = (acc: AdminAccountRow) => {
    setEditingUser(acc);
    setEditEmail(acc.email);
    setEditFirstName(acc.firstName);
    setEditLastName(acc.lastName);
    setEditClerkName(acc.clerkName);
    setEditAffiliation(acc.affiliation);
    setEditBio(acc.bio);
    setEditReminderTime(acc.preferredReminderTime);
    setEditStatus(acc.status);
    setEditNewPassword('');
    setShowEditPassword(false);
  };

  const handleCopyUserId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedUserId(id);
      window.setTimeout(() => setCopiedUserId(null), 1800);
    } catch {
      // Ignore clipboard failure cleanly
    }
  };

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    const pwd = Array.from(bytes, (b) => chars[b % chars.length]).join('');
    setEditNewPassword(pwd);
    setShowEditPassword(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setError(null);
    setFeedback(null);
    try {
      await adminApi.updateUser(token, editingUser.id, {
        email: editEmail,
        firstName: editFirstName,
        lastName: editLastName,
        clerkName: editClerkName,
        affiliation: editAffiliation,
        bio: editBio,
        preferredReminderTime: editReminderTime,
        status: editStatus,
        newPassword: editNewPassword.trim() ? editNewPassword : undefined,
      });
      const updatedLabel = `${editFirstName} ${editLastName}`.trim() || editEmail;
      setEditingUser(null);
      setFeedback(
        editNewPassword.trim()
          ? `Updated account details and password for ${updatedLabel}.`
          : `Updated account for ${updatedLabel}.`
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update account.');
    }
  };

  const handleQuickStatusChange = async (
    acc: AdminAccountRow,
    nextStatus: AccountStatus
  ) => {
    setError(null);
    setFeedback(null);
    try {
      await adminApi.updateUser(token, acc.id, { status: nextStatus });
      const label =
        nextStatus === 'active'
          ? 'Resumed / activated'
          : nextStatus === 'paused'
            ? 'Paused'
            : 'Blocked';
      setFeedback(`${label} account for ${acc.fullName} (${acc.email}).`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to change account status.');
    }
  };

  const handleDeleteUser = async (acc: AdminAccountRow) => {
    setError(null);
    setFeedback(null);
    try {
      await adminApi.deleteUser(token, acc.id);
      setConfirmDeleteUserId(null);
      setFeedback(`Deleted account ${acc.email} and its game ledger.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete account.');
    }
  };

  const handleEarlyShiftAction = async (
    action: 'grant_next' | 'unlock_up_to' | 'open_specific' | 'unlock_all' | 'reset',
    nightNumber?: number
  ) => {
    if (!selectedEarlyUser) return;
    setError(null);
    setFeedback(null);
    setEarlySaving(true);
    try {
      const res = await adminApi.setEarlyShift(token, selectedEarlyUser.id, {
        action,
        nightNumber,
        note: earlyNote.trim() || undefined,
        notifyInbox: earlyNotifyInbox,
      });
      const upTo = res.game.meta.adminGrantedUpToNight;
      const spec = res.game.meta.adminOpenShiftNight;
      if (action === 'reset') {
        setFeedback(`Restored daily calendar schedule for ${selectedEarlyUser.fullName}.`);
      } else if (spec) {
        setFeedback(
          `Night ${String(spec).padStart(2, '0')} placed directly on ${selectedEarlyUser.fullName}'s desk.`
        );
      } else if (upTo) {
        setFeedback(
          `Early shifts unlocked through Night ${String(upTo).padStart(2, '0')} for ${selectedEarlyUser.fullName}.`
        );
      }
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update early shift access.');
    } finally {
      setEarlySaving(false);
    }
  };

  const handleInspectGame = async (userId: string) => {
    setError(null);
    try {
      const res = await adminApi.getUserGame(token, userId);
      setInspectedUser({ user: res.user, game: res.game });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load player game.');
    }
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setError(null);
    setFeedback(null);
    try {
      const res = await adminApi.updateNotificationSettings(token, settings);
      setSettings(res.notificationSettings);
      setFeedback('Nightly email & inbox notification schedule saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save schedule.');
    }
  };

  const handleDispatchNow = async () => {
    setError(null);
    setFeedback(null);
    try {
      const res = await adminApi.dispatchRemindersNow(token);
      setFeedback(
        `Delivered nightly notification to ${res.deliveredCount} active account(s) (${
          res.smtpConfigured
            ? 'SMTP email + Inbox'
            : 'Account Inbox; configure SMTP env vars for external email'
        }).`
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dispatch failed.');
    }
  };

  const handleSendSurprise = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      const res = await adminApi.sendInboxMessage(token, {
        targetUserId: msgTarget,
        kind: msgKind,
        title: msgTitle,
        body: msgBody,
        surprisePrompt: msgPrompt,
        sendEmailCopy: msgEmailCopy,
      });
      setMsgTitle('');
      setMsgBody('');
      setMsgPrompt('');
      setFeedback(`Sent dispatch to ${res.deliveredCount} account inbox(es).`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message.');
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1915] p-8 text-center text-sm">
        Loading Administrator Console...
      </div>
    );
  }

  const navItems: Array<{
    id: AdminSection;
    label: string;
    subtitle: string;
    icon: typeof Users;
  }> = [
    {
      id: 'users',
      label: 'Clerk Accounts',
      subtitle: 'Pause, block, edit & delete',
      icon: Users,
    },
    {
      id: 'early_shift',
      label: 'Early Shift Access',
      subtitle: 'Open shifts ahead of schedule',
      icon: FastForward,
    },
    {
      id: 'stories',
      label: 'Night Story Editor',
      subtitle: 'Edit Nights 01–28 lines',
      icon: BookOpen,
    },
    {
      id: 'dispatches',
      label: 'Schedule & Dispatches',
      subtitle: 'Email timing & inbox surprises',
      icon: CalendarClock,
    },
  ];

  const sectionLabel =
    navItems.find((item) => item.id === activeSection)?.label ?? 'Clerk Accounts';

  return (
    <div className="space-y-6">
      {/* Admin Top Header & Breadcrumb */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D7CAB0] dark:border-[#342B22] pb-4">
        <div>
          <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
            Office Administration / <span className="font-semibold text-[#211B15] dark:text-[#F4ECD8]">{sectionLabel}</span>
          </p>
          <h2 className="mt-1 font-story text-2xl sm:text-3xl font-bold tracking-tight">
            Administration & Shift Oversight
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-file-code text-[#5C5144] dark:text-[#B5A892]">
          <span>{stats.total} accounts</span>
          <span aria-hidden="true">·</span>
          <span>{stats.active} active</span>
          <span aria-hidden="true">·</span>
          <span>SMTP {smtpConfigured ? 'configured' : 'inbox-ready'}</span>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-[#246A4D] dark:border-[#52B788] bg-[#ECF5F0] dark:bg-[#1A2A22] px-4 py-3 text-sm text-[#1E533C] dark:text-[#C5E4D3]"
        >
          {feedback}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#B54135] bg-[#FDF1EF] dark:bg-[#2D1815] px-4 py-3 text-sm text-[#8F2B21] dark:text-[#F2ACA5]"
        >
          {error}
        </div>
      )}

      {/* Workspace Split: Left Navigation Rail + Focused Section View */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 items-start">
        <aside aria-label="Admin sections" className="lg:sticky lg:top-20">
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5 rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1915] p-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`min-h-[44px] w-full flex items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    isActive
                      ? 'bg-[#246A4D] dark:bg-[#2E7D5B] text-[#FFFDF7]'
                      : 'text-[#211B15] dark:text-[#F4ECD8] hover:bg-[#F5EFE2] dark:hover:bg-[#27201A]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isActive ? 'text-[#FFFDF7]' : 'text-[#5C5144] dark:text-[#B5A892]'
                    }`}
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold leading-snug">
                      {item.label}
                    </span>
                    <span
                      className={`hidden sm:block text-[11px] leading-tight mt-0.5 ${
                        isActive
                          ? 'text-[#E1EFE7]'
                          : 'text-[#6E6254] dark:text-[#A39680]'
                      }`}
                    >
                      {item.subtitle}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Admin Workspace Panel */}
        <div className="min-w-0 space-y-6">
          {/* SECTION 1: CLERKS & ACCOUNTS */}
          {activeSection === 'users' && (
            <section className="space-y-5">
              {/* Compact KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#D7CAB0] dark:border-[#3B3128] rounded-xl bg-[#FFFDF7] dark:bg-[#1E1915] divide-y sm:divide-y-0 sm:divide-x divide-[#E6DAC2] dark:divide-[#342B22]">
                <div className="p-4">
                  <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">Total Clerks</p>
                  <p className="mt-1 font-file-code text-2xl font-bold text-[#211B15] dark:text-[#F4ECD8]">
                    {stats.total}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">Active Access</p>
                  <p className="mt-1 font-file-code text-2xl font-bold text-[#246A4D] dark:text-[#52B788]">
                    {stats.active}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">Paused / Blocked</p>
                  <p className="mt-1 font-file-code text-2xl font-bold text-[#B87C24] dark:text-[#E8B86D]">
                    {stats.restricted}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">Objects Filed</p>
                  <p className="mt-1 font-file-code text-2xl font-bold text-[#211B15] dark:text-[#F4ECD8]">
                    {stats.totalObjects}
                  </p>
                </div>
              </div>

              {/* Search & Status Filters */}
              <div className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1915] overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-[#E6DAC2] dark:divide-[#342B22] dark:border-[#342B22] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-story text-lg font-bold">
                      All Clerk Accounts & Game Progress
                    </h3>
                    <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
                      Inspect ledgers, grant early shifts, pause, block, edit, or delete user accounts.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#6E6254] dark:text-[#9E927E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search clerk or email..."
                        className="min-h-[38px] w-48 sm:w-56 rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] pl-8 pr-3 py-1.5 text-xs"
                      />
                    </div>

                    <div className="inline-flex items-center rounded-lg border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#14110E] p-0.5">
                      {(['all', 'active', 'paused', 'blocked'] as const).map((filterVal) => (
                        <button
                          key={filterVal}
                          type="button"
                          onClick={() => setStatusFilter(filterVal)}
                          className={`min-h-[32px] rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                            statusFilter === filterVal
                              ? 'bg-[#FFFDF7] dark:bg-[#2A221C] text-[#211B15] dark:text-[#F4ECD8]'
                              : 'text-[#5C5144] dark:text-[#A39680] hover:text-[#211B15] dark:hover:text-[#F4ECD8]'
                          }`}
                        >
                          {filterVal}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Directory Rows */}
                {filteredAccounts.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#5C5144] dark:text-[#B5A892]">
                    No accounts match the current search or status filter.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E6DAC2] dark:divide-[#342B22]">
                    {filteredAccounts.map((acc) => {
                      const canRestrictOrDelete =
                        !acc.isPrimaryAdmin && acc.id !== currentAdminId;
                      const confirmingDelete = confirmDeleteUserId === acc.id;
                      const earlyGrantLabel = acc.progress.adminOpenShiftNight
                        ? `Specific Night ${String(acc.progress.adminOpenShiftNight).padStart(2, '0')} open`
                        : acc.progress.adminGrantedUpToNight
                          ? `Early access through Night ${String(acc.progress.adminGrantedUpToNight).padStart(2, '0')}`
                          : null;

                      return (
                        <div
                          key={acc.id}
                          className="p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 hover:bg-[#FAF6EC]/70 dark:hover:bg-[#181410] transition-colors"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-story text-base font-bold text-[#211B15] dark:text-[#F4ECD8]">
                                {acc.fullName}
                              </span>
                              <span aria-hidden="true" className="text-[#C9B791] dark:text-[#4E4135]">
                                ·
                              </span>
                              <span className="text-xs font-file-code text-[#5C5144] dark:text-[#B5A892]">
                                {acc.role === 'admin' ? 'Administrator' : 'Clerk'}
                              </span>
                              <span aria-hidden="true" className="text-[#C9B791] dark:text-[#4E4135]">
                                ·
                              </span>
                              <StatusLabel status={acc.status} />
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C5144] dark:text-[#C7BBA4]">
                              <span className="font-file-code">ID: {acc.id}</span>
                              <button
                                type="button"
                                onClick={() => void handleCopyUserId(acc.id)}
                                className="inline-flex items-center gap-1 text-[11px] font-file-code text-[#246A4D] dark:text-[#52B788] hover:underline"
                              >
                                {copiedUserId === acc.id ? (
                                  <Check className="w-3 h-3" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                <span>{copiedUserId === acc.id ? 'Copied' : 'Copy ID'}</span>
                              </button>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{acc.email}</span>
                              <span aria-hidden="true">·</span>
                              <span>Nickname: {acc.clerkName}</span>
                              {acc.affiliation && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{acc.affiliation}</span>
                                </>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-file-code text-[#246A4D] dark:text-[#52B788]">
                              <span>Night {acc.progress.lastCompletedNight}/28</span>
                              <span aria-hidden="true">·</span>
                              <span>{acc.progress.entriesCount} objects</span>
                              <span aria-hidden="true">·</span>
                              <span>{acc.progress.missionsCount} missions</span>
                              <span aria-hidden="true">·</span>
                              <span>{acc.progress.unreadInboxCount} unread</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#5C5144] dark:text-[#B5A892]">
                                Password: Protected
                              </span>
                              {earlyGrantLabel && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#B87C24] dark:text-[#E8B86D]">
                                    {earlyGrantLabel}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Row Actions */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleInspectGame(acc.id)}
                              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-3 py-1.5 text-xs font-semibold hover:bg-[#EFE6D3] dark:hover:bg-[#28221C] whitespace-nowrap"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Inspect</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setEarlyShiftUserId(acc.id);
                                setActiveSection('early_shift');
                              }}
                              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#246A4D]/60 dark:border-[#52B788]/60 px-3 py-1.5 text-xs font-semibold text-[#246A4D] dark:text-[#52B788] hover:bg-[#ECF5F0] dark:hover:bg-[#192821] whitespace-nowrap"
                            >
                              <FastForward className="w-3.5 h-3.5" />
                              <span>Early Shift</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => startEdit(acc)}
                              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-3 py-1.5 text-xs font-semibold hover:bg-[#EFE6D3] dark:hover:bg-[#28221C] whitespace-nowrap"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            {canRestrictOrDelete && (
                              <>
                                {acc.status === 'paused' ? (
                                  <button
                                    type="button"
                                    onClick={() => void handleQuickStatusChange(acc, 'active')}
                                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#246A4D] dark:border-[#52B788] px-3 py-1.5 text-xs font-semibold text-[#246A4D] dark:text-[#52B788] hover:bg-[#ECF5F0] dark:hover:bg-[#192821] whitespace-nowrap"
                                  >
                                    <PlayCircle className="w-3.5 h-3.5" />
                                    <span>Resume</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => void handleQuickStatusChange(acc, 'paused')}
                                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#B87C24]/60 dark:border-[#E8B86D]/60 px-3 py-1.5 text-xs font-semibold text-[#8C5B14] dark:text-[#E8B86D] hover:bg-[#FBF3E4] dark:hover:bg-[#2C2316] whitespace-nowrap"
                                  >
                                    <PauseCircle className="w-3.5 h-3.5" />
                                    <span>Pause</span>
                                  </button>
                                )}

                                {acc.status === 'blocked' ? (
                                  <button
                                    type="button"
                                    onClick={() => void handleQuickStatusChange(acc, 'active')}
                                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#246A4D] dark:border-[#52B788] px-3 py-1.5 text-xs font-semibold text-[#246A4D] dark:text-[#52B788] hover:bg-[#ECF5F0] dark:hover:bg-[#192821] whitespace-nowrap"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Unblock</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => void handleQuickStatusChange(acc, 'blocked')}
                                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#B54135]/60 px-3 py-1.5 text-xs font-semibold text-[#A6382D] dark:text-[#F28B82] hover:bg-[#FDF1EF] dark:hover:bg-[#331B18] whitespace-nowrap"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                    <span>Block</span>
                                  </button>
                                )}

                                {confirmingDelete ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteUser(acc)}
                                      className="min-h-[38px] rounded-lg bg-[#A6382D] px-3 py-1.5 text-xs font-semibold text-[#FFFDF7] hover:bg-[#8E2E24] whitespace-nowrap"
                                    >
                                      Confirm Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteUserId(null)}
                                      className="min-h-[38px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteUserId(acc.id)}
                                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#B54135]/60 px-3 py-1.5 text-xs font-semibold text-[#A6382D] dark:text-[#E29A8E] hover:bg-[#FDF1EF] dark:hover:bg-[#331B18] whitespace-nowrap"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* SECTION 2: EARLY SHIFT ACCESS */}
          {activeSection === 'early_shift' && (
            <section className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1915] p-5 sm:p-6 space-y-6">
              <div className="border-b border-[#E6DAC2] dark:border-[#342B22] pb-4 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-story text-xl font-bold">
                    Early Shift Access & Schedule Override
                  </h3>
                  <p className="text-xs text-[#5C5144] dark:text-[#B5A892] mt-1">
                    Allow any clerk to open their next parcel today, unlock up through a chosen night, or jump directly to any specific shift (Nights 01–28).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="text-xs font-semibold">
                  Select Clerk Account
                  <select
                    aria-label="Select clerk account for early shift access"
                    value={earlyShiftUserId}
                    onChange={(e) => setEarlyShiftUserId(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.fullName} ({acc.email}) — Night {acc.progress.lastCompletedNight}/28
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-semibold">
                  Optional Note Shown on Desk & Inbox
                  <input
                    type="text"
                    value={earlyNote}
                    onChange={(e) => setEarlyNote(e.target.value)}
                    placeholder="e.g. Early access approved for studio review"
                    className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={earlyNotifyInbox}
                  onChange={(e) => setEarlyNotifyInbox(e.target.checked)}
                  className="w-4 h-4 accent-[#2E7D5B]"
                />
                <span>Also send an automatic notice to the clerk’s Account Inbox</span>
              </label>

              {selectedEarlyUser && (
                <div className="space-y-5 pt-2 border-t border-[#E6DAC2] dark:border-[#342B22]">
                  {/* Current User Early Shift State Summary */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5EFE2] dark:bg-[#14110E] border border-[#D7CAB0] dark:border-[#2C241D] p-4 text-xs">
                    <div className="space-y-1">
                      <p className="font-bold text-sm text-[#211B15] dark:text-[#F4ECD8]">
                        {selectedEarlyUser.fullName} ·{' '}
                        <span className="font-file-code text-[#246A4D] dark:text-[#52B788]">
                          Completed {selectedEarlyUser.progress.lastCompletedNight}/28
                        </span>
                      </p>
                      <p className="text-[#5C5144] dark:text-[#B5A892]">
                        {selectedEarlyUser.progress.adminOpenShiftNight
                          ? `Special shift active: Night ${String(selectedEarlyUser.progress.adminOpenShiftNight).padStart(2, '0')} is placed directly on their desk.`
                          : selectedEarlyUser.progress.adminGrantedUpToNight
                            ? `Sequential early unlock active through Night ${String(selectedEarlyUser.progress.adminGrantedUpToNight).padStart(2, '0')}.`
                            : 'Following standard one-parcel-per-calendar-day schedule.'}
                      </p>
                    </div>
                    <StatusLabel status={selectedEarlyUser.status} />
                  </div>

                  {/* Quick 1-click grants */}
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={earlySaving}
                      onClick={() => void handleEarlyShiftAction('grant_next')}
                      className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-4 py-2 text-xs font-semibold text-[#FFFDF7] hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
                    >
                      <FastForward className="w-3.5 h-3.5" />
                      <span>Grant Next Shift Now</span>
                    </button>

                    <button
                      type="button"
                      disabled={earlySaving}
                      onClick={() => void handleEarlyShiftAction('unlock_all')}
                      className="min-h-[42px] rounded-lg border border-[#246A4D] dark:border-[#52B788] px-4 py-2 text-xs font-semibold text-[#246A4D] dark:text-[#52B788] hover:bg-[#ECF5F0] dark:hover:bg-[#192821] disabled:opacity-50 whitespace-nowrap"
                    >
                      Unlock All 28 Shifts
                    </button>

                    <button
                      type="button"
                      disabled={earlySaving}
                      onClick={() => void handleEarlyShiftAction('reset')}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-2 text-xs font-semibold hover:bg-[#EFE6D3] dark:hover:bg-[#28221C] disabled:opacity-50 whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore Daily Schedule</span>
                    </button>
                  </div>

                  {/* Granular Unlock Up To / Specific Early Shift */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E6DAC2] dark:border-[#342B22]">
                    <div className="space-y-2.5">
                      <label className="block text-xs font-semibold">
                        Unlock Sequential Shifts Up To Night
                        <div className="mt-1.5 flex gap-2">
                          <select
                            aria-label="Unlock sequential shifts up to night"
                            value={earlyUpToNight}
                            onChange={(e) => setEarlyUpToNight(Number(e.target.value))}
                            className="flex-1 min-h-[42px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-xs font-semibold"
                          >
                            {NIGHTS.map((n) => (
                              <option key={n.nightNumber} value={n.nightNumber}>
                                Night {String(n.nightNumber).padStart(2, '0')} — {n.title}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={earlySaving}
                            onClick={() =>
                              void handleEarlyShiftAction('unlock_up_to', earlyUpToNight)
                            }
                            className="min-h-[42px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-4 py-2 text-xs font-semibold text-[#FFFDF7] whitespace-nowrap"
                          >
                            Unlock Up To
                          </button>
                        </div>
                      </label>
                    </div>

                    <div className="space-y-2.5">
                      <label className="block text-xs font-semibold">
                        Open Specific Early Shift Immediately
                        <div className="mt-1.5 flex gap-2">
                          <select
                            aria-label="Open specific early shift immediately"
                            value={earlySpecificNight}
                            onChange={(e) => setEarlySpecificNight(Number(e.target.value))}
                            className="flex-1 min-h-[42px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-xs font-semibold"
                          >
                            {NIGHTS.map((n) => (
                              <option key={n.nightNumber} value={n.nightNumber}>
                                Night {String(n.nightNumber).padStart(2, '0')} — {n.title}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={earlySaving}
                            onClick={() =>
                              void handleEarlyShiftAction('open_specific', earlySpecificNight)
                            }
                            className="min-h-[42px] rounded-lg bg-[#B87C24] px-4 py-2 text-xs font-semibold text-[#FFFDF7] whitespace-nowrap"
                          >
                            Open Shift
                          </button>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* SECTION 3: NIGHT STORY & LINE EDITOR */}
          {activeSection === 'stories' && (
            <section className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1915] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DAC2] dark:border-[#342B22] pb-4">
                <div>
                  <h3 className="font-story text-xl font-bold">
                    Night Story & Line Editor (Nights 1–28)
                  </h3>
                  <p className="text-xs text-[#5C5144] dark:text-[#B5A892] mt-1">
                    Edit and save lines for any night (including Night 28) across all sessions.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center rounded-lg border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#14110E] p-0.5">
                    {([0, 1, 2, 3, 4] as const).map((wk) => (
                      <button
                        key={wk}
                        type="button"
                        onClick={() => setWeekFilter(wk)}
                        className={`min-h-[32px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                          weekFilter === wk
                            ? 'bg-[#FFFDF7] dark:bg-[#2A221C] text-[#211B15] dark:text-[#F4ECD8]'
                            : 'text-[#5C5144] dark:text-[#A39680]'
                        }`}
                      >
                        {wk === 0 ? 'All' : `W${wk}`}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Select night to edit"
                    value={selectedEditNight}
                    onChange={(e) => handleSelectEditNight(Number(e.target.value))}
                    className="min-h-[40px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-1.5 text-xs font-semibold"
                  >
                    {filteredNights.map((n) => (
                      <option key={n.nightNumber} value={n.nightNumber}>
                        Night {String(n.nightNumber).padStart(2, '0')} — {n.title}
                        {nightOverrides[n.nightNumber] ? ' (Edited)' : ''}
                      </option>
                    ))}
                  </select>

                  {onOpenNightInDesk && (
                    <button
                      type="button"
                      onClick={() => onOpenNightInDesk(selectedEditNight)}
                      className="min-h-[40px] rounded-lg border border-[#246A4D] dark:border-[#52B788] px-3.5 py-1.5 text-xs font-semibold text-[#246A4D] dark:text-[#52B788] hover:bg-[#ECF5F0] dark:hover:bg-[#192821] whitespace-nowrap"
                    >
                      Open Night {selectedEditNight} in Desk
                    </button>
                  )}
                </div>
              </div>

              <form onSubmit={handleSaveNightScript} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="text-xs font-semibold">
                    Night Title
                    <input
                      type="text"
                      value={nightTitle}
                      onChange={(e) => setNightTitle(e.target.value)}
                      className="mt-1 w-full min-h-[42px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="text-xs font-semibold">
                    Parcel Label
                    <input
                      type="text"
                      value={nightParcelLabel}
                      onChange={(e) => setNightParcelLabel(e.target.value)}
                      className="mt-1 w-full min-h-[42px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                <label className="block text-xs font-semibold">
                  Opening Line (Mr. Crumb / Arrival)
                  <textarea
                    rows={2}
                    value={nightOpeningLine}
                    onChange={(e) => setNightOpeningLine(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] p-3 text-sm"
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Parcel Question / Prompt
                  <input
                    type="text"
                    value={nightQuestion}
                    onChange={(e) => setNightQuestion(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Closing Line (Receipt / Sign-off)
                  <textarea
                    rows={2}
                    value={nightClosingLine}
                    onChange={(e) => setNightClosingLine(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] p-3 text-sm"
                  />
                </label>

                {(selectedEditNight === 7 ||
                  selectedEditNight === 14 ||
                  selectedEditNight === 21 ||
                  selectedEditNight === 28) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E6DAC2] dark:border-[#342B22]">
                    <label className="text-xs font-semibold">
                      Inspector Pidge Review Line
                      <input
                        type="text"
                        value={nightPidgeClosing}
                        onChange={(e) => setNightPidgeClosing(e.target.value)}
                        className="mt-1 w-full min-h-[42px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="text-xs font-semibold">
                      Inspection Stamp Label
                      <input
                        type="text"
                        value={nightStampText}
                        onChange={(e) => setNightStampText(e.target.value)}
                        className="mt-1 w-full min-h-[42px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                      />
                    </label>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => void handleResetNightScript()}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-2 text-xs font-semibold hover:bg-[#EFE6D3] dark:hover:bg-[#28221C]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Night {selectedEditNight} Default</span>
                  </button>
                  <button
                    type="submit"
                    className="min-h-[42px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2 text-xs font-semibold text-[#FFFDF7]"
                  >
                    Save Night {selectedEditNight} Changes
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* SECTION 4: SCHEDULE & DISPATCHES */}
          {activeSection === 'dispatches' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                {/* Nightly Schedule */}
                {settings && (
                  <form
                    onSubmit={handleSaveSchedule}
                    className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1915] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center gap-2 border-b border-[#E6DAC2] dark:border-[#342B22] pb-3">
                      <Mail className="w-4 h-4 text-[#B87C24] dark:text-[#D99B43]" />
                      <h3 className="font-story text-lg font-bold">
                        Nightly Notification Schedule
                      </h3>
                    </div>

                    <label className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.enabled}
                        onChange={(e) =>
                          setSettings({ ...settings, enabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#2E7D5B]"
                      />
                      <span>Automatically send nightly play notification at scheduled time</span>
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="text-xs font-semibold">
                        Hour (0–23)
                        <input
                          type="number"
                          min={0}
                          max={23}
                          value={settings.sendHour}
                          onChange={(e) =>
                            setSettings({ ...settings, sendHour: Number(e.target.value) })
                          }
                          className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm font-file-code"
                        />
                      </label>
                      <label className="text-xs font-semibold">
                        Minute (0–59)
                        <input
                          type="number"
                          min={0}
                          max={59}
                          value={settings.sendMinute}
                          onChange={(e) =>
                            setSettings({ ...settings, sendMinute: Number(e.target.value) })
                          }
                          className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm font-file-code"
                        />
                      </label>
                    </div>

                    <label className="block text-xs font-semibold">
                      Email & Inbox Subject
                      <input
                        type="text"
                        value={settings.subjectTemplate}
                        onChange={(e) =>
                          setSettings({ ...settings, subjectTemplate: e.target.value })
                        }
                        className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold">
                      Message Body (supports {'{{name}}'})
                      <textarea
                        rows={3}
                        value={settings.messageTemplate}
                        onChange={(e) =>
                          setSettings({ ...settings, messageTemplate: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] p-3 text-sm"
                      />
                    </label>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        className="min-h-[42px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-4 py-2 text-xs font-semibold text-[#FFFDF7]"
                      >
                        Save Schedule
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDispatchNow()}
                        className="min-h-[42px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-2 text-xs font-semibold hover:bg-[#EFE6D3] dark:hover:bg-[#28221C]"
                      >
                        Send Nightly Reminder Now
                      </button>
                    </div>
                  </form>
                )}

                {/* Surprise & Announcement Composer */}
                <form
                  onSubmit={handleSendSurprise}
                  className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1915] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-center gap-2 border-b border-[#E6DAC2] dark:border-[#342B22] pb-3">
                    <Send className="w-4 h-4 text-[#246A4D] dark:text-[#52B788]" />
                    <h3 className="font-story text-lg font-bold">
                      Send Surprise or Office Notice to Inbox
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="text-xs font-semibold">
                      Recipient Account
                      <select
                        value={msgTarget}
                        onChange={(e) => setMsgTarget(e.target.value)}
                        className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                      >
                        <option value="all">All Active Accounts</option>
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.fullName} ({a.email})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="text-xs font-semibold">
                      Dispatch Category
                      <select
                        value={msgKind}
                        onChange={(e) =>
                          setMsgKind(
                            e.target.value as 'surprise' | 'announcement' | 'nightly_reminder'
                          )
                        }
                        className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                      >
                        <option value="surprise">Surprise Parcel Note</option>
                        <option value="announcement">Official Announcement</option>
                        <option value="nightly_reminder">Nightly Play Reminder</option>
                      </select>
                    </label>
                  </div>

                  <label className="block text-xs font-semibold">
                    Title *
                    <input
                      type="text"
                      required
                      value={msgTitle}
                      onChange={(e) => setMsgTitle(e.target.value)}
                      placeholder="e.g. A Midnight Tea Surprise"
                      className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                    />
                  </label>

                  <label className="block text-xs font-semibold">
                    Message *
                    <textarea
                      rows={3}
                      required
                      value={msgBody}
                      onChange={(e) => setMsgBody(e.target.value)}
                      placeholder="Write a warm note, update, or special surprise..."
                      className="mt-1 w-full rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] p-3 text-sm"
                    />
                  </label>

                  <label className="block text-xs font-semibold">
                    Optional Reflection Prompt Inside Surprise
                    <input
                      type="text"
                      value={msgPrompt}
                      onChange={(e) => setMsgPrompt(e.target.value)}
                      placeholder="e.g. What quiet habit made today softer?"
                      className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                    />
                  </label>

                  <label className="flex items-center gap-2.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={msgEmailCopy}
                      onChange={(e) => setMsgEmailCopy(e.target.checked)}
                      className="w-4 h-4 accent-[#2E7D5B]"
                    />
                    <span>Also send an email copy (uses SMTP when configured)</span>
                  </label>

                  <button
                    type="submit"
                    className="min-h-[42px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2 text-xs font-semibold text-[#FFFDF7]"
                  >
                    Send to Account Inbox
                  </button>
                </form>
              </div>

              {/* Dispatch Log */}
              <section className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1915] overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-[#E6DAC2] dark:border-[#342B22]">
                  <h3 className="font-story text-lg font-bold">
                    Recent Notification Dispatch Log
                  </h3>
                </div>
                {emailLogs.length === 0 ? (
                  <div className="p-6 text-sm text-[#5C5144] dark:text-[#B5A892]">
                    No dispatches have been sent yet.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E6DAC2] dark:divide-[#342B22] max-h-64 overflow-y-auto">
                    {emailLogs.slice(0, 20).map((log) => (
                      <div
                        key={log.id}
                        className="px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold">{log.toEmail}</span> · {log.subject}
                        </div>
                        <span className="font-file-code text-[#5C5144] dark:text-[#B5A892]">
                          {log.deliveryMode} · {log.status} ·{' '}
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>

      {/* Edit Account & Password Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleSaveUser}
            className="w-full max-w-lg rounded-2xl border border-[#D7CAB0] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1B1713] p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E6DAC2] dark:border-[#342B22] pb-3">
              <div>
                <p className="text-xs font-file-code text-[#246A4D] dark:text-[#52B788]">
                  ACCOUNT DETAILS & CREDENTIALS
                </p>
                <h3 className="font-story text-xl font-bold">
                  {editingUser.fullName}
                </h3>
              </div>
              <StatusLabel status={editingUser.status} />
            </div>

            {/* Unique Account ID Readout */}
            <div className="rounded-xl border border-[#E6DAC2] dark:border-[#342B22] bg-[#F5EFE2] dark:bg-[#14110E] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-[#5C5144] dark:text-[#B5A892] block text-[11px]">
                  Unique Account ID
                </span>
                <span className="font-file-code font-semibold text-[#211B15] dark:text-[#F4ECD8]">
                  {editingUser.id}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyUserId(editingUser.id)}
                className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-2.5 py-1 text-xs font-semibold"
              >
                {copiedUserId === editingUser.id ? (
                  <Check className="w-3.5 h-3.5 text-[#246A4D] dark:text-[#52B788]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedUserId === editingUser.id ? 'Copied' : 'Copy ID'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-semibold">
                First Name
                <input
                  type="text"
                  required
                  value={editFirstName}
                  onChange={(e) => setEditFirstName(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-semibold">
                Last Name
                <input
                  type="text"
                  required
                  value={editLastName}
                  onChange={(e) => setEditLastName(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-semibold">
                Email Address
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-semibold">
                Nickname (Desk Badge)
                <input
                  type="text"
                  required
                  value={editClerkName}
                  onChange={(e) => setEditClerkName(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-semibold">
                Affiliation
                <input
                  type="text"
                  value={editAffiliation}
                  onChange={(e) => setEditAffiliation(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-semibold">
                Reminder Time
                <input
                  type="time"
                  value={editReminderTime}
                  onChange={(e) => setEditReminderTime(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold">
              Personal Note
              <input
                type="text"
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
              />
            </label>

            {!editingUser.isPrimaryAdmin && editingUser.id !== currentAdminId && (
              <label className="block text-xs font-semibold">
                Account Status
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as AccountStatus)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#14110E] px-3 py-2 text-sm"
                >
                  <option value="active">Active (Full Access)</option>
                  <option value="paused">Paused (Temporarily On Hold)</option>
                  <option value="blocked">Blocked (Access Revoked)</option>
                </select>
              </label>
            )}

            {/* Password Management Section */}
            <div className="rounded-xl border border-[#D7CAB0] dark:border-[#342B22] bg-[#FAF6EC] dark:bg-[#14110E] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#211B15] dark:text-[#F4ECD8]">
                  <KeyRound className="w-3.5 h-3.5 text-[#246A4D] dark:text-[#52B788]" />
                  <span>Password Credential</span>
                </div>
                <span className="font-file-code text-[11px] text-[#5C5144] dark:text-[#B5A892]">
                  Encrypted (scrypt) · Updated{' '}
                  {editingUser.passwordUpdatedAt
                    ? new Date(editingUser.passwordUpdatedAt).toLocaleDateString()
                    : 'at signup'}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Set / Change Password</span>
                  <button
                    type="button"
                    onClick={generateTempPassword}
                    className="text-xs font-semibold text-[#246A4D] dark:text-[#52B788] hover:underline"
                  >
                    Generate Password
                  </button>
                </div>
                <div className="relative">
                  <input
                    aria-label="Set or change password"
                    type={showEditPassword ? 'text' : 'password'}
                    minLength={8}
                    value={editNewPassword}
                    onChange={(e) => setEditNewPassword(e.target.value)}
                    placeholder="Leave blank to keep existing password (8+ chars)"
                    className="w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1B1713] pl-3 pr-11 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPassword((v) => !v)}
                    aria-label={showEditPassword ? 'Hide new password' : 'Show new password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md text-[#6E6254] dark:text-[#B5A892]"
                  >
                    {showEditPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="min-h-[42px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2 text-xs font-semibold text-[#FFFDF7]"
              >
                Save Account & Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Player Full Account & Game Modal */}
      {inspectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[#D7CAB0] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1B1713] p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[#E6DAC2] dark:border-[#342B22] pb-3">
              <div>
                <p className="text-xs font-file-code text-[#246A4D] dark:text-[#52B788]">
                  FULL ACCOUNT & LEDGER INSPECTION
                </p>
                <h3 className="font-story text-xl font-bold">
                  {inspectedUser.user.fullName}
                </h3>
                <p className="text-xs font-file-code text-[#5C5144] dark:text-[#B5A892] mt-0.5">
                  ID: {inspectedUser.user.id} · {inspectedUser.user.email}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const row = accounts.find((a) => a.id === inspectedUser.user.id);
                    setInspectedUser(null);
                    if (row) startEdit(row);
                  }}
                  className="min-h-[40px] rounded-lg border border-[#246A4D] dark:border-[#52B788] px-3 py-1 text-xs font-semibold text-[#246A4D] dark:text-[#52B788]"
                >
                  Edit / Change Password
                </button>
                <button
                  type="button"
                  onClick={() => setInspectedUser(null)}
                  className="min-h-[40px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-3 py-1 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Structured Account Info Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#E6DAC2] dark:border-[#342B22] bg-[#FAF6EC] dark:bg-[#14110E] p-4 text-xs">
              <div>
                <span className="text-[#5C5144] dark:text-[#B5A892]">First / Last Name: </span>
                <span className="font-semibold">
                  {inspectedUser.user.firstName} {inspectedUser.user.lastName}
                </span>
              </div>
              <div>
                <span className="text-[#5C5144] dark:text-[#B5A892]">Nickname: </span>
                <span className="font-semibold">{inspectedUser.user.clerkName}</span>
              </div>
              <div>
                <span className="text-[#5C5144] dark:text-[#B5A892]">Email: </span>
                <span className="font-semibold">{inspectedUser.user.email}</span>
              </div>
              <div>
                <span className="text-[#5C5144] dark:text-[#B5A892]">Reminder Time: </span>
                <span className="font-file-code font-semibold">
                  {inspectedUser.user.preferredReminderTime}
                </span>
              </div>
              <div>
                <span className="text-[#5C5144] dark:text-[#B5A892]">Password Status: </span>
                <span className="font-file-code font-semibold text-[#246A4D] dark:text-[#52B788]">
                  Protected (scrypt)
                </span>
              </div>
              <div>
                <span className="text-[#5C5144] dark:text-[#B5A892]">Created: </span>
                <span className="font-file-code">
                  {new Date(inspectedUser.user.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            {inspectedUser.user.status !== 'active' && (
              <div className="flex items-center gap-2 rounded-lg border border-[#B87C24]/50 bg-[#FBF3E4] dark:bg-[#2C2316] px-3.5 py-2 text-xs text-[#8C5B14] dark:text-[#E8B86D]">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Account status is currently <strong>{inspectedUser.user.status}</strong>.
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 border border-[#E6DAC2] dark:border-[#342B22] rounded-xl divide-x divide-[#E6DAC2] dark:divide-[#342B22] text-center text-xs bg-[#F5EFE2] dark:bg-[#14110E]">
              <div className="p-3">
                <p className="font-file-code text-lg font-bold">
                  {inspectedUser.game.meta.lastCompletedNight}/28
                </p>
                <p className="text-[#5C5144] dark:text-[#B5A892]">Nights Completed</p>
              </div>
              <div className="p-3">
                <p className="font-file-code text-lg font-bold">
                  {inspectedUser.game.entries.length}
                </p>
                <p className="text-[#5C5144] dark:text-[#B5A892]">Shelf Objects</p>
              </div>
              <div className="p-3">
                <p className="font-file-code text-lg font-bold">
                  {inspectedUser.game.missions.length}
                </p>
                <p className="text-[#5C5144] dark:text-[#B5A892]">Missions</p>
              </div>
            </div>

            <div className="divide-y divide-[#E6DAC2] dark:divide-[#342B22] border border-[#E6DAC2] dark:border-[#342B22] rounded-xl bg-[#FBF7EE] dark:bg-[#15120F]">
              {inspectedUser.game.entries.length === 0 ? (
                <p className="p-4 text-sm text-[#5C5144] dark:text-[#B5A892]">
                  This account has not filed any parcels yet.
                </p>
              ) : (
                inspectedUser.game.entries.map((entry) => (
                  <div key={entry.nightNumber} className="p-3.5 space-y-1 text-sm">
                    <p className="text-xs font-file-code text-[#5C5144] dark:text-[#B5A892]">
                      NIGHT {String(entry.nightNumber).padStart(2, '0')} · {entry.objectName} ·{' '}
                      {entry.decision ? DECISION_LABELS[entry.decision].title : 'Filed'}
                    </p>
                    <p>
                      {entry.skippedQuestion
                        ? 'Question skipped.'
                        : entry.answerText || 'Filed quietly.'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
