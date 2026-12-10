import {
  BookOpen,
  Check,
  Heart,
  Lightbulb,
  Lock,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MrCrumbSvg } from '../assets/svg/MrCrumbSvg';
import type {
  LittleThingsCollectionItem,
  SanitizedLittleThingsState,
  SanitizedObjectView,
} from '../utils/apiClient';
import { littleThingsApi } from '../utils/apiClient';
import { playLittleThingsChime } from '../utils/littleThingsChime';
import { DeskDecorationSvg, LittleThingIllustrationSvg } from './LittleThingsIllustrations';

interface LittleThingsModalProps {
  open: boolean;
  initialTab?: 'drawer' | 'collection';
  token: string;
  triggeredByNight?: number | null;
  state: SanitizedLittleThingsState | null;
  onStateChange: (next: SanitizedLittleThingsState) => void;
  onClose: () => void;
}

const SOUND_MUTE_STORAGE_KEY = 'lpo_little_things_muted';

const CRUMB_PEP_TALKS = [
  'No rush at all, clerk. Think about how this object would feel if someone held it after many years.',
  'Sometimes the secret is an emotion—like comfort, belonging, freedom, or quiet nostalgia.',
  'You can try as many words as you like. Every guess helps me listen closer.',
  'Even ordinary things carry whole seasons inside them. Trust your first warm memory.',
];

