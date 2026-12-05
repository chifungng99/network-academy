import { useId } from 'react';
import { CheckCircle2, HelpCircle, Speech, XCircle } from 'lucide-react';
import { speak, speechAvailable } from '@/lib/speech';
import type { ResolvedCheckpoint, ScenarioRun, StateChange, Topology, TraceStep } from '@/engine';
import { Button, LayerBadge } from '@/components/ui/primitives';
import { RichText } from '@/components/ui/RichText';
import { cn } from '@/lib/cn';

const layerName: Record<number, string> = {
  1: 'Physical',
  2: 'Data link',
  3: 'Network',
  4: 'Transport',
  7: 'Application',
};

export function StepPanel({
  run,
  step,
  total,
  checkpoint,
  onAnswer,
  onContinue,
  completed,
}: {
  run: ScenarioRun;
  step: TraceStep | undefined;
  total: number;
  checkpoint: { cp: ResolvedCheckpoint; chosen?: string } | null;
  onAnswer(id: string): void;
  onContinue(): void;
  completed: boolean;
}) {
  if (checkpoint)
    return (
      <CheckpointCard
        cp={checkpoint.cp}
        chosen={checkpoint.chosen}
        onAnswer={onAnswer}
        onContinue={onContinue}
      />
    );

  if (!step) {
    return (
      <div className="space-y-3 p-4 text-sm">
        <p className="text-2xs font-semibold tracking-[0.08em] text-muted uppercase">
          Scenario{run.variant ? ' · what-if' : ''}
        </p>
        <h3 className="text-lg leading-snug font-semibold">
          {run.variant ? run.variant.label : run.scenario.title}
        </h3>
        <p className="leading-relaxed text-muted">
          {run.variant ? run.variant.description : run.scenario.summary}
        </p>
        <p className="text-muted">
          <strong className="text-text">{total} steps.</strong> Press{' '}
          <kbd className="rounded border border-border bg-surface-2 px-1 font-mono text-2xs">Space</kbd> to
          play, or use{' '}
          <kbd className="rounded border border-border bg-surface-2 px-1 font-mono text-2xs">→</kbd> to go one
          step at a time.
          {run.checkpoints.length > 0 &&
            ` The simulation will stop and ask you to predict what happens at ${run.checkpoints.length} key moment${run.checkpoints.length === 1 ? '' : 's'}.`}
        </p>
      </div>
    );
  }

  const narration = run.narration.get(step.index);
  const device = run.trace.topology.devices.find((d) => d.id === step.device);
  return (
    <div className="space-y-3 p-4 text-sm" aria-live="polite">
      <div className="flex flex-wrap items-center gap-2 text-2xs text-muted">
        <span className="font-semibold tracking-[0.08em] uppercase">
          Step {step.index + 1} of {total}
        </span>
        <span>·</span>
        <span className="font-medium text-text">{device?.label}</span>
        <LayerBadge layer={step.layer} label={`L${step.layer} ${layerName[step.layer]}`} />
      </div>
      <h3 className="text-[1.05rem] leading-snug font-semibold">{narration?.title ?? step.summary}</h3>
      {narration ? <RichText text={narration.body} className="leading-relaxed text-muted" /> : null}
      {narration && speechAvailable() && (
        <button
          type="button"
          onClick={() => void speak(`${narration.title}. ${narration.body}`)}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs text-muted hover:border-border-strong hover:text-text"
        >
          <Speech size={14} /> Read this step aloud
        </button>
      )}
      {step.decision && (
        <div className="rounded-md border border-border bg-surface-2 p-2.5">
          <p className="mb-1 text-2xs font-semibold tracking-[0.08em] text-faint uppercase">
            What the device did, and why
          </p>
          {narration && <p className="mb-1 font-medium">{step.summary}</p>}
          <p className="leading-relaxed text-muted">{step.decision.detail}</p>
        </div>
      )}
      {step.changes && step.changes.length > 0 && (
        <ChangeList changes={step.changes} topology={run.trace.topology} />
      )}
      {completed && step.index === total - 1 && (
        <div className="rounded-md border border-ok/40 bg-ok/10 p-2.5 text-ok">
          <p className="font-semibold">Simulation complete.</p>
          <p className="mt-0.5 text-muted">
            Try a different “What if…” variant: predict what changes before you press play.
          </p>
        </div>
      )}
    </div>
  );
}

