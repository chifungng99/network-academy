import { defineScenario, type Topology, type TraceStep } from '@/engine';
import { routingLab } from './topologies/routing-lab';

const DESTS = ['172.16.1.200', '172.16.1.5', '172.16.9.9', '198.51.100.7'];
const pings = DESTS.map((to, i) => ({
  at: i * 5000,
  device: 'PC-A',
  action: { type: 'ping' as const, to, count: 1 },
}));

const OPTIONS = [
  { id: '172.16.1.128/25', label: 'O 172.16.1.128/25 via R2' },
  { id: '172.16.1.0/24', label: 'S 172.16.1.0/24 via R3' },
  { id: '172.16.0.0/16', label: 'S 172.16.0.0/16 via R3' },
  { id: '0.0.0.0/0', label: 'S* 0.0.0.0/0 via R2 (default)' },
];

/** The prefix of the route R1 chose, from the engine's own description of it. */
const chosenPrefix = (s: TraceStep) => String(s.decision?.data?.chosen ?? '').split(' ')[1] ?? '';

function downLink(t: Topology): Topology {
  return {
    ...t,
    devices: t.devices.map((d) =>
      d.id === 'R1' || d.id === 'R3'
        ? {
            ...d,
            interfaces: d.interfaces.map((i) =>
              (d.id === 'R1' && i.id === 'Gi0/2') || (d.id === 'R3' && i.id === 'Gi0/0')
                ? { ...i, up: false }
                : i,
            ),
          }
        : d,
    ),
  };
}

