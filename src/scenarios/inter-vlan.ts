import { defineScenario, type Ipv4Packet, type Topology, type TraceStep } from '@/engine';
import { vlanCampus } from './topologies/vlan-campus';

const patchDevice = (
  t: Topology,
  id: string,
  f: (d: Topology['devices'][number]) => Topology['devices'][number],
): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === id ? f(d) : d)),
});

/** Module 09 flagship: routing between VLANs with router-on-a-stick, and three ways to break it. */
export const interVlan = defineScenario({
  id: 'inter-vlan',
  title: 'Inter-VLAN routing',
  summary:
    'PC-A in VLAN 10 pings PC-D in VLAN 20. The packet goes up the trunk to R1, is routed between two subinterfaces on the same physical port, and comes back down the same trunk. Then break it three ways.',
  defaultLabel: 'Default: router-on-a-stick, correctly configured',
  topology: vlanCampus,
  actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '192.168.20.12', count: 1 } }],
  assumptions: [
    'R1 Gi0/0 is a trunk with subinterfaces Gi0/0.10 (192.168.10.1, encapsulation dot1q 10) and Gi0/0.20 (192.168.20.1, encapsulation dot1q 20).',
    'SW1 Gi1/0/24 (to R1) is a trunk allowing VLANs 10 and 20. Hosts use the subinterface addresses as their default gateways.',
    'All caches start empty.',
  ],
  narration: [
    {
      match: { kind: 'arp-request-sent', device: 'PC-A' },
      title: 'Different subnet: ARP for the gateway',
      body: 'PC-A has no idea VLANs exist. It sees that 192.168.20.12 is on another subnet and ARPs for its default gateway, 192.168.10.1 — R1’s Gi0/0.10 subinterface.',
    },
    {
      match: { kind: 'route-lookup', device: 'R1', pdu: 'icmp-echo-request' },
      exceptVariants: ['wrong-gateway'],
      title: 'Routed between subinterfaces',
      body: 'The frame arrived on Gi0/0 tagged VLAN 10, so it was handed to Gi0/0.10. R1 routes it like any other packet: 192.168.20.0/24 is directly connected on Gi0/0.20. Out it goes — on the **same physical port**, now tagged VLAN 20. TTL 128 → 127.',
    },
    {
      match: { kind: 'complete', device: 'PC-A' },
      variants: ['default'],
      title: 'Up and back down the same cable',
      body: 'Every packet between the VLANs crosses the SW1–R1 trunk twice — up tagged 10, down tagged 20 (and the reply the other way). That single link is the bottleneck of router-on-a-stick. A Layer 3 switch does the same job internally with an **SVI** per VLAN (`interface vlan 10`, `ip routing`), at full switching speed.',
    },
    {
      variants: ['wrong-gateway'],
      match: { kind: 'arp-failed', device: 'PC-A' },
      title: 'Wrong default gateway',
      body: 'PC-A’s gateway is set to 192.168.10.254, which nobody owns, so its ARP requests go unanswered and the ping fails before leaving the VLAN. The most common inter-VLAN fault: check `ipconfig` on the client first.',
    },
    {
      variants: ['wrong-encap'],
      match: { kind: 'filter', device: 'SW1', rule: 'vlan-not-allowed' },
      title: 'Tagged for the wrong VLAN',
      body: 'Gi0/0.20 has `encapsulation dot1q 21` — a typo. R1 tags its frames for VLAN 21, and SW1’s trunk doesn’t carry VLAN 21, so they are dropped. Even if it did, nothing in VLAN 21 is PC-D. Check `show running-config interface Gi0/0.20` against `show vlan brief`.',
    },
    {
      variants: ['trunk-pruned'],
      match: { kind: 'filter', device: 'SW1', rule: 'vlan-not-allowed' },
      title: 'VLAN missing from the router trunk',
      body: 'SW1 Gi1/0/24 only allows VLAN 10. R1’s VLAN 20 frames arrive tagged 20 and are dropped by the trunk. `show interfaces trunk` on SW1 shows it at once.',
    },
  ],
  checkpoints: [
    {
      id: 'arp-target',
      match: { kind: 'arp-request-sent', device: 'PC-A' },
      exceptVariants: ['wrong-gateway'],
      prompt: 'PC-A wants to reach 192.168.20.12 in another VLAN. Whose MAC address does it ARP for?',
      options: [
        { id: 'gateway', label: 'Its default gateway, 192.168.10.1' },
        { id: 'target', label: 'PC-D, 192.168.20.12' },
        { id: 'switch', label: 'SW1' },
        { id: 'vlan20', label: 'R1’s VLAN 20 subinterface, 192.168.20.1' },
      ],
      answer: (s: TraceStep) => {
        const p = s.frame?.payload;
        return p?.kind === 'arp' && p.targetIp === '192.168.10.1' ? 'gateway' : 'target';
      },
      explanation:
        'Remote destination → the default gateway. PC-A only ever talks directly to devices on its own subnet; the VLAN 20 subinterface is R1’s business.',
    },
    {
      id: 'egress',
      match: { kind: 'route-lookup', device: 'R1', pdu: 'icmp-echo-request' },
      exceptVariants: ['wrong-gateway'],
      prompt: 'R1 has routed the echo request. Which interface does it send it out of?',
      options: [
        { id: 'Gi0/0.20', label: 'Gi0/0.20 — tagged VLAN 20, on the same physical port it arrived on' },
        { id: 'Gi0/0.10', label: 'Gi0/0.10 — back the way it came' },
        { id: 'other', label: 'A second physical port, towards SW2' },
      ],
      answer: (s) => String(s.decision?.data?.exit ?? ''),
      explanation:
        '192.168.20.0/24 is directly connected on Gi0/0.20, a subinterface of the same physical port. Subinterfaces let one cable carry a separate routed interface per VLAN.',
    },
    {
      id: 'ttl',
      match: { kind: 'icmp-reply', device: 'PC-D' },
      prompt: 'PC-A sent the ping with TTL 128. What TTL does it have at PC-D?',
      options: [
        { id: '128', label: '128 — it never left the building' },
        { id: '127', label: '127 — one router' },
        { id: '126', label: '126 — two switches and a router' },
      ],
      answer: (s) => String((s.frame?.payload as Ipv4Packet | undefined)?.ttl ?? ''),
      explanation:
        'One routed hop (R1), so 127. Switches — and trunks — never change the TTL; inter-VLAN traffic is routed, however short the cable.',
    },
  ],
  variants: [
    {
      id: 'wrong-gateway',
      label: 'Wrong default gateway on PC-A',
      description: 'PC-A’s default gateway is 192.168.10.254.',
      patchTopology: (t) => patchDevice(t, 'PC-A', (d) => ({ ...d, gateway: '192.168.10.254' })),
    },
    {
      id: 'wrong-encap',
      label: 'Wrong encapsulation on Gi0/0.20',
      description: 'R1 Gi0/0.20 has encapsulation dot1q 21.',
      patchTopology: (t) =>
        patchDevice(t, 'R1', (d) => ({
          ...d,
          interfaces: d.interfaces.map((i) => (i.id === 'Gi0/0.20' ? { ...i, vlan: 21 } : i)),
        })),
    },
    {
      id: 'trunk-pruned',
      label: 'VLAN 20 not allowed to the router',
      description: 'SW1 Gi1/0/24: switchport trunk allowed vlan 10.',
      patchTopology: (t) =>
        patchDevice(t, 'SW1', (d) => ({
          ...d,
          interfaces: d.interfaces.map((i) => (i.id === 'Gi1/0/24' ? { ...i, allowedVlans: [10] } : i)),
        })),
    },
  ],
});
