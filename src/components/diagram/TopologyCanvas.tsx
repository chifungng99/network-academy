import { Fragment, memo } from 'react';
import type { DeviceSpec, StepKind, Topology, TraceStep, Transmission } from '@/engine';
import { DeviceIcon } from './DeviceIcon';
import { layerColour, pduVisual } from './pdu-visual';

export interface TopologyCanvasProps {
  topology: Topology;
  step: TraceStep | undefined;
  progress: number;
  reducedMotion: boolean;
  selectedDevice: string | null;
  onSelectDevice(id: string): void;
  width?: number;
  height?: number;
}

const DROP_KINDS: StepKind[] = ['nic-drop', 'arp-ignore', 'filter', 'arp-failed', 'no-route'];
const EDGE_OFFSET = 34;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function centre(d: DeviceSpec) {
  return d.position;
}

/** Point `dist` px from `a` towards `b`. */
function towards(a: { x: number; y: number }, b: { x: number; y: number }, dist: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: a.x + (dx / len) * dist, y: a.y + (dy / len) * dist };
}

/** Port labels sit further out on switches, where many links converge. */
function portLabelDistance(d: DeviceSpec) {
  return d.kind === 'switch' ? 78 : 48;
}

/** The address to show for an interface: IPv4 if it has one, else its first static IPv6 address, else "SLAAC". */
function addrOf(i: DeviceSpec['interfaces'][number]): string | undefined {
  return (
    i.ip ?? i.ipv6?.addresses?.[0] ?? (i.ipv6?.slaac ? 'IPv6: SLAAC' : i.dhcp ? 'IPv4: DHCP' : undefined)
  );
}

function ifaceLabel(d: DeviceSpec) {
  const i = d.interfaces.find((x) => addrOf(x));
  return i ? (addrOf(i) ?? null) : null;
}

export const TopologyCanvas = memo(function TopologyCanvas({
  topology,
  step,
  progress,
  reducedMotion,
  selectedDevice,
  onSelectDevice,
  width = 800,
  height = 460,
}: TopologyCanvasProps) {
  const byId = new Map(topology.devices.map((d) => [d.id, d]));
  const p = reducedMotion ? 1 : ease(Math.max(0, Math.min(1, progress)));
  const activeLinks = new Map((step?.transmissions ?? []).map((t) => [t.link, t]));
  const flooded = step?.kind === 'flood';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-full w-full select-none"
      role="group"
      aria-label={`Network diagram: ${topology.name}`}
    >
      {/* Links */}
      {topology.links.map((l) => {
        const a = byId.get(l.a.device)!;
        const b = byId.get(l.b.device)!;
        const ia = a.interfaces.find((i) => i.id === l.a.iface);
        const ib = b.interfaces.find((i) => i.id === l.b.iface);
        const down = ia?.up === false || ib?.up === false;
        const active = activeLinks.get(l.id);
        const colour = active ? pduVisual(active.frame).colour : down ? 'var(--bad)' : 'var(--border-strong)';
        const pa = towards(centre(a), centre(b), portLabelDistance(a));
        const pb = towards(centre(b), centre(a), portLabelDistance(b));
        return (
          <g key={l.id}>
            <line
              x1={a.position.x}
              y1={a.position.y}
              x2={b.position.x}
              y2={b.position.y}
              stroke={colour}
              strokeWidth={active ? 3 : 2}
              strokeDasharray={down ? '6 6' : undefined}
              opacity={active ? 0.9 : 0.75}
            />
            <PortLabel at={pa} text={l.a.iface} down={ia?.up === false} />
            <PortLabel at={pb} text={l.b.iface} down={ib?.up === false} />
          </g>
        );
      })}

      {/* Flood pulse at the flooding device */}
      {flooded && step && !reducedMotion && (
        <circle
          cx={byId.get(step.device)!.position.x}
          cy={byId.get(step.device)!.position.y}
          r={30 + p * 70}
          fill="none"
          stroke="var(--l2)"
          strokeWidth={2}
          opacity={Math.max(0, 0.7 - p * 0.7)}
        />
      )}

      {/* Devices */}
      {topology.devices.map((d) => {
        const isCurrent = step?.device === d.id;
        const ring = isCurrent ? layerColour[step!.layer] : null;
        const dropped = isCurrent && DROP_KINDS.includes(step!.kind);
        const done = isCurrent && step!.kind === 'complete';
        const selected = selectedDevice === d.id;
        const ip = ifaceLabel(d);
        // Routers have an address per interface; show each one next to its interface name.
        const addrLines =
          d.kind === 'router'
            ? d.interfaces.filter((i) => addrOf(i)).map((i) => `${i.id}  ${addrOf(i)}`)
            : ip
              ? [ip]
              : [];
        const labelBelow = d.position.y > height / 2 || d.kind !== 'switch';
        const ly = labelBelow ? 48 : -40;
        return (
          <Fragment key={d.id}>
            <g
              transform={`translate(${d.position.x} ${d.position.y})`}
              role="button"
              tabIndex={0}
              // The name starts with the visible device label (WCAG 2.5.3); the address and MAC lines are
              // aria-hidden because their values are already in the name.
              aria-label={`${d.label}${d.model ? `, ${d.model}` : ''}${addrLines.length ? `, ${addrLines.join(', ')}` : ''}. Show device tables.`}
              aria-pressed={selected}
              onClick={() => onSelectDevice(d.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDevice(d.id);
                }
              }}
              className="cursor-pointer outline-none [&:focus-visible>.focus-ring]:opacity-100"
            >
              <circle
                className="focus-ring"
                r={50}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={2}
                strokeDasharray="4 4"
                opacity={0}
              />
              {selected && (
                <circle
                  r={47}
                  fill="none"
                  stroke="var(--text-faint)"
                  strokeWidth={1.5}
                  strokeDasharray="3 5"
                />
              )}
              {ring && (
                <circle
                  r={44}
                  fill={`color-mix(in srgb, ${ring} 12%, transparent)`}
                  stroke={ring}
                  strokeWidth={2.5}
                />
              )}
              <DeviceIcon kind={d.kind} />
              <text y={ly} textAnchor="middle" className="fill-text text-[14px] font-semibold">
                {d.label}
              </text>
              {dropped && (
                <g transform="translate(30 -30)">
                  <circle r={11} fill="var(--surface)" stroke="var(--bad)" strokeWidth={2} />
                  <path
                    d="M-4.5 -4.5 L4.5 4.5 M4.5 -4.5 L-4.5 4.5"
                    stroke="var(--bad)"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                  />
                </g>
              )}
              {done && (
                <g transform="translate(30 -30)">
                  <circle r={11} fill="var(--ok)" />
                  <path
                    d="M-5 0 L-1.5 4 L5 -4"
                    stroke="var(--surface)"
                    strokeWidth={2.4}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              )}
            </g>
            {/* Address details sit outside the button so its accessible name matches its visible label
              (WCAG 2.5.3); their values are in the button's aria-label. */}
            <g
              transform={`translate(${d.position.x} ${d.position.y})`}
              aria-hidden
              className="pointer-events-none"
            >
              {addrLines.map((line, i) => (
                <text
                  key={line}

                  y={ly + 16 + i * 14}
                  textAnchor="middle"
                  className="fill-muted font-mono text-[11.5px] whitespace-pre"
                >
                  {line}
                </text>
              ))}
              {(d.kind === 'host' || d.kind === 'server') && (
                <text y={ly + 30} textAnchor="middle" className="fill-faint font-mono text-[10px]">
                  {d.interfaces[0]?.mac}
                </text>
              )}
            </g>
          </Fragment>
        );
      })}

      {/* PDU being processed at a device (no transmission this step) */}
      {step?.frame && !step.transmissions?.length && (
        <PduChip
          frame={step.frame}
          x={byId.get(step.device)!.position.x + 88}
          y={byId.get(step.device)!.position.y - 22}
          flooded={false}
        />
      )}

      {/* PDUs travelling on links */}
      {(step?.transmissions ?? []).map((t, i) => (
        <MovingPdu key={`${t.link}-${i}`} t={t} byId={byId} p={p} flooded={flooded && !isBroadcast(t)} />
      ))}
    </svg>
  );
});

