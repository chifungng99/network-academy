import { defineScenario, type Topology, type TraceStep } from '@/engine';
import { dhcpCampus } from './topologies/dhcp-campus';

/** dhcpCampus plus a laptop on SW1 Gi1/0/2 running its own DHCP server. */
function withRogue(t: Topology): Topology {
  return {
    ...t,
    devices: [
      ...t.devices,
      {
        id: 'ROGUE',
        kind: 'server',
        label: 'ROGUE',
        model: 'Laptop running a DHCP server',
        position: { x: 230, y: 380 },
        gateway: '192.168.10.1',
        services: [
          {
            type: 'dhcp-server',
            scopes: [
              {
                network: '192.168.10.0/24',
                start: '192.168.10.200',
                end: '192.168.10.210',
                gateway: '192.168.10.66',
                dns: '192.168.10.66',
                leaseSeconds: 3600,
              },
            ],
          },
        ],
        interfaces: [{ id: 'eth0', mac: '02:00:5e:66:66:66', ip: '192.168.10.66/24' }],
      },
    ],
    links: [
      ...t.links,
      { id: 'L4', a: { device: 'ROGUE', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
    ],
  };
}

const withSnooping = (t: Topology): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === 'SW1' ? { ...d, dhcpSnooping: { trusted: ['Gi1/0/24'] } } : d)),
});

/** Module 12 flagship: a rogue DHCP server wins the race — and DHCP snooping stops it. */
export const rogueDhcp = defineScenario({
  id: 'rogue-dhcp',
  title: 'Rogue DHCP and DHCP snooping',
  summary:
    'Someone plugs a laptop running its own DHCP server into the office LAN. PC-A asks for an address. Who answers first — and what does that hand the attacker?',
  defaultLabel: 'Default: no protection',
  topology: withRogue(dhcpCampus),
  actions: [
    { at: 0, device: 'PC-A', action: { type: 'dhcp-start' } },
    { at: 3000, device: 'PC-A', action: { type: 'ping', to: '10.0.50.10', count: 1 } },
  ],
  assumptions: [
    'ROGUE (192.168.10.66) runs a DHCP server handing out 192.168.10.200–210 with itself as gateway and DNS server. The real server, DHCP1, is behind R1 (relay).',
    'In this model ROGUE does not forward traffic. A real attacker would route it onwards, so the victim wouldn’t notice anything wrong.',
  ],
  narration: [
    {
      match: { kind: 'dhcp', rule: 'dhcp-offer', device: 'ROGUE' },
      exceptVariants: ['snooping'],
      title: 'The rogue answers first',
      body: 'ROGUE is on the same LAN as PC-A, so it hears the Discover directly and answers immediately. The real offer still has to travel through the relay to DHCP1 and back.',
    },
    {
      match: { kind: 'dhcp', rule: 'dhcp-request' },
      exceptVariants: ['snooping'],
      title: 'First offer wins',
      body: 'Clients take the first acceptable offer. PC-A asks ROGUE for 192.168.10.200 — with **192.168.10.66 as its default gateway and DNS server**.',
    },
    {
      match: { kind: 'dhcp', rule: 'dhcp-offer-ignored' },
      exceptVariants: ['snooping'],
      title: 'The real offer is ignored',
      body: 'DHCP1’s offer arrives a moment later and is ignored. DHCP1 also sees PC-A’s Request naming another server, and withdraws its offer.',
    },
    {
      match: { kind: 'ping-timeout', device: 'PC-A' },
      exceptVariants: ['snooping'],
      title: 'A man in the middle',
      body: 'Every packet PC-A sends off its subnet now goes to ROGUE, and every name it looks up is answered by ROGUE. A real attacker forwards the traffic so nothing seems broken, and reads or alters it on the way — a classic man-in-the-middle. (Rogue DHCP servers are also created by accident: a home router plugged in back to front.)',
    },
    {
      variants: ['snooping'],
      match: { kind: 'dhcp', rule: 'dhcp-snooping-drop' },
      title: 'DHCP snooping',
      body: 'SW1 runs `ip dhcp snooping`, with only its uplink Gi1/0/24 trusted. ROGUE’s Offer arrives on Gi1/0/2 — an untrusted access port — so SW1 drops it. Only the real server’s replies, arriving through the uplink, get through.',
    },
    {
      variants: ['snooping'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'The right gateway',
      body: 'PC-A gets its lease from DHCP1 and its ping works. Snooping also builds a **binding table** (MAC, IP, port, VLAN) that Dynamic ARP Inspection and IP Source Guard use to stop ARP spoofing and address theft (Module 16).',
    },
  ],
  checkpoints: [
    {
      id: 'which-offer',
      match: { kind: 'dhcp', rule: 'dhcp-request' },
      exceptVariants: ['snooping'],
      prompt: 'Two DHCP servers have heard PC-A’s Discover. Which offer will it accept?',
      options: [
        { id: 'rogue', label: 'ROGUE’s — it arrived first' },
        { id: 'legit', label: 'DHCP1’s — clients prefer the official server' },
        { id: 'lowest', label: 'The one with the lowest address' },
        { id: 'both', label: 'Both — it uses two addresses' },
      ],
      answer: (s: TraceStep) => (s.decision?.data?.server === '192.168.10.66' ? 'rogue' : 'legit'),
      explanation:
        'A client has no way to tell a legitimate server from a rogue one; it simply takes the first offer. That is why the protection has to be in the network.',
    },
    {
      id: 'snoop',
      variants: ['snooping'],
      match: { kind: 'dhcp', rule: 'dhcp-snooping-drop' },
      prompt:
        'ROGUE’s Offer arrives at SW1 on access port Gi1/0/2. With DHCP snooping on and only the uplink trusted, what happens?',
      options: [
        { id: 'drop', label: 'SW1 drops it' },
        { id: 'forward', label: 'SW1 forwards it — snooping only logs' },
        { id: 'errdisable', label: 'SW1 err-disables every port' },
        { id: 'convert', label: 'SW1 forwards it to the real server instead' },
      ],
      answer: (s) => (s.decision?.rule === 'dhcp-snooping-drop' ? 'drop' : 'forward'),
      explanation:
        'Server messages (Offer, Ack, NAK) are only accepted on trusted ports. Client messages are allowed everywhere, so PC-A can still ask.',
    },
  ],
  variants: [
    {
      id: 'snooping',
      label: 'DHCP snooping on SW1',
      description: 'ip dhcp snooping on SW1; only the uplink Gi1/0/24 is trusted.',
      patchTopology: withSnooping,
    },
  ],
});
