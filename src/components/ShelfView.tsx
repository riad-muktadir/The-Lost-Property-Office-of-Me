import { useState } from 'react';
import { ObjectIconSvg } from '../assets/svg/ObjectIconSvg';
import { OfficeBuildingSvg } from '../assets/svg/OfficeBackdrop';
import { DECISION_LABELS, TRACE_OPTIONS } from '../data/ethics';
import type { ShelfEntry } from '../data/types';
import {
  PhotoVoiceAttachments,
  SavedPhotoPreview,
  SavedVoicePlayer,
} from './MediaWidgets';

interface ShelfViewProps {
  userId?: string;
  entries: ShelfEntry[];
  compassWords: [string, string, string] | null;
  equippedDecorationIds?: string[];
  littleThingsCount?: number;
  onOpenLittleThingsCollection?: () => void;
  onRevisit: (nightNumber: number, newText: string) => Promise<void>;
  onAttachMedia: (
    nightNumber: number,
    kind: 'photo' | 'voice',
    blob: Blob,
    mimeType: string
  ) => Promise<string>;
  onRemoveMedia: (nightNumber: number, kind: 'photo' | 'voice') => Promise<void>;
}

export function ShelfView({
  userId,
  entries,
  compassWords,
  equippedDecorationIds = [],
  littleThingsCount = 0,
  onOpenLittleThingsCollection,
  onRevisit,
  onAttachMedia,
  onRemoveMedia,
}: ShelfViewProps) {
  const [selectedNight, setSelectedNight] = useState<number | null>(
    entries[0]?.nightNumber ?? null
  );
  const [revisitText, setRevisitText] = useState('');
  const [savingRevisit, setSavingRevisit] = useState(false);

  const selectedEntry =
    entries.find((e) => e.nightNumber === selectedNight) ?? entries[0] ?? null;

  const handleSaveRevisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry || !revisitText.trim()) return;
    setSavingRevisit(true);
    try {
      await onRevisit(selectedEntry.nightNumber, revisitText.trim());
      setRevisitText('');
    } finally {
      setSavingRevisit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Growing Office Building Visualization */}
      <div className="rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1A1511] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-story text-xl font-bold">The Growing Office</h2>
            <p className="text-xs text-[#5C5144] dark:text-[#C7BBA4] font-file-code">
              {entries.filter((e) => e.decision === 'take_home').length} lit windows ·{' '}
              {entries.filter((e) => e.decision === 'release').length} lanterns ·{' '}
              {entries.filter((e) => e.decision === 'visit').length} plaques
            </p>
          </div>
          {onOpenLittleThingsCollection && (
            <button
              type="button"
              onClick={onOpenLittleThingsCollection}
              className="min-h-[40px] rounded-xl border border-[#C9B791] dark:border-[#4B3D30] bg-[#292118] px-3.5 py-1.5 text-xs font-semibold text-[#F7D794] hover:bg-[#362B1F] transition-colors whitespace-nowrap"
            >
              The Little Things Collection ({littleThingsCount})
            </button>
          )}
        </div>
        <OfficeBuildingSvg
          entries={entries}
          compassWords={compassWords}
          equippedDecorationIds={equippedDecorationIds}
        />
      </div>

      {/* Shelf Grid + Detail Drawer */}
      {entries.length === 0 ? (
        <div className="rounded-2xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FFFDF7] dark:bg-[#1A1511] p-8 text-center space-y-2">
          <p className="font-story text-lg">Your archive shelf awaits its first entry.</p>
          <p className="text-sm text-[#5C5144] dark:text-[#B5A892]">
            Open Night 01 at the desk to place your first object here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Shelf items grid */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-story text-lg font-bold">
              Archived Objects ({entries.length})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {entries.map((entry) => {
                const isSelected = selectedEntry?.nightNumber === entry.nightNumber;
                const decisionLabel = entry.decision
                  ? DECISION_LABELS[entry.decision].title
                  : 'Filed';
                return (
                  <button
                    key={entry.nightNumber}
                    type="button"
                    onClick={() => setSelectedNight(entry.nightNumber)}
                    className={`min-h-[116px] text-left rounded-xl p-3 border transition-colors flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#246A4D]/15 dark:bg-[#2E7D5B]/25 border-[#246A4D] dark:border-[#52B788]'
                        : 'bg-[#FFFDF7] dark:bg-[#1D1814] border-[#D7CAB0] dark:border-[#3B3128] hover:bg-[#F5EFE2] dark:hover:bg-[#27201B]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-11 h-11 rounded-lg bg-[#F4ECD8] border border-[#D8C9A9] flex items-center justify-center shrink-0">
                        <ObjectIconSvg iconId={entry.iconId} className="w-8 h-8" />
                      </div>
                      <span className="font-file-code text-xs text-[#5C5144] dark:text-[#B5A892]">
                        #{String(entry.nightNumber).padStart(2, '0')}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold truncate">{entry.objectName}</p>
                      <p className="text-xs text-[#5C5144] dark:text-[#C7BBA4] truncate">
                        {decisionLabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Filing Card */}
          {selectedEntry && (
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-2xl bg-[#F4ECD8] text-[#211B15] p-5 sm:p-6 border border-[#D8C9A9] space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-[#D8C9A9] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-[#E3D6B8] border border-[#C9B791] flex items-center justify-center shrink-0">
                      <ObjectIconSvg iconId={selectedEntry.iconId} className="w-10 h-10" />
                    </div>
                    <div>
                      <p className="text-xs font-file-code text-[#5C5144]">
                        NIGHT {String(selectedEntry.nightNumber).padStart(2, '0')} ·{' '}
                        {selectedEntry.decision
                          ? DECISION_LABELS[selectedEntry.decision].title
                          : 'Filed'}
                      </p>
                      <h3 className="font-story text-xl font-bold">
                        {selectedEntry.objectName}
                      </h3>
                    </div>
                  </div>
                  {selectedEntry.hiddenDuringInspection && (
                    <span className="text-xs font-file-code text-[#8D392F]">
                      Behind Curtain
                    </span>
                  )}
                </div>

                {/* First answer */}
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#5C5144]">Archival Note</p>
                  <p className="text-sm leading-relaxed">
                    {selectedEntry.skippedQuestion
                      ? 'Passed gently for the evening.'
                      : selectedEntry.answerText || 'Filed quietly without text.'}
                  </p>
                </div>

                {selectedEntry.extraMeta?.unsentCompletedText && (
                  <p className="text-xs text-[#473D32]">
                    Unsent slip note: “{selectedEntry.extraMeta.unsentCompletedText}”
                  </p>
                )}
                {selectedEntry.extraMeta?.compassWords && (
                  <p className="text-xs font-semibold text-[#246A4D]">
                    Compass bearings: {selectedEntry.extraMeta.compassWords.join(' · ')}
                  </p>
                )}
                {selectedEntry.extraMeta?.visitorAdvice && (
                  <p className="text-xs text-[#473D32]">
                    Counsel offered: “{selectedEntry.extraMeta.visitorAdvice}”
                  </p>
                )}
                {selectedEntry.extraMeta?.radioBroadcastLine && (
                  <p className="text-xs text-[#473D32]">
                    Radio broadcast: “{selectedEntry.extraMeta.radioBroadcastLine}”
                  </p>
                )}

                {selectedEntry.trace && (
                  <p className="text-xs text-[#5C5144]">
                    Origin:{' '}
                    {TRACE_OPTIONS.find((t) => t.id === selectedEntry.trace)?.label ??
                      selectedEntry.trace}
                  </p>
                )}

                {selectedEntry.photoId && (
                  <SavedPhotoPreview
                    photoId={selectedEntry.photoId}
                    userId={userId}
                    alt={selectedEntry.objectName}
                  />
                )}
                {selectedEntry.voiceNoteId && (
                  <SavedVoicePlayer
                    voiceNoteId={selectedEntry.voiceNoteId}
                    userId={userId}
                  />
                )}

                {selectedEntry.revisitAnswers.length > 0 && (
                  <div className="pt-3 border-t border-[#D8C9A9] space-y-2">
                    <p className="text-xs font-semibold text-[#5C5144]">
                      Subsequent Reflections
                    </p>
                    {selectedEntry.revisitAnswers.map((rev, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-[#EAE0C8] px-3 py-2 text-sm"
                      >
                        <span className="block text-xs font-file-code text-[#5C5144]">
                          {rev.date}
                        </span>
                        <span>{rev.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={handleSaveRevisit}
                  className="pt-3 border-t border-[#D8C9A9] space-y-2"
                >
                  <label
                    htmlFor="revisit-note-input"
                    className="block text-xs font-semibold text-[#5C5144]"
                  >
                    Revisit this item — add a new reflection
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="revisit-note-input"
                      type="text"
                      value={revisitText}
                      onChange={(e) => setRevisitText(e.target.value)}
                      placeholder="Record an updated thought..."
                      className="flex-1 min-h-[44px] rounded-lg border border-[#BCA982] bg-[#FCF7EC] px-3 py-2 text-sm text-[#211B15]"
                    />
                    <button
                      type="submit"
                      disabled={savingRevisit || !revisitText.trim()}
                      className="min-h-[44px] rounded-lg bg-[#246A4D] px-4 py-2 text-sm font-semibold text-[#FFFDF7] hover:opacity-95 disabled:opacity-45 transition-opacity whitespace-nowrap"
                    >
                      Save Note
                    </button>
                  </div>
                </form>
              </div>

              <PhotoVoiceAttachments
                userId={userId}
                existingPhotoId={selectedEntry.photoId}
                existingVoiceId={selectedEntry.voiceNoteId}
                pendingPhoto={null}
                pendingVoice={null}
                onSelectPhoto={(photo) => {
                  if (photo) {
                    void onAttachMedia(
                      selectedEntry.nightNumber,
                      'photo',
                      photo.blob,
                      photo.mimeType
                    );
                    URL.revokeObjectURL(photo.previewUrl);
                  }
                }}
                onSelectVoice={(voice) => {
                  if (voice) {
                    void onAttachMedia(
                      selectedEntry.nightNumber,
                      'voice',
                      voice.blob,
                      voice.mimeType
                    );
                    URL.revokeObjectURL(voice.previewUrl);
                  }
                }}
                onRemoveExisting={(kind) =>
                  void onRemoveMedia(selectedEntry.nightNumber, kind)
                }
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
