import {
  Archive,
  CheckSquare,
  FileText,
  Inbox,
  LampDesk,
  Moon,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { MrCrumbSvg } from './assets/svg/MrCrumbSvg';
import { OfficeBuildingSvg, OfficeHeaderLamp } from './assets/svg/OfficeBackdrop';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPortal } from './components/AuthPortal';
import { ComplaintsCounter } from './components/ComplaintsCounter';
import { DevModeDrawer } from './components/DevModeDrawer';
import { HearingScene } from './components/HearingScene';
import { InboxDrawer } from './components/InboxDrawer';
import { InspectionScene } from './components/InspectionScene';
import { LittleThingsModal } from './components/LittleThingsModal';
import { MissionCheckInBanner, MissionsLedgerView } from './components/MissionFollowUp';
import { MonthlyReport } from './components/MonthlyReport';
import { NightlyFlow } from './components/NightlyFlow';
import { OpeningIntro } from './components/OpeningIntro';
import { Post28OpenOffice } from './components/Post28OpenOffice';
import { RulesAndPrivacyModal } from './components/RulesAndPrivacyModal';
import { SettingsAndPrivacyModal } from './components/SettingsAndPrivacyModal';
import { ShelfView } from './components/ShelfView';
import { VisitorScene } from './components/VisitorScene';
import { COMPLAINT_SCRIPTS } from './data/complaints';
import { ETHICS_AND_PRIVACY } from './data/ethics';
import { NIGHTS_BY_NUMBER, applyNightOverrides } from './data/nights';
import type { NightScriptOverride } from './data/types';
import { VISITOR_SCRIPTS } from './data/visitors';
import { useGameState } from './hooks/useGameState';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useTheme } from './hooks/useTheme';
import type {
  InboxMessage,
  PublicUserProfile,
  SanitizedLittleThingsState,
} from './utils/apiClient';
import { authApi, inboxApi, littleThingsApi, nightsApi } from './utils/apiClient';

type ActiveTab = 'desk' | 'shelf' | 'missions' | 'report' | 'admin';

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '/admin' || window.location.hash === '#/admin';
}

