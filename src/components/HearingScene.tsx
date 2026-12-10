import { useMemo, useState } from 'react';
import { MrCrumbSvg } from '../assets/svg/MrCrumbSvg';
import { ObjectIconSvg } from '../assets/svg/ObjectIconSvg';
import {
  HEARING_FINAL_REPLIES,
  HEARING_LINE_BY_DECISION,
} from '../data/complaints';
import type { ComplaintRecord, NightDefinition, ShelfEntry } from '../data/types';

interface HearingSceneProps {
  night: NightDefinition;
  entries: ShelfEntry[];
  onRecordComplaint: (record: ComplaintRecord) => Promise<void>;
  onComplete: (entry: ShelfEntry) => Promise<void>;
}

export function HearingScene({
  night,
  entries,
  onRecordComplaint,
  onComplete,
}: HearingSceneProps) {
  const hearingItems = useMemo(() => {
    const objectItems = entries.filter(
      (e) => e.nightNumber !== 7 && e.nightNumber !== 14 && e.nightNumber !== 21 && e.nightNumber !== 26 && e.nightNumber !== 28
    );
    if (objectItems.length > 0) return objectItems.slice(0, 6);
    // Fallback item if user jumped straight to Night 26 in Dev Mode
    return [
      {
        nightNumber: 1,
        objectName: 'Muddy Boot',
        iconId: 'boot' as const,
        answerText: null,
        skippedQuestion: true,
        trace: null,
        decision: 'keep' as const,
        hiddenDuringInspection: false,
        revisitAnswers: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  }, [entries]);

  const [replies, setReplies] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);

  const allAnswered = hearingItems.every((item) => Boolean(replies[item.nightNumber]));

  const handleCloseHearing = async () => {
    setSaving(true);
    try {
      for (const item of hearingItems) {
        await onRecordComplaint({
          id: `hearing_n26_obj${item.nightNumber}`,
          nightNumber: 26,
          objectNight: item.nightNumber,
          replyType: 'hearing',
          replyText: replies[item.nightNumber] ?? 'Heard with thanks',
          stampLabel: 'HEARING ADJOURNED',
          resolvedAt: new Date().toISOString(),
        });
      }

      await onComplete({
        nightNumber: night.nightNumber,
        objectName: 'Hearing Gavel',
        iconId: 'stamp',
        answerText: `${hearingItems.length} shelf objects heard and answered.`,
        skippedQuestion: false,
        trace: 'put_it_down',
        decision: 'keep',
        hiddenDuringInspection: false,
        revisitAnswers: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-[#D7CAB0] dark:border-[#342B22] pb-4">
        <p className="text-xs font-file-code text-[#B87C24] dark:text-[#D99B43]">
          NIGHT 26 · FULL COMPLAINTS HEARING
        </p>
        <h2 className="mt-0.5 text-2xl font-bold text-[#211B15] dark:text-[#F4ECD8]">
          {night.title}
        </h2>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl bg-[#F5EFE2] dark:bg-[#161310] border border-[#D7CAB0] dark:border-[#342B22] p-5">
        <MrCrumbSvg mood="surprised" className="w-24 h-24 shrink-0" />
        <p className="font-story text-lg text-[#211B15] dark:text-[#F4ECD8] leading-relaxed">
          “Order in the chamber. Each archived item on the docket is allotted one statement, and the night clerk renders one considered reply.”
        </p>
      </div>

      <div className="space-y-4">
        {hearingItems.map((item) => {
          const decision = item.decision ?? 'keep';
          const statement = HEARING_LINE_BY_DECISION[decision];
          const chosen = replies[item.nightNumber];

          return (
            <div
              key={item.nightNumber}
              className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-5 border border-[#D8C9A9] space-y-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-[#E3D6B8] flex items-center justify-center shrink-0">
                  <ObjectIconSvg iconId={item.iconId} className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-xs font-file-code text-[#5C5144]">
                    NIGHT {String(item.nightNumber).padStart(2, '0')} WITNESS
                  </p>
                  <h3 className="font-story text-lg font-bold">{item.objectName}</h3>
                </div>
              </div>

              <p className="text-sm italic text-[#3E352B]">“{statement}”</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {HEARING_FINAL_REPLIES.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setReplies((prev) => ({
                        ...prev,
                        [item.nightNumber]: opt.label,
                      }))
                    }
                    className={`min-h-[44px] text-left rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors ${
                      chosen === opt.label
                        ? 'bg-[#2E7D5B] text-[#F4ECD8] border-[#2E7D5B]'
                        : 'bg-[#FCF7EC] text-[#211B15] border-[#C9B791] hover:bg-[#EDE2C9]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleCloseHearing}
          disabled={saving}
          className="min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-2 text-sm text-[#473D32] dark:text-[#D8CCB8] hover:bg-[#EDE2C9] dark:hover:bg-[#28221D] transition-colors"
        >
          Adjourn Quietly
        </button>
        <button
          type="button"
          disabled={saving || !allAnswered}
          onClick={handleCloseHearing}
          className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] disabled:opacity-45 transition-colors"
        >
          {saving ? 'Adjourning...' : 'Bang Gavel & Close Hearing'}
        </button>
      </div>
    </div>
  );
}
