import { defineScenario, type Topology, type Trace } from '@/engine';
import { branchHq } from './topologies/branch-hq';

const URL = 'http://expenses.corp.example/';
const UPLOAD = { to: '10.0.60.80', port: 8080, bytes: 16 * 1460 };

/** Boot (DHCP), then open the expenses app once DHCP has finished one way or the other. */
const ACTIONS = [
  { at: 0, device: 'PC-A', action: { type: 'dhcp-start' as const } },
  { at: 30_000, device: 'PC-A', action: { type: 'http-get' as const, url: URL } },
];
const WITH_UPLOAD = [
  ...ACTIONS,
  { at: 31_000, device: 'PC-A', action: { type: 'tcp-transfer' as const, ...UPLOAD } },
];

type Dev = Topology['devices'][number];
type Ifc = Dev['interfaces'][number];
const patchDevice = (t: Topology, id: string, patch: (d: Dev) => Dev): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === id ? patch(d) : d)),
});
const patchIface = (t: Topology, id: string, iface: string, patch: (i: Ifc) => Ifc): Topology =>
  patchDevice(t, id, (d) => ({
    ...d,
    interfaces: d.interfaces.map((i) => (i.id === iface ? patch(i) : i)),
  }));

/** Each ticket injects exactly one fault into the working network. Ids don't give the cause away. */
const FAULTS: Record<string, (t: Topology) => Topology> = {
  // The replacement floor switch's uplink was set up with the users' VLAN as its native VLAN.
  'ticket-7': (t) => patchIface(t, 'SW1', 'Gi1/0/24', (i) => ({ ...i, nativeVlan: 10 })),
  // The replacement branch router was configured without ip helper-address.
  'ticket-8': (t) => patchIface(t, 'R1', 'Gi0/0', ({ helperAddress: _h, ...i }) => (void _h, i)),
  // R1 was restored from an old backup: no route to HQ's new application subnet.
  'ticket-9': (t) =>
    patchDevice(t, 'R1', (d) => ({ ...d, routes: d.routes?.filter((r) => r.to !== '10.0.60.0/24') })),
  // PC-A's NIC was forced to 100 Mb/s full duplex; the switch port, still on auto, falls back to half.
  'ticket-10': (t) => {
    const forced = patchIface(t, 'PC-A', 'eth0', (i) => ({ ...i, speedMbps: 100, duplex: 'full' }));
    const fallback = patchIface(forced, 'SW1', 'Gi1/0/1', (i) => ({ ...i, speedMbps: 100, duplex: 'half' }));
    return {
      ...fallback,
      links: fallback.links.map((l) => (l.id === 'L1' ? { ...l, dropTcpData: [6, 13] } : l)),
    };
  },
};
const TICKETS = Object.keys(FAULTS);

/** The cause, read from the trace itself — never from the ticket id. */
export function diagnose(trace: Trace): string {
  const rule = (r: string) => trace.steps.some((s) => s.decision?.rule === r);
  if (trace.steps.some((s) => s.kind === 'link-loss')) return 'duplex';
  if (rule('dhcp-apipa')) {
    if (rule('broadcast-not-forwarded')) return 'relay';
    if (!trace.steps.some((s) => s.device === 'R1')) return 'vlan';
    return 'dhcp-server';
  }
  if (trace.steps.some((s) => s.kind === 'no-route' && s.device === 'R1')) return 'route';
  if (trace.steps.some((s) => s.kind === 'no-route' && s.device === 'R2')) return 'return';
  return 'none';
}

