/**
 * Playback controller: the single clock for a simulation. It walks through the engine trace one
 * step at a time; each step has an animation phase (progress 0 → 1). It also enforces prediction
 * checkpoints: moving forward into a checkpointed step pauses until the learner answers.
 *
 * "Key moments" mode walks only through the steps that have narration (plus checkpoints and the
 * last step); the steps in between still happen (the world state and packet list jump forward);
 * they just aren't animated one by one.
 *
 * Framework-agnostic (subscribe/getState), wrapped for React by usePlayback().
 */
import { useSyncExternalStore } from 'react';
import type { ResolvedCheckpoint, TraceStep } from '@/engine';

export interface PlaybackState {
  /** -1 = before the first step (scenario intro). */
  index: number;
  /** Animation progress of the current step, 0 → 1. */
  progress: number;
  playing: boolean;
  speed: number;
  /** A checkpoint waiting to be answered (or showing its feedback). */
  checkpoint: { cp: ResolvedCheckpoint; chosen?: string } | null;
  answered: Record<string, string>;
  completed: boolean;
  /** Only stop at narrated steps. */
  keyMoments: boolean;
}

export interface PlaybackOptions {
  steps: TraceStep[];
  checkpoints: ResolvedCheckpoint[];
  speed: number;
  onCheckpointAnswered?(cp: ResolvedCheckpoint, chosen: string, correct: boolean): void;
  onComplete?(): void;
  /** Step indices that have narration: the stops in key-moments mode. */
  keySteps?: number[];
  keyMoments?: boolean;
}

/** Base durations at 1× (ms). Steps that move frames across links take longer. */
/** How long a step lasts at 1×. Version 3 of the settings doubled these, so 1× is the pace learners
 * found comfortable (the old 0.5×). */
export function stepDuration(step: TraceStep | undefined): number {
  if (!step) return 0;
  return step.transmissions?.length ? 2600 : 1500;
}

export class PlaybackController {
  private state: PlaybackState;
  private listeners = new Set<() => void>();
  private raf: number | null = null;
  private lastTs: number | null = null;
  private resumeAfterCheckpoint = false;

  constructor(private opts: PlaybackOptions) {
    this.state = {
      index: -1,
      progress: 1,
      playing: false,
      speed: opts.speed,
      checkpoint: null,
      answered: {},
      completed: false,
      keyMoments: Boolean(opts.keyMoments && opts.keySteps?.length),
    };
    const last = opts.steps.length - 1;
    this.stops = [...new Set([...(opts.keySteps ?? []), ...opts.checkpoints.map((c) => c.stepIndex), last])]
      .filter((i) => i >= 0 && i <= last)
      .sort((a, b) => a - b);
  }

  /** Sorted stop indices for key-moments mode. */
  readonly stops: number[];

  setKeyMoments(on: boolean) {
    this.set({ keyMoments: on && this.stops.length > 1 });
  }

  /** The step after `i` that playback moves to. */
  private nextIndex(i: number): number {
    if (!this.state.keyMoments) return i + 1;
    return this.stops.find((s) => s > i) ?? this.steps.length - 1;
  }

  private prevIndex(i: number): number {
    if (!this.state.keyMoments) return i - 1;
    return [...this.stops].reverse().find((s) => s < i) ?? -1;
  }

  get steps() {
    return this.opts.steps;
  }
  get checkpoints() {
    return this.opts.checkpoints;
  }

