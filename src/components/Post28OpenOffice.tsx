import { useState } from 'react';
import { MrCrumbSvg } from '../assets/svg/MrCrumbSvg';
import { POST_28_SURPRISE_PROMPTS } from '../data/reportCopy';

interface Post28OpenOfficeProps {
  clerkName: string;
  bonusShiftsCompleted: number;
  onCompleteBonusShift: () => Promise<void>;
  onOpenReport: () => void;
  onOpenShelf: () => void;
  onOpenLittleThings?: () => void;
}

export function Post28OpenOffice({
  clerkName,
  bonusShiftsCompleted,
  onCompleteBonusShift,
  onOpenReport,
  onOpenShelf,
  onOpenLittleThings,
}: Post28OpenOfficeProps) {
  const prompt =
    POST_28_SURPRISE_PROMPTS[bonusShiftsCompleted % POST_28_SURPRISE_PROMPTS.length];
  const [openBonus, setOpenBonus] = useState(false);
  const [note, setNote] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveBonus = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCompleteBonusShift();
    setNote('');
    setOpenBonus(false);
    setSavedNotice(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FBF7EE] dark:bg-[#1A1511] p-6">
        <MrCrumbSvg mood="proud" className="w-24 h-24 shrink-0" />
        <div className="space-y-2 text-center sm:text-left">
          <p className="text-xs font-file-code text-[#246A4D] dark:text-[#52B788]">
            ALL 28 NIGHTS COMPLETE · ARCHIVE OPEN
          </p>
          <h2 className="font-story text-2xl font-bold">
            Welcome back, {clerkName}
          </h2>
          <p className="text-sm text-[#5C5144] dark:text-[#D5C9B4] leading-relaxed">
            The office remains open. Return whenever something else goes missing—or turns up. You may revisit any shelf entry, read your Monthly Authenticity Report, or open an unscheduled surprise parcel.
          </p>
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-xl border border-[#246A4D]/50 dark:border-[#52B788]/50 bg-[#ECF5F0] dark:bg-[#2E7D5B]/20 p-4 text-sm">
          Mr. Crumb: “{prompt.crumbLine}”
        </div>
      )}

      {!openBonus ? (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setSavedNotice(false);
              setOpenBonus(true);
            }}
            className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#FFFDF7] hover:opacity-95 transition-opacity"
          >
            Open Late-Shift Surprise Parcel
          </button>
          <button
            type="button"
            onClick={onOpenShelf}
            className="min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#251F1A] px-4 py-2 text-sm font-semibold hover:bg-[#EFE6D3] dark:hover:bg-[#312922] transition-colors"
          >
            Revisit Your Shelf
          </button>
          <button
            type="button"
            onClick={onOpenReport}
            className="min-h-[44px] rounded-lg border border-[#B87C24]/60 dark:border-[#D99B43]/60 px-4 py-2 text-sm font-semibold text-[#996317] dark:text-[#E8B86D] hover:bg-[#F5EFE2] dark:hover:bg-[#2B2216] transition-colors"
          >
            View Monthly Report
          </button>
          {onOpenLittleThings && (
            <button
              type="button"
              onClick={onOpenLittleThings}
              className="min-h-[44px] rounded-lg border border-[#6E563B] bg-[#292118] px-4 py-2 text-sm font-semibold text-[#F7D794] hover:bg-[#372C20] transition-colors"
            >
              The Little Things
            </button>
          )}
        </div>
      ) : (
        <form
          onSubmit={handleSaveBonus}
          className="rounded-2xl bg-[#F4ECD8] text-[#211B15] p-6 border border-[#D8C9A9] space-y-4"
        >
          <p className="text-xs font-file-code text-[#5C5144]">{prompt.parcelLabel}</p>
          <h3 className="font-story text-xl font-bold">{prompt.title}</h3>
          <p className="text-sm text-[#3E352B]">{prompt.question}</p>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Record a quiet reflection (or close calmly)..."
            className="w-full rounded-lg border border-[#BCA982] bg-[#FCF7EC] p-3 text-sm text-[#211B15]"
          />
          <div className="flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={() => setOpenBonus(false)}
              className="min-h-[44px] rounded-lg border border-[#8E816C] px-4 py-2 text-sm text-[#473D32]"
            >
              Return to Chute
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-[#246A4D] px-5 py-2 text-sm font-semibold text-[#FFFDF7] hover:opacity-95"
            >
              Stamp Late Shift
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
