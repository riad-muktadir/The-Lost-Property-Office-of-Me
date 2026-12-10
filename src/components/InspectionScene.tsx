import { Eye, EyeOff } from 'lucide-react';
import { useMemo, useState } from 'react';
import { InspectorPidgeSvg } from '../assets/svg/InspectorPidgeSvg';
import { MrCrumbSvg } from '../assets/svg/MrCrumbSvg';
import { ObjectIconSvg } from '../assets/svg/ObjectIconSvg';
import { INSPECTION_SCRIPTS } from '../data/characters';
import { COMPLAINT_SCRIPTS } from '../data/complaints';
import type {
  ComplaintRecord,
  InspectionRecord,
  NightDefinition,
  NightScriptOverride,
  ShelfEntry,
} from '../data/types';
import { ComplaintsCounter } from './ComplaintsCounter';

interface InspectionSceneProps {
  night: NightDefinition;
  override?: NightScriptOverride;
  entries: ShelfEntry[];
  complaints: ComplaintRecord[];
  onToggleHide: (nightNumber: number) => Promise<void>;
  onRevisit: (nightNumber: number, newText: string) => Promise<void>;
  onRecordComplaint: (record: ComplaintRecord) => Promise<void>;
  onRecordInspection: (record: InspectionRecord) => Promise<void>;
  onComplete: (entry: ShelfEntry) => Promise<void>;
  onOpenReport?: () => void;
}

