import { defineScenario, type Topology, type TraceStep } from '@/engine';
import { vlanCampus } from './topologies/vlan-campus';

const tagOf = (step: TraceStep) => step.transmissions?.[0]?.frame.dot1q?.vid ?? null;

const patchPort = (
  t: Topology,
  device: string,
  port: string,
  patch: Partial<Topology['devices'][number]['interfaces'][number]>,
): Topology => ({
  ...t,
  devices: t.devices.map((d) =>
    d.id === device
      ? { ...d, interfaces: d.interfaces.map((i) => (i.id === port ? { ...i, ...patch } : i)) }
      : d,
  ),
});

const withAttacker = (t: Topology): Topology => ({
  ...t,
  devices: [
    ...t.devices,
    {
      id: 'EVIL',
      kind: 'host',
      label: 'EVIL',
      model: 'Attacker in VLAN 1 (the trunk’s native VLAN)',
      position: { x: 60, y: 220 },
      gateway: '192.168.1.1',
      interfaces: [{ id: 'eth0', mac: '02:00:5e:66:66:66', ip: '192.168.1.66/24' }],
    },
  ],
  links: [
    ...t.links,
    { id: 'L7', a: { device: 'EVIL', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/3' } },
  ],
});

const PINGS = [
  { at: 0, device: 'PC-A', action: { type: 'ping' as const, to: '192.168.10.12' } },
  { at: 5000, device: 'PC-A', action: { type: 'ping' as const, to: '192.168.20.12' } },
];

export const trunkTagging = defineScenario({
  id: 'trunk-tagging',
  title: 'VLANs, trunks and 802.1Q tagging',
  summary:
    'Staff (VLAN 10) and guests (VLAN 20) share two switches. PC-A pings a colleague on the other switch — watch the 802.1Q tag appear on the trunk and disappear again — then pings a guest device, which only works through the router.',
  defaultLabel: 'Default: both VLANs on the trunk',
  topology: vlanCampus,
  actions: PINGS,
  assumptions: [
    'VLAN 10 is Staff (192.168.10.0/24), VLAN 20 is Guest (192.168.20.0/24). Access ports: PC-A and PC-C in VLAN 10, PC-B and PC-D in VLAN 20.',
    'SW1–SW2 is an 802.1Q trunk allowing VLANs 1, 10 and 20 (native VLAN 1). SW1–R1 is a trunk allowing VLANs 10 and 20. Trunks are configured statically (no DTP).',
    'R1 routes between the VLANs with subinterfaces Gi0/0.10 and Gi0/0.20 (encapsulation dot1q 10 / 20) on one physical port: “router-on-a-stick”.',
    'All caches start empty. No spanning tree (there are no loops), no MAC aging.',
  ],
  narration: [
    {
      match: { kind: 'flood', device: 'SW1', nth: 1 },
      title: 'A broadcast stays inside its VLAN',
      body: 'PC-A’s ARP broadcast arrives on an access port in **VLAN 10**, so SW1 floods it only to ports that carry VLAN 10: the trunks. **PC-B, in VLAN 20, never sees it** — even though it’s on the same switch. That is the whole point of a VLAN: a separate broadcast domain on shared hardware.',
    },
    {
      match: { kind: 'flood', device: 'SW2', nth: 1 },
      title: 'The tag tells SW2 which VLAN',
      body: 'On the trunk the frame carried an **802.1Q tag** — VLAN ID 10 — inserted after the source MAC. SW2 reads the tag, removes it, and floods the frame to its own VLAN 10 port only. PC-C gets an ordinary untagged frame; hosts on access ports never see tags.',
    },
    {
      match: { kind: 'forward', device: 'SW2', rule: 'known-unicast', nth: 1 },
      title: 'Learning per VLAN',
      body: 'Switches keep one MAC table per VLAN. SW2 learned PC-A’s MAC in VLAN 10 on its trunk port, so the reply goes straight back out of the trunk — tagged for VLAN 10 again.',
    },
    {
      match: { kind: 'complete', device: 'PC-A', nth: 1 },
      title: 'Same VLAN, different switches: no router needed',
      body: 'PC-A and PC-C are in the same VLAN and the same IP subnet, so this was ordinary switching across the trunk. Open any frame on the SW1–SW2 link in the inspector to see the 4-byte tag, and compare its length with the same frame on an access link.',
    },
    {
      match: { kind: 'route-decision', device: 'PC-A', nth: 2 },
      title: 'Different VLAN, different subnet: to the gateway',
      body: 'PC-D is in VLAN 20 and subnet 192.168.20.0/24. **Different VLANs mean different subnets**, and getting between subnets is a router’s job — so PC-A sends to its gateway, 192.168.10.1.',
    },
    {
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      title: 'Router-on-a-stick',
      body: 'R1 has **one** physical link to SW1 — a trunk — split into **subinterfaces**: Gi0/0.10 (192.168.10.1, VLAN 10) and Gi0/0.20 (192.168.20.1, VLAN 20). The packet arrived tagged 10, so it came in on Gi0/0.10. The route to 192.168.20.0/24 points out of Gi0/0.20…',
    },
    {
      match: { kind: 'transmit', device: 'R1', pdu: 'icmp-echo-request' },
      title: '…and back down the same cable, tagged 20',
      body: 'The routed packet leaves on the **same physical link** it arrived on, now tagged **VLAN 20**. This hairpin is why router-on-a-stick suits small sites: simple, but all inter-VLAN traffic shares one link. Larger networks route on a **Layer 3 switch** with SVIs instead.',
    },
    {
      match: { kind: 'complete', device: 'PC-A', nth: 2 },
      title: 'Inter-VLAN routing works',
      body: 'TTL 127: one router hop, even though everything happened on two switches and one cable. Because traffic between VLANs **must** pass a router, that router (or a firewall in its place) is where you control it — which is what makes VLANs a security tool, not just a tidiness tool.',
    },
    // ── What-ifs ──
    {
      variants: ['not-allowed'],
      match: { kind: 'filter', device: 'SW2', rule: 'vlan-not-allowed' },
      title: 'VLAN 20 isn’t allowed on the trunk',
      body: 'Someone removed VLAN 20 from SW2’s side of the trunk (`switchport trunk allowed vlan 1,10`). Frames tagged 20 are discarded on arrival, so R1’s ARP for PC-D never reaches it. A classic “it works on floor 1 but not floor 2” fault: check `show interfaces trunk` on both ends.',
    },
    {
      variants: ['native-mismatch'],
      match: { kind: 'mac-learn', device: 'SW2', nth: 1 },
      title: 'Native VLAN mismatch',
      body: 'SW1’s trunk uses VLAN 10 as its native (untagged) VLAN; SW2’s uses VLAN 20. So SW1 sends VLAN 10 frames **untagged**, and SW2 puts every untagged frame into **VLAN 20**. PC-A’s ARP has just leaked into the guest VLAN.',
    },
    {
      variants: ['native-mismatch'],
      match: { kind: 'arp-failed', device: 'PC-A' },
      title: 'Broken — and a security hole',
      body: 'PC-C (VLAN 10) never got the ARP request, so the ping fails — while guests in VLAN 20 received staff traffic. Cisco switches warn about this with CDP (`%CDP-4-NATIVE_VLAN_MISMATCH`). Fix: make the native VLAN match on both ends, and use an unused VLAN as native.',
    },
    {
      variants: ['vlan-hopping'],
      match: { kind: 'app', device: 'EVIL' },
      title: 'VLAN hopping by double tagging',
      body: 'EVIL sits on an access port in **VLAN 1** — which is also the trunk’s **native VLAN**. It sends a hand-crafted frame with **two** 802.1Q tags: an outer one for VLAN 1 and an inner one for VLAN 20, the guest VLAN it isn’t allowed into.',
    },
    {
      variants: ['vlan-hopping'],
      match: { kind: 'flood', device: 'SW1', nth: 1 },
      title: 'SW1 removes only the outer tag',
      body: 'SW1 accepts the frame as VLAN 1 and strips the outer tag. VLAN 1 is the trunk’s native VLAN, so it sends the frame to SW2 **without adding a tag** — which leaves the hidden inner tag (VLAN 20) as the only tag on the wire.',
    },
    {
      variants: ['vlan-hopping'],
      match: { kind: 'icmp-reply', device: 'PC-D' },
      title: 'The frame lands in VLAN 20',
      body: 'SW2 reads the remaining tag — VLAN 20 — and delivers the frame to PC-D. EVIL has injected traffic into a VLAN it isn’t a member of. It only works one way (PC-D’s reply can’t get back), but one way is enough to attack a vulnerable service.\n\n**Defences:** never put users in the native VLAN; set the native VLAN to an unused VLAN (`switchport trunk native vlan 999`) or tag it (`vlan dot1q tag native`); disable unused ports and DTP.',
    },
  ],
  checkpoints: [
    {
      id: 'pc-b-sees',
      match: { kind: 'flood', device: 'SW1', nth: 1 },
      exceptVariants: ['vlan-hopping'],
      prompt: 'PC-A’s ARP broadcast (VLAN 10) arrives at SW1. Which ports does SW1 send it out of?',
      options: [
        { id: 'all', label: 'Every other port, including PC-B’s' },
        { id: 'vlan', label: 'Only ports that carry VLAN 10: the two trunks' },
        { id: 'router', label: 'Only towards the router' },
        { id: 'none', label: 'None — broadcasts aren’t forwarded' },
      ],
      answer: (step) => {
        const ports = (step.decision?.data as { ports?: string[] } | undefined)?.ports ?? [];
        return ports.includes('Gi1/0/2')
          ? 'all'
          : ports.length === 2
            ? 'vlan'
            : ports.length
              ? 'router'
              : 'none';
      },
      explanation:
        'A switch floods a broadcast only within the frame’s VLAN. PC-B is in VLAN 20 — a different broadcast domain.',
    },
    {
      id: 'trunk-tag',
      match: { kind: 'forward', device: 'SW1', pdu: 'icmp-echo-request', nth: 1 },
      exceptVariants: ['vlan-hopping', 'native-mismatch', 'not-allowed'],
      prompt: 'SW1 forwards PC-A’s ping over the trunk to SW2. What does the frame carry on the trunk?',
      options: [
        { id: 'tag10', label: 'An 802.1Q tag with VLAN ID 10' },
        { id: 'none', label: 'No tag — it is just an Ethernet frame' },
        { id: 'tag1', label: 'A tag for VLAN 1, the default VLAN' },
        { id: 'ip', label: 'A new IP header with the VLAN number' },
      ],
      answer: (step) => (tagOf(step) === 10 ? 'tag10' : tagOf(step) === 1 ? 'tag1' : 'none'),
      explanation:
        'Trunks tag frames (except those in the native VLAN) so the far switch knows which VLAN each belongs to. The tag is a Layer 2 field — no IP header changes.',
    },
    {
      id: 'needs-router',
      match: { kind: 'route-decision', device: 'PC-A', nth: 2 },
      exceptVariants: ['vlan-hopping', 'native-mismatch'],
      prompt: 'Now PC-A pings PC-D, in VLAN 20. Can the switches deliver it without the router?',
      options: [
        { id: 'yes', label: 'Yes — the trunk carries VLAN 20 too' },
        { id: 'no', label: 'No — different VLANs are different subnets, so it must be routed' },
      ],
      answer: (step) => (step.decision?.rule === 'via-gateway' ? 'no' : 'yes'),
      explanation:
        'VLANs separate broadcast domains. Getting between them needs a Layer 3 device: here R1, with one subinterface per VLAN.',
    },
  ],
  variants: [
    {
      id: 'not-allowed',
      label: 'VLAN 20 missing from the trunk',
      description: 'SW2’s trunk only allows VLANs 1 and 10.',
      patchTopology: (t) => patchPort(t, 'SW2', 'Gi1/0/23', { allowedVlans: [1, 10] }),
      actions: [PINGS[1]!],
    },
    {
      id: 'native-mismatch',
      label: 'Native VLAN mismatch',
      description: 'SW1’s trunk has native VLAN 10; SW2’s has native VLAN 20.',
      patchTopology: (t) =>
        patchPort(patchPort(t, 'SW1', 'Gi1/0/23', { nativeVlan: 10 }), 'SW2', 'Gi1/0/23', { nativeVlan: 20 }),
      actions: [PINGS[0]!],
    },
    {
      id: 'vlan-hopping',
      label: 'VLAN hopping (double tagging)',
      description: 'An attacker in the native VLAN sends a double-tagged frame towards VLAN 20.',
      patchTopology: withAttacker,
      actions: [
        {
          at: 0,
          device: 'EVIL',
          action: { type: 'send-double-tagged', to: '192.168.20.12', outerVlan: 1, innerVlan: 20 },
        },
      ],
      assumptions: [
        'EVIL is on SW1 Gi1/0/3, an access port in VLAN 1 — the trunk’s native VLAN, left at the default. Its reply path doesn’t exist: double tagging works in one direction only.',
      ],
    },
  ],
});
