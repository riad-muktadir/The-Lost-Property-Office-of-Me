import { useState } from 'react';
import { MrCrumbSvg } from '../assets/svg/MrCrumbSvg';
import { VisitorSvg } from '../assets/svg/VisitorSvg';
import { DECISION_LABELS } from '../data/ethics';
import type {
  NightDefinition,
  ObjectDecision,
  ShelfEntry,
  VisitorScript,
} from '../data/types';

interface VisitorSceneProps {
  night: NightDefinition;
  visitor: VisitorScript;
  onComplete: (entry: ShelfEntry) => Promise<void>;
}

export function VisitorScene({ night, visitor, onComplete }: VisitorSceneProps) {
  const [selectedChoice, setSelectedChoice] = useState('');
  const [customAdvice, setCustomAdvice] = useState('');
  const [responded, setResponded] = useState(false);
  const [decision, setDecision] = useState<ObjectDecision>('keep');
  const [saving, setSaving] = useState(false);

  const finalAdvice = customAdvice.trim() || selectedChoice;

  const closingDialogue =
    (selectedChoice && !customAdvice.trim() && visitor.closingByChoice[selectedChoice]) ||
    visitor.customClosing;

  const handleFinish = async () => {
    setSaving(true);
    try {
      const entry: ShelfEntry = {
        nightNumber: night.nightNumber,
        objectName: visitor.objectName,
        iconId: visitor.iconId,
        answerText: finalAdvice || null,
        skippedQuestion: !finalAdvice,
        trace: 'life_got_busy',
        decision,
        hiddenDuringInspection: false,
        revisitAnswers: [],
        extraMeta: {
          visitorAdvice: finalAdvice || undefined,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await onComplete(entry);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-[#D7CAB0] dark:border-[#342B22] pb-4">
        <p className="text-xs font-file-code text-[#B87C24] dark:text-[#D99B43]">
          NIGHT {String(night.nightNumber).padStart(2, '0')} · COUNTER VISITOR
        </p>
        <h2 className="mt-0.5 text-2xl font-bold text-[#211B15] dark:text-[#F4ECD8]">
          {visitor.visitorName}
        </h2>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5 rounded-xl bg-[#F5EFE2] dark:bg-[#161310] border border-[#D7CAB0] dark:border-[#342B22] p-5">
        <VisitorSvg visitorId={visitor.visitorId} className="w-28 h-28 shrink-0" />
        <div className="space-y-3">
          {visitor.greetingLines.map((line, idx) => (
            <p
              key={idx}
              className="font-story text-lg text-[#211B15] dark:text-[#F4ECD8] leading-relaxed"
            >
              “{line.text}”
            </p>
          ))}
        </div>
      </div>

      {!responded ? (
        <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-5 border border-[#D8C9A9] space-y-4">
          <h3 className="font-story text-xl font-bold">{visitor.promptQuestion}</h3>

          <div className="space-y-2">
            {visitor.suggestedChoices.map((choice) => (
              <button
                key={choice}
                type="button"
                onClick={() => {
                  setSelectedChoice(choice);
                  setCustomAdvice('');
                }}
                className={`w-full min-h-[44px] text-left rounded-lg px-4 py-2.5 text-sm border transition-colors ${
                  selectedChoice === choice && !customAdvice.trim()
                    ? 'bg-[#2E7D5B] text-[#F4ECD8] border-[#2E7D5B]'
                    : 'bg-[#FCF7EC] text-[#211B15] border-[#C9B791] hover:bg-[#EDE2C9]'
                }`}
              >
                {choice}
              </button>
            ))}
          </div>

          <label className="block text-xs font-semibold text-[#5C5144]">
            Or enter your own brief counsel (optional):
            <input
              type="text"
              value={customAdvice}
              onChange={(e) => setCustomAdvice(e.target.value)}
              placeholder="A brief note of quiet encouragement..."
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#BCA982] bg-[#FCF7EC] px-3 py-2 text-sm text-[#211B15]"
            />
          </label>

          <div className="flex flex-wrap justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setResponded(true)}
              className="min-h-[44px] rounded-lg border border-[#8E816C] px-4 py-2 text-sm text-[#473D32] hover:bg-[#E7DBC0] transition-colors"
            >
              Pass Quietly
            </button>
            <button
              type="button"
              onClick={() => setResponded(true)}
              className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] transition-colors"
            >
              Offer Counsel to {visitor.visitorName}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-5 border border-[#D8C9A9] space-y-3">
            {closingDialogue.map((line, i) => (
              <p key={i} className="font-story text-lg leading-relaxed">
                <strong>{visitor.visitorName}:</strong> “{line.text}”
              </p>
            ))}
            <div className="flex items-center gap-3 pt-3 border-t border-[#D8C9A9]">
              <MrCrumbSvg mood="proud" className="w-16 h-16 shrink-0" />
              <p className="text-sm text-[#473D32]">
                <strong>Mr. Crumb:</strong> “{night.closingLines.default.text}”
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#1A1511] p-4 space-y-3">
            <p className="text-xs font-semibold text-[#B87C24] dark:text-[#D99B43]">
              How shall {visitor.objectName} be catalogued upon your shelf?
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {night.allowedDecisions.map((dec) => (
                <button
                  key={dec}
                  type="button"
                  onClick={() => setDecision(dec)}
                  className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold border transition-colors ${
                    decision === dec
                      ? 'bg-[#246A4D] dark:bg-[#2E7D5B] text-[#F4ECD8] border-[#52B788]'
                      : 'bg-[#FFFDF7] dark:bg-[#251F1A] text-[#211B15] dark:text-[#D8CCB8] border-[#D7CAB0] dark:border-[#3B3128]'
                  }`}
                >
                  {DECISION_LABELS[dec].title}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] disabled:opacity-50 transition-colors"
            >
              {saving ? 'Filing...' : 'File Visitor’s Item & Close Shift'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