  getState = () => this.state;

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  private set(patch: Partial<PlaybackState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  destroy() {
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.listeners.clear();
  }

  setSpeed(speed: number) {
    this.set({ speed });
  }

  private checkpointAt(index: number): ResolvedCheckpoint | undefined {
    return this.opts.checkpoints.find(
      (c) => c.stepIndex === index && !(c.checkpoint.id in this.state.answered),
    );
  }

  /** Moves to `index` with a fresh animation, unless an unanswered checkpoint guards it. */
  private enter(index: number): boolean {
    const cp = this.checkpointAt(index);
    if (cp) {
      this.resumeAfterCheckpoint = this.state.playing;
      this.set({ playing: false, checkpoint: { cp } });
      return false;
    }
    this.set({ index, progress: 0 });
    this.ensureLoop();
    return true;
  }

  play() {
    if (this.state.checkpoint) return;
    if (this.state.index >= this.steps.length - 1 && this.state.progress >= 1) {
      this.reset();
    }
    this.set({ playing: true });
    if (this.state.index === -1) this.enter(this.state.keyMoments ? this.stops[0]! : 0);
    this.ensureLoop();
  }

  pause() {
    this.set({ playing: false });
  }

  toggle() {
    if (this.state.playing) this.pause();
    else this.play();
  }

  stepForward() {
    if (this.state.checkpoint) return;
    if (this.state.index >= 0 && this.state.progress < 1) {
      this.set({ progress: 1 });
      this.maybeComplete();
      return;
    }
    if (this.state.index < this.steps.length - 1) this.enter(this.nextIndex(this.state.index));
  }

  stepBack() {
    const wasAwaiting = this.state.checkpoint && this.state.checkpoint.chosen === undefined;
    if (wasAwaiting) {
      this.set({ checkpoint: null, playing: false });
      return;
    }
    this.set({
      index: Math.max(-1, this.prevIndex(this.state.index)),
      progress: 1,
      playing: false,
      checkpoint: null,
    });
  }

  /** Jump to a step. Moving forward stops at the first unanswered checkpoint on the way. */
  seek(target: number) {
    const t = Math.max(-1, Math.min(this.steps.length - 1, target));
    if (t > this.state.index) {
      const guard = this.opts.checkpoints.find(
        (c) =>
          c.stepIndex > this.state.index && c.stepIndex <= t && !(c.checkpoint.id in this.state.answered),
      );
      if (guard) {
        this.set({ index: guard.stepIndex - 1, progress: 1, playing: false });
        this.enter(guard.stepIndex);
        return;
      }
    }
    this.set({ index: t, progress: 1, playing: false, checkpoint: null });
    this.maybeComplete();
  }

  reset() {
    this.set({ index: -1, progress: 1, playing: false, checkpoint: null, answered: {}, completed: false });
  }

  answer(optionId: string) {
    const c = this.state.checkpoint;
    if (!c || c.chosen !== undefined) return;
    const correct = optionId === c.cp.correct;
    this.set({
      checkpoint: { ...c, chosen: optionId },
      answered: { ...this.state.answered, [c.cp.checkpoint.id]: optionId },
    });
    this.opts.onCheckpointAnswered?.(c.cp, optionId, correct);
  }

  /** After seeing feedback: reveal the step and carry on. */
  continueAfterCheckpoint() {
    const c = this.state.checkpoint;
    if (!c || c.chosen === undefined) return;
    this.set({ checkpoint: null, index: c.cp.stepIndex, progress: 0, playing: this.resumeAfterCheckpoint });
    this.ensureLoop();
  }

  private maybeComplete() {
    if (!this.state.completed && this.state.index === this.steps.length - 1 && this.state.progress >= 1) {
      this.set({ completed: true, playing: false });
      this.opts.onComplete?.();
    }
  }

  private ensureLoop() {
    if (this.raf !== null || typeof requestAnimationFrame === 'undefined') return;
    this.lastTs = null;
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (ts: number) => {
    this.raf = null;
    const dt = this.lastTs === null ? 16 : Math.min(ts - this.lastTs, 100);
    this.lastTs = ts;
    const s = this.state;
    if (s.index < 0 || s.checkpoint) return;

    if (s.progress < 1) {
      const dur = stepDuration(this.steps[s.index]) / s.speed;
      this.set({ progress: Math.min(1, s.progress + dt / dur) });
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    if (s.playing) {
      if (s.index < this.steps.length - 1) this.enter(this.nextIndex(s.index));
      else this.maybeComplete();
      if (this.state.playing || this.state.progress < 1) this.raf ??= requestAnimationFrame(this.tick);
      return;
    }
    this.maybeComplete();
  };
}

export function usePlayback<T>(c: PlaybackController, selector: (s: PlaybackState) => T): T {
  return useSyncExternalStore(c.subscribe, () => selector(c.getState()));
}
