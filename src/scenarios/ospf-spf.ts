import { defineScenario, type OspfIfConfig, type Topology, type TraceStep } from '@/engine';
import { ospfCampus } from './topologies/ospf-campus';

const ping = (at: number) => ({
  at,
  device: 'PC-A',
  action: { type: 'ping' as const, to: '192.168.40.10', count: 1 },
});

const ROUTER_OF: Record<string, string> = { '10.0.0.1': 'R1', '10.0.0.2': 'R2', '10.0.0.3': 'R3' };

function patchIf(t: Topology, dev: string, iface: string, ospf: OspfIfConfig): Topology {
  return {
    ...t,
    devices: t.devices.map((d) =>
      d.id === dev
        ? {
            ...d,
            interfaces: d.interfaces.map((i) =>
              i.id === iface ? { ...i, ospf: { ...i.ospf, ...ospf } } : i,
            ),
          }
        : d,
    ),
  };
}

/** Paths R1 has to SRV1's network, from the route lookup for PC-A's ping. */
const pathsTo = (s: TraceStep) =>
  String(
    ((s.decision?.data?.candidates as string[] | undefined) ?? []).filter((c) =>
      c.startsWith('O 192.168.40.0/24'),
    ).length,
  );

/** Module 10 flagship: OSPF from first Hello to a working routing table — and what happens when a link fails. */
export const ospfSpf = defineScenario({
  id: 'ospf-spf',
  title: 'OSPF: neighbours, DR election, LSAs and SPF',
  summary:
    'Four routers start OSPF at the same moment. Watch them find neighbours, elect a DR on the shared Ethernet segment, exchange databases, flood LSAs and run SPF — then PC-A pings a server three routers away.',
  defaultLabel: 'Default: all links up, default costs',
  topology: ospfCampus,
  actions: [ping(45_000)],
  maxSteps: 1500,
  assumptions: [
    'OSPFv2, single area 0. R1, R2 and R3 share one Ethernet segment (10.0.0.0/24) through SW1; R2–R4 and R3–R4 are configured as point-to-point links. The PC and server LANs are passive interfaces.',
    'Router IDs are set to each router’s loopback address (10.255.0.x). All interfaces are 1 Gb/s with the default reference bandwidth of 100 Mb/s, so every OSPF cost is 1.',
    'Hellos are shown when OSPF starts and when something changes (real routers also send one every 10 s). The database exchange is compressed into one Database Description each way. LSAs don’t age.',
    'All routers start at time 0, so on the shared segment they wait out the 40-second wait timer before electing a DR. PC-A pings at 45 s.',
  ],
  narration: [
    {
      match: { kind: 'ospf', rule: 'ospf-start', nth: 1 },
      title: 'OSPF starts: Hellos to 224.0.0.5',
      body: 'Each router sends Hellos out of every OSPF interface that isn’t passive, to the multicast address 224.0.0.5 (all OSPF routers) with TTL 1. A Hello carries the router ID, the hello and dead intervals, the subnet mask, its priority, the DR and BDR it knows of, and the neighbours it has heard.',
    },
    {
      match: { kind: 'ospf', rule: 'ospf-new-neighbor', nth: 1 },
      title: 'Init: “I can hear you”',
      body: 'R4 hears a Hello from R2. The parameters match, so R2 becomes a neighbour in the **Init** state — but R2’s Hello doesn’t list R4 yet, so the relationship is only one-way so far. R4 answers with its own Hello.',
    },
    {
      match: { kind: 'ospf', rule: 'ospf-2way', nth: 1 },
      title: '2-Way, then straight to ExStart',
      body: 'Now R2’s Hello lists R4’s router ID: both routers hear each other — **2-Way**. R2–R4 is a point-to-point link, so there is no DR to elect: they become adjacent immediately and start exchanging database descriptions (**ExStart**).',
    },
    {
      match: { kind: 'ospf', rule: 'ospf-full', nth: 1 },
      title: 'Full',
      body: 'Database Descriptions list the LSAs each side has (headers only). Each router requests what it is missing with an LS Request, receives it in an LS Update, and acknowledges it. When nothing is missing, the neighbour is **Full**: the two databases are identical. Each router then updates its own Router-LSA to describe the new adjacency and floods it.',
    },
    {
      match: { kind: 'ospf', rule: 'ospf-spf', nth: 1 },
      title: 'SPF runs',
      body: 'Every time the database changes, the router runs Dijkstra’s shortest-path-first algorithm (after a short delay, so a burst of changes triggers one run). Open the device tables: `show ip ospf database` lists the LSAs, and `show ip route` now has **O** routes with AD 110.',
    },
    {
      match: { kind: 'ospf', rule: 'ospf-dr-election', device: 'R1' },
      exceptVariants: ['priority'],
      title: 'The DR election',
      body: 'On the shared segment, nobody claimed to be DR during the 40-second wait timer, so the routers elect one: **highest priority, then highest router ID**. All priorities are 1, so R3 (10.255.0.3) becomes DR and R2 (10.255.0.2) BDR; R1 is a DROther. R1 will become adjacent only with the DR and BDR.',
    },
    {
      match: { kind: 'ospf', rule: 'ospf-lsu-network', device: 'R4' },
      exceptVariants: ['priority'],
      title: 'A Network-LSA from the DR',
      body: 'As DR, R3 originates a **Network-LSA** for 10.0.0.0/24 listing every router attached to it. In the SPF graph the segment becomes one node that R1, R2 and R3 connect to, instead of a full mesh of links between them.',
    },
    {
      match: { kind: 'route-lookup', device: 'R1', pdu: 'icmp-echo-request' },
      exceptVariants: ['link-fail', 'cost', 'hello-mismatch'],
      title: 'Two equal paths',
      body: 'R1 has two OSPF routes to 192.168.40.0/24 with the same cost (3): via R2 and via R3. Both are installed — equal-cost multipath — and traffic is shared between them (this model always uses the first).',
    },
    {
      match: { kind: 'complete', device: 'PC-A', nth: 1 },
      title: 'Nobody typed a route',
      body: 'Every router learned every network from the others. Add a network anywhere and it appears everywhere; lose a link and the routers work around it on their own. Try the _link failure_ what-if.',
    },
    {
      variants: ['link-fail'],
      match: { kind: 'link-down', device: 'R2' },
      title: 'R2–R4 fails',
      body: 'The link goes down. R2 and R4 see it immediately (the interface goes down/down), drop each other as neighbours — no need to wait for the 40-second dead interval — and flood new Router-LSAs without that link.',
    },
    {
      variants: ['link-fail'],
      match: { kind: 'ospf', rule: 'ospf-spf', device: 'R1', nth: 3 },
      title: 'R1 reroutes in milliseconds',
      body: 'The new LSAs reach R1, SPF runs again, and the path via R2 disappears: only the path via R3 is left. Convergence took well under a second — compare the static routes of Module 09, which would still point at the dead link.',
    },
    {
      variants: ['link-fail'],
      match: { kind: 'complete', device: 'PC-A', nth: 2 },
      title: 'Still working',
      body: 'The second ping goes PC-A → R1 → R3 → R4 → SRV1.',
    },
    {
      variants: ['hello-mismatch'],
      match: { kind: 'ospf', rule: 'ospf-hello-mismatch', nth: 1 },
      title: 'Mismatched timers',
      body: 'R4 Gi0/0 is configured with `ip ospf hello-interval 5` (dead interval 20 s). R2 still uses 10/40. Hello and dead intervals must match, so each side discards the other’s Hellos and they never become neighbours. One of the most common reasons an OSPF adjacency doesn’t come up — along with mismatched areas, subnet masks, MTU or authentication.',
    },
    {
      variants: ['priority'],
      match: { kind: 'ospf', rule: 'ospf-dr-election', device: 'R1' },
      title: 'Priority decides',
      body: 'R1 Gi0/1 has `ip ospf priority 255`, so R1 wins the election despite having the lowest router ID. Priority is how you choose the DR; 0 means “never”. The election isn’t pre-emptive: raising a priority later changes nothing until the DR goes away (or `clear ip ospf process`).',
    },
    {
      variants: ['cost'],
      match: { kind: 'route-lookup', device: 'R1', pdu: 'icmp-echo-request' },
      title: 'Cost steers traffic',
      body: 'R3 Gi0/1 has `ip ospf cost 10`, so the path via R3 now costs 12 against 3 via R2. Only the cheaper path is installed. OSPF cost is derived from bandwidth (reference bandwidth ÷ interface bandwidth) unless you set it.',
    },
  ],
  checkpoints: [
    {
      id: 'dr',
      match: { kind: 'ospf', rule: 'ospf-dr-election', nth: 1 },
      prompt:
        'The wait timer on the shared 10.0.0.0/24 segment has expired. R1, R2 and R3 all have priority 1. Which becomes the DR?',
      options: [
        { id: 'R1', label: 'R1 (router ID 10.255.0.1)' },
        { id: 'R2', label: 'R2 (router ID 10.255.0.2)' },
        { id: 'R3', label: 'R3 (router ID 10.255.0.3)' },
        { id: 'first', label: 'Whichever started OSPF first' },
      ],
      exceptVariants: ['priority'],
      answer: (s) => ROUTER_OF[String(s.decision?.data?.dr)] ?? 'first',
      explanation:
        'Highest priority wins; with equal priorities, the highest router ID. R3 becomes DR and R2 BDR. (“First to start” only matters in the sense that the election isn’t pre-emptive: a DR already elected keeps the job.)',
    },
    {
      id: 'paths',
      match: { kind: 'route-lookup', device: 'R1', pdu: 'icmp-echo-request' },
      exceptVariants: ['link-fail'],
      prompt: 'How many OSPF routes does R1 have to 192.168.40.0/24 (SRV1’s network)?',
      options: [
        { id: '1', label: 'One — the shortest' },
        { id: '2', label: 'Two — via R2 and via R3, equal cost' },
        { id: '3', label: 'Three — one per neighbour' },
      ],
      answer: pathsTo,
      explanation:
        'R1 → R2 → R4 and R1 → R3 → R4 both cost 1 + 1 + 1 = 3, so OSPF installs both (equal-cost multipath). Change one link’s cost and only the cheaper path remains.',
    },
    {
      id: 'reconverge',
      variants: ['link-fail'],
      match: { kind: 'ospf', rule: 'ospf-spf', device: 'R1', nth: 3 },
      prompt: 'The R2–R4 link has just failed. How long until R1 has a working route to SRV1 again?',
      options: [
        { id: 'ms', label: 'Milliseconds — the link-down is seen at once and flooded' },
        { id: '40s', label: '40 seconds — the dead interval' },
        { id: '30s', label: '30 seconds — like spanning tree' },
        { id: 'never', label: 'Never — someone must fix the route' },
      ],
      answer: (s) => (s.time - 50_000 < 1000 ? 'ms' : '40s'),
      explanation:
        'A directly connected failure takes the interface down at once, so R2 and R4 flood new LSAs immediately and every router reruns SPF. The dead interval only matters when a neighbour goes silent while the link stays up.',
    },
  ],
  variants: [
    {
      id: 'link-fail',
      label: 'R2–R4 link fails at 50 s',
      description: 'After the first ping, the R2–R4 link fails; PC-A pings again a second later.',
      actions: [
        ping(45_000),
        { at: 50_000, device: 'R2', action: { type: 'link-down', link: 'L5' } },
        ping(51_000),
      ],
    },
    {
      id: 'hello-mismatch',
      label: 'Hello timer mismatch on R4',
      description: 'R4 Gi0/0: ip ospf hello-interval 5 (dead interval 20 s).',
      patchTopology: (t) => patchIf(t, 'R4', 'Gi0/0', { helloInterval: 5, deadInterval: 20 }),
    },
    {
      id: 'priority',
      label: 'R1 priority 255',
      description: 'R1 Gi0/1: ip ospf priority 255.',
      patchTopology: (t) => patchIf(t, 'R1', 'Gi0/1', { priority: 255 }),
    },
    {
      id: 'cost',
      label: 'Higher cost on R3–R4',
      description: 'R3 Gi0/1: ip ospf cost 10.',
      patchTopology: (t) => patchIf(t, 'R3', 'Gi0/1', { cost: 10 }),
    },
  ],
});
