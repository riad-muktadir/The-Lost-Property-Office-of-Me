import { useState } from 'react';
import { MrCrumbSvg } from '../assets/svg/MrCrumbSvg';
import { ALL_OBJECT_ICONS, ObjectIconSvg } from '../assets/svg/ObjectIconSvg';
import { VisitSceneArtSvg } from '../assets/svg/VisitSceneArtSvg';
import { WEEKDAY_GREETINGS } from '../data/characters';
import { DECISION_LABELS, TRACE_OPTIONS } from '../data/ethics';
import type {
  CrumbMood,
  MissionRecord,
  NightDefinition,
  ObjectDecision,
  ObjectIconId,
  ShelfEntry,
  TraceReason,
} from '../data/types';
import { addDaysToDateString, getWeekdayIndex } from '../utils/unlockLogic';
import { PhotoVoiceAttachments } from './MediaWidgets';

type Step = 'receive' | 'question' | 'create' | 'trace' | 'decide' | 'close';

interface NightlyFlowProps {
  userId?: string;
  night: NightDefinition;
  clerkName: string;
  effectiveToday: string;
  existingEntries: ShelfEntry[];
  onSaveMedia: (nightNumber: number, kind: 'photo' | 'voice', blob: Blob, mimeType: string) => Promise<string>;
  onComplete: (
    entry: ShelfEntry,
    mission?: MissionRecord | null,
    compassWords?: [string, string, string] | null
  ) => Promise<void>;
}

const DREAM_MEANINGS = [
  'Calm and quiet',
  'Adventure and curiosity',
  'Looking after something small',
  'Freedom without a schedule',
];

