import { Wrench, X } from 'lucide-react';
import { NIGHTS } from '../data/nights';
import type { GameMeta } from '../data/types';

interface DevModeDrawerProps {
  open: boolean;
  onClose: () => void;
  meta: GameMeta;
  effectiveToday: string;
  onJumpToNight: (nightNumber: number) => void;
  onAdvanceDay: () => void;
  onResetSimulatedDays: () => void;
  onToggleUnlockAll: () => void;
}

export function DevModeDrawer({
  open,
  onClose,
  meta,
  effectiveToday,
  onJumpToNight,
  onAdvanceDay,
  onResetSimulatedDays,
  onToggleUnlockAll,
}: DevModeDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-drawer-title"
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#246A4D]/50 dark:border-[#52B788]/50 bg-[#FFFDF7] dark:bg-[#141715] p-5 text-[#211B15] dark:text-[#F4ECD8] shadow-2xl space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-[#D7CAB0] dark:border-[#29322C] pb-3">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#246A4D] dark:text-[#52B788]" />
            <h2 id="dev-drawer-title" className="font-story text-lg font-bold">
              Developer & Demo Mode
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close developer drawer"
            className="min-h-[44px] min-w-[44px] rounded-lg border border-[#D7CAB0] dark:border-[#2E3832] flex items-center justify-center hover:bg-[#F5EFE2] dark:hover:bg-[#1E2520]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-[#D7CAB0] dark:border-[#29322C] bg-[#F5EFE2] dark:bg-[#1A1F1C] p-3">
            <p className="text-[#5C5144] dark:text-[#9AA89F]">Effective Calendar Date</p>
            <p className="font-file-code text-sm font-bold mt-1">{effectiveToday}</p>
            <p className="text-[#5C5144] dark:text-[#9AA89F] mt-0.5">
              Offset: +{meta.devSimulatedDayOffset}d
            </p>
          </div>
          <div className="rounded-xl border border-[#D7CAB0] dark:border-[#29322C] bg-[#F5EFE2] dark:bg-[#1A1F1C] p-3 flex flex-col justify-between gap-2">
            <p className="text-[#5C5144] dark:text-[#9AA89F]">Simulate Real Calendar Day</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onAdvanceDay}
                className="flex-1 min-h-[40px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-3 py-1.5 font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D]"
              >
                +1 Day
              </button>
              <button
                type="button"
                onClick={onResetSimulatedDays}
                className="min-h-[40px] rounded-lg border border-[#C9B791] dark:border-[#3B4640] px-2.5 py-1.5 text-[#473D32] dark:text-[#C7BBA4] hover:bg-[#EDE2C9] dark:hover:bg-[#232A25]"
              >
                Reset
              </button>
            </div>
          </div>
          <div className="rounded-xl border border-[#D7CAB0] dark:border-[#29322C] bg-[#F5EFE2] dark:bg-[#1A1F1C] p-3 flex flex-col justify-between gap-2">
            <p className="text-[#5C5144] dark:text-[#9AA89F]">Daily Lock Override</p>
            <button
              type="button"
              onClick={onToggleUnlockAll}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 font-semibold border ${
                meta.devUnlockAll
                  ? 'bg-[#D99B43] text-[#211B15] border-[#D99B43]'
                  : 'bg-[#FFFDF7] dark:bg-[#232A25] text-[#211B15] dark:text-[#F4ECD8] border-[#C9B791] dark:border-[#3B4640]'
              }`}
            >
              {meta.devUnlockAll ? 'All 28 Nights Unlocked' : 'Unlock All Nights'}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#5C5144] dark:text-[#9AA89F]">
            Jump directly to any night (1–28) for verification or demonstrations:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {NIGHTS.map((n) => (
              <button
                key={n.nightNumber}
                type="button"
                onClick={() => {
                  onJumpToNight(n.nightNumber);
                  onClose();
                }}
                className={`min-h-[48px] text-left rounded-lg px-3 py-2 border text-xs transition-colors ${
                  n.isInspectionNight
                    ? 'bg-[#FBF3E2] dark:bg-[#2A2218] border-[#D99B43]/60 text-[#211B15] dark:text-[#F4ECD8] hover:bg-[#F4E6C8] dark:hover:bg-[#382D20]'
                    : 'bg-[#F5EFE2] dark:bg-[#1A1F1C] border-[#D7CAB0] dark:border-[#2E3832] text-[#211B15] dark:text-[#DCE5DF] hover:bg-[#EDE2C9] dark:hover:bg-[#242C27]'
                }`}
              >
                <span className="block font-file-code text-[#246A4D] dark:text-[#52B788]">
                  Night {String(n.nightNumber).padStart(2, '0')}
                </span>
                <span className="block truncate font-medium">{n.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