function ChangeList({ changes, topology }: { changes: StateChange[]; topology: Topology }) {
  const label = (id: string) => topology.devices.find((d) => d.id === id)?.label ?? id;
  const text = (c: StateChange) => {
    const after = c.after as Record<string, string> | undefined;
    if (c.table === 'mac')
      return `${label(c.device)} MAC table ${c.op === 'refresh' ? 'refresh' : c.op === 'add' ? '+' : 'update'}: ${c.key} → ${after?.port}`;
    if (c.table === 'arp')
      return `${label(c.device)} ARP cache ${c.op === 'add' ? '+' : c.op}: ${c.key} → ${after?.mac}`;
    if (c.table === 'tcp') {
      const conn = (c.after ?? c.before) as
        { state?: string; localPort?: number; remoteIp?: string; remotePort?: number } | undefined;
      return `${label(c.device)} TCP ${c.op === 'remove' ? 'connection closed' : conn?.state}: :${conn?.localPort} ↔ ${conn?.remoteIp}:${conn?.remotePort}`;
    }
    if (c.table === 'dns')
      return `${label(c.device)} DNS cache ${c.op === 'refresh' ? 'refresh' : '+'}: ${c.key} → ${after?.data}`;
    if (c.table === 'nat')
      return `${label(c.device)} NAT table +: ${after?.insideLocal} ⇄ ${after?.insideGlobal}`;
    if (c.table === 'task') return `${label(c.device)} starts a new task`;
    return `${label(c.device)} ${c.op === 'add' ? 'queues a packet' : 'releases a queued packet'} for next hop ${c.key}`;
  };
  const marker = (c: StateChange) =>
    c.op === 'add'
      ? { m: '+', cls: 'text-ok' }
      : c.op === 'remove'
        ? { m: '−', cls: 'text-bad' }
        : c.op === 'refresh'
          ? { m: '↻', cls: 'text-faint' }
          : { m: '→', cls: 'text-accent' };
  return (
    <div className="rounded-md border border-border p-2.5">
      <p className="mb-1.5 font-mono text-2xs tracking-[0.12em] text-faint uppercase">What changed</p>
      <ul className="space-y-1 font-mono text-2xs">
        {changes.map((c, i) => {
          const mk = marker(c);
          return (
            <li
              key={i}
              className={cn(
                'flex gap-2 rounded px-2 py-1',
                c.op === 'refresh' ? 'bg-surface-2 text-muted' : 'bg-changed text-text',
              )}
            >
              <span aria-hidden="true" className={cn('w-3 shrink-0 text-center', mk.cls)}>
                {mk.m}
              </span>
              <span className="min-w-0">{text(c)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CheckpointCard({
  cp,
  chosen,
  onAnswer,
  onContinue,
}: {
  cp: ResolvedCheckpoint;
  chosen?: string;
  onAnswer(id: string): void;
  onContinue(): void;
}) {
  const answered = chosen !== undefined;
  const feedbackId = useId();
  const right = chosen === cp.correct;
  return (
    <div className="space-y-3 p-4 text-sm" role="group" aria-labelledby={`cp-${cp.checkpoint.id}`}>
      <p className="flex items-center gap-1.5 text-2xs font-semibold tracking-[0.08em] text-accent uppercase">
        <HelpCircle size={14} /> Predict before you see
      </p>
      <h3 id={`cp-${cp.checkpoint.id}`} className="text-[1.02rem] leading-snug font-semibold">
        {cp.checkpoint.prompt}
      </h3>
      <div className="space-y-1.5">
        {cp.checkpoint.options.map((o) => {
          const isChosen = chosen === o.id;
          const isCorrect = o.id === cp.correct;
          return (
            <button
              key={o.id}
              type="button"
              disabled={answered}
              onClick={() => onAnswer(o.id)}
              className={cn(
                'flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left transition-colors',
                !answered && 'border-border bg-surface-2 hover:border-accent',
                answered && isCorrect && 'border-ok bg-ok/10',
                answered && isCorrect && isChosen && 'anim-pop',
                answered && isChosen && !isCorrect && 'anim-shake border-bad bg-bad/10',
                answered && !isChosen && !isCorrect && 'border-border opacity-60',
              )}
            >
              {answered && isCorrect && <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-ok" />}
              {answered && isChosen && !isCorrect && (
                <XCircle size={16} className="mt-0.5 shrink-0 text-bad" />
              )}
              <span>{o.label}</span>
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="space-y-2">
          {/* Focus moves to "Show me"; describing it by the feedback means screen readers read the result too. */}
          <div id={feedbackId}>
            <p className={cn('font-semibold', right ? 'text-ok' : 'text-bad')}>
              {right ? 'Correct.' : 'Not quite.'}
            </p>
            <p className="mt-2 leading-relaxed text-muted">{cp.checkpoint.explanation}</p>
          </div>
          <Button variant="primary" onClick={onContinue} autoFocus aria-describedby={feedbackId}>
            Show me
          </Button>
        </div>
      )}
    </div>
  );
}
