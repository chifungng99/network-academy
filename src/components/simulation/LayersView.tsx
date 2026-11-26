import { useMemo, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { dissectFrame, type DissectedLayer, type Topology, type TraceStep } from '@/engine';
import { cn } from '@/lib/cn';
import { layerVar, osiVar } from './layer-colours';

/**
 * The Layers view ("protocol stack elevator"): for the current step, the device's protocol
 * stack — how far up it unwraps the frame, or down which layers it wraps the data — next to the
 * frame's headers as nested boxes. The step's animation progress walks through the layers, so
 * encapsulation and decapsulation happen one layer at a time.
 */

interface Row {
  n: number;
  name: string;
  tcpip: string;
  pdu: string;
}

const ROWS: Row[] = [
  { n: 7, name: 'Application', tcpip: 'Application', pdu: 'Data' },
  { n: 6, name: 'Presentation', tcpip: 'Application', pdu: 'Data' },
  { n: 5, name: 'Session', tcpip: 'Application', pdu: 'Data' },
  { n: 4, name: 'Transport', tcpip: 'Transport', pdu: 'Segment / datagram' },
  { n: 3, name: 'Network', tcpip: 'Internet', pdu: 'Packet' },
  { n: 2, name: 'Data link', tcpip: 'Link', pdu: 'Frame' },
  { n: 1, name: 'Physical', tcpip: 'Link', pdu: 'Bits' },
];

/** Where each protocol is usually placed in the OSI model (TLS and QUIC are debated; these are the common teaching positions). */
const OSI_ROW: Partial<Record<DissectedLayer['id'], number>> = { tls: 6, quic: 4 };
const rowOf = (l: DissectedLayer) => OSI_ROW[l.id] ?? l.osi;

/** Short protocol names for the stack. */
const SHORT: Partial<Record<DissectedLayer['id'], string>> = {
  eth: 'Ethernet',
  dot1q: '802.1Q',
  arp: 'ARP',
  ipv4: 'IPv4',
  ipv6: 'IPv6',
  icmpv6: 'ICMPv6',
  icmp: 'ICMP',
  udp: 'UDP',
  tcp: 'TCP',
  dns: 'DNS',
  http: 'HTTP',
  tls: 'TLS',
  quic: 'QUIC',
  data: 'Data',
};

export type Direction = 'down' | 'up' | 'up-down' | 'none';

/** How a step moves through the stack: building a frame, unwrapping one, or both (a switch or router forwarding). */
export function stepDirection(step: TraceStep): Direction {
  if (!step.frame) return 'none';
  if (step.ingress && step.transmissions?.length) return 'up-down';
  if (step.ingress) return 'up';
  return 'down';
}

/** The highest layer the device handles in this step. */
export function stepDepth(step: TraceStep, kind: string, topRow: number): number {
  if (kind === 'switch') return 2;
  const dir = stepDirection(step);
  // Nothing can be read above the highest header present (an ARP frame has no IP header).
  const cap = (n: number) => Math.max(2, Math.min(n, topRow));
  if (kind === 'router') return cap(Math.max(3, step.layer));
  // Hosts: a transmit step records layer 2 (the NIC), but the data was built from the top.
  return dir === 'down' ? topRow : cap(Math.max(step.layer, 2));
}

/** The order the layers are visited in during the step's animation. */
export function layerSequence(dir: Direction, depth: number): number[] {
  const up = Array.from({ length: depth }, (_, i) => i + 1);
  if (dir === 'up') return up;
  if (dir === 'down') return [...up].reverse();
  if (dir === 'up-down') return [...up, ...up.slice(0, -1).reverse()];
  return [];
}

function explain(dir: Direction, kind: string, label: string, depth: number, arp: boolean): string {
  if (dir === 'none') return '';
  if (arp && kind !== 'switch')
    return dir === 'down'
      ? `${label} builds an ARP message and puts it straight into an Ethernet frame (EtherType 0x0806). There is no IP header and no TCP or UDP: ARP lives on the local link only.`
      : `${label} reads the Ethernet header, sees EtherType 0x0806 and hands the contents to ARP. ARP messages are carried directly in Ethernet, with no IP header, so nothing goes any higher.`;
  if (kind === 'switch')
    return `${label} is a switch: it reads the Ethernet header (Layer 2) — the destination MAC address — to choose an exit port, and passes everything inside unread. The frame leaves exactly as it arrived.`;
  if (kind === 'router')
    return dir === 'up'
      ? `${label} is a router: it checks and removes the Ethernet header (it was addressed to this router), then reads the IP header (Layer ${depth}) to decide where the packet goes next. It doesn’t look inside the TCP or UDP data.`
      : `${label} wraps the same IP packet — TTL one lower — in a brand-new Ethernet header for the next link: new source and destination MAC, new FCS. Layers 4 and above travel untouched.`;
  return dir === 'down'
    ? `${label} builds the frame from the top down. Each layer wraps what the layer above handed it in its own header — encapsulation — and the network card sends the finished frame as bits.`
    : `${label} unwraps the frame from the bottom up — decapsulation. Each layer reads its own header, uses it to decide what to do (and which layer to hand the rest to), and strips it off. Here it goes up to Layer ${depth}.`;
}

export function LayersView({
  topology,
  step,
  progress,
}: {
  topology: Topology;
  step: TraceStep | undefined;
  progress: number;
}) {
  const layers = useMemo(
    () => (step?.frame ? dissectFrame(step.frame).layers.filter((l) => l.id !== 'pad') : []),
    [step],
  );

  if (!step) {
    return (
      <Message>
        The Layers view shows each device’s protocol stack as it handles a frame. Press Play or step forward.
      </Message>
    );
  }
  const device = topology.devices.find((d) => d.id === step.device);
  const kind = device?.kind ?? 'host';
  const label = device?.label ?? step.device;
  const dir = stepDirection(step);
  if (dir === 'none') {
    return (
      <Message>
        <strong className="text-text">{label}</strong> isn’t handling a frame in this step (
        {step.summary.replace(/\.$/, '')}
        ). Step on to see the next frame go through the layers.
      </Message>
    );
  }

  const headerLayers = layers.filter((l) => l.id !== 'fcs');
  const topRow = Math.max(2, ...headerLayers.map(rowOf));
  const depth = stepDepth(step, kind, topRow);
  const seq = layerSequence(dir, depth);
  const p = Math.max(0, Math.min(1, progress));
  const pos = Math.min(seq.length - 1, Math.floor(p * seq.length));
  const current = p >= 1 ? null : (seq[pos] ?? null);

  /**
   * Whether a header at OSI row `r` is currently on the PDU, from this device's point of view.
   * Going up, headers below the current layer have been read and stripped; going down, headers
   * below the current layer haven't been added yet. A switch reads its header without removing it.
   */
  const present = (r: number): boolean => {
    if (kind === 'switch' || r > depth || r === 1) return true;
    if (current === null) return dir !== 'up';
    return r >= current;
  };

  const DirIcon = dir === 'down' ? ArrowDown : dir === 'up' ? ArrowUp : ArrowUpDown;
  const dirText =
    dir === 'down'
      ? 'Encapsulating (going down)'
      : dir === 'up'
        ? 'Decapsulating (going up)'
        : 'Up to forward, then down';

  return (
    <div
      className="@container flex h-full min-h-0 flex-col gap-3 overflow-auto p-3 text-sm"
      tabIndex={0}
      data-testid="layers-view"
    >
      <div className="flex flex-wrap items-center gap-2">
        <strong className="text-text">{label}</strong>
        <span className="text-xs text-muted">{device?.model}</span>
        <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs text-muted">
          <DirIcon size={12} aria-hidden /> {dirText}
        </span>
      </div>

      <div className="grid gap-3 @xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        {/* The stack */}
        <ol className="flex flex-col gap-1" aria-label={`${label}'s protocol stack`}>
          {ROWS.map((row) => {
            const handled = row.n <= depth;
            const active = current === row.n;
            const protos = [
              ...new Set(
                row.n === 1
                  ? ['Signal on the wire']
                  : headerLayers.filter((l) => rowOf(l) === row.n).map((l) => SHORT[l.id] ?? l.name),
              ),
            ];
            return (
              <li
                key={row.n}
                aria-current={active ? 'step' : undefined}
                className={cn(
                  'grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 rounded-md border px-2 py-1 transition-colors',
                  handled ? 'border-border-strong bg-surface-2' : 'border-dashed border-border opacity-45',
                  active && 'ring-2 ring-accent',
                )}
                style={handled ? { borderLeft: `4px solid ${osiVar[row.n]}` } : undefined}
              >
                <span className="font-mono text-xs text-muted">L{row.n}</span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium text-text">{row.name}</span>
                  <span className="block truncate text-[0.68rem] text-faint">
                    TCP/IP: {row.tcpip} · {row.pdu}
                  </span>
                </span>
                <span className="max-w-[6rem] truncate text-right font-mono text-[0.68rem] text-muted">
                  {protos.join(', ') || '—'}
                </span>
              </li>
            );
          })}
        </ol>

        {/* The PDU as nested headers */}
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-[0.7rem] font-semibold tracking-[0.08em] text-muted uppercase">
            The PDU right now
          </p>
          <div
            className="flex min-h-12 flex-wrap items-stretch gap-0.5 font-mono text-[0.68rem]"
            aria-label="Headers"
          >
            {layers.map((l, i) => {
              const r = l.id === 'fcs' ? 2 : rowOf(l);
              const shown = present(r);
              const opaque = r > depth;
              return (
                <span
                  key={`${l.id}-${i}`}
                  title={`${l.name}: ${l.length} bytes${opaque ? ' — carried, not read here' : ''}`}
                  className={cn(
                    'flex min-w-12 flex-col justify-center rounded-sm border px-1.5 py-1 transition-opacity',
                    shown
                      ? 'opacity-100'
                      : dir === 'down'
                        ? 'border-dashed opacity-30'
                        : 'opacity-20 line-through',
                    current === r && 'ring-2 ring-accent',
                  )}
                  style={{
                    flexGrow: Math.max(1, Math.round(Math.sqrt(l.length))),
                    borderColor: layerVar[l.id],
                    background: `color-mix(in srgb, ${layerVar[l.id]} ${opaque ? 8 : 22}%, transparent)`,
                    backgroundImage: opaque
                      ? 'repeating-linear-gradient(135deg, transparent 0 6px, color-mix(in srgb, currentColor 8%, transparent) 6px 7px)'
                      : undefined,
                  }}
                >
                  <span className="font-semibold text-text">{SHORT[l.id] ?? l.name}</span>
                  <span className="text-faint">{l.length} B</span>
                </span>
              );
            })}
          </div>
          <p className="text-xs leading-relaxed text-muted">
            {explain(
              dir,
              kind,
              label,
              depth,
              layers.some((l) => l.id === 'arp'),
            )}
          </p>
          <p className="text-[0.7rem] text-faint">
            Hatched headers are carried but not read by this device; dashed ones haven’t been added yet;
            struck-through ones have been read and removed. Click a frame in the packet list for every field.
          </p>
        </div>
      </div>
    </div>
  );
}

function Message({ children }: { children: ReactNode }) {
  return (
    <div className="grid h-full min-h-56 place-items-center p-6">
      <p className="max-w-md text-center text-sm text-muted">{children}</p>
    </div>
  );
}