export function LittleThingsModal({
  open,
  initialTab = 'drawer',
  token,
  triggeredByNight = null,
  state,
  onStateChange,
  onClose,
}: LittleThingsModalProps) {
  const [activeTab, setActiveTab] = useState<'drawer' | 'collection'>(initialTab);
  const [guessInput, setGuessInput] = useState('');
  const [busyAction, setBusyAction] = useState<
    'start' | 'guess' | 'hint' | 'advance' | 'equip' | null
  >(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [crumbLine, setCrumbLine] = useState<string>(
    'Take your time, clerk. Think about what this object quietly means, not just what it is made of.'
  );
  const [latestFeedback, setLatestFeedback] = useState<string | null>(null);
  const [latestCloseness, setLatestCloseness] = useState<number | null>(null);
  const [justDiscoveredRewards, setJustDiscoveredRewards] = useState<string[]>([]);
  const [showSummary, setShowSummary] = useState(false);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [crumbChatOpen, setCrumbChatOpen] = useState(false);
  const [crumbUnread, setCrumbUnread] = useState(true);
  const [pepTalkIndex, setPepTalkIndex] = useState(0);
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SOUND_MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setErrorMsg(null);
  }, [open, initialTab]);

  // Auto-start first drawer session if modal opens on Drawer and user has no session yet
  useEffect(() => {
    if (!open || activeTab !== 'drawer') return;
    if (state?.activeSession || busyAction === 'start') return;

    let cancelled = false;
    setBusyAction('start');
    void littleThingsApi
      .startSession(token, {
        triggeredByNight: triggeredByNight ?? undefined,
      })
      .then((res) => {
        if (cancelled) return;
        onStateChange(res.state);
        setCrumbLine(res.crumbGreeting);
        setShowSummary(Boolean(res.state.activeSession?.completedAt));
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Could not open your Little Things drawer.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setBusyAction(null);
      });

    return () => {
      cancelled = true;
    };
  }, [open, activeTab, state?.activeSession, token, triggeredByNight, onStateChange, busyAction]);

  // Keep showSummary synced if session is already completed when opened
  useEffect(() => {
    if (open && state?.activeSession?.completedAt) {
      setShowSummary(true);
    }
  }, [open, state?.activeSession?.id, state?.activeSession?.completedAt]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const activeSession = state?.activeSession ?? null;
  const currentObject: SanitizedObjectView | null = useMemo(() => {
    if (!activeSession || activeSession.objects.length === 0) return null;
    return (
      activeSession.objects[activeSession.currentIndex] ?? activeSession.objects[0] ?? null
    );
  }, [activeSession]);

  // Reset per-object feedback banner when switching active object
  useEffect(() => {
    if (!currentObject) return;
    const lastAttempt = currentObject.attempts[currentObject.attempts.length - 1];
    setLatestCloseness(lastAttempt ? lastAttempt.closeness : null);
    setLatestFeedback(lastAttempt ? lastAttempt.feedback : null);
    setGuessInput('');
    setErrorMsg(null);
    setCrumbChatOpen(false);
    setCrumbUnread(true);
  }, [currentObject?.id]);

  const selectedCollectionItem: LittleThingsCollectionItem | null = useMemo(() => {
    if (!state || state.collection.length === 0) return null;
    return (
      state.collection.find((c) => c.objectId === selectedCollectionId) ??
      state.collection[0] ??
      null
    );
  }, [state, selectedCollectionId]);

  if (!open) return null;

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    try {
      localStorage.setItem(SOUND_MUTE_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage failure
    }
  };

  const handleStartNewDrawer = async () => {
    setErrorMsg(null);
    setBusyAction('start');
    setJustDiscoveredRewards([]);
    setShowSummary(false);
    try {
      const res = await littleThingsApi.startSession(token, {
        forceNew: true,
        triggeredByNight: triggeredByNight ?? undefined,
      });
      onStateChange(res.state);
      setCrumbLine(res.crumbGreeting);
      setLatestFeedback(null);
      setLatestCloseness(null);
      setGuessInput('');
      setActiveTab('drawer');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not start a new drawer.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitGuess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentObject || busyAction) return;

    const trimmed = guessInput.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a word or short phrase before submitting.');
      return;
    }
    if (trimmed.length > 160) {
      setErrorMsg('Please try a shorter phrase (under 160 characters).');
      return;
    }

    setErrorMsg(null);
    setBusyAction('guess');
    try {
      const res = await littleThingsApi.submitGuess(token, {
        objectId: currentObject.id,
        guess: trimmed,
      });
      onStateChange(res.state);
      setLatestCloseness(res.evaluation.closeness);
      setLatestFeedback(res.evaluation.feedback);
      setCrumbLine(res.evaluation.crumbLine);
      setCrumbUnread(false);
      setCrumbChatOpen(true);
      setGuessInput('');

      if (res.newlyDiscovered) {
        if (res.state.activeSession?.completedAt) {
          playLittleThingsChime('complete', muted);
          setJustDiscoveredRewards(res.newlyGrantedRewards);
        } else {
          playLittleThingsChime('discover', muted);
        }
      } else if (res.evaluation.closeness >= 40) {
        playLittleThingsChime('guess_warm', muted);
      } else {
        playLittleThingsChime('guess_soft', muted);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not check your answer.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRequestHint = async () => {
    if (!currentObject || currentObject.hintsRevealed >= 3 || busyAction) return;
    setErrorMsg(null);
    setBusyAction('hint');
    try {
      const res = await littleThingsApi.revealHint(token, currentObject.id);
      onStateChange(res.state);
      setCrumbLine(res.crumbLine);
      setCrumbUnread(false);
      setCrumbChatOpen(true);
      playLittleThingsChime('hint', muted);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not reveal another hint.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAdvanceNext = async () => {
    if (!activeSession || busyAction) return;
    // If all 5 objects are discovered, show session completion summary
    if (activeSession.summary.discoveredCount >= activeSession.objects.length) {
      setShowSummary(true);
      playLittleThingsChime('complete', muted);
      return;
    }

    // Prefer next undiscovered object, otherwise next sequential index
    const nextUndiscovered = activeSession.objects.findIndex(
      (obj, idx) => idx > activeSession.currentIndex && !obj.discovered
    );
    const fallbackUndiscovered = activeSession.objects.findIndex((obj) => !obj.discovered);
    const targetIdx =
      nextUndiscovered >= 0
        ? nextUndiscovered
        : fallbackUndiscovered >= 0
          ? fallbackUndiscovered
          : Math.min(activeSession.objects.length - 1, activeSession.currentIndex + 1);

    setBusyAction('advance');
    try {
      const res = await littleThingsApi.advance(token, targetIdx);
      onStateChange(res.state);
      setCrumbLine('Here is the next little object resting in your drawer.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not move to the next object.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSelectStepIndex = async (idx: number) => {
    if (!activeSession || busyAction || idx === activeSession.currentIndex) return;
    const targetObj = activeSession.objects[idx];
    const firstUndiscovered = activeSession.objects.findIndex((o) => !o.discovered);
    if (!targetObj?.discovered && idx !== firstUndiscovered && firstUndiscovered !== -1) {
      return;
    }

    setBusyAction('advance');
    try {
      const res = await littleThingsApi.advance(token, idx);
      onStateChange(res.state);
      setShowSummary(false);
    } catch {
      // Ignore transient navigation error
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleEquipDecoration = async (decorId: string) => {
    if (!state || busyAction) return;
    const isEquipped = state.equippedDecorationIds.includes(decorId);
    let nextIds: string[];
    if (isEquipped) {
      nextIds = state.equippedDecorationIds.filter((id) => id !== decorId);
    } else {
      if (state.equippedDecorationIds.length >= 3) {
        nextIds = [...state.equippedDecorationIds.slice(1), decorId];
      } else {
        nextIds = [...state.equippedDecorationIds, decorId];
      }
    }

    setBusyAction('equip');
    try {
      const res = await littleThingsApi.equipDecorations(token, nextIds);
      onStateChange(res.state);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not update equipped desk ornaments.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const displayedCloseness =
    latestCloseness !== null ? latestCloseness : currentObject?.bestCloseness ?? 0;

  const meterColorClass =
    displayedCloseness >= 70
      ? 'bg-[#246A4D] dark:bg-[#52B788]'
      : displayedCloseness >= 40
        ? 'bg-[#C78A32] dark:bg-[#E8B86D]'
        : 'bg-[#8E7D68] dark:bg-[#7A6B5A]';

  const difficultyText =
    currentObject?.difficulty === 'hard'
      ? 'Thoughtful'
      : currentObject?.difficulty === 'medium'
        ? 'Reflective'
        : 'Gentle';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="little-things-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120F0D]/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
    >
      <div className="relative w-full max-w-5xl rounded-2xl border border-[#C9B791] dark:border-[#4B3D30] bg-[#FFFDF7] dark:bg-[#191410] text-[#211B15] dark:text-[#F4ECD8] shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D7CAB0] dark:border-[#2E261E] bg-[#F7F0E2] dark:bg-[#1E1813] px-5 py-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#292118] border border-[#6E563B] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#F4D392]" />
            </div>
            <div>
              <h2
                id="little-things-modal-title"
                className="font-story text-xl font-bold leading-tight text-[#211B15] dark:text-[#F7D794]"
              >
                The Little Things
              </h2>
              <p className="text-xs text-[#5C5144] dark:text-[#C7BBA4]">
                Every little thing has a story.
              </p>
            </div>
          </div>

          {/* Segmented Switch + Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#EDE4D2] dark:bg-[#14100D] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('drawer')}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'drawer'
                    ? 'bg-[#FFFDF7] dark:bg-[#2A221B] text-[#246A4D] dark:text-[#52B788] shadow-sm'
                    : 'text-[#5C5144] dark:text-[#B5A892] hover:text-[#211B15] dark:hover:text-[#F4ECD8]'
                }`}
              >
                Mystery Drawer
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('collection')}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  activeTab === 'collection'
                    ? 'bg-[#FFFDF7] dark:bg-[#2A221B] text-[#246A4D] dark:text-[#52B788] shadow-sm'
                    : 'text-[#5C5144] dark:text-[#B5A892] hover:text-[#211B15] dark:hover:text-[#F4ECD8]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Memory Collection ({state?.collection.length ?? 0})
              </button>
            </div>

            {activeTab === 'drawer' && activeSession && (
              <button
                type="button"
                onClick={handleStartNewDrawer}
                disabled={busyAction !== null}
                title="Open a fresh 5-object drawer"
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#241D17] px-3 py-1.5 text-xs font-semibold text-[#473D32] dark:text-[#D8CCB8] hover:bg-[#EDE4D2] dark:hover:bg-[#2F261E] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Drawer</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute gentle chimes' : 'Mute gentle chimes'}
              title={muted ? 'Chimes Muted' : 'Gentle Chimes On'}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#241D17] text-[#5C5144] dark:text-[#C7BBA4] hover:bg-[#EDE4D2] dark:hover:bg-[#2F261E] transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close The Little Things"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#241D17] text-[#5C5144] dark:text-[#C7BBA4] hover:bg-[#EDE4D2] dark:hover:bg-[#2F261E] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[#D99B43] bg-[#FBF4E4] dark:bg-[#2B2216] px-4 py-3 text-sm text-[#6E4914] dark:text-[#F4D392]"
            >
              {errorMsg}
            </div>
          )}

          {/* TAB 1: MYSTERY DRAWER */}
          {activeTab === 'drawer' && (
            <>
              {!activeSession ? (
                <div className="py-12 text-center space-y-3">
                  <Sparkles className="w-8 h-8 text-[#D99B43] mx-auto animate-pulse" />
                  <p className="font-story text-lg">
                    Pulling open a quiet wooden drawer for tonight...
                  </p>
                </div>
              ) : showSummary && activeSession.completedAt ? (
                /* SESSION COMPLETION SCREEN */
                <div className="max-w-3xl mx-auto space-y-6 py-2">
                  <div className="rounded-2xl border border-[#C9B791] dark:border-[#4B3D30] bg-[#FBF6EB] dark:bg-[#221B15] p-6 sm:p-8 text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#246A4D]/15 dark:bg-[#2E7D5B]/25 border border-[#246A4D]/40 dark:border-[#52B788]/40 flex items-center justify-center mx-auto">
                      <Sparkles className="w-8 h-8 text-[#246A4D] dark:text-[#52B788]" />
                    </div>
                    <p className="font-file-code text-xs uppercase tracking-[0.14em] text-[#246A4D] dark:text-[#52B788] font-bold">
                      DRAWER COMPLETE
                    </p>
                    <h3 className="font-story text-2xl sm:text-3xl font-bold">
                      The Little Things Completed!
                    </h3>
                    <p className="text-sm sm:text-base text-[#5C5144] dark:text-[#D5C9B4] max-w-xl mx-auto leading-relaxed">
                      You discovered five little stories hidden inside ordinary objects.
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-left">
                      <div className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#191410] p-3.5">
                        <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
                          Objects discovered
                        </p>
                        <p className="font-file-code text-xl font-bold text-[#246A4D] dark:text-[#52B788] mt-1">
                          {activeSession.summary.discoveredCount}/
                          {activeSession.summary.totalObjects}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#191410] p-3.5">
                        <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
                          Total attempts
                        </p>
                        <p className="font-file-code text-xl font-bold mt-1">
                          {activeSession.summary.totalAttempts}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#191410] p-3.5">
                        <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
                          Hints requested
                        </p>
                        <p className="font-file-code text-xl font-bold mt-1">
                          {activeSession.summary.totalHintsRequested}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#191410] p-3.5">
                        <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
                          Average closeness
                        </p>
                        <p className="font-file-code text-xl font-bold text-[#B87C24] dark:text-[#E8B86D] mt-1">
                          {activeSession.summary.averageCloseness}%
                        </p>
                      </div>
                    </div>

                    {/* Discovered Objects Recap Strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 pt-2">
                      {activeSession.objects.map((obj, idx) => (
                        <button
                          key={obj.id}
                          type="button"
                          onClick={() => void handleSelectStepIndex(idx)}
                          className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#191410] p-2.5 text-left hover:border-[#246A4D] dark:hover:border-[#52B788] transition-colors"
                        >
                          <div className="aspect-[4/3] rounded-lg overflow-hidden mb-2">
                            <LittleThingIllustrationSvg
                              illustrationId={obj.illustrationId}
                              discovered
                            />
                          </div>
                          <p className="text-xs font-semibold truncate">{obj.title}</p>
                          <p className="text-[11px] text-[#246A4D] dark:text-[#52B788] truncate">
                            {obj.primaryConcept}
                          </p>
                        </button>
                      ))}
                    </div>

                    {/* Rewards Unlocked */}
                    {(justDiscoveredRewards.length > 0 ||
                      activeSession.summary.rewardsGranted.length > 0) && (
                      <div className="rounded-xl border border-[#D99B43]/50 bg-[#F4ECD8] dark:bg-[#271F15] p-4 text-left space-y-1.5">
                        <p className="text-xs font-file-code uppercase tracking-wider font-bold text-[#8C5B14] dark:text-[#E8B86D]">
                          Keepsakes Unlocked
                        </p>
                        <ul className="text-sm space-y-1 text-[#3E352B] dark:text-[#EAE0C8]">
                          {(justDiscoveredRewards.length > 0
                            ? justDiscoveredRewards
                            : activeSession.summary.rewardsGranted
                          ).map((reward, i) => (
                            <li key={i} className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-[#246A4D] dark:text-[#52B788] shrink-0" />
                              <span>{reward}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('collection')}
                        className="min-h-[44px] rounded-xl bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#FFFDF7] hover:opacity-95 transition-opacity"
                      >
                        View Memory Collection
                      </button>
                      <button
                        type="button"
                        onClick={handleStartNewDrawer}
                        disabled={busyAction !== null}
                        className="min-h-[44px] rounded-xl border border-[#C9B791] dark:border-[#4B3D30] bg-[#FFFDF7] dark:bg-[#241D17] px-5 py-2.5 text-sm font-semibold hover:bg-[#EFE6D3] dark:hover:bg-[#312820] transition-colors"
                      >
                        Start Another Drawer
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-semibold text-[#5C5144] dark:text-[#C7BBA4] hover:text-[#211B15] dark:hover:text-[#F4ECD8] transition-colors"
                      >
                        Return to Office
                      </button>
                    </div>
                  </div>
                </div>
              ) : currentObject ? (
                /* ACTIVE OBJECT DISCOVERY SCREEN */
                <div className="space-y-5 pb-16">
                  {/* Session Step Indicator */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="font-file-code text-xs font-bold uppercase tracking-[0.12em] text-[#B87C24] dark:text-[#E8B86D]">
                        Object {activeSession.currentIndex + 1} of{' '}
                        {activeSession.objects.length}
                      </span>
                      <span className="text-xs text-[#6E6254] dark:text-[#B5A892]">
                        {activeSession.summary.discoveredCount} discovered
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-1.5"
                      aria-label="Session object progress"
                    >
                      {activeSession.objects.map((obj, idx) => {
                        const isActive = idx === activeSession.currentIndex;
                        const firstUndiscovered = activeSession.objects.findIndex(
                          (o) => !o.discovered
                        );
                        const canClick =
                          obj.discovered ||
                          idx === firstUndiscovered ||
                          firstUndiscovered === -1;

                        return (
                          <button
                            key={obj.id}
                            type="button"
                            disabled={!canClick}
                            onClick={() => void handleSelectStepIndex(idx)}
                            title={obj.discovered ? `${obj.title} (Discovered)` : `Object ${idx + 1}`}
                            className={`min-h-[36px] min-w-[36px] px-2 rounded-lg font-file-code text-xs font-bold border transition-colors inline-flex items-center justify-center gap-1 ${
                              isActive
                                ? 'border-[#246A4D] dark:border-[#52B788] bg-[#246A4D] dark:bg-[#2E7D5B] text-[#FFFDF7]'
                                : obj.discovered
                                  ? 'border-[#246A4D]/50 dark:border-[#52B788]/50 bg-[#ECF5F0] dark:bg-[#20332B] text-[#246A4D] dark:text-[#52B788]'
                                  : 'border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#221B15] text-[#6E6254] dark:text-[#9E927E] disabled:opacity-60'
                            }`}
                          >
                            {obj.discovered && !isActive ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              idx + 1
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Two-Column Mystery Studio */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left Column: Framed Artwork */}
                    <div className="lg:col-span-6 space-y-4">
                      <div className="rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#14100D] p-3 sm:p-4 space-y-2.5">
                        <div className="aspect-[4/3] w-full rounded-xl overflow-hidden border border-[#D8C9A9] dark:border-[#2E261E]">
                          <LittleThingIllustrationSvg
                            illustrationId={currentObject.illustrationId}
                            discovered={currentObject.discovered}
                            className="w-full h-full"
                          />
                        </div>
                        <p className="text-xs italic text-[#5C5144] dark:text-[#B5A892] text-center px-2">
                          {currentObject.imageCaption}
                        </p>
                      </div>
                    </div>

                    {/* Right Column: Title, Answer Input (at Hint level), Closeness (after answering), Discovery Card */}
                    <div className="lg:col-span-6 space-y-4">
                      <div className="space-y-1.5">
                        <p className="font-file-code text-[11px] uppercase tracking-[0.14em] text-[#8C7758] dark:text-[#B5A892]">
                          {difficultyText} Mystery
                        </p>
                        <h3 className="font-story text-2xl sm:text-3xl font-bold text-[#211B15] dark:text-[#F4ECD8]">
                          {currentObject.title}
                        </h3>
                        <p className="text-sm text-[#5C5144] dark:text-[#D5C9B4] leading-relaxed">
                          {currentObject.description}
                        </p>
                      </div>

                      {/* Guess Submission Form (positioned at Hint level directly below Title & Description) */}
                      {!currentObject.discovered && (
                        <form
                          onSubmit={handleSubmitGuess}
                          className="rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1813] p-4 space-y-3"
                        >
                          <div>
                            <label
                              htmlFor="little-things-guess-input"
                              className="block font-story text-base font-bold text-[#211B15] dark:text-[#F4ECD8]"
                            >
                              What would you call this object?
                            </label>
                            <p className="text-xs text-[#5C5144] dark:text-[#B5A892] mt-0.5">
                              Type the memory, emotion, or deeper meaning it represents. Unlimited tries.
                            </p>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2.5">
                            <input
                              id="little-things-guess-input"
                              type="text"
                              value={guessInput}
                              maxLength={160}
                              onChange={(e) => setGuessInput(e.target.value)}
                              placeholder="Type your answer here..."
                              className="flex-1 min-h-[44px] rounded-xl border border-[#BCA982] dark:border-[#4E4135] bg-[#FCF7EC] dark:bg-[#14100D] px-3.5 py-2 text-sm text-[#211B15] dark:text-[#F4ECD8] placeholder:text-[#8E7F6B]"
                            />
                            <button
                              type="submit"
                              disabled={busyAction === 'guess'}
                              className="min-h-[44px] rounded-xl bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2 text-sm font-semibold text-[#FFFDF7] hover:bg-[#2D825E] dark:hover:bg-[#38946D] disabled:opacity-55 transition-colors whitespace-nowrap"
                            >
                              {busyAction === 'guess' ? 'Listening...' : 'Submit Label'}
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Closeness Meter (appears right after the Answering section once player answers) */}
                      {(latestCloseness !== null || currentObject.attempts.length > 0) &&
                        !currentObject.discovered && (
                          <div className="animate-view-settle rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FBF7EE] dark:bg-[#211A14] p-4 space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[#473D32] dark:text-[#D8CCB8]">
                                Your closeness
                              </span>
                              <span className="font-file-code text-base font-bold text-[#211B15] dark:text-[#F7D794]">
                                {displayedCloseness}%
                              </span>
                            </div>

                            <div className="relative h-3 rounded-full bg-[#E6DCC6] dark:bg-[#2E251D] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${meterColorClass}`}
                                style={{
                                  width: `${Math.min(100, Math.max(0, displayedCloseness))}%`,
                                }}
                              />
                              {/* 70% Passing Threshold Tick */}
                              <div
                                aria-hidden="true"
                                title="70% discovery threshold"
                                className="absolute top-0 bottom-0 w-0.5 bg-[#211B15]/40 dark:bg-[#FFFDF7]/50"
                                style={{ left: '70%' }}
                              />
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-[#6E6254] dark:text-[#9E927E]">
                              <span>0%</span>
                              <span>70% opens the story</span>
                              <span>100%</span>
                            </div>

                            {latestFeedback && (
                              <p className="pt-1 text-sm font-medium text-[#211B15] dark:text-[#F4ECD8]">
                                {latestFeedback}
                              </p>
                            )}
                          </div>
                        )}

                      {/* Discovery Reveal Card */}
                      {currentObject.discovered && (
                        <div className="rounded-2xl border-2 border-[#246A4D] dark:border-[#52B788] bg-[#ECF5F0] dark:bg-[#1A2B23] p-5 space-y-3">
                          <p className="font-file-code text-xs font-bold uppercase tracking-wider text-[#246A4D] dark:text-[#52B788]">
                            Story Discovered ·{' '}
                            {currentObject.discoveredCloseness ??
                              currentObject.bestCloseness}
                            % Closeness
                          </p>
                          <h4 className="font-story text-xl font-bold text-[#1A2B22] dark:text-[#F4ECD8]">
                            Hidden Concept: {currentObject.primaryConcept}
                          </h4>
                          {currentObject.secondaryConcepts &&
                            currentObject.secondaryConcepts.length > 0 && (
                              <p className="text-xs text-[#3C5C4C] dark:text-[#A9D5BE]">
                                Related threads:{' '}
                                {currentObject.secondaryConcepts.join(' · ')}
                              </p>
                            )}
                          <p className="text-sm leading-relaxed text-[#2A3F34] dark:text-[#EAE0C8] italic">
                            “{currentObject.completionMessage}”
                          </p>

                          <div className="pt-1 flex flex-wrap gap-2.5">
                            <button
                              type="button"
                              onClick={handleAdvanceNext}
                              disabled={busyAction !== null}
                              className="min-h-[44px] rounded-xl bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2 text-sm font-semibold text-[#FFFDF7] hover:opacity-95 transition-opacity"
                            >
                              {activeSession.summary.discoveredCount >=
                              activeSession.objects.length
                                ? 'Finish Drawer'
                                : 'Continue to Next Object'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Recent Attempts Trail */}
                      {currentObject.attempts.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold text-[#5C5144] dark:text-[#B5A892]">
                            Recent guesses for this object
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {currentObject.attempts
                              .slice(-6)
                              .reverse()
                              .map((att, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#221B15] px-2.5 py-1 text-xs"
                                >
                                  <span>{att.guess}</span>
                                  <span
                                    className={`font-file-code font-bold ${
                                      att.closeness >= 70
                                        ? 'text-[#246A4D] dark:text-[#52B788]'
                                        : att.closeness >= 40
                                          ? 'text-[#B87C24] dark:text-[#E8B86D]'
                                          : 'text-[#6E6254] dark:text-[#9E927E]'
                                    }`}
                                  >
                                    {att.closeness}%
                                  </span>
                                </span>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom Hints Section */}
                  <div className="rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FBF7EE] dark:bg-[#211A14] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B87C24] dark:text-[#E8B86D]">
                          <Lightbulb className="w-3.5 h-3.5" />
                          Whispered Hints ({currentObject.revealedHints.length}/3)
                        </span>
                        <span className="text-[11px] text-[#6E6254] dark:text-[#9E927E]">
                          · No score penalty
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={handleRequestHint}
                        disabled={
                          currentObject.hintsRevealed >= 3 || busyAction !== null
                        }
                        className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#C9B791] dark:border-[#4B3D30] bg-[#FFFDF7] dark:bg-[#271F18] px-4 py-1.5 text-xs font-semibold text-[#473D32] dark:text-[#EAE0C8] hover:bg-[#EDE2C9] dark:hover:bg-[#32281F] disabled:opacity-55 transition-colors"
                      >
                        <Lightbulb className="w-3.5 h-3.5 text-[#D99B43]" />
                        {currentObject.hintsRevealed >= 3
                          ? 'All 3 hints revealed'
                          : 'Get Another Hint'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {currentObject.revealedHints.map((hint, hIdx) => (
                        <div
                          key={hIdx}
                          className="rounded-xl bg-[#FFFDF7] dark:bg-[#191410] border border-[#E3D6B8] dark:border-[#342B22] px-3.5 py-2.5 text-sm text-[#3E352B] dark:text-[#EAE0C8]"
                        >
                          <span className="font-file-code text-[11px] text-[#8C7758] dark:text-[#B5A892] block mb-0.5">
                            Hint {hIdx + 1}
                          </span>
                          “{hint}”
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          )}

          {/* TAB 2: MEMORY COLLECTION & DESK ORNAMENTS */}
          {activeTab === 'collection' && (
            <div className="space-y-7">
              {/* Memory Collection Grid */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="font-story text-xl font-bold">
                      Memory Collection ({state?.collection.length ?? 0} of{' '}
                      {state?.totalCatalogSize ?? 24})
                    </h3>
                    <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
                      Every object story you unlock stays preserved here across sessions.
                    </p>
                  </div>
                </div>

                {!state || state.collection.length === 0 ? (
                  <div className="rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FBF7EE] dark:bg-[#211A14] p-7 text-center space-y-3">
                    <p className="font-story text-lg">
                      Your Memory Collection shelf is quiet for now.
                    </p>
                    <p className="text-sm text-[#5C5144] dark:text-[#C7BBA4]">
                      Open the Mystery Drawer to uncover the hidden story behind your first object.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('drawer')}
                      className="min-h-[44px] rounded-xl bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2 text-sm font-semibold text-[#FFFDF7]"
                    >
                      Open Mystery Drawer
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {state.collection.map((item) => {
                        const isSelected =
                          selectedCollectionItem?.objectId === item.objectId;
                        return (
                          <button
                            key={item.objectId}
                            type="button"
                            onClick={() => setSelectedCollectionId(item.objectId)}
                            className={`text-left rounded-xl border p-2.5 space-y-2 transition-colors ${
                              isSelected
                                ? 'border-[#246A4D] dark:border-[#52B788] bg-[#ECF5F0] dark:bg-[#1D2D25]'
                                : 'border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1813] hover:bg-[#F5EFE2] dark:hover:bg-[#282019]'
                            }`}
                          >
                            <div className="aspect-[4/3] rounded-lg overflow-hidden">
                              <LittleThingIllustrationSvg
                                illustrationId={item.illustrationId}
                                discovered
                              />
                            </div>
                            <div>
                              <p className="text-xs font-semibold truncate">{item.title}</p>
                              <p className="text-[11px] font-medium text-[#246A4D] dark:text-[#52B788] truncate">
                                {item.primaryConcept}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedCollectionItem && (
                      <div className="lg:col-span-5 rounded-2xl border border-[#D8C9A9] dark:border-[#3B3128] bg-[#F4ECD8] dark:bg-[#221B15] p-5 space-y-3">
                        <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#C9B791] dark:border-[#3B3128]">
                          <LittleThingIllustrationSvg
                            illustrationId={selectedCollectionItem.illustrationId}
                            discovered
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs font-file-code text-[#5C5144] dark:text-[#B5A892]">
                          <span>{selectedCollectionItem.bestCloseness}% BEST MATCH</span>
                          <span>
                            {selectedCollectionItem.discoveredAt.slice(0, 10)}
                          </span>
                        </div>
                        <h4 className="font-story text-xl font-bold">
                          {selectedCollectionItem.title}
                        </h4>
                        <p className="text-xs font-semibold text-[#246A4D] dark:text-[#52B788]">
                          Hidden Concept: {selectedCollectionItem.primaryConcept}
                        </p>
                        <p className="text-sm text-[#473D32] dark:text-[#D5C9B4]">
                          {selectedCollectionItem.description}
                        </p>
                        <p className="text-sm italic text-[#211B15] dark:text-[#F4ECD8] border-t border-[#D8C9A9] dark:border-[#3B3128] pt-3">
                          “{selectedCollectionItem.completionMessage}”
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Earned Desk Ornaments */}
              {state && state.allDecorations.length > 0 && (
                <div className="border-t border-[#D7CAB0] dark:border-[#2E261E] pt-5 space-y-3">
                  <div>
                    <h3 className="font-story text-lg font-bold">
                      Vintage Desk Ornaments ({state.unlockedDecorationIds.length}/
                      {state.allDecorations.length})
                    </h3>
                    <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
                      Complete 5-object drawers to unlock tiny keepsakes. Equip up to 3 on your Growing Office facade.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {state.allDecorations.map((decor) => {
                      const unlocked = state.unlockedDecorationIds.includes(decor.id);
                      const equipped = state.equippedDecorationIds.includes(decor.id);
                      return (
                        <div
                          key={decor.id}
                          className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                            unlocked
                              ? 'border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1813]'
                              : 'border-[#E3D9C5] dark:border-[#2B231C] bg-[#F5EFE2]/60 dark:bg-[#16120E]/60 opacity-75'
                          }`}
                        >
                          <div className="w-12 h-12 rounded-lg bg-[#EFE5D1] dark:bg-[#271F18] border border-[#D8C9A9] dark:border-[#3B3128] flex items-center justify-center shrink-0">
                            {unlocked ? (
                              <DeskDecorationSvg
                                svgKind={decor.svgKind}
                                className="w-9 h-9"
                              />
                            ) : (
                              <Lock className="w-4 h-4 text-[#8E7F6B]" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <p className="text-sm font-semibold truncate">{decor.name}</p>
                            <p className="text-xs text-[#5C5144] dark:text-[#B5A892] leading-snug">
                              {unlocked
                                ? decor.description
                                : 'Complete another 5-object drawer to unlock.'}
                            </p>
                            {unlocked && (
                              <button
                                type="button"
                                disabled={busyAction === 'equip'}
                                onClick={() => void handleToggleEquipDecoration(decor.id)}
                                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                                  equipped
                                    ? 'border-[#246A4D] dark:border-[#52B788] bg-[#246A4D] dark:bg-[#2E7D5B] text-[#FFFDF7]'
                                    : 'border-[#C9B791] dark:border-[#4B3D30] text-[#473D32] dark:text-[#D8CCB8] hover:bg-[#EDE2C9] dark:hover:bg-[#2B221A]'
                                }`}
                              >
                                {equipped ? 'Equipped on Office' : 'Equip Ornament'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Cute Floating Mr. Crumb Chat Popup Menu (Active Object Screen) */}
        {activeTab === 'drawer' && activeSession && !showSummary && currentObject && (
          <div className="pointer-events-none absolute bottom-4 right-4 z-20 flex flex-col items-end gap-2.5">
            {crumbChatOpen && (
              <div
                role="status"
                aria-live="polite"
                className="pointer-events-auto animate-view-settle w-72 sm:w-80 rounded-2xl border-2 border-[#C9B791] dark:border-[#6E563B] bg-[#FFFDF7] dark:bg-[#211A14] shadow-2xl overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#F4ECD8] dark:bg-[#2B221A] border-b border-[#E3D6B8] dark:border-[#3B3128]">
                  <div className="flex items-center gap-2">
                    <MrCrumbSvg
                      mood={currentObject.discovered ? 'proud' : 'surprised'}
                      className="w-7 h-7 shrink-0"
                    />
                    <div>
                      <p className="font-file-code text-[11px] font-bold uppercase tracking-wider text-[#8C5B14] dark:text-[#E8B86D] leading-none">
                        Mr. Crumb
                      </p>
                      <p className="text-[10px] text-[#6E6254] dark:text-[#B5A892] leading-tight mt-0.5">
                        Night Shift Pigeon
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCrumbChatOpen(false)}
                    aria-label="Minimize Mr. Crumb chat"
                    className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-lg text-[#5C5144] dark:text-[#B5A892] hover:bg-[#E6DAC2] dark:hover:bg-[#3A2E23] transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-3.5 space-y-3">
                  <div className="rounded-xl rounded-br-sm bg-[#FBF6EB] dark:bg-[#191410] border border-[#E3D6B8] dark:border-[#342B22] px-3 py-2.5 text-sm text-[#3E352B] dark:text-[#EAE0C8] leading-snug">
                    “{crumbLine}”
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!currentObject.discovered && currentObject.hintsRevealed < 3 && (
                      <button
                        type="button"
                        onClick={handleRequestHint}
                        disabled={busyAction !== null}
                        className="min-h-[32px] inline-flex items-center gap-1.5 rounded-lg border border-[#D7CAB0] dark:border-[#4B3D30] bg-[#FFFDF7] dark:bg-[#292119] px-2.5 py-1 text-[11px] font-semibold text-[#6E4914] dark:text-[#F4D392] hover:bg-[#F4ECD8] dark:hover:bg-[#352A20] disabled:opacity-50 transition-colors"
                      >
                        <Lightbulb className="w-3 h-3 text-[#D99B43]" />
                        Whisper Hint
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = (pepTalkIndex + 1) % CRUMB_PEP_TALKS.length;
                        setPepTalkIndex(nextIdx);
                        setCrumbLine(CRUMB_PEP_TALKS[nextIdx]);
                      }}
                      className="min-h-[32px] inline-flex items-center gap-1.5 rounded-lg border border-[#D7CAB0] dark:border-[#4B3D30] bg-[#FFFDF7] dark:bg-[#292119] px-2.5 py-1 text-[11px] font-semibold text-[#246A4D] dark:text-[#52B788] hover:bg-[#ECF5F0] dark:hover:bg-[#1E2E26] transition-colors"
                    >
                      <Heart className="w-3 h-3" />
                      Pep Talk
                    </button>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              data-testid="crumb-chat-toggle"
              onClick={() => {
                setCrumbChatOpen((prev) => !prev);
                setCrumbUnread(false);
              }}
              aria-expanded={crumbChatOpen}
              aria-label="Toggle Mr. Crumb chat popup"
              className="pointer-events-auto group relative inline-flex items-center gap-2 rounded-full border-2 border-[#C9B791] dark:border-[#6E563B] bg-[#FFFDF7] dark:bg-[#241C15] pl-2 pr-3.5 py-1.5 shadow-lg hover:border-[#246A4D] dark:hover:border-[#E8B86D] transition-all"
            >
              <MrCrumbSvg
                mood={currentObject.discovered ? 'proud' : 'surprised'}
                className="w-9 h-9 shrink-0 group-hover:scale-105 transition-transform"
              />
              <div className="text-left">
                <p className="font-file-code text-[11px] font-bold text-[#8C5B14] dark:text-[#E8B86D] leading-tight">
                  Mr. Crumb
                </p>
                <p className="text-[10px] text-[#5C5144] dark:text-[#C7BBA4] inline-flex items-center gap-1 leading-tight">
                  <MessageCircle className="w-2.5 h-2.5 text-[#246A4D] dark:text-[#52B788]" />
                  {crumbChatOpen ? 'Hide note' : 'Pigeon chat'}
                </p>
              </div>
              {crumbUnread && !crumbChatOpen && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#246A4D] dark:bg-[#52B788] border-2 border-[#FFFDF7] dark:border-[#241C15]"
                />
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