function isBroadcast(t: Transmission) {
  return t.frame.dst === 'ff:ff:ff:ff:ff:ff';
}

function MovingPdu({
  t,
  byId,
  p,
  flooded,
}: {
  t: Transmission;
  byId: Map<string, DeviceSpec>;
  p: number;
  flooded: boolean;
}) {
  const a = byId.get(t.from.device)!.position;
  const b = byId.get(t.to.device)!.position;
  const start = towards(a, b, EDGE_OFFSET);
  const end = towards(b, a, EDGE_OFFSET + 14);
  return (
    <PduChip
      frame={t.frame}
      x={start.x + (end.x - start.x) * p}
      y={start.y + (end.y - start.y) * p}
      flooded={flooded}
    />
  );
}

function PduChip({
  frame,
  x,
  y,
  flooded,
}: {
  frame: Transmission['frame'];
  x: number;
  y: number;
  flooded: boolean;
}) {
  const v = pduVisual(frame, flooded);
  const w = Math.max(62, v.label.length * 7.4 + 16);
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      {v.delivery === 'broadcast' && (
        <rect
          x={-w / 2 - 4}
          y={-15}
          width={w + 8}
          height={30}
          rx={8}
          fill="none"
          stroke={v.colour}
          strokeWidth={1.5}
          strokeDasharray="3 3"
        />
      )}
      <rect
        x={-w / 2}
        y={-11}
        width={w}
        height={22}
        rx={5}
        fill={`color-mix(in srgb, ${v.colour} 22%, var(--surface))`}
        stroke={v.colour}
        strokeWidth={2}
        strokeDasharray={v.delivery === 'flooded' ? '5 3' : undefined}
      />
      {/* Layer 2 header notch: every PDU on a link is a frame */}
      <rect x={-w / 2} y={-11} width={7} height={22} rx={3} fill="var(--l2)" />
      <text x={3} y={4} textAnchor="middle" className="fill-text font-mono text-[11px] font-semibold">
        {v.label}
      </text>
    </g>
  );
}

function PortLabel({ at, text, down }: { at: { x: number; y: number }; text: string; down?: boolean }) {
  const w = text.length * 6.4 + 8;
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      <rect
        x={-w / 2}
        y={-8}
        width={w}
        height={16}
        rx={3}
        fill="var(--canvas)"
        stroke={down ? 'var(--bad)' : 'var(--border)'}
      />
      <text
        y={4}
        textAnchor="middle"
        className={down ? 'fill-bad font-mono text-[10px]' : 'fill-faint font-mono text-[10px]'}
      >
        {text}
      </text>
    </g>
  );
}
