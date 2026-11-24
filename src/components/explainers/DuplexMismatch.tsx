import { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Field, Stat, inputClass } from './ExplainerFrame';
import { negotiate, simulateTraffic, type Counters, type PortSetting } from './physical';

const SETTINGS: { id: string; label: string; value: PortSetting }[] = [
  { id: 'auto', label: 'Auto-negotiate', value: { mode: 'auto' } },
  { id: '100f', label: 'Forced 100 / full', value: { mode: 'forced', speed: 100, duplex: 'full' } },
  { id: '100h', label: 'Forced 100 / half', value: { mode: 'forced', speed: 100, duplex: 'half' } },
  { id: '10f', label: 'Forced 10 / full', value: { mode: 'forced', speed: 10, duplex: 'full' } },
  { id: '1000f', label: 'Forced 1000 / full', value: { mode: 'forced', speed: 1000, duplex: 'full' } },
];

/** Set each end of a link, see what they negotiate, then push traffic and watch the error counters. */
export function DuplexMismatch() {
  const [a, setA] = useState('100f');
  const [b, setB] = useState('auto');
  const [load, setLoad] = useState(0.4);
  const [runs, setRuns] = useState(0);
  const link = useMemo(
    () => negotiate(SETTINGS.find((s) => s.id === a)!.value, SETTINGS.find((s) => s.id === b)!.value),
    [a, b],
  );
  const traffic = useMemo(() => (runs ? simulateTraffic(link, 2000, load, runs) : null), [link, load, runs]);

  return (
    <ExplainerFrame
      title="Duplex-mismatch simulator"
      hint="Set both ends, then send traffic"
      testId="duplex-mismatch"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Switch port (SW1 Gi1/0/5)">
          <select
            className={inputClass}
            value={a}
            onChange={(e) => {
              setA(e.target.value);
              setRuns(0);
            }}
          >
            {SETTINGS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Server NIC (SRV1 eth0)">
          <select
            className={inputClass}
            value={b}
            onChange={(e) => {
              setB(e.target.value);
              setRuns(0);
            }}
          >
            {SETTINGS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label={`Traffic load: ${Math.round(load * 100)}%`}>
          <input
            type="range"
            min={0.05}
            max={0.9}
            step={0.05}
            value={load}
            onChange={(e) => {
              setLoad(Number(e.target.value));
              setRuns(0);
            }}
            className="accent-[var(--accent)]"
          />
        </Field>
      </div>

      <div
        className={cn(
          'mt-3 rounded-md border p-3 text-sm',
          !link.up
            ? 'border-bad/50 bg-bad/8'
            : link.mismatch
              ? 'border-warn/50 bg-warn/8'
              : 'border-ok/50 bg-ok/8',
        )}
        role="status"
        aria-live="polite"
      >
        <p className="font-medium text-text">
          {!link.up
            ? 'Link down'
            : `Switch: ${link.a!.speed} Mb/s ${link.a!.duplex} · Server: ${link.b!.speed} Mb/s ${link.b!.duplex}${link.mismatch ? ' — DUPLEX MISMATCH' : ''}`}
        </p>
        <p className="mt-1 text-muted">{link.explanation}</p>
        {link.up && link.a!.how !== 'forced' && (
          <p className="mt-1 text-xs text-faint">Switch: {link.a!.how}.</p>
        )}
        {link.up && link.b!.how !== 'forced' && (
          <p className="mt-1 text-xs text-faint">Server: {link.b!.how}.</p>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3">
        <Button variant="primary" onClick={() => setRuns((r) => r + 1)} disabled={!link.up}>
          <Play size={14} /> Send 2,000 slots of traffic
        </Button>
        {traffic && (
          <span className="text-xs text-muted">
            Delivered: {traffic.deliveredAtoB}/{traffic.a.framesSent} switch → server ·{' '}
            {traffic.deliveredBtoA}/{traffic.b.framesSent} server → switch
          </span>
        )}
      </div>

      {traffic && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <CounterBlock title="show interfaces Gi1/0/5 (switch)" c={traffic.a} />
          <CounterBlock title="Server NIC statistics" c={traffic.b} />
        </div>
      )}
      <p className="mt-3 text-xs text-muted">
        The signature of a duplex mismatch:{' '}
        <strong className="text-text">late collisions on the half-duplex side</strong>,{' '}
        <strong className="text-text">CRC errors and runts on the full-duplex side</strong>, and terrible
        throughput that gets worse as traffic grows — while the link light stays happily green.
      </p>
      <p className="mt-1 text-[0.7rem] text-faint">
        Simplified model: frames are sent in fixed time slots; collisions only happen when both ends send in
        the same slot; retransmissions aren’t modelled.
      </p>
    </ExplainerFrame>
  );
}

function CounterBlock({ title, c }: { title: string; c: Counters }) {
  return (
    <div>
      <p className="mb-1 font-mono text-xs text-muted">{title}</p>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Output frames" value={c.framesSent} />
        <Stat label="Collisions" value={c.collisions} emphasis={c.collisions > 0} />
        <Stat label="Late collisions" value={c.lateCollisions} emphasis={c.lateCollisions > 0} />
        <Stat label="CRC errors" value={c.crc} emphasis={c.crc > 0} />
        <Stat label="Runts" value={c.runts} emphasis={c.runts > 0} />
      </div>
    </div>
  );
}
