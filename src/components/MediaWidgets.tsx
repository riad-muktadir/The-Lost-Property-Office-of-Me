import { Camera, Mic, Play, Square, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ETHICS_AND_PRIVACY } from '../data/ethics';
import { getMediaBlob } from '../db/indexedDb';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { resizeImageFileToBlob } from '../utils/mediaHelpers';

export function SavedPhotoPreview({
  photoId,
  userId,
  alt,
  className = 'w-full max-h-56 object-cover rounded-lg border border-[#D7CAB0] dark:border-[#3B3128]',
}: {
  photoId?: string;
  userId?: string;
  alt: string;
  className?: string;
}) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!photoId) {
      setUrl(null);
      return;
    }
    let objectUrl: string | null = null;
    let active = true;
    getMediaBlob(photoId, userId).then((rec) => {
      if (!active || !rec) return;
      objectUrl = URL.createObjectURL(rec.blob);
      setUrl(objectUrl);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId, userId]);

  if (!url) return null;
  return <img src={url} alt={alt} className={className} referrerPolicy="no-referrer" />;
}

export function SavedVoicePlayer({
  voiceNoteId,
  userId,
}: {
  voiceNoteId?: string;
  userId?: string;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!voiceNoteId) {
      setUrl(null);
      return;
    }
    let objectUrl: string | null = null;
    let active = true;
    getMediaBlob(voiceNoteId, userId).then((rec) => {
      if (!active || !rec) return;
      objectUrl = URL.createObjectURL(rec.blob);
      setUrl(objectUrl);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [voiceNoteId, userId]);

  if (!url) return null;

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      audio.currentTime = 0;
      setPlaying(false);
    } else {
      void audio.play();
      setPlaying(true);
    }
  };

  return (
    <div className="flex items-center gap-3 rounded-lg bg-[#1D1814] border border-[#3B3128] px-3 py-2">
      <button
        type="button"
        onClick={togglePlay}
        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#2E7D5B] px-3 py-2 text-sm font-medium text-[#F4ECD8] hover:bg-[#38946D] transition-colors whitespace-nowrap shrink-0"
      >
        {playing ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        <span>{playing ? 'Stop voice note' : 'Play voice note'}</span>
      </button>
      <span className="text-xs text-[#C7BBA4]">Saved on device (5s max)</span>
      <audio
        ref={audioRef}
        src={url}
        onEnded={() => setPlaying(false)}
        className="sr-only"
      />
    </div>
  );
}

interface PhotoVoiceAttachmentsProps {
  userId?: string;
  existingPhotoId?: string;
  existingVoiceId?: string;
  pendingPhoto: { blob: Blob; mimeType: string; previewUrl: string } | null;
  pendingVoice: { blob: Blob; mimeType: string; previewUrl: string } | null;
  onSelectPhoto: (photo: { blob: Blob; mimeType: string; previewUrl: string } | null) => void;
  onSelectVoice: (voice: { blob: Blob; mimeType: string; previewUrl: string } | null) => void;
  onRemoveExisting?: (kind: 'photo' | 'voice') => void;
  highlightVoice?: boolean;
}

