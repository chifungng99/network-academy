/**
 * Sound cues, synthesised with the Web Audio API (no audio files to download). Short, quiet and
 * off by default; they only play when the learner turns "Sound effects" on.
 */
import { useSettings } from '@/state/settings';

export type Cue = 'correct' | 'wrong' | 'checkpoint' | 'complete';

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** One soft note: frequency in Hz, start offset and length in seconds. */
function note(
  ac: AudioContext,
  freq: number,
  at: number,
  len: number,
  type: OscillatorType = 'sine',
  peak = 0.07,
) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ac.currentTime + at;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(peak, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + len + 0.02);
}

/** The notes of each cue: rising for right, falling and softer for wrong, an arpeggio for completion. */
export const CUES: Record<Cue, [freq: number, at: number, len: number][]> = {
  correct: [
    [659.25, 0, 0.12],
    [987.77, 0.09, 0.18],
  ],
  wrong: [
    [329.63, 0, 0.14],
    [261.63, 0.11, 0.22],
  ],
  checkpoint: [[783.99, 0, 0.14]],
  complete: [
    [523.25, 0, 0.14],
    [659.25, 0.1, 0.14],
    [783.99, 0.2, 0.14],
    [1046.5, 0.3, 0.32],
  ],
};

export function playCue(cue: Cue): void {
  if (!useSettings.getState().sound) return;
  try {
    const ac = audio();
    if (!ac) return;
    for (const [f, at, len] of CUES[cue])
      note(ac, f, at, len, cue === 'wrong' ? 'triangle' : 'sine', cue === 'wrong' ? 0.05 : 0.07);
  } catch {
    // Audio is a nicety: never let it break the lesson.
  }
}