const DIAGNOSIS = {
  prompt:
    'Diagnosis time. From the evidence so far — the trace, the packet list and the device tables (try the Terminal view) — what is the cause?',
  options: [
    { id: 'vlan', label: 'Native VLAN mismatch on the trunk between SW1 and SW2' },
    { id: 'relay', label: 'R1 isn’t relaying DHCP (no ip helper-address)' },
    { id: 'dhcp-server', label: 'The DHCP server at HQ is down or out of addresses' },
    { id: 'route', label: 'R1 has no route to the expenses app’s subnet' },
    { id: 'return', label: 'R2 at HQ has no route back to the branch' },
    { id: 'duplex', label: 'Duplex mismatch between PC-A and its switch port' },
    { id: 'cable', label: 'A damaged cable between PC-A and SW1' },
    { id: 'none', label: 'Nothing — it works' },
  ],
  explanation:
    'APIPA means DHCP failed, not why: follow the Discover. If it never reaches R1, look at Layer 2 (here, the trunk’s native VLAN). If R1 receives it and drops it as a broadcast, the relay is missing. If the server’s answer is lost on the way back, it’s routing. A “network unreachable” from R1 itself is a routing-table gap on R1. Segments lost on one link, with late collisions counted at one end and CRC errors at the other, is a duplex mismatch; a damaged cable shows CRC errors at both ends and no late collisions.',
  answer: (_step: unknown, trace: Trace) => diagnose(trace),
};

const diagnosisAt = (
  id: string,
  match: Parameters<typeof defineScenario>[0]['checkpoints'][number]['match'],
) => ({ id: `diagnose-${id}`, variants: [id], match, ...DIAGNOSIS });

