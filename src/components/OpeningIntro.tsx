import { useState } from 'react';
import { MrCrumbSvg } from '../assets/svg/MrCrumbSvg';
import { OfficeHeaderLamp } from '../assets/svg/OfficeBackdrop';
import { OPENING_NIGHT_INTRO } from '../data/characters';
import { ETHICS_AND_PRIVACY } from '../data/ethics';

interface OpeningIntroProps {
  defaultClerkName: string;
  onStartShift: (clerkName: string) => void;
}

export function OpeningIntro({ defaultClerkName, onStartShift }: OpeningIntroProps) {
  const [step, setStep] = useState<'welcome' | 'rules'>('welcome');
  const [clerkName, setClerkName] = useState(defaultClerkName || '');

  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1E1915] p-6 sm:p-8 shadow-sm">
      <div className="flex items-start justify-between gap-4 border-b border-[#E6DAC2] dark:border-[#342B22] pb-5">
        <div>
          <p className="text-xs font-file-code text-[#246A4D] dark:text-[#52B788]">
            SHIFT ORIENTATION
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold">
            Welcome to the Office
          </h1>
        </div>
        <OfficeHeaderLamp className="w-24 h-14 shrink-0" />
      </div>

      <div className="mt-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="shrink-0 rounded-xl bg-[#F5EFE2] dark:bg-[#15120F] border border-[#D7CAB0] dark:border-[#342B22] p-3">
          <MrCrumbSvg
            mood={step === 'rules' ? 'surprised' : 'sleepy'}
            className="w-28 h-28"
          />
        </div>

        {step === 'welcome' ? (
          <div className="space-y-4">
            {OPENING_NIGHT_INTRO.welcomeLines.map((line, i) => (
              <p
                key={i}
                className={
                  line.speaker === 'Narrator'
                    ? 'text-sm italic text-[#5C5144] dark:text-[#C7BBA4] leading-relaxed'
                    : 'font-story text-lg leading-relaxed'
                }
              >
                {line.speaker === 'Mr. Crumb' && (
                  <span className="block text-xs font-sans font-semibold text-[#B87C24] dark:text-[#D99B43] mb-1">
                    Mr. Crumb
                  </span>
                )}
                {line.text}
              </p>
            ))}

            <div className="pt-2">
              <label
                htmlFor="clerk-name-input"
                className="block text-xs font-semibold text-[#5C5144] dark:text-[#E5DAC2] mb-1.5"
              >
                Name on your desk badge
              </label>
              <input
                id="clerk-name-input"
                type="text"
                maxLength={32}
                value={clerkName}
                onChange={(e) => setClerkName(e.target.value)}
                placeholder="Night Clerk"
                className="w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#14110E] px-3.5 py-2 text-base"
              />
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setStep('rules')}
                className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#FFFDF7] hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                Review the House Charter
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-5 border border-[#D8C9A9]">
              <h2 className="font-story text-lg font-bold">
                {ETHICS_AND_PRIVACY.rulesTitle}
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed">
                {ETHICS_AND_PRIVACY.rules.map((rule, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-file-code font-semibold text-[#246A4D]">
                      {idx + 1}.
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 pt-3 border-t border-[#D8C9A9] text-xs text-[#5C5144]">
                {ETHICS_AND_PRIVACY.notTherapyBody}
              </p>
            </div>

            <p className="font-story text-base leading-relaxed">
              <span className="block text-xs font-sans font-semibold text-[#B87C24] dark:text-[#D99B43] mb-1">
                Mr. Crumb
              </span>
              {OPENING_NIGHT_INTRO.parcelArrivalLine.text}
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onStartShift(clerkName)}
                className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#FFFDF7] hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                Begin Night 01
              </button>
              <button
                type="button"
                onClick={() => setStep('welcome')}
                className="min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-2 text-sm hover:bg-[#EFE6D3] dark:hover:bg-[#28221D] transition-colors whitespace-nowrap"
              >
                Back
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
