import { useMemo, useState } from 'react';
import { ExplainerFrame, Field, Stat } from './ExplainerFrame';
import {
  arrivals,
  bdpBytes,
  formatBps,
  formatBytes,
  formatMs,
  measuredJitter,
  pageLoad,
} from './network-math';

const BANDWIDTHS = [1e6, 10e6, 100e6, 1e9];
const SIZES: { label: string; bytes: number }[] = [
  { label: 'A small web page (50 kB)', bytes: 50e3 },
  { label: 'A photo (3 MB)', bytes: 3e6 },
  { label: 'A software update (500 MB)', bytes: 500e6 },
];

/**
 * Bandwidth vs latency vs throughput vs jitter. The pipe's width is bandwidth and its length is
 * latency; the stats show which one actually decides how long a download takes.
 */
export function BandwidthPipe() {
  const [bwIdx, setBwIdx] = useState(2);
  const [rtt, setRtt] = useState(40);
  const [jitter, setJitter] = useState(5);
  const [sizeIdx, setSizeIdx] = useState(0);
  const [scaling, setScaling] = useState(true);

  const bw = BANDWIDTHS[bwIdx]!;
  const size = SIZES[sizeIdx]!;
  const load = pageLoad({
    sizeBytes: size.bytes,
    bandwidthBps: bw,
    rttMs: rtt,
    windowBytes: scaling ? 4 * 1024 * 1024 : 65535,
  });
  const bdp = bdpBytes(bw, rtt);
  const arr = useMemo(
    () => arrivals({ count: 12, intervalMs: 20, delayMs: rtt / 2, jitterMs: jitter, seed: 7 }),
    [rtt, jitter],
  );
  const measured = measuredJitter(arr, 20);
  const waitShare = load.waitMs / load.totalMs;

  // Pipe geometry (SVG units): width by bandwidth (log scale), length by RTT.
  const pipeH = 12 + bwIdx * 14;
  const pipeL = 120 + Math.min(rtt, 300) * 1.4;

  return (
    <ExplainerFrame
      title="Bandwidth, latency, throughput, jitter"
      hint="Which one makes it slow?"
      testId="bandwidth-pipe"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={`Bandwidth: ${formatBps(bw)}`}>
          <input
            type="range"
            min={0}
            max={BANDWIDTHS.length - 1}
            value={bwIdx}
            onChange={(e) => setBwIdx(Number(e.target.value))}
            className="accent-[var(--accent)]"
          />
        </Field>
        <Field label={`Latency (round-trip time): ${rtt} ms`}>
          <input
            type="range"
            min={1}
            max={300}
            value={rtt}
            onChange={(e) => setRtt(Number(e.target.value))}
            className="accent-[var(--accent)]"
          />
        </Field>
        <Field label={`Jitter: ±${jitter} ms`}>
          <input
            type="range"
            min={0}
            max={40}
            value={jitter}
            onChange={(e) => setJitter(Number(e.target.value))}
            className="accent-[var(--accent)]"
          />
        </Field>
        <Field label="Download">
          <select
            value={sizeIdx}
            onChange={(e) => setSizeIdx(Number(e.target.value))}
            className="rounded-md border border-border bg-surface-2 px-2 py-1.5 text-sm"
          >
            {SIZES.map((s, i) => (
              <option key={s.label} value={i}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <label className="mt-2 flex items-center gap-2 text-xs text-muted">
        <input
          type="checkbox"
          checked={scaling}
          onChange={(e) => setScaling(e.target.checked)}
          className="accent-[var(--accent)]"
        />
        TCP window scaling (modern default). Untick to see the old 64 KB window limit.
      </label>

      <svg
        viewBox="0 0 560 90"
        className="mt-3 w-full"
        role="img"
        aria-label={`A pipe ${formatBps(bw)} wide and ${rtt} ms long`}
      >
        <text x="10" y="50" fontSize="11" fill="var(--text-muted)">
          You
        </text>
        <rect
          x="45"
          y={45 - pipeH / 2}
          width={pipeL}
          height={pipeH}
          rx={pipeH / 2}
          fill="color-mix(in srgb, var(--accent) 25%, transparent)"
          stroke="var(--accent)"
        />
        <text x={50 + pipeL} y="50" fontSize="11" fill="var(--text-muted)">
          Server
        </text>
        <text
          x={45 + pipeL / 2}
          y={45 - pipeH / 2 - 6}
          fontSize="10"
          textAnchor="middle"
          fill="var(--text-faint)"
        >
          width = bandwidth · length = latency
        </text>
        <text
          x={45 + pipeL / 2}
          y={45 + pipeH / 2 + 14}
          fontSize="10"
          textAnchor="middle"
          fill="var(--text-faint)"
        >
          in flight per round trip: {formatBytes(bdp)}
        </text>
      </svg>

      <div className="mt-2 grid gap-2 sm:grid-cols-4">
        <Stat label="Throughput" value={formatBps(load.throughputBps)} emphasis />
        <Stat
          label="Limited by"
          value={load.limitedBy === 'window' ? 'TCP window ÷ RTT' : 'Link bandwidth'}
          mono={false}
        />
        <Stat label="Waiting (2 × RTT)" value={formatMs(load.waitMs)} />
        <Stat label="Total time" value={formatMs(load.totalMs)} emphasis />
      </div>
      <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
        <div className="flex h-full">
          <div className="h-full bg-warn" style={{ width: `${waitShare * 100}%` }} />
          <div className="h-full bg-accent" style={{ width: `${(1 - waitShare) * 100}%` }} />
        </div>
      </div>
      <p className="mt-1 text-xs text-muted">
        <span className="text-warn">■</span> waiting on round trips ({Math.round(waitShare * 100)}%) ·{' '}
        <span className="text-accent">■</span> transferring data.{' '}
        {waitShare > 0.5
          ? 'Latency dominates: more bandwidth would barely help.'
          : 'Transfer dominates: more bandwidth (or a bigger window) would help.'}
      </p>

      <div className="mt-4">
        <p className="text-xs font-semibold text-muted">Jitter: 12 voice packets sent every 20 ms</p>
        <svg
          viewBox="0 0 560 60"
          className="mt-1 w-full"
          role="img"
          aria-label={`Packets arriving with about ${measured.toFixed(1)} ms of jitter`}
        >
          {arr.map((t, i) => {
            // 2 SVG units per ms; arrivals are shifted back by the base one-way delay so only the variation shows.
            const sentX = 20 + i * 40;
            const arrX = 20 + (t - rtt / 2) * 2;
            return (
              <g key={i}>
                <rect x={sentX - 3} y={6} width={6} height={10} fill="var(--text-muted)" />
                <rect
                  x={Math.max(0, Math.min(554, arrX - 3))}
                  y={32}
                  width={6}
                  height={10}
                  fill="var(--accent)"
                />
              </g>
            );
          })}
          <text x="0" y="4" fontSize="8" fill="var(--text-faint)">
            sent
          </text>
          <text x="0" y="56" fontSize="8" fill="var(--text-faint)">
            arrived (shifted by the average delay)
          </text>
        </svg>
        <p className="text-xs text-muted">
          Measured jitter ≈ <strong className="text-text">{measured.toFixed(1)} ms</strong>. Evenly sent
          packets arrive unevenly; voice and video buffer them to smooth this out. Above roughly 30 ms of
          jitter, calls start to break up.
        </p>
      </div>
      <p className="mt-2 text-[0.7rem] text-faint">
        Simplified model: a fresh TCP connection (1 RTT handshake + 1 RTT request), 95% of the link usable
        after headers, no loss and no slow start. Real transfers ramp up gradually, so short ones are slower
        still.
      </p>
    </ExplainerFrame>
  );
}
