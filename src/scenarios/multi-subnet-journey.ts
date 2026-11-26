import {
  defineScenario,
  type Ipv4Packet,
  type StaticRouteSpec,
  type Topology,
  type TraceStep,
} from '@/engine';
import { routerChain } from './topologies/router-chain';

const withRoutes = (t: Topology, id: string, routes: StaticRouteSpec[]): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === id ? { ...d, routes } : d)),
});

const ttlOf = (s: TraceStep) => String((s.frame?.payload as Ipv4Packet | undefined)?.ttl ?? '');

/** Module 09 flagship: one packet, three routers — what changes at every hop and what doesn't. */
export const multiSubnetJourney = defineScenario({
  id: 'multi-subnet-journey',
  title: 'Hop by hop: a packet across three routers',
  summary:
    'PC-A pings a server three routers away. At every hop the router strips the frame, looks up the route, lowers the TTL and builds a new frame. Follow the addresses in the Layers view.',
  defaultLabel: 'Default: IPv4, static routes both ways',
  topology: routerChain,
  actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '192.168.30.10', count: 1 } }],
  assumptions: [
    'Every router has static routes towards both end networks (R1 and R3 use default routes). No dynamic routing.',
    'All caches start empty, so each router has to ARP for its next hop the first time.',
    'IPv6 routes use the neighbouring router’s link-local address as next hop, as is usual on IOS.',
  ],
  narration: [
    {
      match: { kind: 'route-decision', device: 'PC-A' },
      title: 'Remote, so to the gateway',
      body: '192.168.30.10 is not on PC-A’s subnet, so PC-A sends the packet to its default gateway, R1. The IP destination is SRV1; the Ethernet destination will be R1’s MAC address.',
    },
    {
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      exceptVariants: ['ipv6', 'exit-interface', 'recursive'],
      title: 'R1: strip, look up, rebuild',
      body: 'R1 removes the Ethernet frame (it was addressed to R1), reads the destination IP, and finds only its default route: next hop R2 (10.0.12.2). It lowers the TTL from 128 to 127, recalculates the header checksum, and needs R2’s MAC address — another ARP, on a different link.',
    },
    {
      match: { kind: 'route-lookup', device: 'R2', nth: 1 },
      exceptVariants: ['ipv6', 'exit-interface'],
      title: 'R2: same packet, new frame',
      body: 'Compare the frame R2 receives with the one it sends (Layers view). **Source and destination IP: unchanged.** Source and destination **MAC: both new** — R2’s Gi0/1 and R3’s Gi0/0. **TTL: one lower.** That is all a router changes (NAT aside).',
    },
    {
      match: { kind: 'icmp-reply', device: 'SRV1' },
      exceptVariants: ['ipv6', 'exit-interface'],
      title: 'Arrived with TTL 125',
      body: 'Three routers, three decrements: 128 → 125. A receiver can estimate how far away the sender is from the TTL — and `traceroute` uses the TTL deliberately, sending packets with TTL 1, 2, 3… to make each router reply in turn.',
    },
    {
      match: { kind: 'complete', device: 'PC-A' },
      exceptVariants: ['ipv6', 'no-return', 'exit-interface'],
      title: 'Routing is two-way',
      body: 'The reply needed its own routes: R3 → R2 → R1 back to 192.168.1.0/24. Every router on the path needs a route in **both** directions — the reply’s path is decided independently and could even differ. Try the _missing return route_ what-if.',
    },
    {
      variants: ['no-return'],
      match: { kind: 'no-route', device: 'R2' },
      title: 'No way back',
      body: 'The request reached SRV1, and SRV1 replied — but R2 has no route to 192.168.1.0/24 (and no default), so it drops the reply and sends ICMP Network Unreachable to SRV1. PC-A just sees `Request timed out`. A one-way failure like this is why a ping failing doesn’t tell you which direction is broken: check the routing table on every hop, in both directions.',
    },
    {
      variants: ['recursive'],
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      title: 'A recursive lookup',
      body: 'R1’s route says `ip route 192.168.30.0 255.255.255.0 10.0.23.2` — R3’s address, which is not on any of R1’s links. IOS looks up 10.0.23.2 in turn, finds `10.0.23.0/30 via 10.0.12.2`, and so sends the frame to R2. Recursive routes work, but every lookup depends on another route; a fully specified route (exit interface plus a directly connected next hop) is clearer.',
    },
    {
      variants: ['exit-interface'],
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      title: 'An exit-interface-only route',
      body: '`ip route 192.168.30.0 255.255.255.0 GigabitEthernet0/1` names no next hop, so R1 treats every address in 192.168.30.0/24 as if it were on the Gi0/1 link — and ARPs for SRV1 itself.',
    },
    {
      variants: ['exit-interface'],
      match: { kind: 'arp-failed', device: 'R1' },
      title: 'Nobody answers',
      body: 'SRV1 isn’t on that link, and R2 doesn’t answer ARP for addresses that aren’t its own (proxy ARP, which would, is commonly disabled). The ping fails. On point-to-point serial links an exit-interface route is fine; on Ethernet, always give a next-hop address.',
    },
    {
      variants: ['ipv6'],
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      title: 'IPv6: link-local next hops',
      body: 'R1’s IPv6 default route is `ipv6 route ::/0 GigabitEthernet0/1 FE80::2`. The next hop is R2’s **link-local** address, so the exit interface is required — fe80:: addresses exist on every link and only mean something with one. Instead of ARP, R1 uses a Neighbor Solicitation to find R2’s MAC.',
    },
    {
      variants: ['ipv6'],
      match: { kind: 'route-lookup', device: 'R2', nth: 1 },
      title: 'Hop limit instead of TTL',
      body: 'Same routing logic, same frame rewrite, and the **hop limit** goes down by one at each router. There is no header checksum to recompute.',
    },
  ],
  checkpoints: [
    {
      id: 'r2-r3-frame',
      match: { kind: 'route-lookup', device: 'R2', nth: 1 },
      exceptVariants: ['ipv6', 'exit-interface'],
      prompt:
        'R2 forwards the echo request to R3. On the R2–R3 link, what are the frame’s destination MAC and the packet’s destination IP?',
      options: [
        { id: 'r3-srv', label: 'MAC: R3’s Gi0/0 · IP: SRV1 (192.168.30.10)' },
        { id: 'srv-srv', label: 'MAC: SRV1’s · IP: SRV1 (192.168.30.10)' },
        { id: 'r3-r3', label: 'MAC: R3’s Gi0/0 · IP: R3 (10.0.23.2)' },
        { id: 'r2-srv', label: 'MAC: R2’s Gi0/1 · IP: SRV1 (192.168.30.10)' },
      ],
      answer: (s) => {
        const ip = s.frame?.payload as Ipv4Packet | undefined;
        return s.decision?.data?.nextHop !== ip?.dst ? 'r3-srv' : 'srv-srv';
      },
      explanation:
        'The IP destination is always the final destination; the MAC destination is always the next device on this link — here R3. Each router builds a fresh frame for the next link.',
    },
    {
      id: 'ttl-at-server',
      match: { kind: 'icmp-reply', device: 'SRV1' },
      exceptVariants: ['ipv6'],
      prompt: 'PC-A sent the echo request with TTL 128. What TTL does it have when it reaches SRV1?',
      options: [
        { id: '128', label: '128' },
        { id: '127', label: '127' },
        { id: '126', label: '126' },
        { id: '125', label: '125' },
      ],
      answer: ttlOf,
      explanation:
        'Each of the three routers decrements the TTL by one: 128 − 3 = 125. Switches don’t touch it.',
    },
  ],
  variants: [
    {
      id: 'no-return',
      label: 'Missing return route on R2',
      description: 'R2 knows the way to 192.168.30.0/24 but not back to 192.168.1.0/24.',
      patchTopology: (t) => withRoutes(t, 'R2', [{ to: '192.168.30.0/24', via: '10.0.23.2' }]),
    },
    {
      id: 'recursive',
      label: 'Recursive static route on R1',
      description:
        'R1: ip route 192.168.30.0/24 via 10.0.23.2 (not connected) and 10.0.23.0/30 via 10.0.12.2.',
      patchTopology: (t) =>
        withRoutes(t, 'R1', [
          { to: '192.168.30.0/24', via: '10.0.23.2' },
          { to: '10.0.23.0/30', via: '10.0.12.2' },
        ]),
    },
    {
      id: 'exit-interface',
      label: 'Exit-interface-only route on R1',
      description: 'R1: ip route 192.168.30.0 255.255.255.0 GigabitEthernet0/1 — no next hop.',
      patchTopology: (t) => withRoutes(t, 'R1', [{ to: '192.168.30.0/24', iface: 'Gi0/1' }]),
    },
    {
      id: 'ipv6',
      label: 'The same journey over IPv6',
      description:
        'PC-A pings 2001:db8:30::10; the routers use IPv6 static routes with link-local next hops.',
      actions: [{ at: 0, device: 'PC-A', action: { type: 'ping6', to: '2001:db8:30::10', count: 1 } }],
    },
  ],
});
