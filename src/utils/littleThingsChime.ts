// Soft Web Audio chime synthesizer for The Little Things mini-game
// Degrades gracefully if Web Audio is unavailable or muted.

type ChimeKind = 'hint' | 'guess_warm' | 'guess_soft' | 'discover' | 'complete';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain: number
) {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playLittleThingsChime(kind: ChimeKind, muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (kind === 'hint') {
      playTone(ctx, 523.25, 0, 0.24, 0.045); // C5 soft pluck
      playTone(ctx, 659.25, 0.09, 0.26, 0.035); // E5
    } else if (kind === 'guess_soft') {
      playTone(ctx, 392.0, 0, 0.22, 0.035); // G4 gentle tap
    } else if (kind === 'guess_warm') {
      playTone(ctx, 440.0, 0, 0.22, 0.04); // A4
      playTone(ctx, 554.37, 0.08, 0.25, 0.04); // C#5
    } else if (kind === 'discover') {
      playTone(ctx, 523.25, 0, 0.32, 0.055); // C5
      playTone(ctx, 659.25, 0.09, 0.34, 0.05); // E5
      playTone(ctx, 783.99, 0.18, 0.42, 0.055); // G5
      playTone(ctx, 1046.5, 0.27, 0.55, 0.045); // C6
    } else if (kind === 'complete') {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((f, idx) => {
        playTone(ctx, f, idx * 0.1, 0.6, 0.05);
      });
    }
  } catch {
    // Ignore audio context restrictions gracefully
  }
}
