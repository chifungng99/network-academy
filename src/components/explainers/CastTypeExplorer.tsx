import { useState } from 'react';
import { Tabs } from '@/components/ui/primitives';
import { ExplainerFrame } from './ExplainerFrame';

type Cast = 'unicast' | 'broadcast' | 'multicast' | 'anycast';

interface Node {
  id: string;
  x: number;
  y: number;
  label: string;
  sub?: string;
  kind: 'host' | 'switch' | 'router' | 'server';
  /** Member of the multicast group 239.1.1.1. */
  group?: boolean;
}

// A LAN (four hosts on a switch) and a second network behind a router, plus three anycast
// servers on the right. Documentation and private addresses only.
const NODES: Node[] = [
  { id: 'S', x: 80, y: 85, label: 'Sender', sub: '192.168.1.10', kind: 'host' },
  { id: 'A', x: 80, y: 225, label: 'A', sub: '.20', kind: 'host' },
  { id: 'SW', x: 190, y: 150, label: 'Switch', kind: 'switch' },
  { id: 'B', x: 280, y: 60, label: 'B', sub: '.30', kind: 'host', group: true },
  { id: 'C', x: 280, y: 240, label: 'C', sub: '.40', kind: 'host', group: true },
  { id: 'R', x: 400, y: 150, label: 'Router', kind: 'router' },
  { id: 'D', x: 500, y: 70, label: 'D', sub: '192.168.2.20', kind: 'host', group: true },
  { id: 'E', x: 500, y: 230, label: 'E', sub: '192.168.2.30', kind: 'host' },
  { id: 'X1', x: 640, y: 60, label: 'DNS (near)', sub: '192.0.2.53', kind: 'server' },
  { id: 'X2', x: 660, y: 150, label: 'DNS (far)', sub: '192.0.2.53', kind: 'server' },
  { id: 'X3', x: 640, y: 240, label: 'DNS (far)', sub: '192.0.2.53', kind: 'server' },
];

const LINKS: [string, string][] = [
  ['S', 'SW'],
  ['A', 'SW'],
  ['B', 'SW'],
  ['C', 'SW'],
  ['SW', 'R'],
  ['R', 'D'],
  ['R', 'E'],
  ['R', 'X1'],
  ['R', 'X2'],
  ['R', 'X3'],
];

const INFO: Record<
  Cast,
  { receivers: string[]; path: string[][]; title: string; addr: string; body: string; examples: string }
> = {
  unicast: {
    receivers: ['A'],
    path: [
      ['S', 'SW'],
      ['SW', 'A'],
    ],
    title: 'Unicast: one to one',
    addr: 'Destination: one host’s MAC address and IP address (192.168.1.20)',
    body: 'The normal case. One sender, one receiver. The switch forwards the frame only out of the port towards that host; nobody else has to process it.',
    examples: 'Web browsing, SSH, file transfers, most traffic you will ever capture.',
  },
  broadcast: {
    receivers: ['A', 'B', 'C', 'R'],
    path: [
      ['S', 'SW'],
      ['SW', 'A'],
      ['SW', 'B'],
      ['SW', 'C'],
      ['SW', 'R'],
    ],
    title: 'Broadcast: one to all (on this network)',
    addr: 'Destination MAC ff:ff:ff:ff:ff:ff · IP 255.255.255.255 or the subnet broadcast 192.168.1.255',
    body: 'The switch floods it out of every port, so every device on the local network receives and processes it — including the router’s interface. But the router does **not** forward it: routers are the edge of the broadcast domain, so D and E never see it.',
    examples: 'ARP requests, DHCP Discover. IPv6 has no broadcast at all — it uses multicast instead.',
  },
  multicast: {
    receivers: ['B', 'C', 'D'],
    path: [
      ['S', 'SW'],
      ['SW', 'B'],
      ['SW', 'C'],
      ['SW', 'R'],
      ['R', 'D'],
    ],
    title: 'Multicast: one to a group',
    addr: 'Destination IP 239.1.1.1 (from 224.0.0.0/4) · MAC 01:00:5e:01:01:01',
    body: 'Only hosts that joined the group (B, C and D) take the traffic. A switch with IGMP snooping sends it only to ports with members (and the router), and the router forwards it to other networks only if multicast routing is configured — as here, to reach D.',
    examples:
      'Routing protocols (OSPF uses 224.0.0.5), IPTV and video distribution, market-data feeds, IPv6 neighbour discovery.',
  },
  anycast: {
    receivers: ['X1'],
    path: [
      ['S', 'SW'],
      ['SW', 'R'],
      ['R', 'X1'],
    ],
    title: 'Anycast: one to the nearest of many',
    addr: 'Destination IP 192.0.2.53 — the same address on three servers',
    body: 'Several servers in different places share one address. Routing delivers each packet to the **nearest** one (by routing metrics). If that server fails, routing simply finds the next nearest.',
    examples: 'Public DNS resolvers, DNS root servers, content delivery networks (CDNs).',
  },
};

