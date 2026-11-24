import { describe, expect, it } from 'vitest';
import type { ResolvedCheckpoint, TraceStep } from '@/engine';
import { PlaybackController } from './playback';

const steps = Array.from({ length: 10 }, (_, index) => ({ index }) as unknown as TraceStep);
const cp = (stepIndex: number, id = `cp${stepIndex}`) =>
  ({ checkpoint: { id }, stepIndex, correct: 'a' }) as unknown as ResolvedCheckpoint;

describe('PlaybackController — key moments', () => {
  it('stops only at narrated steps, checkpoints and the last step', () => {
    const c = new PlaybackController({
      steps,
      checkpoints: [cp(5)],
      speed: 1,
      keySteps: [2, 7],
      keyMoments: true,
    });
    expect(c.stops).toEqual([2, 5, 7, 9]);
    c.stepForward(); // from the intro to the first stop
    expect(c.getState().index).toBe(2);
    c.stepForward(); // finish the animation
    c.stepForward();
    // A checkpoint guards step 5, so playback pauses there.
    expect(c.getState().checkpoint?.cp.stepIndex).toBe(5);
    c.answer('a');
    c.continueAfterCheckpoint();
    expect(c.getState().index).toBe(5);
    c.stepForward();
    c.stepForward();
    expect(c.getState().index).toBe(7);
    c.stepBack();
    expect(c.getState().index).toBe(5);
  });

  it('can be switched off to walk every step', () => {
    const c = new PlaybackController({ steps, checkpoints: [], speed: 1, keySteps: [4], keyMoments: true });
    c.setKeyMoments(false);
    c.stepForward();
    expect(c.getState().index).toBe(0);
    c.stepForward();
    c.stepForward();
    expect(c.getState().index).toBe(1);
  });

  it('is ignored when a scenario has no narration', () => {
    const c = new PlaybackController({ steps, checkpoints: [], speed: 1, keySteps: [], keyMoments: true });
    expect(c.getState().keyMoments).toBe(false);
  });
});
