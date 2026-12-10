import { Lock, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import { ETHICS_AND_PRIVACY } from '../data/ethics';

interface RulesAndPrivacyModalProps {
  open: boolean;
  onClose: () => void;
  clerkName?: string;
}

export function RulesAndPrivacyModal({
  open,
  onClose,
  clerkName,
}: RulesAndPrivacyModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-privacy-modal-title"
    >
      <div className="w-[94vw] md:w-[66vw] max-w-5xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[#D7CAB0] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#1B1713] text-[#211B15] dark:text-[#F4ECD8] shadow-2xl">
        {/* Top Accent Strip */}
        <div className="px-6 py-4 border-b border-[#E6DAC2] dark:border-[#342B22] flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="font-file-code text-xs font-semibold text-[#246A4D] dark:text-[#52B788]">
              NIGHT SHIFT CHARTER
            </p>
            <h2
              id="rules-privacy-modal-title"
              className="font-story text-2xl font-bold tracking-tight text-balance"
            >
              {clerkName ? `Welcome, ${clerkName}` : 'Office Rules & Privacy'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules and privacy notice"
            className="min-h-[40px] min-w-[40px] rounded-lg border border-[#D7CAB0] dark:border-[#3B3128] flex items-center justify-center hover:bg-[#F5EFE2] dark:hover:bg-[#2A231C] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Wide 2-Column Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
          {/* Left Column: House Rules */}
          <section className="md:col-span-6 flex flex-col justify-between rounded-xl border border-[#E6DAC2] dark:border-[#342B22] bg-[#FAF6EC] dark:bg-[#14110E] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#211B15] dark:text-[#F4ECD8]">
              <Sparkles className="w-4 h-4 text-[#B87C24] dark:text-[#E8B86D] shrink-0" />
              <h3>{ETHICS_AND_PRIVACY.rulesTitle}</h3>
            </div>
            <ol className="space-y-3 text-sm flex-1 flex flex-col justify-center">
              {ETHICS_AND_PRIVACY.rules.map((rule, idx) => (
                <li key={rule} className="flex items-start gap-3 leading-relaxed">
                  <span className="font-file-code text-xs font-bold text-[#246A4D] dark:text-[#52B788] pt-0.5 tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span className="text-[#3E352B] dark:text-[#E5DAC4]">{rule}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Right Column: Privacy & Reflective Notice */}
          <div className="md:col-span-6 flex flex-col gap-4 justify-between">
            <section className="space-y-2 rounded-xl border border-[#E6DAC2] dark:border-[#342B22] bg-[#FAF6EC] dark:bg-[#14110E] p-5 flex-1">
              <div className="flex items-center gap-2 text-sm font-bold text-[#246A4D] dark:text-[#52B788]">
                <Lock className="w-4 h-4 shrink-0" />
                <h3>Privacy & Account Ownership</h3>
              </div>
              <p className="text-xs leading-relaxed text-[#473D32] dark:text-[#CFC3AD]">
                {ETHICS_AND_PRIVACY.mediaPrivacyWarning}
              </p>
              <p className="text-xs leading-relaxed text-[#473D32] dark:text-[#CFC3AD]">
                You can update your profile preferences, export a full backup, or clear your ledger anytime from Account Settings.
              </p>
            </section>

            <section className="space-y-1.5 rounded-xl bg-[#F4ECD8] dark:bg-[#231D17] border border-[#D8C9A9] dark:border-[#3B3128] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#211B15] dark:text-[#F4ECD8]">
                <ShieldCheck className="w-4 h-4 text-[#246A4D] dark:text-[#52B788] shrink-0" />
                <h3>{ETHICS_AND_PRIVACY.notTherapyTitle}</h3>
              </div>
              <p className="text-xs leading-relaxed text-[#3E352B] dark:text-[#D5C9B4]">
                {ETHICS_AND_PRIVACY.notTherapyBody} {ETHICS_AND_PRIVACY.counsellingNote}
              </p>
            </section>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-6 py-4 border-t border-[#E6DAC2] dark:border-[#342B22] flex flex-wrap items-center justify-between gap-3 bg-[#FAF6EC]/70 dark:bg-[#16120F]">
          <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
            Please review the house charter and privacy promise before opening tonight’s parcel.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[42px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-6 py-2 text-sm font-semibold text-[#FFFDF7] hover:opacity-95 transition-opacity whitespace-nowrap"
          >
            I Understand · Enter Desk
          </button>
        </div>
      </div>
    </div>
  );
}