export function NightlyFlow({
  userId,
  night,
  clerkName,
  effectiveToday,
  existingEntries,
  onSaveMedia,
  onComplete,
}: NightlyFlowProps) {
  const existing = existingEntries.find((e) => e.nightNumber === night.nightNumber);

  const [step, setStep] = useState<Step>('receive');
  const [answerText, setAnswerText] = useState(existing?.answerText ?? '');
  const [skippedQuestion, setSkippedQuestion] = useState(existing?.skippedQuestion ?? false);
  const [objectName, setObjectName] = useState(existing?.objectName ?? night.defaultObjectName);
  const [iconId, setIconId] = useState<ObjectIconId>(existing?.iconId ?? night.defaultIcon);
  const [trace, setTrace] = useState<TraceReason | null>(existing?.trace ?? null);
  const [decision, setDecision] = useState<ObjectDecision | null>(
    existing?.decision ?? (night.allowedDecisions.length === 1 ? night.allowedDecisions[0] : null)
  );

  // Special night fields
  const [unsentReply, setUnsentReply] = useState(existing?.extraMeta?.unsentCompletedText ?? '');
  const [dreamMeaning, setDreamMeaning] = useState(existing?.extraMeta?.dreamMeaning ?? '');
  const [compassWord1, setCompassWord1] = useState(existing?.extraMeta?.compassWords?.[0] ?? '');
  const [compassWord2, setCompassWord2] = useState(existing?.extraMeta?.compassWords?.[1] ?? '');
  const [compassWord3, setCompassWord3] = useState(existing?.extraMeta?.compassWords?.[2] ?? '');
  const [boxCardText, setBoxCardText] = useState(existing?.extraMeta?.boxCardText ?? '');
  const [customMissionPrompt, setCustomMissionPrompt] = useState(
    night.missionTemplate?.prompt ?? 'Take five quiet minutes for this item this week.'
  );

  // Media attachments (photo + 5s voice note)
  const [pendingPhoto, setPendingPhoto] = useState<{
    blob: Blob;
    mimeType: string;
    previewUrl: string;
  } | null>(null);
  const [pendingVoice, setPendingVoice] = useState<{
    blob: Blob;
    mimeType: string;
    previewUrl: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const weekdayGreeting = WEEKDAY_GREETINGS[getWeekdayIndex(effectiveToday)] ?? '';

  const currentMood: CrumbMood =
    step === 'receive'
      ? night.introLines[0]?.mood ?? 'sleepy'
      : step === 'close'
        ? (decision && night.closingLines.byDecision?.[decision]?.mood) ??
          night.closingLines.default.mood ??
          'proud'
        : 'sleepy';

  const handleFinishNight = async () => {
    setSaving(true);
    try {
      let photoId = existing?.photoId;
      let voiceNoteId = existing?.voiceNoteId;

      if (pendingPhoto) {
        photoId = await onSaveMedia(
          night.nightNumber,
          'photo',
          pendingPhoto.blob,
          pendingPhoto.mimeType
        );
      }
      if (pendingVoice) {
        voiceNoteId = await onSaveMedia(
          night.nightNumber,
          'voice',
          pendingVoice.blob,
          pendingVoice.mimeType
        );
      }

      const compassTuple: [string, string, string] | null =
        night.kind === 'compass' &&
        (compassWord1.trim() || compassWord2.trim() || compassWord3.trim())
          ? [
              compassWord1.trim() || 'Quiet',
              compassWord2.trim() || 'Curiosity',
              compassWord3.trim() || 'Kindness',
            ]
          : null;

      const resolvedAnswer =
        night.kind === 'compass'
          ? compassTuple
            ? compassTuple.join(' · ')
            : answerText.trim() || null
          : night.kind === 'unlabelled_box'
            ? boxCardText.trim() || null
            : answerText.trim() || null;

      const finalDecision: ObjectDecision =
        decision ?? night.allowedDecisions[0] ?? 'keep';

      const entry: ShelfEntry = {
        nightNumber: night.nightNumber,
        objectName: objectName.trim() || night.defaultObjectName,
        iconId,
        answerText: skippedQuestion ? null : resolvedAnswer,
        skippedQuestion,
        trace,
        decision: finalDecision,
        hiddenDuringInspection: existing?.hiddenDuringInspection ?? false,
        revisitAnswers: existing?.revisitAnswers ?? [],
        extraMeta: {
          unsentCompletedText: unsentReply.trim() || undefined,
          dreamMeaning: dreamMeaning.trim() || undefined,
          compassWords: compassTuple ?? undefined,
          boxCardText: boxCardText.trim() || undefined,
        },
        photoId,
        voiceNoteId,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      let mission: MissionRecord | null = null;
      if (finalDecision === 'take_home' && night.kind !== 'release_only') {
        mission = {
          id: `mission_n${night.nightNumber}`,
          nightNumber: night.nightNumber,
          objectName: entry.objectName,
          prompt: customMissionPrompt.trim() || 'Spend five calm minutes with this.',
          optional: true,
          followUpStatus: 'pending',
          createdAt: new Date().toISOString(),
          dueAfterDate: addDaysToDateString(effectiveToday, 2),
        };
      }

      await onComplete(entry, mission, compassTuple);
    } finally {
      setSaving(false);
    }
  };

  const closingLine =
    (decision && night.closingLines.byDecision?.[decision]) ??
    night.closingLines.default;

  return (
    <div className="space-y-5">
      {/* Night progress header */}
      <div className="border-b border-[#E6DAC2] dark:border-[#342B22] pb-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-file-code text-[#B87C24] dark:text-[#D99B43]">
              NIGHT {String(night.nightNumber).padStart(2, '0')} OF 28 · WEEK {night.week}
            </p>
            <h2 className="mt-0.5 text-2xl font-bold">{night.title}</h2>
          </div>
          <p className="text-xs text-[#5C5144] dark:text-[#B5A892]">{weekdayGreeting}</p>
        </div>

        <ol
          aria-label="Evening ritual steps"
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-file-code text-[#6E6254] dark:text-[#9E927E]"
        >
          {(
            [
              ['receive', '01. Receive'],
              ['question', '02. Reflect'],
              ['create', '03. File'],
              ['trace', '04. Trace'],
              ['decide', '05. Decide'],
            ] as const
          ).map(([key, label], idx) => (
            <li key={key} className="inline-flex items-center gap-2">
              {idx > 0 && <span aria-hidden="true">·</span>}
              <span
                className={
                  step === key
                    ? 'font-bold text-[#246A4D] dark:text-[#52B788] underline underline-offset-4'
                    : ''
                }
              >
                {label}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {/* Step 1: RECEIVE */}
      {step === 'receive' && (
        <div className="animate-parcel-slide space-y-5">
          <div className="flex flex-col sm:flex-row items-center gap-5 rounded-xl bg-[#F5EFE2] dark:bg-[#161310] border border-[#D7CAB0] dark:border-[#342B22] p-5">
            <MrCrumbSvg mood={currentMood} className="w-24 h-24 shrink-0" />
            <div className="space-y-2 text-center sm:text-left">
              <p className="text-xs font-semibold text-[#B87C24] dark:text-[#D99B43]">Mr. Crumb</p>
              {night.introLines.map((line, i) => (
                <p key={i} className="font-story text-lg leading-relaxed">
                  {line.text}
                </p>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-5 border border-[#D8C9A9] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-[#E3D6B8] border border-[#C9B791] flex items-center justify-center shrink-0">
                <ObjectIconSvg iconId={night.defaultIcon} className="w-12 h-12" />
              </div>
              <div>
                <p className="text-xs font-file-code text-[#5C5144]">{night.parcelLabel}</p>
                <p className="font-story text-lg font-bold">
                  Addressed to: {clerkName}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep('question')}
              className="w-full sm:w-auto min-h-[44px] rounded-lg bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#38946D] transition-colors whitespace-nowrap shrink-0"
            >
              Open Parcel
            </button>
          </div>
        </div>
      )}

      {/* Step 2: QUESTION */}
      {step === 'question' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-5 sm:p-6 border border-[#D8C9A9] space-y-4">
            <p className="text-xs font-file-code text-[#5C5144]">
              PARCEL QUESTION · SKIPPING IS ALWAYS ALLOWED
            </p>
            <h3 className="font-story text-xl sm:text-2xl font-bold leading-snug">
              {night.question}
            </h3>
            {night.questionHelper && (
              <p className="text-sm text-[#5C5144] leading-relaxed">
                {night.questionHelper}
              </p>
            )}

            {night.kind === 'surprise_text' && (
              <div className="rounded-lg bg-[#E9DEC4] p-4 border border-[#D0C09E] space-y-3">
                <p className="text-xs font-file-code text-[#5C5144]">UNSENT DRAFT SLIP</p>
                <p className="font-story text-lg italic">“Hey, I miss you.”</p>
                <label className="block text-xs font-semibold text-[#211B15]">
                  Complete the draft or write who it was for (optional):
                  <input
                    type="text"
                    value={unsentReply}
                    onChange={(e) => setUnsentReply(e.target.value)}
                    placeholder="e.g. To an old friend—or leave as-is"
                    className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#BCA982] bg-[#FCF7EC] px-3 py-2 text-sm text-[#211B15]"
                  />
                </label>
              </div>
            )}

            {night.kind === 'surprise_dream' && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#5C5144]">
                  What was that dream really about underneath?
                </p>
                <div className="flex flex-wrap gap-2">
                  {DREAM_MEANINGS.map((meaning) => (
                    <button
                      key={meaning}
                      type="button"
                      onClick={() => {
                        setDreamMeaning(meaning);
                        if (!answerText.trim()) setAnswerText(meaning);
                      }}
                      className={`min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium border transition-colors ${
                        dreamMeaning === meaning
                          ? 'bg-[#2E7D5B] text-[#F4ECD8] border-[#2E7D5B]'
                          : 'bg-[#FCF7EC] text-[#211B15] border-[#C9B791] hover:bg-[#EDE2C9]'
                      }`}
                    >
                      {meaning}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {night.kind === 'compass' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { label: 'First bearing', val: compassWord1, set: setCompassWord1, ph: 'e.g. Honesty' },
                  { label: 'Second bearing', val: compassWord2, set: setCompassWord2, ph: 'e.g. Curiosity' },
                  { label: 'Third bearing', val: compassWord3, set: setCompassWord3, ph: 'e.g. Family' },
                ].map((item) => (
                  <label key={item.label} className="block text-xs font-semibold text-[#5C5144]">
                    {item.label}
                    <input
                      type="text"
                      maxLength={24}
                      value={item.val}
                      onChange={(e) => item.set(e.target.value)}
                      placeholder={item.ph}
                      className="mt-1 w-full min-h-[44px] rounded-lg border border-[#BCA982] bg-[#FCF7EC] px-3 py-2 text-sm text-[#211B15]"
                    />
                  </label>
                ))}
              </div>
            ) : night.kind === 'unlabelled_box' ? (
              <label className="block text-xs font-semibold text-[#5C5144]">
                Blank card inside the box (wish, promise, joke, or leave blank)
                <textarea
                  rows={4}
                  value={boxCardText}
                  onChange={(e) => {
                    setBoxCardText(e.target.value);
                    setAnswerText(e.target.value);
                  }}
                  placeholder="Write whatever you wish—Mr. Crumb will not peek..."
                  className="mt-1.5 w-full rounded-lg border border-[#BCA982] bg-[#FCF7EC] p-3 text-base text-[#211B15]"
                />
              </label>
            ) : (
              <textarea
                rows={4}
                value={answerText}
                onChange={(e) => {
                  setAnswerText(e.target.value);
                  if (skippedQuestion) setSkippedQuestion(false);
                }}
                placeholder="Write a few honest words—or leave it short..."
                className="w-full rounded-lg border border-[#BCA982] bg-[#FCF7EC] p-3.5 text-base text-[#211B15] placeholder:text-[#8E816C]"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSkippedQuestion(true);
                setStep('create');
              }}
              className="min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-2 text-sm text-[#473D32] dark:text-[#D8CCB8] hover:bg-[#EDE2C9] dark:hover:bg-[#28221D] transition-colors whitespace-nowrap"
            >
              Pass Quietly
            </button>
            <button
              type="button"
              onClick={() => {
                setSkippedQuestion(false);
                setStep('create');
              }}
              className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] transition-colors whitespace-nowrap"
            >
              Prepare Shelf Object
            </button>
          </div>
        </div>
      )}

      {/* Step 3: CREATE OBJECT */}
      {step === 'create' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#1A1511] p-5 space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-[#FCF7EC] dark:bg-[#F4ECD8] border border-[#D8C9A9] flex items-center justify-center shrink-0">
                <ObjectIconSvg iconId={iconId} className="w-12 h-12" />
              </div>
              <div className="flex-1">
                <label
                  htmlFor="object-name-input"
                  className="block text-xs font-semibold text-[#B87C24] dark:text-[#D99B43] mb-1"
                >
                  Shelf Tag Designation
                </label>
                <input
                  id="object-name-input"
                  type="text"
                  maxLength={48}
                  value={objectName}
                  onChange={(e) => setObjectName(e.target.value)}
                  placeholder={night.defaultObjectName}
                  className="w-full min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#14110E] px-3 py-2 text-base text-[#211B15] dark:text-[#F4ECD8]"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#5C5144] dark:text-[#C7BBA4] mb-2">
                Select Object Emblem
              </p>
              <div className="grid grid-cols-5 sm:grid-cols-9 gap-2">
                {ALL_OBJECT_ICONS.map((icon) => (
                  <button
                    key={icon.id}
                    type="button"
                    title={icon.label}
                    aria-label={icon.label}
                    onClick={() => setIconId(icon.id)}
                    className={`min-h-[44px] rounded-lg p-1.5 flex items-center justify-center border transition-colors ${
                      iconId === icon.id
                        ? 'bg-[#F4ECD8] border-[#246A4D] dark:border-[#52B788] ring-2 ring-[#246A4D] dark:ring-[#52B788]'
                        : 'bg-[#FFFDF7] dark:bg-[#251F1A] border-[#D7CAB0] dark:border-[#3B3128] hover:bg-[#EDE2C9] dark:hover:bg-[#312922]'
                    }`}
                  >
                    <ObjectIconSvg iconId={icon.id} className="w-8 h-8" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <PhotoVoiceAttachments
            userId={userId}
            existingPhotoId={existing?.photoId}
            existingVoiceId={existing?.voiceNoteId}
            pendingPhoto={pendingPhoto}
            pendingVoice={pendingVoice}
            onSelectPhoto={setPendingPhoto}
            onSelectVoice={setPendingVoice}
            highlightVoice={night.kind === 'voice_note'}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep('question')}
              className="min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-2 text-sm text-[#473D32] dark:text-[#D8CCB8] hover:bg-[#EDE2C9] dark:hover:bg-[#28221D] transition-colors"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() =>
                setStep(night.kind === 'release_only' ? 'decide' : 'trace')
              }
              className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Step 4: TRACE */}
      {step === 'trace' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-5 border border-[#D8C9A9] space-y-4">
            <p className="text-xs font-file-code text-[#5C5144]">TRACE THE ORIGIN</p>
            <h3 className="font-story text-xl font-bold">
              How did “{objectName.trim() || night.defaultObjectName}” arrive in the archive?
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TRACE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTrace(opt.id)}
                  className={`min-h-[56px] text-left rounded-xl p-3.5 border transition-colors ${
                    trace === opt.id
                      ? 'bg-[#2E7D5B] text-[#F4ECD8] border-[#2E7D5B]'
                      : 'bg-[#FCF7EC] text-[#211B15] border-[#C9B791] hover:bg-[#EDE2C9]'
                  }`}
                >
                  <span className="block text-sm font-semibold">{opt.label}</span>
                  <span
                    className={`block text-xs mt-1 ${
                      trace === opt.id ? 'text-[#DCEBE3]' : 'text-[#5C5144]'
                    }`}
                  >
                    {opt.sublabel}
                  </span>
                </button>
              ))}
            </div>

            {trace && (
              <p className="text-sm italic text-[#473D32] pt-2 border-t border-[#D8C9A9]">
                Mr. Crumb: “{TRACE_OPTIONS.find((t) => t.id === trace)?.crumbNote}”
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setTrace(null);
                setStep('decide');
              }}
              className="min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-2 text-sm text-[#473D32] dark:text-[#D8CCB8] hover:bg-[#EDE2C9] dark:hover:bg-[#28221D] transition-colors"
            >
              Pass Origin Note
            </button>
            <button
              type="button"
              onClick={() => setStep('decide')}
              className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] transition-colors"
            >
              Determine Disposition
            </button>
          </div>
        </div>
      )}

      {/* Step 5: DECIDE */}
      {step === 'decide' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#F5EFE2] dark:bg-[#1A1511] p-5 space-y-4">
            <h3 className="font-story text-xl font-bold text-[#211B15] dark:text-[#F4ECD8]">
              How shall we dispose of “{objectName.trim() || night.defaultObjectName}” this evening?
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {night.allowedDecisions.map((dec) => {
                const info = DECISION_LABELS[dec];
                const active = decision === dec;
                return (
                  <button
                    key={dec}
                    type="button"
                    onClick={() => setDecision(dec)}
                    className={`min-h-[64px] text-left rounded-xl p-4 border transition-colors ${
                      active
                        ? 'bg-[#246A4D] dark:bg-[#2E7D5B] text-[#F4ECD8] border-[#52B788]'
                        : 'bg-[#FFFDF7] dark:bg-[#251F1A] text-[#211B15] dark:text-[#F4ECD8] border-[#D7CAB0] dark:border-[#3B3128] hover:bg-[#EDE2C9] dark:hover:bg-[#2F2721]'
                    }`}
                  >
                    <span className="block text-sm font-bold">{info.title}</span>
                    <span
                      className={`block text-xs mt-1 ${
                        active ? 'text-[#E3EFE9]' : 'text-[#5C5144] dark:text-[#D5C9B4]'
                      }`}
                    >
                      {info.subtitle}
                    </span>
                    <span
                      className={`block text-xs mt-2 ${
                        active ? 'text-[#FFE2B0]' : 'text-[#B87C24] dark:text-[#E8B86D]'
                      }`}
                    >
                      {info.officeEffect}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Visit memory preview */}
            {decision === 'visit' && night.visitScene && (
              <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-5 border border-[#D8C9A9] space-y-3">
                <VisitSceneArtSvg artId={night.visitScene.sceneArtId} />
                <h4 className="font-story text-lg font-bold">
                  {night.visitScene.title}
                </h4>
                <p className="text-sm leading-relaxed text-[#3E352B]">
                  {night.visitScene.prose}
                </p>
              </div>
            )}

            {/* Take home mission */}
            {decision === 'take_home' && (
              <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-5 border border-[#D8C9A9] space-y-3">
                <p className="text-xs font-file-code text-[#246A4D]">
                  OPTIONAL FIELD NOTE · REAL-LIFE PRACTICE
                </p>
                <label className="block text-sm font-semibold">
                  Small personal undertaking (editable):
                  <input
                    type="text"
                    value={customMissionPrompt}
                    onChange={(e) => setCustomMissionPrompt(e.target.value)}
                    className="mt-2 w-full min-h-[44px] rounded-lg border border-[#BCA982] bg-[#FCF7EC] px-3 py-2 text-sm text-[#211B15]"
                  />
                </label>
                <p className="text-xs text-[#5C5144]">
                  No fixed deadline and no obligation. Mr. Crumb will inquire gently in due course.
                </p>
              </div>
            )}

            {/* Release lantern preview */}
            {decision === 'release' && (
              <div className="rounded-xl bg-[#182232] border border-[#3B3128] p-5 space-y-3">
                <VisitSceneArtSvg artId="lantern_sky" />
                <p className="font-story text-base text-[#F4ECD8] leading-relaxed">
                  {night.kind === 'release_only'
                    ? night.visitScene?.prose
                    : 'Mr. Crumb ties a warm paper lantern to the parcel tag and unlatches the skylight. Letting go is a fitting close.'}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                setStep(night.kind === 'release_only' ? 'create' : 'trace')
              }
              className="min-h-[44px] rounded-lg border border-[#C9B791] dark:border-[#4E4135] px-4 py-2 text-sm text-[#473D32] dark:text-[#D8CCB8] hover:bg-[#EDE2C9] dark:hover:bg-[#28221D] transition-colors"
            >
              Back
            </button>
            <button
              type="button"
              disabled={!decision}
              onClick={() => setStep('close')}
              className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-5 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] disabled:opacity-45 transition-colors"
            >
              Stamp & File
            </button>
          </div>
        </div>
      )}

      {/* Step 6: CLOSE */}
      {step === 'close' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-[#F4ECD8] text-[#211B15] p-6 border border-[#D8C9A9] space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <ObjectIconSvg iconId={iconId} className="w-12 h-12 shrink-0" />
                <div>
                  <p className="text-xs font-file-code text-[#5C5144]">
                    NIGHT {String(night.nightNumber).padStart(2, '0')} FOLIO RECEIPT
                  </p>
                  <h3 className="font-story text-xl font-bold">
                    {objectName.trim() || night.defaultObjectName}
                  </h3>
                </div>
              </div>
              <span className="border-2 border-[#B54135] px-2.5 py-1 font-file-code text-xs font-bold text-[#B54135] -rotate-3">
                FILED
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-3 border-t border-[#D8C9A9]">
              <MrCrumbSvg mood={currentMood} className="w-20 h-20 shrink-0" />
              <div className="space-y-1 text-center sm:text-left">
                <p className="text-xs font-semibold text-[#5C5144]">Mr. Crumb</p>
                <p className="font-story text-lg leading-relaxed">{closingLine.text}</p>
                <p className="text-xs text-[#5C5144]">
                  That suffices for this evening. Your entry is securely preserved in your clerk ledger.
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleFinishNight}
              className="min-h-[44px] rounded-lg bg-[#246A4D] dark:bg-[#2E7D5B] px-6 py-2.5 text-sm font-semibold text-[#F4ECD8] hover:bg-[#2D825E] dark:hover:bg-[#38946D] disabled:opacity-50 transition-colors"
            >
              {saving ? 'Filing on Office Shelf...' : 'Place on Shelf & Close Shift'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
