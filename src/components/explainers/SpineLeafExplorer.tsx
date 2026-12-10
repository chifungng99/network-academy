import { useState } from 'react';
import { ExplainerFrame, Field, Stat } from './ExplainerFrame';
import { fabric, ratioVerdict } from './fabric';

const selectClass = 'rounded-md border border-border bg-surface-2 px-2 py-1.5 text-sm';
/** x position of item i of n, leaving room for the row labels on the left. */
const xAt = (i: number, n: number) => 50 + (345 / (n + 1)) * (i + 1);
const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Size a spine-leaf fabric: oversubscription, equal-cost paths, and what losing a spine costs. */
export function SpineLeafExplorer() {
  const [spines, setSpines] = useState(4);
  const [leaves, setLeaves] = useState(6);
  const [uplink, setUplink] = useState(100);
  const [servers, setServers] = useState(48);
  const [serverGbps, setServerGbps] = useState(25);
  const [failed, setFailed] = useState(0);
  const r = fabric({
    spines,
    leaves,
    uplinkGbps: uplink,
    serversPerLeaf: servers,
    serverGbps,
    failedSpines: failed,
  });

  const options = (values: number[], value: number, set: (n: number) => void, label: string, unit = '') => (
    <Field label={label}>
      <select value={value} onChange={(e) => set(Number(e.target.value))} className={selectClass}>
        {values.map((v) => (
          <option key={v} value={v}>
            {v}
            {unit}
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <ExplainerFrame title="Spine-leaf explorer" hint="Every leaf connects to every spine" testId="spine-leaf">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {options(
          [2, 3, 4, 6, 8],
          spines,
          (n) => {
            setSpines(n);
            setFailed(0);
          },
          'Spines',
        )}
        {options([2, 4, 6, 8, 12], leaves, setLeaves, 'Leaves')}
        {options([40, 100, 400], uplink, setUplink, 'Leaf-to-spine links', ' Gb/s')}
        {options([24, 32, 48], servers, setServers, 'Server ports per leaf')}
        {options([10, 25, 100], serverGbps, setServerGbps, 'Server port speed', ' Gb/s')}
        {options(
          Array.from({ length: spines + 1 }, (_, i) => i),
          failed,
          setFailed,
          'Failed spines',
        )}
      </div>

      <svg
        viewBox="0 0 400 120"
        className="mt-4 w-full"
        role="img"
        aria-label={`${spines} spines, ${leaves} leaves, every leaf linked to every spine`}
      >
        {Array.from({ length: spines }).flatMap((_, s) =>
          Array.from({ length: leaves }).map((__, l) => (
            <line
              key={`${s}-${l}`}
              x1={xAt(s, spines)}
              y1={22}
              x2={xAt(l, leaves)}
              y2={98}
              stroke={s < spines - failed ? 'var(--l3)' : 'var(--bad)'}
              strokeOpacity={s < spines - failed ? 0.5 : 0.25}
              strokeDasharray={s < spines - failed ? undefined : '3 3'}
            />
          )),
        )}
        {Array.from({ length: spines }).map((_, s) => (
          <rect
            key={s}
            x={xAt(s, spines) - 14}
            y={12}
            width={28}
            height={20}
            rx={4}
            fill={s < spines - failed ? 'var(--surface-2)' : 'var(--bad)'}
            stroke="var(--border-strong)"
          />
        ))}
        {Array.from({ length: leaves }).map((_, l) => (
          <rect
            key={l}
            x={xAt(l, leaves) - 12}
            y={88}
            width={24}
            height={18}
            rx={4}
            fill="var(--surface-2)"
            stroke="var(--border-strong)"
          />
        ))}
        <text x={4} y={26} fontSize={10} fill="var(--muted)">
          spines
        </text>
        <text x={4} y={100} fontSize={10} fill="var(--muted)">
          leaves
        </text>
      </svg>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat
          label="Oversubscription"
          value={Number.isFinite(r.ratio) ? `${num(r.ratio)}:1` : 'n/a'}
          emphasis
        />
        <Stat label="Leaf-to-leaf paths" value={`${r.paths} (ECMP)`} />
        <Stat label="Switches crossed" value={r.hops || 'none'} />
        <Stat label="Capacity left" value={`${Math.round(r.capacityLeft * 100)}%`} />
      </div>
      <p role="status" className="mt-3 text-sm text-muted">
        Each leaf: {r.downlinkGbps} Gb/s towards servers, {r.uplinkGbps} Gb/s up to the spines.{' '}
        {ratioVerdict(r.ratio)}{' '}
        {failed > 0 && r.paths > 0
          ? `With ${failed} spine${failed > 1 ? 's' : ''} down, traffic simply uses the other ${r.paths}: the fabric loses ${Math.round((1 - r.capacityLeft) * 100)}% of its capacity, not its connectivity.`
          : `Any two servers on different leaves are always exactly three switches apart, with ${r.paths} equal paths to share the load. The fabric needs ${r.fabricLinks} cables, and each spine needs ${r.spinePorts} ports: the spines’ port count caps how many leaves you can add.`}
      </p>
    </ExplainerFrame>
  );
}