export function PhotoVoiceAttachments({
  userId,
  existingPhotoId,
  existingVoiceId,
  pendingPhoto,
  pendingVoice,
  onSelectPhoto,
  onSelectVoice,
  onRemoveExisting,
  highlightVoice = false,
}: PhotoVoiceAttachmentsProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const { isSupported, isRecording, elapsedSeconds, error: recError, startRecording, stopRecording } =
    useAudioRecorder();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      const resized = await resizeImageFileToBlob(file);
      if (pendingPhoto?.previewUrl) {
        URL.revokeObjectURL(pendingPhoto.previewUrl);
      }
      const previewUrl = URL.createObjectURL(resized.blob);
      onSelectPhoto({ ...resized, previewUrl });
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Unable to attach photo.');
    }
    e.target.value = '';
  };

  const handleToggleRecord = () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    void startRecording((blob, mimeType) => {
      if (pendingVoice?.previewUrl) {
        URL.revokeObjectURL(pendingVoice.previewUrl);
      }
      const previewUrl = URL.createObjectURL(blob);
      onSelectVoice({ blob, mimeType, previewUrl });
    });
  };

  return (
    <div className="space-y-3 rounded-xl border border-[#D7CAB0] dark:border-[#3B3128] bg-[#FBF7EE] dark:bg-[#1A1511] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[#211B15] dark:text-[#F4ECD8]">
          Optional Personal Touches
        </p>
        <span className="text-xs text-[#5C5144] dark:text-[#B5A892]">Stored locally on your device</span>
      </div>

      <p className="text-xs leading-relaxed text-[#5C5144] dark:text-[#C7BBA4]">
        {ETHICS_AND_PRIVACY.mediaPrivacyWarning}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Photo upload control */}
        <div className="space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#251F1A] px-4 py-2 text-sm font-medium text-[#211B15] dark:text-[#F4ECD8] hover:bg-[#EFE6D3] dark:hover:bg-[#312922] transition-colors"
          >
            <Camera className="w-4 h-4 text-[#B87C24] dark:text-[#D99B43]" />
            <span>{pendingPhoto || existingPhotoId ? 'Replace object photo' : 'Add object photo'}</span>
          </button>

          {pendingPhoto && (
            <div className="space-y-2">
              <img
                src={pendingPhoto.previewUrl}
                alt="Attached object preview"
                className="w-full h-32 object-cover rounded-lg border border-[#D7CAB0] dark:border-[#3B3128]"
              />
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(pendingPhoto.previewUrl);
                  onSelectPhoto(null);
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 text-xs text-[#A6382D] dark:text-[#E29A8E] hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove photo</span>
              </button>
            </div>
          )}

          {!pendingPhoto && existingPhotoId && (
            <div className="space-y-2">
              <SavedPhotoPreview
                photoId={existingPhotoId}
                userId={userId}
                alt="Saved object photo"
                className="w-full h-32 object-cover rounded-lg border border-[#D7CAB0] dark:border-[#3B3128]"
              />
              {onRemoveExisting && (
                <button
                  type="button"
                  onClick={() => onRemoveExisting('photo')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 text-xs text-[#A6382D] dark:text-[#E29A8E] hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete saved photo</span>
                </button>
              )}
            </div>
          )}

          {photoError && <p className="text-xs text-[#A6382D] dark:text-[#E29A8E]">{photoError}</p>}
        </div>

        {/* 5-second voice note control */}
        <div className="space-y-2">
          <button
            type="button"
            disabled={!isSupported}
            onClick={handleToggleRecord}
            className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              isRecording
                ? 'bg-[#B54135] text-[#F4ECD8] hover:bg-[#9E372D]'
                : highlightVoice
                  ? 'bg-[#2E7D5B] text-[#F4ECD8] hover:bg-[#38946D]'
                  : 'border border-[#C9B791] dark:border-[#4E4135] bg-[#FFFDF7] dark:bg-[#251F1A] text-[#211B15] dark:text-[#F4ECD8] hover:bg-[#EFE6D3] dark:hover:bg-[#312922]'
            } disabled:opacity-50`}
          >
            {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#246A4D] dark:text-[#52B788]" />}
            <span>
              {isRecording
                ? `Stop (${elapsedSeconds}s / 5.0s)`
                : pendingVoice || existingVoiceId
                  ? 'Re-record 5s voice note'
                  : 'Record 5s voice note'}
            </span>
          </button>

          {pendingVoice && (
            <div className="space-y-2">
              <audio controls src={pendingVoice.previewUrl} className="w-full h-10" />
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(pendingVoice.previewUrl);
                  onSelectVoice(null);
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 text-xs text-[#A6382D] dark:text-[#E29A8E] hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove voice note</span>
              </button>
            </div>
          )}

          {!pendingVoice && existingVoiceId && (
            <div className="space-y-2">
              <SavedVoicePlayer voiceNoteId={existingVoiceId} userId={userId} />
              {onRemoveExisting && (
                <button
                  type="button"
                  onClick={() => onRemoveExisting('voice')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 text-xs text-[#A6382D] dark:text-[#E29A8E] hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete saved voice note</span>
                </button>
              )}
            </div>
          )}

          {recError && <p className="text-xs text-[#A6382D] dark:text-[#E29A8E]">{recError}</p>}
        </div>
      </div>
    </div>
  );
}
