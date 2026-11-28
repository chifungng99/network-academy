import { defineScenario, type StaticRouteSpec, type Topology } from '@/engine';
import { routerChain } from './topologies/router-chain';

const patch = (
  t: Topology,
  id: string,
  p: { routes?: StaticRouteSpec[]; suppressTimeExceeded?: boolean },
): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === id ? { ...d, ...p } : d)),
});

/** Module 13 flagship: tracert, hop by hop, and what its output means when things go wrong. */
export const traceroute = defineScenario({
  id: 'traceroute',
  title: 'Traceroute: making each router reveal itself',
  summary:
    'PC-A runs tracert to a server three routers away. Each probe carries a TTL one higher than the last, so each router in turn drops one and replies with ICMP Time Exceeded.',
  defaultLabel: 'Default: every router answers',
  topology: routerChain,
  untilMs: 60_000,
  actions: [{ at: 0, device: 'PC-A', action: { type: 'traceroute', to: '192.168.30.10' } }],
  assumptions: [
    'Windows-style tracert: ICMP Echo Requests, one probe per hop (real tracert sends three and prints three times), 4 s timeout, no name lookups (as with tracert -d).',
    'Static routes as in the hop-by-hop journey. Routers source ICMP errors from the interface the error leaves by (RFC 1812).',
    'Times are shown as <1 ms: the simulation does not model link delay realistically.',
  ],
  narration: [
    {
      match: { kind: 'app', device: 'PC-A', rule: 'trace-probe', nth: 1 },
      title: 'A packet designed to fail',
      body: 'tracert sends an ordinary ICMP Echo Request — but with the **TTL set to 1**. It will never reach the server: the first router must decrement the TTL to 0, discard the packet and send back ICMP **Time Exceeded**. That error is what tracert is after.',
    },
    {
      match: { kind: 'ttl-expired', device: 'R1' },
      title: 'R1 gives itself away',
      body: 'R1 drops the probe and replies with Time Exceeded (type 11), sourced from its own address. The error carries the start of the original packet — its IP header and the first 8 bytes of ICMP, including the Echo identifier and sequence number — so tracert can tell which probe it belongs to.',
    },
    {
      match: { kind: 'complete', device: 'PC-A', rule: 'trace-hop', nth: 1 },
      title: 'Hop 1 found; TTL 2 next',
      body: 'tracert prints `1  <1 ms  192.168.1.1` and sends the next probe with **TTL 2**. That one gets through R1 (TTL 2 → 1) and expires at R2. Each round reveals one more router.',
    },
    {
      match: { kind: 'complete', device: 'PC-A', rule: 'trace-complete' },
      exceptVariants: ['no-icmp', 'missing-route', 'loop'],
      title: 'An Echo Reply ends it',
      body: 'Probe 4 has enough TTL to reach SRV1, which answers it like any ping. Four lines: three routers and the destination. Note that each line is the address the router **sent the error from** — on a router, that is one of several interfaces, so a trace tells you the path in terms of interface addresses, not device names.',
    },
    {
      variants: ['no-icmp'],
      match: { kind: 'ping-timeout', device: 'PC-A', rule: 'trace-star' },
      title: 'A star is not a failure',
      body: 'R2 dropped probe 2 as it should, but a security policy stops it sending Time Exceeded, so tracert waits 4 s and prints `*`. Watch what happens next: probe 3 **gets through R2** and hop 3 answers. A `*` in the middle of a trace that then continues means "this hop doesn’t answer", not "traffic stops here".',
    },
    {
      variants: ['no-icmp'],
      match: { kind: 'complete', device: 'PC-A', rule: 'trace-complete' },
      title: 'Reached anyway',
      body: 'The destination answers, so the path works end to end. Firewalls and providers commonly filter or rate-limit ICMP from their routers — a line of stars is normal. Stars that continue **all the way to the maximum hop count** are what point to a real break (or a destination that blocks ping).',
    },
    {
      variants: ['missing-route'],
      match: { kind: 'no-route', device: 'R2' },
      title: 'R2 has no route',
      body: 'Probe 3 reaches R2 with TTL 2 — enough to forward — but R2 has no route to 192.168.30.0/24 and no default. It drops the probe and sends ICMP **Destination Unreachable, code 0 (net unreachable)** instead.',
    },
    {
      variants: ['missing-route'],
      match: { kind: 'complete', device: 'PC-A', rule: 'trace-unreachable' },
      title: '"reports: Destination net unreachable"',
      body: 'tracert prints the unreachable and stops. This output is gold for troubleshooting: the last router that answered is the one whose routing table to check. (Compare ping, which would only have said `Reply from 10.0.12.2: Destination net unreachable.`)',
    },
    {
      variants: ['loop'],
      match: { kind: 'complete', device: 'PC-A', rule: 'trace-hop', nth: 4 },
      title: 'The same router twice',
      body: 'Hop 4 is 10.0.12.2 — R2 again. R2 sent the probe to R3 by its default route, and R3 sent it straight back by its own. The probe bounces between them until its TTL runs out.',
    },
    {
      variants: ['loop'],
      match: { kind: 'complete', device: 'PC-A', rule: 'trace-hop', nth: 8 },
      title: 'A routing loop',
      body: 'Two addresses alternating to the maximum hop count is the signature of a **routing loop**. Without the TTL, every packet for 203.0.113.50 would circle forever, eating link capacity. The fix is in R2’s and R3’s routing tables: at least one of them needs a correct route (here R3’s default should point onwards, not back).',
    },
  ],
  checkpoints: [
    {
      id: 'who-answers-2',
      match: { kind: 'app', device: 'PC-A', rule: 'trace-probe', nth: 2 },
      prompt: 'Probe 2 leaves PC-A with TTL 2. Which device discards it?',
      options: [
        { id: 'r1', label: 'R1' },
        { id: 'r2', label: 'R2' },
        { id: 'r3', label: 'R3' },
        { id: 'srv', label: 'SRV1' },
      ],
      answer: () => 'r2',
      explanation:
        'R1 decrements the TTL from 2 to 1 and forwards it; R2 would have to decrement it to 0, so R2 discards it and (normally) sends Time Exceeded.',
    },
    {
      id: 'router-count',
      match: { kind: 'complete', device: 'PC-A', rule: 'trace-complete' },
      exceptVariants: ['missing-route', 'loop'],
      prompt:
        'tracert printed four lines, the last being SRV1 itself. How many routers are between PC-A and SRV1?',
      options: [
        { id: '2', label: '2' },
        { id: '3', label: '3' },
        { id: '4', label: '4' },
      ],
      answer: (s) => String(Number(s.decision?.data?.hop) - 1),
      explanation:
        'Every line before the last is a router; the final line is the destination answering the Echo Request.',
    },
    {
      id: 'loop-meaning',
      variants: ['loop'],
      match: { kind: 'complete', device: 'PC-A', rule: 'trace-hop', nth: 6 },
      prompt: 'Hops 3 to 6 alternate between 10.0.23.2 and 10.0.12.2. What does that tell you?',
      options: [
        { id: 'loop', label: 'A routing loop between R2 and R3' },
        { id: 'ecmp', label: 'R2 is load-balancing over two paths' },
        { id: 'filter', label: 'R3 is filtering ICMP' },
        { id: 'down', label: 'The destination is switched off' },
      ],
      answer: () => 'loop',
      explanation:
        'A probe can only meet the same router again if it is going round in circles. Each router’s route points at the other; the TTL is what eventually kills the packet.',
    },
  ],
  variants: [
    {
      id: 'no-icmp',
      label: 'R2 does not send Time Exceeded',
      description: 'R2 discards expired probes silently: a security policy filters ICMP Time Exceeded.',
      patchTopology: (t) => patch(t, 'R2', { suppressTimeExceeded: true }),
    },
    {
      id: 'missing-route',
      label: 'R2 has no route to the server',
      description: 'R2 has lost its route to 192.168.30.0/24 and has no default route.',
      patchTopology: (t) => patch(t, 'R2', { routes: [{ to: '192.168.1.0/24', via: '10.0.12.1' }] }),
    },
    {
      id: 'loop',
      label: 'Routing loop between R2 and R3',
      description: 'R2 and R3 each have a default route pointing at the other; trace to 203.0.113.50.',
      patchTopology: (t) =>
        patch(
          patch(t, 'R2', {
            routes: [
              { to: '192.168.1.0/24', via: '10.0.12.1' },
              { to: '0.0.0.0/0', via: '10.0.23.2' },
            ],
          }),
          'R3',
          {
            routes: [
              { to: '192.168.1.0/24', via: '10.0.23.1' },
              { to: '0.0.0.0/0', via: '10.0.23.1' },
            ],
          },
        ),
      actions: [{ at: 0, device: 'PC-A', action: { type: 'traceroute', to: '203.0.113.50', maxHops: 8 } }],
    },
  ],
});
