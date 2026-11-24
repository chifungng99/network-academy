import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useReducedMotion } from '@/lib/use-reduced-motion';
import { ExplainerFrame, Field, Stat } from './ExplainerFrame';
import { circuitTransfer, formatBps, formatMs, packetTransfer, probMoreThan } from './network-math';

const LINK_BPS = 10e6; // a 10 Mb/s shared link
const CIRCUITS = 10; // TDM: ten 1 Mb/s circuits
const SETUP_MS = 250; // illustrative call-setup time
const HOPS = 3;

/**
 * Packet vs circuit switching race: the same file sent over a reserved circuit and over a shared
 * packet-switched link, as the number of other active users changes.
 */
export function PacketVsCircuit() {
  const [fileMB, setFileMB] = useState(1);
  const [others, setOthers] = useState(2);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const raf = useRef<number | null>(null);

  const fileBits = fileMB * 8e6;
  const circuit = circuitTransfer({ fileBits, linkBps: LINK_BPS, circuits: CIRCUITS, setupMs: SETUP_MS });
  const packet = packetTransfer({
    fileBits,
    linkBps: LINK_BPS,
    activeOthers: others,
    hops: HOPS,
    packetBytes: 1500,
  });
  const slowest = Math.max(circuit.ms, packet.ms);
  // Animate the race in about 4 seconds of real time regardless of the simulated durations.
  const scale = slowest / 4000;

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    },
    [],
  );

  const race = () => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    if (reduced) {
      setElapsed(slowest);
      return;
    }
    const start = performance.now();
    const tick = (t: number) => {
      const e = (t - start) * scale;
      setElapsed(Math.min(e, slowest));
      if (e < slowest) raf.current = requestAnimationFrame(tick);
      else raf.current = null;
    };
    raf.current = requestAnimationFrame(tick);
  };
  const reset = () => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    setElapsed(null);
  };

  const progress = (ms: number, setup = 0) =>
    elapsed === null ? 0 : Math.max(0, Math.min(1, (elapsed - setup) / (ms - setup)));
  const busy = probMoreThan(35, 0.1, 10);

  return (
    <ExplainerFrame
      title="Packet vs circuit switching"
      hint="Race the same file both ways"
      testId="packet-vs-circuit"
    >
      <div className="flex flex-wrap items-end gap-4">
        <Field label={`File size: ${fileMB} MB`}>
          <input
            type="range"
            min={0.1}
            max={10}
            step={0.1}
            value={fileMB}
            onChange={(e) => {
              setFileMB(Number(e.target.value));
              reset();
            }}
            className="w-44 accent-[var(--accent)]"
          />
        </Field>
        <Field label={`Other users sending at the same moment: ${others}`}>
          <input
            type="range"
            min={0}
            max={9}
            step={1}
            value={others}
            onChange={(e) => {
              setOthers(Number(e.target.value));
              reset();
            }}
            className="w-44 accent-[var(--accent)]"
          />
        </Field>
        <div className="flex gap-2">
          <Button variant="primary" onClick={race}>
            <Play size={14} /> Race
          </Button>
          <Button variant="ghost" onClick={reset} aria-label="Reset race">
            <RotateCcw size={14} />
          </Button>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <Lane
          title="Circuit switching"
          detail={`Setup ${SETUP_MS} ms, then a reserved ${formatBps(circuit.rateBps)} — even when others are idle`}
          progress={progress(circuit.ms, SETUP_MS)}
          setup={elapsed !== null && elapsed < SETUP_MS}
          done={elapsed !== null && elapsed >= circuit.ms}
          time={formatMs(circuit.ms)}
        />
        <Lane
          title="Packet switching"
          detail={`No setup; shares ${formatBps(LINK_BPS)} with ${others} other sender${others === 1 ? '' : 's'} → about ${formatBps(packet.rateBps)}`}
          progress={progress(packet.ms)}
          done={elapsed !== null && elapsed >= packet.ms}
          time={formatMs(packet.ms)}
        />
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <Stat
          label="Winner"
          value={packet.ms < circuit.ms ? 'Packet switching' : 'Circuit switching'}
          mono={false}
          emphasis
        />
        <Stat label="Store-and-forward delay" value={`${formatMs(packet.storeForwardMs)} (${HOPS} hops)`} />
        <Stat label="Circuits on this link" value={`${CIRCUITS} calls max`} />
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted">
        A circuit gives you a guaranteed, steady rate — great for a phone call, wasteful for bursty data,
        because the reserved capacity sits idle between bursts. Packet switching lets everyone use the whole
        link when it’s free; you only slow down when many people send at once. The classic example: if 35
        people share this link and each is active 10% of the time, the chance that more than 10 are active at
        once is about <strong className="text-text">{(busy * 100).toFixed(2)}%</strong> — so a packet-switched
        link serves 35 users where circuits would serve 10.
      </p>
      <p className="mt-1 text-[0.7rem] text-faint">
        Simplified model: equal sharing, no packet loss, a 10 Mb/s link split into ten circuits; times are
        illustrative.
      </p>
    </ExplainerFrame>
  );
}

function Lane({
  title,
  detail,
  progress,
  time,
  done,
  setup,
}: {
  title: string;
  detail: string;
  progress: number;
  time: string;
  done: boolean;
  setup?: boolean;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-text">{title}</span>
        <span className="font-mono text-xs text-muted">
          {done ? `done in ${time}` : setup ? 'setting up the circuit…' : time}
        </span>
      </div>
      <div
        className="mt-1 h-3 overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div
          className="h-full rounded-full bg-accent"
          style={{ width: `${progress * 100}%`, opacity: done ? 1 : 0.8 }}
        />
      </div>
      <p className="mt-0.5 text-xs text-faint">{detail}</p>
    </div>
  );
}
