import { Pause, Play, RotateCcw, SkipBack, SkipForward, StepBack, StepForward } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { SPEEDS } from '@/state/settings';

export function AnimationControls({
  index,
  total,
  playing,
  speed,
  blocked,
  checkpointSteps,
  onToggle,
  onBack,
  onForward,
  onSeek,
  onReset,
  onSpeed,
}: {
  index: number;
  total: number;
  playing: boolean;
  speed: number;
  blocked: boolean;
  checkpointSteps: number[];
  onToggle(): void;
  onBack(): void;
  onForward(): void;
  onSeek(i: number): void;
  onReset(): void;
  onSpeed(s: number): void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface px-2 py-1.5">
      <div className="flex items-center gap-1">
        <Button variant="ghost" onClick={() => onSeek(-1)} aria-label="Go to start" title="Go to start">
          <SkipBack size={16} />
        </Button>
        <Button
          variant="ghost"
          onClick={onBack}
          disabled={index < 0}
          aria-label="Previous step"
          title="Previous step (←)"
        >
          <StepBack size={16} />
        </Button>
        <Button
          variant="primary"
          onClick={onToggle}
          disabled={blocked}
          aria-label={playing ? 'Pause' : 'Play'}
          title="Play / pause (Space)"
          className="min-w-22"
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
          {playing ? 'Pause' : index >= total - 1 ? 'Replay' : 'Play'}
        </Button>
        <Button
          variant="ghost"
          onClick={onForward}
          disabled={blocked || index >= total - 1}
          aria-label="Next step"
          title="Next step (→)"
        >
          <StepForward size={16} />
        </Button>
        <Button
          variant="ghost"
          onClick={() => onSeek(total - 1)}
          disabled={blocked}
          aria-label="Go to end"
          title="Go to end (stops at unanswered predictions)"
        >
          <SkipForward size={16} />
        </Button>
      </div>

      <div className="relative flex min-w-40 flex-1 items-center gap-2">
        <label className="sr-only" htmlFor="timeline">
          Timeline
        </label>
        <input
          id="timeline"
          type="range"
          min={-1}
          max={total - 1}
          value={index}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="w-full accent-[var(--accent)]"
        />
        {/* checkpoint markers */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0" aria-hidden>
          {checkpointSteps.map((s) => (
            <span
              key={s}
              className="absolute -top-3 size-1.5 -translate-x-1/2 rounded-full bg-accent"
              style={{ left: `${((s + 1) / total) * 100}%` }}
            />
          ))}
        </div>
        <span className="shrink-0 font-mono text-xs text-muted tabular-nums">
          {Math.max(0, index + 1)}/{total}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <label htmlFor="speed" className="text-xs text-muted">
          Speed
        </label>
        <select
          id="speed"
          value={speed}
          onChange={(e) => onSpeed(Number(e.target.value))}
          className="rounded border border-border bg-surface-2 px-1.5 py-1 text-xs"
        >
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
        <Button variant="ghost" onClick={onReset} aria-label="Reset simulation" title="Reset (R)">
          <RotateCcw size={16} />
        </Button>
      </div>
    </div>
  );
}