/** Module 09 flagship: one router, overlapping routes, and the rules that pick one. */
export const routerDecision = defineScenario({
  id: 'router-decision',
  title: 'How a router chooses a route',
  summary:
    'PC-A pings four addresses. R1 has overlapping routes — static, learned from OSPF and a default — and must pick one for each. Predict its choice before each lookup.',
  defaultLabel: 'Default: all links up',
  topology: routingLab,
  actions: pings,
  maxSteps: 700,
  assumptions: [
    'R1’s OSPF routes are shown as already learned (with their AD and metric). OSPF itself — hellos, neighbours, SPF — is simulated in Module 10.',
    'R2 and R3 own the destination addresses on loopback interfaces, and have static routes back.',
    'All caches start empty. Routers answer pings with TTL 255, as Cisco IOS does.',
  ],
  narration: [
    {
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      exceptVariants: ['loop'],
      title: 'Longest prefix match first',
      body: 'R1 has three routes that contain 172.16.1.200: the default route, 172.16.0.0/16, 172.16.1.0/24 — and 172.16.1.128/25, learned from OSPF. The **longest prefix** wins, whatever its source: /25 is more specific than /24, so the OSPF route is used even though a static route has a better administrative distance. AD only ever compares routes to the **same** prefix.',
    },
    {
      match: { kind: 'route-lookup', device: 'R1', rule: 'static-route', nth: 1 },
      exceptVariants: ['r1-r3-down', 'loop'],
      title: 'Same prefix: administrative distance decides',
      body: 'R1 learned 172.16.1.0/24 two ways: a static route via R3 (AD 1) and OSPF via R2 (AD 110). Only the most trusted source goes into the routing table, so `show ip route` lists just the static route — the OSPF route waits in the OSPF database. Metric only compares routes from the same protocol.',
    },
    {
      match: { kind: 'route-lookup', device: 'R1', rule: 'static-route', nth: 2 },
      exceptVariants: ['r1-r3-down', 'loop'],
      title: 'A summary route',
      body: '172.16.9.9 isn’t in any /24 or /25 R1 knows, but 172.16.0.0/16 contains it. One summary route can stand for many networks — as long as everything inside it really is reachable that way.',
    },
    {
      match: { kind: 'route-lookup', device: 'R1', rule: 'default-route', nth: 1 },
      exceptVariants: ['loop', 'r1-r3-down'],
      title: 'The gateway of last resort',
      body: 'Nothing more specific contains 198.51.100.7, so the default route (0.0.0.0/0, the shortest possible prefix) is used. `show ip route` calls it the gateway of last resort.',
    },
    {
      variants: ['r1-r3-down'],
      match: { kind: 'route-lookup', device: 'R1', rule: 'ospf-route', nth: 2 },
      title: 'The backup appears',
      body: 'With the R1–R3 link down, the static routes via R3 — configured with exit interface Gi0/2 — are removed from the table at once. The OSPF route to 172.16.1.0/24 via R2 — kept out until now by its higher AD — is installed and used. The packet goes the long way round, via R2.',
    },
    {
      variants: ['r1-r3-down'],
      match: { kind: 'icmp-reply', device: 'R3', nth: 1 },
      title: 'A floating static route on R3',
      body: 'R3 answers the ping. Its replies would normally use its default route via R1 (AD 1), but that next hop is on the dead link, so the route is gone and the **floating static** default via R2 (configured with AD 5) is installed instead: `ip route 0.0.0.0 0.0.0.0 10.0.23.1 5`. Open R3’s routing table to see it.',
    },
    {
      variants: ['r1-r3-down'],
      match: { kind: 'route-lookup', device: 'R1', rule: 'default-route', nth: 1 },
      title: 'No more summary route either',
      body: '172.16.0.0/16 via R3 has gone too, so 172.16.9.9 falls through to the default route via R2. R2 has a specific route to 172.16.9.0/24 via R3, so the ping still works.',
    },
    {
      variants: ['loop'],
      match: { kind: 'route-lookup', device: 'R2', rule: 'default-route', nth: 1 },
      title: 'Back where it came from',
      body: 'Nobody has a route to 203.0.113.50. R1 sends it to R2 (R1’s default route) — and R2’s default route points back at R1. The two defaults form a **routing loop**.',
    },
    {
      variants: ['loop'],
      match: { kind: 'ttl-expired' },
      title: 'TTL ends it',
      body: 'Every router decrements the TTL. After 127 hops between R1 and R2 it reaches the limit and the router discards the packet, sending ICMP Time Exceeded to PC-A: `TTL expired in transit`. Unlike an Ethernet loop, an IP loop dies on its own — but it still wastes bandwidth until then. The fix: only one router should default towards the other; R2 needs a real path out (or a null route for unknown destinations).',
    },
  ],
  checkpoints: [
    {
      id: 'lpm',
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      exceptVariants: ['loop'],
      prompt: 'PC-A pings 172.16.1.200. Which route does R1 use?',
      options: OPTIONS,
      answer: chosenPrefix,
      explanation:
        'Longest prefix match: 172.16.1.128/25 (.128–.255) contains .200 and is the most specific route, so it wins over the /24, the /16 and the default — even though it is an OSPF route with AD 110.',
    },
    {
      id: 'ad',
      match: { kind: 'route-lookup', device: 'R1', nth: 3 },
      exceptVariants: ['loop', 'r1-r3-down'],
      prompt:
        'Now 172.16.1.5. R1 has a static route (AD 1) via R3 and an OSPF route (AD 110) via R2, both for 172.16.1.0/24. Which does it use?',
      options: [
        { id: '172.16.1.0/24', label: 'S 172.16.1.0/24 via R3 — lower AD' },
        { id: 'ospf', label: 'O 172.16.1.0/24 via R2 — OSPF knows the network better' },
        { id: '172.16.1.128/25', label: 'O 172.16.1.128/25 via R2 — longest match' },
        { id: 'both', label: 'Both, sharing the load' },
      ],
      answer: (s) =>
        chosenPrefix(s) === '172.16.1.0/24' && String(s.decision?.data?.chosen).startsWith('S')
          ? '172.16.1.0/24'
          : 'ospf',
      explanation:
        'Same prefix length, so administrative distance decides: static (1) is trusted more than OSPF (110). .5 is outside the /25, so that route doesn’t apply.',
    },
    {
      id: 'default',
      match: { kind: 'route-lookup', device: 'R1', rule: 'default-route', nth: 1 },
      exceptVariants: ['loop', 'r1-r3-down'],
      prompt: 'And 198.51.100.7?',
      options: OPTIONS,
      answer: chosenPrefix,
      explanation:
        'No specific route contains it, so the default route — the gateway of last resort — is used.',
    },
  ],
  variants: [
    {
      id: 'r1-r3-down',
      label: 'R1–R3 link down',
      description: 'R1 Gi0/2 and R3 Gi0/0 are down. Which routes survive, and which backups appear?',
      patchTopology: downLink,
    },
    {
      id: 'loop',
      label: 'Ping an unknown address (routing loop)',
      description: 'PC-A pings 203.0.113.50, which no router has a specific route to.',
      actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '203.0.113.50', count: 1 } }],
    },
  ],
});