export default function App() {
  const { theme, toggleTheme } = useTheme();

  // Session bearer token kept strictly in React memory state
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<PublicUserProfile | null>(null);
  const [adminRouteRequested, setAdminRouteRequested] = useState<boolean>(() => isAdminPath());
  const [nightOverrides, setNightOverrides] = useState<Record<number, NightScriptOverride>>({});

  const [inboxMessages, setInboxMessages] = useState<InboxMessage[]>([]);
  const [inboxOpen, setInboxOpen] = useState(false);

  const {
    loading,
    error,
    meta,
    entries,
    missions,
    complaints,
    unlockState,
    dueMissions,
    activeDevNight,
    setActiveDevNight,
    updateMeta,
    completeIntro,
    completeNight,
    revisitEntry,
    toggleHideEntry,
    attachMediaToEntry,
    removeMediaFromEntry,
    recordComplaint,
    recordInspection,
    respondToMission,
    recordBonusShift,
    wipeEverything,
  } = useGameState(token, currentUser);

  const { reducedMotion } = useReducedMotion(meta?.reducedMotionOverride ?? null);

  const [tab, setTabState] = useState<ActiveTab>(() => (isAdminPath() ? 'admin' : 'desk'));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesPopupOpen, setRulesPopupOpen] = useState(false);
  const [devDrawerOpen, setDevDrawerOpen] = useState(false);
  const [littleThingsState, setLittleThingsState] =
    useState<SanitizedLittleThingsState | null>(null);
  const [littleThingsOpen, setLittleThingsOpen] = useState(false);
  const [littleThingsInitialTab, setLittleThingsInitialTab] = useState<'drawer' | 'collection'>(
    'drawer'
  );
  const [secretTapCount, setSecretTapCount] = useState(0);
  const [pendingNight17Complaint, setPendingNight17Complaint] = useState(false);

  const setTab = useCallback((nextTab: ActiveTab) => {
    setTabState(nextTab);
    const wantedAdmin = nextTab === 'admin';
    setAdminRouteRequested(wantedAdmin);
    if (typeof window !== 'undefined') {
      const targetPath = wantedAdmin ? '/admin' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
  }, []);

  useEffect(() => {
    void nightsApi
      .getOverrides()
      .then((res) => setNightOverrides(res.nightOverrides ?? {}))
      .catch(() => {
        // Fallback smoothly to bundled base scripts
      });
  }, [token]);

  useEffect(() => {
    const onPopState = () => {
      const onAdmin = isAdminPath();
      setAdminRouteRequested(onAdmin);
      setTabState(onAdmin ? 'admin' : 'desk');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const fetchInbox = useCallback(async () => {
    if (!token) return;
    try {
      const data = await inboxApi.list(token);
      setInboxMessages(data.messages);
    } catch {
      // Ignore transient refresh failure cleanly
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      setInboxMessages([]);
      return;
    }
    void fetchInbox();
    const timer = window.setInterval(() => {
      void fetchInbox();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [token, fetchInbox]);

  useEffect(() => {
    if (inboxOpen && token) {
      void fetchInbox();
    }
  }, [inboxOpen, token, fetchInbox]);

  useEffect(() => {
    if (!token) {
      setLittleThingsState(null);
      return;
    }
    void littleThingsApi
      .getState(token)
      .then((res) => setLittleThingsState(res))
      .catch(() => {
        // Defer cleanly until user opens The Little Things
      });
  }, [token]);

  // Keyboard shortcut Shift+D for hidden developer mode (only when authenticated)
  useEffect(() => {
    if (!token || !currentUser) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.shiftKey && ev.key.toLowerCase() === 'd') {
        const tag = (ev.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        void updateMeta((prev) => ({ ...prev, devModeUnlocked: true }));
        setDevDrawerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [token, currentUser, updateMeta]);

  const handleAuthenticated = (nextToken: string, user: PublicUserProfile) => {
    setToken(nextToken);
    setCurrentUser(user);
    setPendingNight17Complaint(false);
    setRulesPopupOpen(true);
    if (user.role === 'admin' && isAdminPath()) {
      setTab('admin');
    } else {
      setTab('desk');
    }
  };

  const handleSignOut = () => {
    setToken(null);
    setCurrentUser(null);
    setInboxMessages([]);
    setInboxOpen(false);
    setSettingsOpen(false);
    setRulesPopupOpen(false);
    setLittleThingsOpen(false);
    setLittleThingsState(null);
    setDevDrawerOpen(false);
    setTab('desk');
  };

  const openLittleThings = (initialModalTab: 'drawer' | 'collection' = 'drawer') => {
    setLittleThingsInitialTab(initialModalTab);
    setLittleThingsOpen(true);
  };

  const handleUpdateProfile = async (payload: {
    firstName: string;
    lastName: string;
    clerkName: string;
    affiliation: string;
    bio: string;
    preferredReminderTime: string;
    emailNotificationsEnabled: boolean;
  }) => {
    if (!token) return;
    const res = await authApi.updateProfile(token, payload);
    setCurrentUser(res.user);
    if (res.user.clerkName) {
      await updateMeta((prev) => ({ ...prev, clerkName: res.user.clerkName }));
    }
  };

  const handleMarkInboxRead = async (id: string) => {
    if (!token) return;
    await inboxApi.markRead(token, id);
    setInboxMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, read: true } : m))
    );
  };

  const handleMarkAllInboxRead = async () => {
    if (!token) return;
    await inboxApi.markAllRead(token);
    setInboxMessages((prev) => prev.map((m) => ({ ...m, read: true })));
  };

  const handleDeleteInboxMessage = async (id: string) => {
    if (!token) return;
    await inboxApi.remove(token, id);
    setInboxMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const handleClockTap = () => {
    const next = secretTapCount + 1;
    if (next >= 5) {
      setSecretTapCount(0);
      void updateMeta((prev) => ({ ...prev, devModeUnlocked: true }));
      setDevDrawerOpen(true);
    } else {
      setSecretTapCount(next);
    }
  };

  if (!token || !currentUser) {
    return (
      <AuthPortal
        theme={theme}
        onToggleTheme={toggleTheme}
        onAuthenticated={handleAuthenticated}
        blockedNotice={
          adminRouteRequested
            ? 'Direct access to /admin is blocked. Please sign in with an administrator account to continue.'
            : null
        }
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5EFE2] dark:bg-[#141210] text-[#211B15] dark:text-[#F4ECD8] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <OfficeHeaderLamp className="w-24 h-14 mx-auto" />
          <p className="font-story text-lg">Preparing your personal office desk...</p>
        </div>
      </div>
    );
  }

  if (error || !meta || !unlockState) {
    return (
      <div className="min-h-screen bg-[#F5EFE2] dark:bg-[#141210] text-[#211B15] dark:text-[#F4ECD8] flex items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-[#D7CAB0] dark:border-[#5A3A35] bg-[#FFFDF7] dark:bg-[#1D1614] p-6 space-y-4">
          <h1 className="font-story text-xl font-bold">Could Not Open Office Ledger</h1>
          <p className="text-sm text-[#5C5144] dark:text-[#D8CCB8]">
            {error ?? 'Your account ledger could not be initialized.'}
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-4 py-2 text-sm font-semibold text-[#F4ECD8]"
          >
            Return to Sign In
          </button>
        </div>
      </div>
    );
  }

  const resolvedNightsByNumber = applyNightOverrides(NIGHTS_BY_NUMBER, nightOverrides);
  const targetNightNumber =
    activeDevNight ?? meta.adminOpenShiftNight ?? unlockState.nextNightNumber;
  const currentNight = resolvedNightsByNumber[targetNightNumber] ?? resolvedNightsByNumber[1];
  const reportAvailable = meta.lastCompletedNight >= 28 || meta.devModeUnlocked;
  const unreadCount = inboxMessages.filter((m) => !m.read).length;

  const renderNightScene = () => {
    if (pendingNight17Complaint && COMPLAINT_SCRIPTS[17]) {
      return (
        <ComplaintsCounter
          script={COMPLAINT_SCRIPTS[17]}
          nightNumber={17}
          onResolved={async (record) => {
            await recordComplaint(record);
            setPendingNight17Complaint(false);
          }}
        />
      );
    }

    if (currentNight.kind === 'inspection') {
      return (
        <InspectionScene
          key={`inspect-${currentNight.nightNumber}`}
          night={currentNight}
          override={nightOverrides[currentNight.nightNumber]}
          entries={entries}
          complaints={complaints}
          onToggleHide={toggleHideEntry}
          onRevisit={revisitEntry}
          onRecordComplaint={recordComplaint}
          onRecordInspection={recordInspection}
          onComplete={async (entry) => {
            await completeNight(entry);
          }}
          onOpenReport={() => setTab('report')}
        />
      );
    }

    if (currentNight.kind === 'visitor') {
      const visitor = VISITOR_SCRIPTS[currentNight.nightNumber as 16 | 18];
      return (
        <VisitorScene
          key={`visitor-${currentNight.nightNumber}`}
          night={currentNight}
          visitor={visitor}
          onComplete={async (entry) => {
            await completeNight(entry);
          }}
        />
      );
    }

    if (currentNight.kind === 'hearing') {
      return (
        <HearingScene
          key="hearing-26"
          night={currentNight}
          entries={entries}
          onRecordComplaint={recordComplaint}
          onComplete={async (entry) => {
            await completeNight(entry);
          }}
        />
      );
    }

    return (
      <NightlyFlow
        key={`night-${currentNight.nightNumber}`}
        userId={currentUser.id}
        night={currentNight}
        clerkName={meta.clerkName}
        effectiveToday={unlockState.effectiveToday}
        existingEntries={entries}
        onSaveMedia={attachMediaToEntry}
        onComplete={async (entry, mission, compassWords) => {
          await completeNight(entry, mission, compassWords);
          if (entry.nightNumber === 17 && !complaints.some((c) => c.nightNumber === 17)) {
            setPendingNight17Complaint(true);
          }
        }}
      />
    );
  };

  return (
    <div className="min-h-screen bg-[#F5EFE2] dark:bg-[#141210] text-[#211B15] dark:text-[#F4ECD8] flex flex-col pb-24 md:pb-24 transition-colors">
      {/* Top Bar: Locked 3-zone geometry so navigation never shifts across tabs */}
      <header className="no-print sticky top-0 z-30 border-b border-[#D7CAB0] dark:border-[#2E261E] bg-[#FFFDF7]/95 dark:bg-[#141210]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl flex lg:grid lg:grid-cols-[auto_1fr_auto] items-center justify-between gap-4 lg:gap-6 px-4 sm:px-6 h-16">
          <button
            type="button"
            onClick={() => setTab('desk')}
            className="font-story text-sm sm:text-base lg:text-lg font-bold tracking-tight text-[#211B15] dark:text-[#F4ECD8] whitespace-nowrap shrink-0 hover:text-[#246A4D] dark:hover:text-[#52B788] transition-colors"
          >
            The Lost Property Office of Me
          </button>

          <nav
            aria-label="Primary office navigation"
            className="hidden md:flex items-center justify-center gap-3.5 lg:gap-6 h-16"
          >
            <button
              type="button"
              onClick={() => setTab('desk')}
              className={`h-full inline-flex items-center border-b-2 px-1 font-story uppercase tracking-[0.12em] text-xs font-bold whitespace-nowrap shrink-0 tabular-nums transition-colors duration-150 ${
                tab === 'desk'
                  ? 'text-[#246A4D] dark:text-[#52B788] border-[#246A4D] dark:border-[#52B788]'
                  : 'border-transparent text-[#5C5144] dark:text-[#C7BBA4] hover:text-[#211B15] dark:hover:text-[#F4ECD8]'
              }`}
            >
              NIGHT DESK
            </button>
            <button
              type="button"
              onClick={() => setTab('shelf')}
              className={`h-full inline-flex items-center border-b-2 px-1 font-story uppercase tracking-[0.12em] text-xs font-bold whitespace-nowrap shrink-0 tabular-nums transition-colors duration-150 ${
                tab === 'shelf'
                  ? 'text-[#246A4D] dark:text-[#52B788] border-[#246A4D] dark:border-[#52B788]'
                  : 'border-transparent text-[#5C5144] dark:text-[#C7BBA4] hover:text-[#211B15] dark:hover:text-[#F4ECD8]'
              }`}
            >
              SHELF ({entries.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('missions')}
              className={`h-full inline-flex items-center border-b-2 px-1 font-story uppercase tracking-[0.12em] text-xs font-bold whitespace-nowrap shrink-0 tabular-nums transition-colors duration-150 ${
                tab === 'missions'
                  ? 'text-[#246A4D] dark:text-[#52B788] border-[#246A4D] dark:border-[#52B788]'
                  : 'border-transparent text-[#5C5144] dark:text-[#C7BBA4] hover:text-[#211B15] dark:hover:text-[#F4ECD8]'
              }`}
            >
              MISSIONS ({missions.length})
            </button>
            {reportAvailable && (
              <button
                type="button"
                onClick={() => setTab('report')}
                className={`h-full inline-flex items-center border-b-2 px-1 font-story uppercase tracking-[0.12em] text-xs font-bold whitespace-nowrap shrink-0 tabular-nums transition-colors duration-150 ${
                  tab === 'report'
                    ? 'text-[#246A4D] dark:text-[#52B788] border-[#246A4D] dark:border-[#52B788]'
                    : 'border-transparent text-[#5C5144] dark:text-[#C7BBA4] hover:text-[#211B15] dark:hover:text-[#F4ECD8]'
                }`}
              >
                REPORT
              </button>
            )}
            {currentUser.role === 'admin' && (
              <button
                type="button"
                onClick={() => setTab('admin')}
                className={`h-full inline-flex items-center border-b-2 px-1 font-story uppercase tracking-[0.12em] text-xs font-bold whitespace-nowrap shrink-0 tabular-nums transition-colors duration-150 ${
                  tab === 'admin'
                    ? 'text-[#B87C24] dark:text-[#E8B86D] border-[#B87C24] dark:border-[#E8B86D]'
                    : 'border-transparent text-[#8C5B14] dark:text-[#D99B43] hover:text-[#211B15] dark:hover:text-[#F4ECD8]'
                }`}
              >
                ADMIN
              </button>
            )}
          </nav>

          {/* Top-right corner utility controls: Theme + Account Inbox Icon + Account/Privacy */}
          <div className="justify-self-end flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to normal daylight mode' : 'Switch to night dark mode'}
              title={theme === 'dark' ? 'Normal Mode' : 'Dark Mode'}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#1E1915] px-2.5 py-1.5 text-xs font-semibold text-[#211B15] dark:text-[#F4ECD8] hover:bg-[#EDE2C9] dark:hover:bg-[#29221C] transition-colors shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#E8B86D]" />
              ) : (
                <Moon className="w-4 h-4 text-[#473D32]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setInboxOpen(true)}
              aria-label="Open account inbox"
              title="Account Inbox"
              className="relative min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#1E1915] px-2.5 py-1.5 text-xs font-semibold text-[#211B15] dark:text-[#F4ECD8] hover:bg-[#EDE2C9] dark:hover:bg-[#29221C] transition-colors whitespace-nowrap shrink-0"
            >
              <Inbox className="w-4 h-4 text-[#246A4D] dark:text-[#52B788]" />
              {unreadCount > 0 && (
                <span className="font-file-code tabular-nums text-[11px] font-bold text-[#B54135] dark:text-[#F28B82]">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#1E1915] px-3 py-1.5 text-xs font-semibold text-[#211B15] dark:text-[#F4ECD8] hover:bg-[#EDE2C9] dark:hover:bg-[#29221C] transition-colors whitespace-nowrap shrink-0"
            >
              <Settings className="w-3.5 h-3.5 text-[#5C5144] dark:text-[#B5A892]" />
              <span className="hidden sm:inline">Account</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8">
        <div key={tab} className="animate-view-settle min-h-[calc(100vh-14rem)]">
        {tab === 'desk' && (
          <>
            {!meta.hasSeenIntro &&
            activeDevNight === null &&
            !meta.adminOpenShiftNight ? (
              <OpeningIntro
                defaultClerkName={currentUser.clerkName || currentUser.fullName}
                onStartShift={completeIntro}
              />
            ) : (
              <div className="space-y-4">
                {/* Quiet Shift Progress & Early-Shift / Preview Context Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#5C5144] dark:text-[#B5A892]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-file-code font-semibold text-[#211B15] dark:text-[#F4ECD8]">
                      Shift Progress: {meta.lastCompletedNight}/28 Nights
                    </span>
                    {unlockState.earlyGrantedByAdmin && activeDevNight === null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#246A4D] dark:text-[#52B788]">
                          {meta.adminEarlyShiftNote ||
                            'Early shift access granted by Administration'}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {meta.devModeUnlocked && (
                      <button
                        type="button"
                        onClick={() => setDevDrawerOpen(true)}
                        className="font-semibold text-[#B87C24] dark:text-[#E8B86D] hover:underline whitespace-nowrap"
                      >
                        Switch Night (1–28)
                      </button>
                    )}
                    {activeDevNight !== null && (
                      <button
                        type="button"
                        onClick={() => setActiveDevNight(null)}
                        className="font-semibold text-[#246A4D] dark:text-[#52B788] hover:underline whitespace-nowrap"
                      >
                        Exit Night {activeDevNight} Preview
                      </button>
                    )}
                  </div>
                </div>

                {dueMissions.length > 0 && (
                  <MissionCheckInBanner
                    mission={dueMissions[0]}
                    onRespond={respondToMission}
                  />
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  {/* Left / Primary Desk Workspace */}
                  <div className="lg:col-span-7 flex flex-col">
                    <div className="flex-1 flex flex-col justify-between rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1915] p-5 sm:p-6 shadow-sm">
                      {activeDevNight !== null ||
                      pendingNight17Complaint ||
                      Boolean(meta.adminOpenShiftNight) ||
                      (!unlockState.isPost28OpenOffice && unlockState.canOpenParcelTonight) ? (
                        renderNightScene()
                      ) : unlockState.isPost28OpenOffice ? (
                        <Post28OpenOffice
                          clerkName={meta.clerkName}
                          bonusShiftsCompleted={meta.bonusShiftsCompleted}
                          onCompleteBonusShift={recordBonusShift}
                          onOpenReport={() => setTab('report')}
                          onOpenShelf={() => setTab('shelf')}
                          onOpenLittleThings={() => openLittleThings('drawer')}
                        />
                      ) : (
                        /* Resting until next real calendar day */
                        <div className="space-y-5">
                          <div className="flex flex-col sm:flex-row items-center gap-5">
                            <MrCrumbSvg mood="sleepy" className="w-24 h-24 shrink-0" />
                            <div className="space-y-2 text-center sm:text-left">
                              <p className="text-xs font-file-code text-[#246A4D] dark:text-[#52B788]">
                                SHIFT COMPLETE · CHUTE SEALED FOR TONIGHT
                              </p>
                              <h2 className="font-story text-2xl font-bold text-[#211B15] dark:text-[#F4ECD8]">
                                That suffices for this evening, {meta.clerkName}.
                              </h2>
                              <p className="text-sm text-[#5C5144] dark:text-[#D5C9B4] leading-relaxed">
                                One parcel arrives each calendar day so reflection remains unhurried. Parcel #{String(unlockState.nextNightNumber).padStart(2, '0')} will await you tomorrow.
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-3 pt-2">
                            <button
                              type="button"
                              onClick={() => openLittleThings('drawer')}
                              className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[#6E563B] bg-[#292118] px-4 py-2 text-sm font-semibold text-[#F7D794] hover:bg-[#372C20] transition-colors"
                            >
                              <Sparkles className="w-4 h-4 text-[#F4D392]" />
                              <span>The Little Things</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setTab('shelf')}
                              className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] transition-colors"
                            >
                              Browse Your Shelf ({entries.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setSettingsOpen(true)}
                              className="min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-2 text-sm text-[#473D32] dark:text-[#D8CCB8] hover:bg-[#EDE2C9] dark:hover:bg-[#28221D] transition-colors"
                            >
                              Reminder & Account Settings
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right / Picture-Book Office Summary Column */}
                  <aside className="lg:col-span-5 flex flex-col">
                    <div className="flex-1 flex flex-col justify-between rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1A1511] p-5 sm:p-6 gap-5 shadow-sm">
                      <div className="flex items-start justify-between gap-2 border-b border-[#E6DAC2] dark:border-[#342B22] pb-4">
                        <div>
                          <p className="text-xs font-file-code text-[#B87C24] dark:text-[#D99B43]">
                            OFFICE FACADE
                          </p>
                          <h2 className="mt-0.5 font-story text-2xl font-bold text-[#211B15] dark:text-[#F4ECD8]">
                            Your Building Tonight
                          </h2>
                        </div>
                        {/* Subtle 5-tap desk clock trigger for Developer Mode */}
                        <button
                          type="button"
                          onClick={handleClockTap}
                          title="Desk Clock"
                          className="min-h-[38px] px-3 rounded-lg border border-[#D7CAB0] dark:border-[#342B22] bg-[#F5EFE2] dark:bg-[#14110E] font-file-code text-xs text-[#5C5144] dark:text-[#B5A892] hover:text-[#211B15] dark:hover:text-[#F4ECD8] transition-colors shrink-0"
                        >
                          {unlockState.effectiveToday}
                        </button>
                      </div>

                      <div className="my-auto">
                        <OfficeBuildingSvg
                          entries={entries}
                          compassWords={meta.compassWords}
                          equippedDecorationIds={littleThingsState?.equippedDecorationIds ?? []}
                        />
                      </div>

                      <div className="grid grid-cols-3 divide-x divide-[#D7CAB0] dark:divide-[#2C241D] rounded-xl bg-[#F5EFE2] dark:bg-[#14110E] border border-[#D7CAB0] dark:border-[#2C241D] text-center">
                        <div className="p-2.5">
                          <p className="font-file-code text-lg font-bold text-[#B87C24] dark:text-[#E8B86D]">
                            {entries.filter((e) => e.decision === 'take_home').length}
                          </p>
                          <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">Windows Lit</p>
                        </div>
                        <div className="p-2.5">
                          <p className="font-file-code text-lg font-bold text-[#C28426] dark:text-[#D99B43]">
                            {entries.filter((e) => e.decision === 'release').length}
                          </p>
                          <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">Lanterns</p>
                        </div>
                        <div className="p-2.5">
                          <p className="font-file-code text-lg font-bold text-[#246A4D] dark:text-[#52B788]">
                            {entries.filter((e) => e.decision === 'visit').length}
                          </p>
                          <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">Plaques</p>
                        </div>
                      </div>
                    </div>
                  </aside>
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'shelf' && (
          <ShelfView
            userId={currentUser.id}
            entries={entries}
            compassWords={meta.compassWords}
            equippedDecorationIds={littleThingsState?.equippedDecorationIds ?? []}
            littleThingsCount={littleThingsState?.collection.length ?? 0}
            onOpenLittleThingsCollection={() => openLittleThings('collection')}
            onRevisit={revisitEntry}
            onAttachMedia={attachMediaToEntry}
            onRemoveMedia={removeMediaFromEntry}
          />
        )}

        {tab === 'missions' && (
          <MissionsLedgerView missions={missions} onRespond={respondToMission} />
        )}

        {tab === 'report' && (
          <MonthlyReport
            meta={meta}
            entries={entries}
            missions={missions}
            complaints={complaints}
          />
        )}

        {tab === 'admin' && currentUser.role === 'admin' && (
          <AdminDashboard
            token={token}
            currentAdminId={currentUser.id}
            onNightOverridesUpdated={setNightOverrides}
            onOpenNightInDesk={(nightNum) => {
              setPendingNight17Complaint(false);
              setActiveDevNight(nightNum);
              setTab('desk');
            }}
          />
        )}

        {(tab === 'admin' || adminRouteRequested) && currentUser.role !== 'admin' && (
          <div
            role="alert"
            className="mx-auto max-w-lg rounded-2xl border border-[#B54135] bg-[#FDF1EF] dark:bg-[#2D1815] p-6 space-y-3 text-[#8F2B21] dark:text-[#F2ACA5]"
          >
            <p className="font-file-code text-xs font-bold uppercase tracking-wider">
              403 · Admin Access Blocked
            </p>
            <h2 className="font-story text-xl font-bold">
              Administrator Privileges Required
            </h2>
            <p className="text-sm">
              Your current account ({currentUser.email}) does not have administrator permissions for /admin.
            </p>
            <button
              type="button"
              onClick={() => setTab('desk')}
              className="min-h-[40px] rounded-lg bg-[#246A4D] px-4 py-2 text-xs font-semibold text-[#FFFDF7]"
            >
              Return to Night Desk
            </button>
          </div>
        )}
        </div>
        {/* Optional Home Page Bottom-Left Mini-Game Trigger */}
        {tab === 'desk' && (
          <div className="mt-8 md:mt-0 md:fixed md:bottom-4 md:left-5 z-30">
            <button
              type="button"
              data-testid="little-things-launcher"
              onClick={() => openLittleThings('drawer')}
              className="group min-h-[56px] rounded-2xl border border-[#6E563B] bg-[#292118] px-4 py-2.5 text-left shadow-lg hover:bg-[#33291E] hover:border-[#C59B4E] transition-all flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-[#3A2E21] border border-[#6E563B] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Sparkles className="w-4 h-4 text-[#F4D392]" />
              </div>
              <div>
                <p className="font-story text-sm font-bold text-[#F7D794] leading-tight">
                  The Little Things
                </p>
                <p className="text-[11px] text-[#D9C5A0] leading-tight mt-0.5">
                  Every little thing has a story.
                  {littleThingsState && littleThingsState.collection.length > 0
                    ? ` · ${littleThingsState.collection.length} kept`
                    : ''}
                </p>
              </div>
            </button>
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="no-print mx-auto w-full max-w-6xl px-4 sm:px-6 md:pl-72 pt-4 pb-6 border-t border-[#D7CAB0] dark:border-[#26201A] flex flex-wrap items-center justify-between gap-3 text-xs text-[#6E6254] dark:text-[#9E927E]">
        <p>{ETHICS_AND_PRIVACY.notTherapyBody}</p>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setRulesPopupOpen(true)}
            className="hover:text-[#211B15] dark:hover:text-[#F4ECD8] underline underline-offset-4"
          >
            Rules & Privacy
          </button>
          {meta.devModeUnlocked && (
            <button
              type="button"
              onClick={() => setDevDrawerOpen(true)}
              className="text-[#246A4D] dark:text-[#52B788] hover:underline"
            >
              Developer Mode
            </button>
          )}
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (<= 15% mobile height cap, ALL-CAPS labels) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#D7CAB0] dark:border-[#2E261E] bg-[#FFFDF7]/95 dark:bg-[#141210]/95 backdrop-blur-md"
      >
        <div
          className={`grid h-14 ${
            currentUser.role === 'admin' || reportAvailable ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          <button
            type="button"
            onClick={() => setTab('desk')}
            className={`flex flex-col items-center justify-center gap-0.5 font-story text-[10px] font-bold tracking-[0.08em] uppercase ${
              tab === 'desk'
                ? 'text-[#246A4D] dark:text-[#52B788]'
                : 'text-[#5C5144] dark:text-[#C7BBA4]'
            }`}
          >
            <LampDesk className="w-4 h-4" />
            <span>NIGHT DESK</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('shelf')}
            className={`flex flex-col items-center justify-center gap-0.5 font-story text-[10px] font-bold tracking-[0.08em] uppercase ${
              tab === 'shelf'
                ? 'text-[#246A4D] dark:text-[#52B788]'
                : 'text-[#5C5144] dark:text-[#C7BBA4]'
            }`}
          >
            <Archive className="w-4 h-4" />
            <span>SHELF</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('missions')}
            className={`flex flex-col items-center justify-center gap-0.5 font-story text-[10px] font-bold tracking-[0.08em] uppercase ${
              tab === 'missions'
                ? 'text-[#246A4D] dark:text-[#52B788]'
                : 'text-[#5C5144] dark:text-[#C7BBA4]'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            <span>MISSIONS</span>
          </button>
          {reportAvailable && (
            <button
              type="button"
              onClick={() => setTab('report')}
              className={`flex flex-col items-center justify-center gap-0.5 font-story text-[10px] font-bold tracking-[0.08em] uppercase ${
                tab === 'report'
                  ? 'text-[#246A4D] dark:text-[#52B788]'
                  : 'text-[#5C5144] dark:text-[#C7BBA4]'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>REPORT</span>
            </button>
          )}
          {currentUser.role === 'admin' ? (
            <button
              type="button"
              onClick={() => setTab('admin')}
              className={`flex flex-col items-center justify-center gap-0.5 font-story text-[10px] font-bold tracking-[0.08em] uppercase ${
                tab === 'admin'
                  ? 'text-[#B87C24] dark:text-[#E8B86D]'
                  : 'text-[#8C5B14] dark:text-[#D99B43]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>ADMIN</span>
            </button>
          ) : (
            !reportAvailable && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex flex-col items-center justify-center gap-0.5 font-story text-[10px] font-bold tracking-[0.08em] uppercase text-[#5C5144] dark:text-[#C7BBA4]"
              >
                <Settings className="w-4 h-4" />
                <span>ACCOUNT</span>
              </button>
            )
          )}
        </div>
      </nav>

      {/* Account Inbox Drawer */}
      <InboxDrawer
        open={inboxOpen}
        onClose={() => setInboxOpen(false)}
        messages={inboxMessages}
        onMarkRead={handleMarkInboxRead}
        onMarkAllRead={handleMarkAllInboxRead}
        onDelete={handleDeleteInboxMessage}
      />

      {/* Post-Login Rules & Privacy Modal */}
      <RulesAndPrivacyModal
        open={rulesPopupOpen}
        onClose={() => setRulesPopupOpen(false)}
        clerkName={currentUser.clerkName}
      />

      {/* Account, Preferences & Privacy Modal */}
      <SettingsAndPrivacyModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={currentUser}
        meta={meta}
        theme={theme}
        onToggleTheme={toggleTheme}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={(next) =>
          void updateMeta((prev) => ({ ...prev, reducedMotionOverride: next }))
        }
        onUpdateProfile={handleUpdateProfile}
        onOpenRulesPopup={() => setRulesPopupOpen(true)}
        onWipeAllData={wipeEverything}
        onSignOut={handleSignOut}
      />

      {/* The Little Things Optional Mini-Game Modal */}
      <LittleThingsModal
        open={littleThingsOpen}
        initialTab={littleThingsInitialTab}
        token={token}
        triggeredByNight={meta.lastCompletedNight || null}
        state={littleThingsState}
        onStateChange={setLittleThingsState}
        onClose={() => setLittleThingsOpen(false)}
      />

      {/* Developer Mode Drawer */}
      <DevModeDrawer
        open={devDrawerOpen}
        onClose={() => setDevDrawerOpen(false)}
        meta={meta}
        effectiveToday={unlockState.effectiveToday}
        onJumpToNight={(nightNum) => {
          setPendingNight17Complaint(false);
          setActiveDevNight(nightNum);
          setTab('desk');
        }}
        onAdvanceDay={() =>
          void updateMeta((prev) => ({
            ...prev,
            devSimulatedDayOffset: prev.devSimulatedDayOffset + 1,
          }))
        }
        onResetSimulatedDays={() =>
          void updateMeta((prev) => ({ ...prev, devSimulatedDayOffset: 0 }))
        }
        onToggleUnlockAll={() =>
          void updateMeta((prev) => ({ ...prev, devUnlockAll: !prev.devUnlockAll }))
        }
      />
    </div>
  );
}
