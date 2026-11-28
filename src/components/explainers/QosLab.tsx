import { useState } from 'react';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Field } from './ExplainerFrame';
import { CLASSES, QOS_PRESETS, schedule, type Load, type Scheduler } from './qos';

const selectClass = 'rounded-md border border-border bg-surface-2 px-2 py-1.5 text-sm';
const DELAY = { low: 'Low', moderate: 'Some', high: 'High' } as const;

/** Five traffic classes compete for a congested link: FIFO versus low-latency queuing. */
export function QosLab() {
  const [scheduler, setScheduler] = useState<Scheduler>('fifo');
  const [load, setLoad] = useState<Load>(QOS_PRESETS[1]!.load);
  const capacity = 100;
  const results = schedule(load, capacity, scheduler);
  const total = CLASSES.reduce((n, c) => n + load[c.id], 0);
  const voice = results[0]!;

  return (
    <ExplainerFrame title="QoS lab" hint={`A ${capacity} Mb/s WAN link`} testId="qos-lab">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Queuing">
          <select
            value={scheduler}
            onChange={(e) => setScheduler(e.target.value as Scheduler)}
            className={selectClass}
          >
            <option value="fifo">FIFO — no QoS</option>
            <option value="llq">LLQ — priority queue + guarantees</option>
          </select>
        </Field>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Presets">
          {QOS_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="rounded-md border border-border bg-surface-2 px-2 py-1 text-xs hover:border-border-strong"
              onClick={() => setLoad(p.load)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[34rem] text-sm">
          <thead className="text-left text-xs text-faint">
            <tr>
              <th className="py-1 pr-2 font-normal">Class (marking)</th>
              <th className="py-1 pr-2 font-normal">Offered (Mb/s)</th>
              <th className="py-1 pr-2 font-normal">Delivered</th>
              <th className="py-1 pr-2 font-normal">Dropped</th>
              <th className="py-1 font-normal">Delay</th>
            </tr>
          </thead>
          <tbody>
            {CLASSES.map((c, i) => {
              const r = results[i]!;
              return (
                <tr key={c.id} className="border-t border-border">
                  <td className="py-1.5 pr-2">
                    {c.label} <span className="font-mono text-xs text-faint">{c.dscp}</span>
                  </td>
                  <td className="py-1.5 pr-2">
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={load[c.id]}
                      aria-label={`${c.label} offered load`}
                      onChange={(e) => setLoad({ ...load, [c.id]: Number(e.target.value) })}
                      className="mr-2 w-24 align-middle"
                    />
                    <span className="font-mono">{load[c.id]}</span>
                  </td>
                  <td className="py-1.5 pr-2 font-mono">{r.delivered.toFixed(1)}</td>
                  <td className={cn('py-1.5 pr-2 font-mono', r.dropped > 0.05 && 'text-bad')}>
                    {r.offered ? `${Math.round((r.dropped / r.offered) * 100)}%` : '—'}
                  </td>
                  <td className={cn('py-1.5', r.delay === 'high' && 'text-bad')}>{DELAY[r.delay]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p role="status" className="mt-3 text-sm text-muted">
        Offered {total} Mb/s on a {capacity} Mb/s link.{' '}
        {total <= capacity
          ? 'No congestion: every class gets through, with or without QoS. QoS only matters when the link is full.'
          : scheduler === 'fifo'
            ? `Congested, and FIFO treats every packet alike: voice loses ${Math.round((voice.dropped / voice.offered) * 100)}% and waits behind full buffers — calls break up, even though voice is a small share of the traffic.`
            : voice.dropped > 0.05
              ? 'Voice exceeds its priority-queue limit, so the policer drops the excess — and the loss is spread across every call. The fix is call admission control: refuse new calls rather than degrade them all.'
              : 'Voice goes first, with low delay and no loss. The business classes get their guaranteed shares, and whatever is left over goes to the classes that still want more — the backups take the hit.'}
      </p>
    </ExplainerFrame>
  );
}
