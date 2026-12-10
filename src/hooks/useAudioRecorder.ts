import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_DURATION_MS = 5000;

export function useAudioRecorder() {
  const [isSupported] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'
  );
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const cleanup = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  }, []);

  const startRecording = useCallback(
    async (onComplete: (blob: Blob, mimeType: string) => void) => {
      if (!isSupported) {
        setError('Voice recording is not supported in this browser.');
        return;
      }
      setError(null);
      setElapsedMs(0);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/ogg')
            ? 'audio/ogg'
            : '';

        const recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime })
          : new MediaRecorder(stream);

        recorderRef.current = recorder;
        const chunks: BlobPart[] = [];

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunks.push(ev.data);
          }
        };

        recorder.onstop = () => {
          const mimeType = recorder.mimeType || preferredMime || 'audio/webm';
          const blob = new Blob(chunks, { type: mimeType });
          setIsRecording(false);
          cleanup();
          if (blob.size > 0) {
            onComplete(blob, mimeType);
          }
        };

        const startedAt = Date.now();
        recorder.start();
        setIsRecording(true);

        timerRef.current = window.setInterval(() => {
          setElapsedMs(Math.min(MAX_DURATION_MS, Date.now() - startedAt));
        }, 100);

        timeoutRef.current = window.setTimeout(() => {
          stopRecording();
        }, MAX_DURATION_MS);
      } catch (err) {
        cleanup();
        setIsRecording(false);
        setError(
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Microphone access was declined. You can still type your note instead.'
            : 'Could not start microphone recording on this device.'
        );
      }
    },
    [cleanup, isSupported, stopRecording]
  );

  return {
    isSupported,
    isRecording,
    elapsedSeconds: (elapsedMs / 1000).toFixed(1),
    error,
    startRecording,
    stopRecording,
  };
}