/** Module 22 flagship, part 2: four more tickets — a trunk, DHCP relay, a static route and duplex. */
export const troubleshootingTickets2 = defineScenario({
  id: 'troubleshooting-tickets-2',
  title: 'More help-desk tickets: VLANs, DHCP, routing and duplex',
  summary:
    'A branch office that depends on head office. PC-A boots and gets its address by DHCP from HQ, through an 802.1Q trunk and a relay on the branch router; then it opens the expenses app over the WAN. Watch the healthy baseline, then work tickets 7–10. Each injects one fault, and the evidence is in the trace, the packet list and the device tables — including their Terminal view.',
  defaultLabel: 'Baseline: everything working',
  topology: branchHq,
  actions: ACTIONS,
  untilMs: 60_000,
  maxSteps: 1500,
  assumptions: [
    'Branch users are in VLAN 10 (192.168.10.0/24). Floor 2’s switch SW1 reaches the comms-room switch SW2 over an 802.1Q trunk (native VLAN 99, an unused VLAN). R1 (192.168.10.1) relays DHCP to DC1 at HQ (ip helper-address 10.0.50.10) and has static routes to HQ’s server subnets 10.0.50.0/24 and 10.0.60.0/24; R2 at HQ has a static route back to 192.168.10.0/24.',
    'DC1 is the DHCP and DNS server. APP1 (10.0.60.80) runs the expenses app (HTTP on port 80) and its upload service (TCP 8080).',
    'PC-A behaves like Windows 11: three DHCP attempts, then an APIPA address. Steps play one at a time, so the 28 seconds DHCP takes to give up cost nothing to watch; PC-A opens the app at 30 seconds.',
    'The upload is modelled as a plain TCP transfer of 16 segments. In the duplex ticket, which segments are lost is scripted, not computed from collision timing; the error counters are kept as the ports would count them.',
    'CDP isn’t modelled, so the native VLAN mismatch messages a real Cisco switch would log don’t appear. MAC addresses are fictional.',
  ],
  narration: [
    // ── Baseline ──
    {
      variants: ['default', 'baseline-upload'],
      match: { kind: 'dhcp', device: 'PC-A', rule: 'dhcp-discover' },
      title: 'The baseline: learn what normal looks like',
      body: 'PC-A boots with no address. To work, four things must happen in order: **DHCP** gets it an address from DC1 at head office; **DNS** finds expenses.corp.example; **TCP** connects to APP1 across the WAN; **HTTP** fetches the page.\n\nThe Discover is a broadcast. Follow it: SW1, up the trunk to SW2, to R1, and — because R1 is a relay — on to HQ.',
    },
    {
      variants: ['default', 'baseline-upload'],
      match: { kind: 'mac-learn', device: 'SW2', nth: 1 },
      title: 'Across the trunk, in VLAN 10',
      body: 'SW1 sent the broadcast up its trunk **tagged with VLAN 10**, and SW2 learned PC-A’s MAC address on its trunk port **in VLAN 10**. Remember this line: two tickets turn on which VLAN a frame lands in.',
    },
    {
      variants: ['default', 'baseline-upload'],
      match: { kind: 'dhcp', device: 'R1', rule: 'dhcp-relay', nth: 1 },
      title: 'The relay',
      body: 'Routers never forward broadcasts, but R1’s Gi0/0 has `ip helper-address 10.0.50.10`: R1 turns the Discover into a unicast to DC1 and writes 192.168.10.1 into giaddr, so DC1 knows which scope to use. The packet crosses the WAN on R1’s static route to 10.0.50.0/24.',
    },
    {
      variants: ['default', 'baseline-upload'],
      match: { kind: 'dhcp', device: 'PC-A', rule: 'dhcp-bound' },
      title: 'Link 1 done: an address',
      body: 'PC-A has 192.168.10.100/24, gateway 192.168.10.1 and DNS server 10.0.50.10. Check PC-A’s device table (or `ipconfig /all` in the Terminal view): this is what a healthy lease looks like.',
    },
    {
      variants: ['default', 'baseline-upload'],
      match: { kind: 'complete', device: 'PC-A', nth: 1 },
      title: 'Links 2–4 done: 200 OK',
      body: 'DNS answered, the TCP connection to 10.0.60.80 opened, and the page loaded. Every hop used a route someone configured: R1’s static route to 10.0.60.0/24 on the way out, R2’s route to 192.168.10.0/24 on the way back.\n\nNow pick **Ticket 7** from the what-if menu. For each ticket, read the complaint, step through, and decide the cause before the simulation names it.',
    },
    {
      variants: ['baseline-upload'],
      match: { kind: 'tcp', device: 'PC-A', rule: 'tcp-closed' },
      title: 'A healthy upload',
      body: 'Sixteen segments, the congestion window growing with every round of ACKs, no losses and **no retransmissions**: the whole upload takes a few milliseconds. Keep this picture for Ticket 10.',
    },
    // ── Every ticket ──
    {
      variants: TICKETS,
      match: { kind: 'dhcp', device: 'PC-A', rule: 'dhcp-discover' },
      title: 'New ticket',
      body: 'Read the complaint (in the what-if description), then work it like an engineer: start at the user, follow the evidence, and compare every step with the baseline. Open the device tables as you go, and switch them to **Terminal** to read the same state as `show` and `ipconfig` output.\n\nYou will be asked for your diagnosis just before the step that settles it.',
    },
    // ── Ticket 7: native VLAN mismatch ──
    {
      variants: ['ticket-7'],
      match: { kind: 'mac-learn', device: 'SW2', nth: 1 },
      title: 'Compare with the baseline',
      body: 'In the baseline, SW2 learned PC-A’s MAC address on Gi1/0/24 **in VLAN 10**. Read which VLAN it lands in now, and where SW2 floods the broadcast.',
    },
    {
      variants: ['ticket-7'],
      match: { kind: 'dhcp', device: 'PC-A', rule: 'dhcp-apipa' },
      title: 'Cause: native VLAN mismatch on the trunk',
      body: '**Evidence.** The Discover left SW1 but arrived at SW2 in **VLAN 99**, where nothing is connected, so it never reached R1. Three attempts, then PC-A gave itself a 169.254.x.x address. `show interfaces trunk` on the two switches disagrees: **native VLAN 10 on SW1, 99 on SW2**.\n\n**Why.** SW1 sends its native VLAN **untagged**. To SW1, VLAN 10 is native, so the users’ frames cross the trunk with no tag, and SW2 puts every untagged frame into **its** native VLAN, 99. Two VLANs have been silently joined, and the users’ VLAN is cut off from its gateway.\n\n**Confirm.** On a real switch, CDP logs `%CDP-4-NATIVE_VLAN_MISMATCH` on both ends. `show interfaces trunk` on both; `show mac address-table` on SW2 shows PC-A in VLAN 99.\n\n**Fix.** `switchport trunk native vlan 99` on SW1’s Gi1/0/24. Then fix the template the replacement switch was built from.',
    },
    // ── Ticket 8: no DHCP relay ──
    {
      variants: ['ticket-8'],
      match: { kind: 'no-route', device: 'R1', nth: 1 },
      title: 'The Discover reaches R1',
      body: 'This time the broadcast crossed the trunk in VLAN 10 and reached R1, just as in the baseline. Read what R1 does with it.',
    },
    {
      variants: ['ticket-8'],
      match: { kind: 'dhcp', device: 'PC-A', rule: 'dhcp-apipa' },
      title: 'Cause: R1 isn’t relaying DHCP',
      body: '**Evidence.** Each Discover reached R1 on Gi0/0 and stopped there: **broadcast not forwarded**. No unicast to 10.0.50.10, so DC1 never heard a thing. After three attempts PC-A took an APIPA address.\n\n**Why only some users.** Laptops that already had a lease keep working until it expires, so the fault surfaces gradually — first for whoever restarts. That pattern points at DHCP, not at a link.\n\n**Confirm.** `show running-config interface Gi0/0` (or `show ip interface Gi0/0`, “Helper address is not set”); on DC1, no Discover arrives from 192.168.10.1.\n\n**Fix.** `ip helper-address 10.0.50.10` on Gi0/0. Add it to the router’s configuration standard, so the next replacement gets it.',
    },
    // ── Ticket 9: missing static route ──
    {
      variants: ['ticket-9'],
      match: { kind: 'app-data', device: 'PC-A', rule: 'dns-answer' },
      title: 'DHCP and DNS worked',
      body: 'PC-A got its lease from HQ and DNS answered from 10.0.50.10. So the VLANs, the trunk, the relay, the WAN link and the route to HQ’s 10.0.50.0/24 all work. Now PC-A opens a TCP connection to 10.0.60.80…',
    },
    {
      variants: ['ticket-9'],
      match: { kind: 'complete', device: 'PC-A', nth: 1 },
      title: 'Cause: R1 has no route to 10.0.60.0/24',
      body: '**Evidence.** PC-A’s SYN reached its gateway, R1. R1 has a route to 10.0.50.0/24 but **none to 10.0.60.0/24** and no default route, so it dropped the packet and sent PC-A an ICMP **Destination net unreachable** — from 192.168.10.1, the router. PC-A gave up straight away.\n\n**Why only the app.** Everything else the branch uses lives in 10.0.50.0/24. Only destinations in the missing prefix fail.\n\n**Confirm.** `show ip route 10.0.60.80` → “% Network not in table”; `tracert 10.0.60.80` from PC-A stops at 192.168.10.1 with “Destination net unreachable”.\n\n**Fix.** `ip route 10.0.60.0 255.255.255.0 10.0.0.2` — and find out why the restored configuration was out of date (config backups need to be current, Module 20).',
    },
    // ── Ticket 10: duplex mismatch ──
    {
      variants: ['ticket-10'],
      match: { kind: 'link-loss', nth: 1 },
      title: 'A segment is lost',
      body: 'In the baseline upload, nothing was lost. Note **which link** this was on, and look at the device tables for the two ends of it. Do both ends report errors? The same kind?',
    },
    {
      variants: ['ticket-10'],
      match: { kind: 'tcp', device: 'PC-A', rule: 'tcp-rto' },
      title: 'Cause: duplex mismatch',
      body: '**Evidence.** Segments were lost on **L1**, PC-A’s cable, and nowhere else. TCP recovered the first with a fast retransmit, but the second cost a **one-second retransmission timeout** on an upload that should take milliseconds. Small requests (a web page) rarely collide, so browsing feels normal; a sustained upload in both directions collides constantly. SW1’s Gi1/0/1 shows **a-half, a-100** and **late collisions**; PC-A shows **CRC errors**.\n\n**Why.** PC-A’s NIC was forced to 100 Mb/s full duplex, which turns auto-negotiation off. SW1’s port, still on auto, can sense the speed but not the duplex, so it falls back to **half**. The half-duplex end stops when it hears the other end transmitting (a late collision); the full-duplex end never listens, and receives the damaged frames (CRC errors).\n\n**Not a cable.** A damaged cable gives CRC errors at **both** ends and no late collisions.\n\n**Fix.** Set both ends to auto (or force both ends identically), then clear the counters and watch them stay at zero.',
    },
  ],
  checkpoints: [
    {
      id: 'relay',
      variants: ['default'],
      match: { kind: 'dhcp', device: 'R1', rule: 'dhcp-relay', nth: 1 },
      prompt:
        'R1 receives PC-A’s DHCP Discover: a broadcast to 255.255.255.255. DC1, the DHCP server, is at HQ. What does R1 do with it?',
      options: [
        { id: 'flood', label: 'Floods it out of every other interface, as a switch would' },
        { id: 'drop', label: 'Drops it: routers never forward broadcasts' },
        { id: 'relay', label: 'Sends it to 10.0.50.10 as a unicast, adding its own address as giaddr' },
      ],
      answer: (step) => (step.decision?.rule === 'dhcp-relay' ? 'relay' : 'drop'),
      explanation:
        'A router never forwards a broadcast — unless the interface is configured as a DHCP relay agent (ip helper-address). Then it re-sends the DHCP message as a unicast to the server, with giaddr set to the receiving interface’s address so the server can pick the right scope.',
    },
    diagnosisAt('ticket-7', { kind: 'dhcp', device: 'PC-A', rule: 'dhcp-apipa' }),
    diagnosisAt('ticket-8', { kind: 'dhcp', device: 'PC-A', rule: 'dhcp-apipa' }),
    diagnosisAt('ticket-9', { kind: 'complete', device: 'PC-A', nth: 1 }),
    diagnosisAt('ticket-10', { kind: 'tcp', device: 'PC-A', rule: 'tcp-rto' }),
  ],
  variants: [
    {
      id: 'baseline-upload',
      label: 'Baseline with an upload: everything working',
      description:
        'The same baseline, then PC-A uploads a scanned receipt (16 segments) to the expenses app. Run this before Ticket 10.',
      actions: WITH_UPLOAD,
    },
    {
      id: 'ticket-7',
      label: 'Ticket 7: “Nobody on floor 2 can get on the network”',
      description:
        'Floor 2’s switch (SW1) failed last night and was replaced with a spare, configured from a template. Laptops show “No internet” and a 169.254 address. Other floors are fine.',
      patchTopology: FAULTS['ticket-7'],
    },
    {
      id: 'ticket-8',
      label: 'Ticket 8: “My laptop won’t connect since I restarted it”',
      description:
        'The branch router (R1) was swapped for a new model on Monday. A few users who restarted today have a 169.254 address; colleagues who didn’t restart are working normally.',
      patchTopology: FAULTS['ticket-8'],
    },
    {
      id: 'ticket-9',
      label: 'Ticket 9: “The expenses app won’t open from the branch”',
      description:
        'Email, file shares and HQ’s intranet all work from the branch. Head office can use the expenses app. R1 was restored from a backup after a fault last week.',
      patchTopology: FAULTS['ticket-9'],
    },
    {
      id: 'ticket-10',
      label: 'Ticket 10: “Uploading receipts takes forever”',
      description:
        'Since PC-A’s desk move, uploads to the expenses app crawl, though pages load fine. During the move, a technician changed some of PC-A’s network card settings “for stability”.',
      patchTopology: FAULTS['ticket-10'],
      actions: WITH_UPLOAD,
    },
  ],
});