export function InspectionScene({
  night,
  override,
  entries,
  complaints,
  onToggleHide,
  onRevisit,
  onRecordComplaint,
  onRecordInspection,
  onComplete,
  onOpenReport,
}: InspectionSceneProps) {
  const inspectionDay = night.nightNumber as 7 | 14 | 21 | 28;
  const baseScript = INSPECTION_SCRIPTS[inspectionDay];
  const script = {
    ...baseScript,
    title: night.title || baseScript.title,
    pidgeClosing: override?.pidgeClosing?.trim() || baseScript.pidgeClosing,
    stampText: override?.stampText?.trim() || baseScript.stampText,
  };
  const complaintScript = COMPLAINT_SCRIPTS[inspectionDay];
  const alreadyResolvedComplaint = Boolean(
    complaintScript && complaints.some((c) => c.nightNumber === inspectionDay)
  );

  const [step, setStep] = useState<'audit' | 'complaint' | 'stamp'>('audit');
  const [selectedRevisitNight, setSelectedRevisitNight] = useState<number | null>(
    entries[0]?.nightNumber ?? null
  );
  const [revisitNote, setRevisitNote] = useState('');
  const [revisitSaved, setRevisitSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const shelfObjects = useMemo(
    () => entries.filter((e) => e.nightNumber !== night.nightNumber),
    [entries, night.nightNumber]
  );

  const week1Entry = useMemo(
    () => shelfObjects.find((e) => e.nightNumber <= 6) ?? shelfObjects[0],
    [shelfObjects]
  );

  const handleSaveRevisit = async () => {
    if (!selectedRevisitNight || !revisitNote.trim()) return;
    await onRevisit(selectedRevisitNight, revisitNote.trim());
    setRevisitNote('');
    setRevisitSaved(true);
  };

  const handleFinishInspection = async () => {
    setSaving(true);
    try {
      const hiddenNights = shelfObjects
        .filter((e) => e.hiddenDuringInspection)
        .map((e) => e.nightNumber);
      const shownNights = shelfObjects
        .filter((e) => !e.hiddenDuringInspection)
        .map((e) => e.nightNumber);

      await onRecordInspection({
        nightNumber: inspectionDay,
        hiddenNights,
        shownNights,
        revisitedNight: revisitSaved && selectedRevisitNight ? selectedRevisitNight : undefined,
        comparedWeek1And3: inspectionDay === 21,
        pidgeNote: script.pidgeClosing,
        completedAt: new Date().toISOString(),
      });

      await onComplete({
        nightNumber: night.nightNumber,
        objectName: night.defaultObjectName,
        iconId: 'stamp',
        answerText: script.stampText,
        skippedQuestion: false,
        trace: null,
        decision: 'keep',
        hiddenDuringInspection: false,
        revisitAnswers: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      if (inspectionDay === 28 && onOpenReport) {
        onOpenReport();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-[#D7CAB0] dark:border-[#342B22] pb-4">
        <p className="text-xs font-file-code text-[#B87C24] dark:text-[#D99B43]">
          NIGHT {String(night.nightNumber).padStart(2, '0')} · INSPECTION DAY
        </p>
        <h2 className="mt-0.5 text-2xl font-bold text-[#211B15] dark:text-[#F4ECD8]">
          {script.title}
        </h2>
      </div>

      {/* Characters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex items-center gap-4 rounded-xl bg-[#F5EFE2] dark:bg-[#161310] border border-[#D7CAB0] dark:border-[#342B22] p-4">
          <InspectorPidgeSvg mood="clipboard" className="w-20 h-20 shrink-0" />
          <div>
            <p className="text-xs font-semibold text-[#B87C24] dark:text-[#D99B43]">
              Inspector Pidge
            </p>
            <p className="font-story text-base text-[#211B15] dark:text-[#F4ECD8] leading-relaxed">
              “{script.pidgeOpening}”
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl bg-[#F5EFE2] dark:bg-[#161310] border border-[#D7CAB0] dark:border-[#342B22] p-4">
          <MrCrumbSvg
            mood={inspectionDay === 28 ? 'proud' : 'surprised'}
            className="w-20 h-20 shrink-0"
          />
          <div>
            <p className="text-xs font-semibold text-[#246A4D] dark:text-[#52B788]">
              Mr. Crumb
            </p>
            <p className="font-story text-base text-[#211B15] dark:text-[#F4ECD8] leading-relaxed">
              “{night.introLines[0]?.text || script.crumbPanic}”
            </p>
          </div>
        </div>
      </div>

      {step === 'audit' && (
        <div className="space-y-5">
          {/* Show or hide behind velvet curtain */}
          <div className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#1A1511] p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-story text-lg font-bold text-[#211B15] dark:text-[#F4ECD8]">
                Determine what Inspector Pidge observes upon the shelf
              </h3>
              <span className="text-xs text-[#5C5144] dark:text-[#B5A892]">
                Curtain concealment remains strictly discretionary
              </span>
            </div>

            {shelfObjects.length === 0 ? (
              <p className="text-sm text-[#5C5144] dark:text-[#C7BBA4]">
                No objects reside on the shelf yet—Pidge inspects the freshly dusted timber.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {shelfObjects.map((item) => (
                  <button
                    key={item.nightNumber}
                    type="button"
                    onClick={() => void onToggleHide(item.nightNumber)}
                    className={`min-h-[56px] flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 border text-left transition-colors ${
                      item.hiddenDuringInspection
                        ? 'bg-[#EAE0CC] dark:bg-[#14110E] border-[#D0C1A5] dark:border-[#4E4135] text-[#6F6456] dark:text-[#9E927E]'
                        : 'bg-[#FFFDF7] dark:bg-[#251F1A] border-[#246A4D]/50 dark:border-[#52B788]/50 text-[#211B15] dark:text-[#F4ECD8]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-md bg-[#F4ECD8] border border-[#D8C9A9] flex items-center justify-center shrink-0">
                        <ObjectIconSvg iconId={item.iconId} className="w-7 h-7" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{item.objectName}</p>
                        <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">
                          {item.hiddenDuringInspection ? 'Behind curtain' : 'Displayed on shelf'}
                        </p>
                      </div>
                    </div>
                    {item.hiddenDuringInspection ? (
                      <EyeOff className="w-4 h-4 shrink-0 text-[#6F6456] dark:text-[#B5A892]" />
                    ) : (
                      <Eye className="w-4 h-4 shrink-0 text-[#246A4D] dark:text-[#52B788]" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Nights 14 & 21 revisit / Week 1 vs Week 3 comparison */}
          {(inspectionDay === 14 || inspectionDay === 21) && shelfObjects.length > 0 && (
            <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-5 border border-[#D8C9A9] space-y-3">
              <p className="text-xs font-file-code text-[#246A4D]">
                {inspectionDay === 21 ? 'WEEK 1 VS WEEK 3 COMPARISON' : 'OPTIONAL RE-EXAMINATION'}
              </p>
              <p className="text-sm font-semibold">{script.specialPrompt}</p>

              {inspectionDay === 21 && week1Entry && (
                <div className="rounded-lg bg-[#E9DEC4] p-3 text-sm">
                  <span className="block text-xs font-file-code text-[#5C5144]">
                    Week 1 ({week1Entry.objectName})
                  </span>
                  <span>
                    {week1Entry.answerText || 'Filed quietly in Week 1.'}
                  </span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Choose an object to revisit"
                  value={selectedRevisitNight ?? ''}
                  onChange={(e) => setSelectedRevisitNight(Number(e.target.value))}
                  className="min-h-[44px] rounded-lg border border-[#BCA982] bg-[#FCF7EC] px-3 py-2 text-sm text-[#211B15]"
                >
                  {shelfObjects.map((o) => (
                    <option key={o.nightNumber} value={o.nightNumber}>
                      #{o.nightNumber} · {o.objectName}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={revisitNote}
                  onChange={(e) => setRevisitNote(e.target.value)}
                  placeholder="Has perspective shifted? (optional)"
                  className="flex-1 min-h-[44px] rounded-lg border border-[#BCA982] bg-[#FCF7EC] px-3 py-2 text-sm text-[#211B15]"
                />
                <button
                  type="button"
                  disabled={!revisitNote.trim()}
                  onClick={handleSaveRevisit}
                  className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-4 py-2 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] disabled:opacity-45 transition-colors whitespace-nowrap"
                >
                  Update Note
                </button>
              </div>
              {revisitSaved && (
                <p className="text-xs font-semibold text-[#246A4D]">
                  Amended annotation recorded cleanly upon your shelf.
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setStep(
                  complaintScript && !alreadyResolvedComplaint ? 'complaint' : 'stamp'
                )
              }
              className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] transition-colors"
            >
              {complaintScript && !alreadyResolvedComplaint
                ? 'Proceed to Complaints Counter'
                : 'Receive Inspection Stamp'}
            </button>
          </div>
        </div>
      )}

      {step === 'complaint' && complaintScript && (
        <ComplaintsCounter
          script={complaintScript}
          nightNumber={inspectionDay}
          onResolved={async (record) => {
            await onRecordComplaint(record);
            setStep('stamp');
          }}
        />
      )}

      {step === 'stamp' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-6 border border-[#D8C9A9] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-story text-lg font-bold">Inspector Pidge’s Review Note</p>
              <span className="border-2 border-[#B54135] px-3 py-1 font-file-code text-xs font-bold text-[#B54135] -rotate-2">
                {script.stampText}
              </span>
            </div>
            <p className="font-story text-lg leading-relaxed">“{script.pidgeClosing}”</p>
            <p className="text-sm text-[#473D32]">
              <strong>Mr. Crumb:</strong> “{night.closingLines.default.text}”
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleFinishInspection}
              className="min-h-[44px] rounded-lg bg-[#2E7D5B] px-6 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#38946D] disabled:opacity-50 transition-colors"
            >
              {inspectionDay === 28
                ? 'Open Monthly Authenticity Report'
                : 'Close Inspection Shift'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