const byId = new Map(NODES.map((n) => [n.id, n]));
const inPath = (path: string[][], a: string, b: string) =>
  path.some(([p, q]) => (p === a && q === b) || (p === b && q === a));

/** Renders **bold** spans in a short static string. */
function bold(text: string) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? (
      <strong key={i} className="text-text">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

/** Same network, four delivery types: who receives a unicast, broadcast, multicast or anycast packet? */
export function CastTypeExplorer() {
  const [cast, setCast] = useState<Cast>('unicast');
  const info = INFO[cast];
  return (
    <ExplainerFrame
      title="Cast-type explorer"
      hint="Same network, four ways to deliver"
      testId="cast-type-explorer"
    >
      <Tabs<Cast>
        label="Delivery type"
        value={cast}
        onChange={setCast}
        items={[
          { id: 'unicast', label: 'Unicast' },
          { id: 'broadcast', label: 'Broadcast' },
          { id: 'multicast', label: 'Multicast' },
          { id: 'anycast', label: 'Anycast' },
        ]}
      />
      <svg
        viewBox="0 0 720 300"
        className="mt-3 w-full"
        role="img"
        aria-label={`${info.title}. Receivers: ${info.receivers.join(', ')}`}
      >
        {/* broadcast-domain boundary */}
        <rect
          x="30"
          y="25"
          width="400"
          height="255"
          rx="14"
          fill="none"
          stroke="var(--border-strong)"
          strokeDasharray="5 5"
        />
        <text x="40" y="18" fontSize="11" fill="var(--text-faint)">
          LAN 192.168.1.0/24 — one broadcast domain
        </text>
        {LINKS.map(([a, b]) => {
          const p = byId.get(a)!;
          const q = byId.get(b)!;
          const on = inPath(info.path, a, b);
          return (
            <line
              key={`${a}-${b}`}
              x1={p.x}
              y1={p.y}
              x2={q.x}
              y2={q.y}
              stroke={on ? 'var(--accent)' : 'var(--border-strong)'}
              strokeWidth={on ? 3 : 1.5}
              style={{ transition: 'stroke 200ms' }}
            />
          );
        })}
        {NODES.map((n) => {
          const receives = info.receivers.includes(n.id);
          const isSender = n.id === 'S';
          return (
            <g key={n.id} opacity={cast !== 'anycast' && n.kind === 'server' ? 0.35 : 1}>
              {n.kind === 'switch' ? (
                <rect
                  x={n.x - 22}
                  y={n.y - 13}
                  width={44}
                  height={26}
                  rx={6}
                  fill="var(--surface-2)"
                  stroke="var(--border-strong)"
                  strokeWidth={1.5}
                />
              ) : (
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.kind === 'router' ? 20 : 16}
                  fill={
                    isSender
                      ? 'var(--accent)'
                      : receives
                        ? 'color-mix(in srgb, var(--ok) 35%, var(--surface))'
                        : 'var(--surface-2)'
                  }
                  stroke={receives ? 'var(--ok)' : 'var(--border-strong)'}
                  strokeWidth={receives ? 3 : 1.5}
                  style={{ transition: 'fill 200ms, stroke 200ms' }}
                />
              )}
              {cast === 'multicast' && n.group && (
                <text x={n.x + 14} y={n.y - 14} fontSize="10" fill="var(--ok)">
                  group
                </text>
              )}
              <text
                x={n.x}
                y={n.y + 4}
                fontSize="10"
                textAnchor="middle"
                fill={isSender ? 'var(--accent-contrast)' : 'var(--text)'}
              >
                {n.kind === 'router' ? 'R' : n.kind === 'switch' ? 'SW' : n.label.length <= 2 ? n.label : ''}
              </text>
              <text
                x={n.x}
                y={n.y + (n.kind === 'router' ? 34 : 30)}
                fontSize="10"
                textAnchor="middle"
                fill="var(--text-muted)"
              >
                {n.label.length > 2 && n.kind !== 'switch' ? n.label : ''} {n.sub}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 space-y-1.5 text-sm" aria-live="polite">
        <p className="font-semibold text-text">{info.title}</p>
        <p className="font-mono text-xs text-muted">{info.addr}</p>
        <p className="text-muted">{bold(info.body)}</p>
        <p className="text-xs text-faint">
          <span className="font-semibold text-muted">Seen in: </span>
          {info.examples}
        </p>
        <p className="text-xs text-faint">
          Receivers:{' '}
          <span className="font-mono text-text">
            {info.receivers.map((r) => byId.get(r)!.label).join(', ')}
          </span>
        </p>
      </div>
    </ExplainerFrame>
  );
}
