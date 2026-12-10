import { Volume2 } from 'lucide-react';
import { useState } from 'react';
import { MrCrumbSvg } from '../assets/svg/MrCrumbSvg';
import { ObjectIconSvg } from '../assets/svg/ObjectIconSvg';
import type {
  ComplaintRecord,
  ComplaintReplyType,
  ComplaintScript,
} from '../data/types';

interface ComplaintsCounterProps {
  script: ComplaintScript;
  nightNumber: number;
  onResolved: (record: ComplaintRecord, radioLine?: string) => Promise<void>;
}

type StandardComplaintReplyKey = 'apologise' | 'negotiate' | 'wait' | 'changed_okay';

const REPLY_ORDER: StandardComplaintReplyKey[] = [
  'apologise',
  'negotiate',
  'wait',
  'changed_okay',
];

export function ComplaintsCounter({
  script,
  nightNumber,
  onResolved,
}: ComplaintsCounterProps) {
  const [selectedReply, setSelectedReply] = useState<StandardComplaintReplyKey | null>(null);
  const [radioLine, setRadioLine] = useState('');
  const [broadcastLine, setBroadcastLine] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleBroadcast = () => {
    const trimmed = radioLine.trim();
    if (!trimmed) return;
    setBroadcastLine(trimmed);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(
          `And now, live from Shelf B: ${trimmed}`
        );
        utter.rate = 0.96;
        utter.pitch = 0.92;
        window.speechSynthesis.speak(utter);
      } catch {
        // Silent visual broadcast remains visible if speech synthesis fails
      }
    }
  };

  const replyOutcome = selectedReply ? script.replies[selectedReply] : null;

  const handleStamp = async () => {
    if (!selectedReply && !broadcastLine) return;
    setSaving(true);
    try {
      const record: ComplaintRecord = {
        id: `complaint_n${nightNumber}_${script.id}`,
        nightNumber,
        objectNight: script.objectNight,
        replyType: script.mode === 'radio_announcer' && broadcastLine ? 'radio_announcer' : selectedReply ?? 'negotiate',
        replyText: broadcastLine || replyOutcome?.label,
        stampLabel: replyOutcome?.crumbStampLabel ?? 'BROADCAST FILED',
        resolvedAt: new Date().toISOString(),
      };
      await onResolved(record, broadcastLine ?? undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D7CAB0] dark:border-[#5A4634] bg-[#F5EFE2] dark:bg-[#1D1712] p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-4 border-b border-[#D7CAB0] dark:border-[#342B22] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-xl bg-[#FCF7EC] dark:bg-[#F4ECD8] border border-[#D8C9A9] flex items-center justify-center shrink-0">
            <ObjectIconSvg iconId={script.iconId} className="w-10 h-10" />
          </div>
          <div>
            <p className="text-xs font-file-code text-[#B87C24] dark:text-[#E8B86D]">
              COMPLAINTS COUNTER
            </p>
            <h3 className="font-story text-xl font-bold text-[#211B15] dark:text-[#F4ECD8]">
              {script.objectTitle}
            </h3>
            <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">{script.personality}</p>
          </div>
        </div>
        <MrCrumbSvg mood="surprised" className="w-16 h-16 shrink-0" />
      </div>

      <div className="rounded-xl bg-[#FFFDF7] dark:bg-[#F4ECD8] text-[#211B15] p-4 sm:p-5 border border-[#D8C9A9]">
        <p className="font-story text-lg leading-relaxed">“{script.openingComplaint}”</p>
      </div>

      {script.mode === 'radio_announcer' && (
        <div className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#15120F] p-4 space-y-3">
          <label
            htmlFor="radio-honest-input"
            className="block text-xs font-semibold text-[#246A4D] dark:text-[#52B788]"
          >
            Enter one candid sentence for the Quiet Radio
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="radio-honest-input"
              type="text"
              value={radioLine}
              onChange={(e) => setRadioLine(e.target.value)}
              placeholder="Write one understated truth kept quiet..."
              className="flex-1 min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FAF6EC] dark:bg-[#1E1915] px-3 py-2 text-sm text-[#211B15] dark:text-[#F4ECD8]"
            />
            <button
              type="button"
              disabled={!radioLine.trim()}
              onClick={handleBroadcast}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#D99B43] px-4 py-2 text-sm font-semibold text-[#211B15] hover:bg-[#E5AC58] disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4" />
              <span>Broadcast On Air</span>
            </button>
          </div>

          {broadcastLine && (
            <div className="rounded-lg bg-[#246A4D]/10 dark:bg-[#2E7D5B]/20 border border-[#246A4D] dark:border-[#52B788] p-3 text-sm text-[#211B15] dark:text-[#F4ECD8]">
              <p className="text-xs font-file-code text-[#246A4D] dark:text-[#52B788] mb-1">
                ON AIR · ARCHIVE RADIO DISPATCH
              </p>
              <p className="font-story italic">
                “Good evening, listeners. Our clerk wishes to place on record: ‘{broadcastLine}’ — and not a moment too soon.”
              </p>
            </div>
          )}
        </div>
      )}

      {/* Reply options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {REPLY_ORDER.map((replyKey) => {
          const opt = script.replies[replyKey];
          const active = selectedReply === replyKey;
          return (
            <button
              key={replyKey}
              type="button"
              onClick={() => setSelectedReply(replyKey)}
              className={`min-h-[48px] text-left rounded-xl px-4 py-3 text-sm font-medium border transition-colors ${
                active
                  ? 'bg-[#246A4D] dark:bg-[#2E7D5B] text-[#F4ECD8] border-[#52B788]'
                  : 'bg-[#FFFDF7] dark:bg-[#251F1A] text-[#211B15] dark:text-[#E5DAC2] border-[#D7CAB0] dark:border-[#3B3128] hover:bg-[#EDE2C9] dark:hover:bg-[#312922]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {replyOutcome && (
        <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-5 border border-[#D8C9A9] space-y-3">
          <p className="font-story text-base leading-relaxed">
            <strong>{script.objectTitle}:</strong> “{replyOutcome.objectReaction}”
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#D8C9A9]">
            <p className="text-xs text-[#473D32]">
              <strong>Mr. Crumb:</strong> {replyOutcome.crumbRemark}
            </p>
            <span className="border-2 border-[#B54135] px-2 py-0.5 font-file-code text-xs font-bold text-[#B54135]">
              {replyOutcome.crumbStampLabel}
            </span>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving || (!selectedReply && !broadcastLine)}
          onClick={handleStamp}
          className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] disabled:opacity-45 transition-colors"
        >
          {saving ? 'Filing Form...' : 'Stamp Complaint Form'}
        </button>
      </div>
    </div>
  );
}
