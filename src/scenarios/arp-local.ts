import { defineScenario, type Topology } from '@/engine';
import { smallOfficeLan } from './topologies/small-office-lan';

const withPcAMask = (t: Topology, cidr: string): Topology => ({
  ...t,
  devices: t.devices.map((d) =>
    d.id === 'PC-A' ? { ...d, interfaces: d.interfaces.map((i) => ({ ...i, ip: cidr })) } : d,
  ),
});

const withPcBDown = (t: Topology): Topology => ({
  ...t,
  devices: t.devices.map((d) =>
    d.id === 'PC-B' ? { ...d, interfaces: d.interfaces.map((i) => ({ ...i, up: false })) } : d,
  ),
});

export const arpLocal = defineScenario({
  id: 'arp-local',
  title: 'ARP on a local network',
  summary:
    'PC-A pings PC-B on the same subnet. Neither knows the other’s MAC address, and the switch has never seen either of them.',
  topology: smallOfficeLan,
  actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '192.168.10.20', count: 1 } }],
  assumptions: [
    'All three PCs are in 192.168.10.0/24, connected to access ports in the same VLAN on SW1.',
    'At the start, every ARP cache and the switch’s MAC address table are empty (e.g. just after power-on).',
    'Hosts behave like Windows 11: TTL 128, 32-byte ping payload, ARP retried up to 3 times at 1-second intervals.',
    'No router is connected — this scenario is entirely within one broadcast domain.',
    'Times are illustrative. Real LAN latency is microseconds; the animation is slowed down so you can follow it.',
    'MAC addresses are fictional. Each PC’s MAC ends with its IP’s last octet in hex (.10 → 0a, .20 → 14, .30 → 1e).',
  ],
  narration: [
    {
      match: { kind: 'app', device: 'PC-A' },
      title: 'A user on PC-A runs ping',
      body: 'Ping is the simplest network test: send an ICMP Echo Request, wait for an Echo Reply.\n\nThe user typed an IP address, so no DNS lookup is needed. But IP addresses alone cannot deliver anything on Ethernet: every frame needs a destination MAC address. That gap is what ARP fills.',
    },
    {
      match: { kind: 'route-decision', device: 'PC-A' },
      title: 'Local or remote? PC-A compares networks',
      body: 'Before anything else, PC-A must decide where to send the packet *next*. It ANDs both its own address and the destination with its subnet mask.\n\nBoth give 192.168.10.0, so PC-B is on the same subnet and can be reached directly. If they differed, PC-A would send the packet to its default gateway instead — and would ARP for the gateway, not for PC-B.',
    },
    {
      match: { kind: 'arp-lookup', device: 'PC-A', nth: 1 },
      title: 'ARP cache miss — the packet waits',
      body: 'PC-A checks its ARP cache (try `arp -a` on your own machine). It has no entry for 192.168.10.20.\n\nThe IP packet is fully built, but it cannot be put in an Ethernet frame without a destination MAC. So the operating system holds it in a queue and asks.',
    },
    {
      match: { kind: 'arp-request-sent', device: 'PC-A' },
      title: 'ARP request: a broadcast question',
      body: '"Who has 192.168.10.20? Tell 192.168.10.10."\n\nPC-A doesn’t know which device owns that IP, so the frame goes to the broadcast MAC ff:ff:ff:ff:ff:ff. Notice the ARP message carries PC-A’s own IP and MAC — so whoever answers can reply directly.\n\nOpen the frame in the inspector: ARP sits directly inside Ethernet (EtherType 0x0806). There is no IP header — ARP is not routed and never leaves the local network.',
    },
    {
      match: { kind: 'mac-learn', device: 'SW1', nth: 1 },
      title: 'The switch learns from the source MAC',
      body: 'Switches build their MAC address table by watching *source* addresses. The frame from 00:1a:a0:10:00:0a arrived on Gi1/0/1, so SW1 now knows that MAC lives behind Gi1/0/1.\n\nThe switch doesn’t look at IP addresses at all — it is a Layer 2 device.',
    },
    {
      match: { kind: 'flood', device: 'SW1', nth: 1 },
      title: 'Broadcast → flood',
      body: 'The destination is the broadcast address, so SW1 sends a copy out of every other port in the VLAN — but never back out of the port it arrived on.\n\nThis is what “broadcast domain” means: every device in the VLAN receives every broadcast. On a large flat network, that adds up — one reason networks are split into VLANs and subnets.',
    },
    {
      match: { kind: 'arp-learn', device: 'PC-B', nth: 1 },
      title: 'PC-B recognises its own IP',
      body: 'PC-B sees its own address in the Target IP field. Before replying it caches PC-A’s mapping (192.168.10.10 → 00:1a:a0:10:00:0a), learned from the request’s sender fields.\n\nThat is an optimisation from the original ARP specification (RFC 826): PC-B is about to need PC-A’s MAC to answer the ping, so why ask again?',
    },
    {
      match: { kind: 'arp-ignore', device: 'PC-C' },
      title: 'PC-C ignores it — after doing the work',
      body: 'PC-C also received the broadcast, had to pass it up from its NIC, and examined it. The target isn’t its address and it has no existing entry for PC-A, so it discards it.\n\nFor a consultant: every host on a flat network sees every broadcast — including ARP traffic an attacker can observe or forge (ARP spoofing). Module 16 covers the defence, Dynamic ARP Inspection.',
    },
    {
      match: { kind: 'transmit', device: 'PC-B', pdu: 'arp-reply' },
      title: 'ARP reply: unicast, straight back',
      body: '"192.168.10.20 is at 00:1a:a0:10:00:14."\n\nPC-B knows exactly who asked, so the reply is unicast to PC-A’s MAC — no broadcast needed.',
    },
    {
      match: { kind: 'mac-learn', device: 'SW1', nth: 2 },
      title: 'SW1 learns PC-B’s location',
      body: 'The reply’s source MAC (PC-B) arrived on Gi1/0/2. Now SW1 knows two MAC addresses.',
    },
    {
      match: { kind: 'forward', device: 'SW1', nth: 1 },
      title: 'Known unicast → forward out one port',
      body: 'The destination, PC-A’s MAC, is already in the MAC table (learned two steps ago) → Gi1/0/1. SW1 sends the frame out of that port only. PC-C never sees the reply.\n\nCompare this with the flood a moment ago: this is why a switch is far more efficient (and more private) than an old Ethernet hub, which repeated everything everywhere.',
    },
    {
      match: { kind: 'arp-learn', device: 'PC-A' },
      title: 'PC-A caches the answer and releases the packet',
      body: 'PC-A stores 192.168.10.20 → 00:1a:a0:10:00:14 in its ARP cache. The Echo Request that was waiting can now be framed and sent.',
    },
    {
      match: { kind: 'transmit', device: 'PC-A', pdu: 'icmp-echo-request' },
      title: 'Finally: the actual ping',
      body: 'Look at the full encapsulation in the inspector: Ethernet (PC-A → PC-B MACs) carrying IPv4 (192.168.10.10 → 192.168.10.20, protocol 1) carrying ICMP type 8.\n\nAll the ARP work happened just to fill in one field: the destination MAC.',
    },
    {
      match: { kind: 'forward', device: 'SW1', pdu: 'icmp-echo-request' },
      title: 'No flooding this time',
      body: 'SW1 knows PC-B’s MAC, so the Echo Request goes out Gi1/0/2 only.',
    },
    {
      match: { kind: 'icmp-reply', device: 'PC-B' },
      title: 'Decapsulation at PC-B',
      body: 'PC-B peels off the layers: the Ethernet destination is its MAC → EtherType 0x0800 says IPv4 → destination IP is its own → protocol 1 says ICMP → type 8 is an Echo Request. It builds an Echo Reply.',
    },
    {
      match: { kind: 'arp-lookup', device: 'PC-B' },
      title: 'No ARP needed for the reply',
      body: 'PC-B already learned PC-A’s MAC from the ARP request. Cache hit — the reply can be sent immediately.',
    },
    {
      match: { kind: 'complete', device: 'PC-A' },
      title: 'Reply from 192.168.10.20',
      body: 'Ping succeeds. TTL=128 is exactly Windows’ starting value: no router decremented it, consistent with a same-subnet path.\n\nRun the scenario again with “ARP already cached” to see how much shorter this is the second time — and notice what still floods.',
    },
  ],
  checkpoints: [
    {
      id: 'sw1-broadcast',
      match: { kind: 'flood', device: 'SW1', nth: 1 },
      prompt:
        'The ARP request arrives at SW1 with destination MAC ff:ff:ff:ff:ff:ff. What does SW1 do with it?',
      options: [
        { id: 'forward-b', label: 'Forwards it only to Gi1/0/2 (PC-B)' },
        { id: 'flood', label: 'Sends it out of every other port in the VLAN (Gi1/0/2 and Gi1/0/3)' },
        { id: 'drop', label: 'Drops it — switches don’t forward broadcasts' },
        { id: 'route', label: 'Looks up 192.168.10.20 and forwards it towards PC-B' },
      ],
      answer: (step) => (step.kind === 'flood' ? 'flood' : 'forward-b'),
      explanation:
        'Broadcasts are flooded out of every port in the same VLAN except the ingress port. The switch couldn’t forward towards PC-B anyway: it doesn’t know where PC-B is yet, and it never reads IP addresses.',
    },
    {
      id: 'pc-c-reaction',
      match: { kind: ['arp-ignore', 'arp-learn'], device: 'PC-C', nth: 1 },
      prompt: 'PC-C receives the ARP request for 192.168.10.20. What does it do?',
      options: [
        { id: 'reply', label: 'Replies with its own MAC address' },
        { id: 'cache', label: 'Adds PC-A to its ARP cache, then discards the request' },
        { id: 'ignore', label: 'Discards it: the target IP isn’t its own and it has no entry for PC-A' },
        { id: 'forward', label: 'Forwards it to the other PCs' },
      ],
      answer: (step) => (step.kind === 'arp-ignore' ? 'ignore' : 'cache'),
      explanation:
        'Only the owner of the target IP replies. Under RFC 826, a non-target host only updates an ARP entry it already has; PC-C has none for PC-A, so it simply discards the request. (Some operating systems differ slightly — but none reply for an address they don’t own.)',
    },
    {
      id: 'sw1-reply-port',
      match: { kind: ['forward', 'flood'], device: 'SW1', pdu: 'arp-reply' },
      prompt: 'PC-B’s ARP reply is unicast to PC-A’s MAC. Which port(s) does SW1 send it out of?',
      options: [
        { id: 'gi1', label: 'Gi1/0/1 only' },
        { id: 'gi1-gi3', label: 'Gi1/0/1 and Gi1/0/3 (flooded)' },
        { id: 'all', label: 'All ports, including Gi1/0/2' },
      ],
      answer: (step) => (step.kind === 'forward' ? 'gi1' : 'gi1-gi3'),
      explanation:
        'SW1 learned that PC-A’s MAC is on Gi1/0/1 when the ARP request arrived. A known unicast destination is forwarded out of exactly one port.',
    },
    {
      id: 'pc-b-needs-arp',
      match: { kind: 'arp-lookup', device: 'PC-B' },
      prompt:
        'PC-B is about to send the Echo Reply to 192.168.10.10. Does it need to send an ARP request first?',
      options: [
        { id: 'yes', label: 'Yes — it has never asked for PC-A’s MAC' },
        { id: 'no', label: 'No — it already learned PC-A’s MAC' },
      ],
      answer: (step) => (step.decision?.rule === 'arp-hit' ? 'no' : 'yes'),
      explanation:
        'PC-B cached PC-A’s mapping from the sender fields of PC-A’s ARP request, before it even replied.',
    },
  ],
  variants: [
    {
      id: 'arp-cached',
      label: 'PC-A already has PC-B in its ARP cache',
      description:
        'As if PC-A pinged PC-B a minute ago — but SW1 has just been rebooted, so its MAC table is empty.',
      initial: {
        arp: { 'PC-A': [{ ip: '192.168.10.20', mac: '00:1a:a0:10:00:14', iface: 'eth0', type: 'dynamic' }] },
      },
      assumptions: [
        'PC-A’s ARP cache contains 192.168.10.20. PC-B’s cache is empty. SW1’s MAC table is empty.',
      ],
    },
    {
      id: 'all-warm',
      label: 'Everything already learned',
      description: 'ARP caches and the MAC table are all populated — the steady state of a busy network.',
      initial: {
        arp: {
          'PC-A': [{ ip: '192.168.10.20', mac: '00:1a:a0:10:00:14', iface: 'eth0', type: 'dynamic' }],
          'PC-B': [{ ip: '192.168.10.10', mac: '00:1a:a0:10:00:0a', iface: 'eth0', type: 'dynamic' }],
        },
        mac: {
          SW1: [
            { mac: '00:1a:a0:10:00:0a', vlan: 1, port: 'Gi1/0/1', type: 'dynamic' },
            { mac: '00:1a:a0:10:00:14', vlan: 1, port: 'Gi1/0/2', type: 'dynamic' },
          ],
        },
      },
      assumptions: ['PC-A and PC-B have each other in their ARP caches; SW1 knows both MAC addresses.'],
    },
    {
      id: 'pc-b-off',
      label: 'PC-B is switched off',
      description: 'PC-B’s network interface is down. What does PC-A see?',
      patchTopology: withPcBDown,
      assumptions: ['PC-B is powered off, so its switch port Gi1/0/2 is down.'],
    },
    {
      id: 'wrong-mask',
      label: 'PC-A has the wrong subnet mask (/28)',
      description:
        'A typo in PC-A’s settings: 255.255.255.240 instead of 255.255.255.0. Same IP, same cable, same switch.',
      patchTopology: (t) => withPcAMask(t, '192.168.10.10/28'),
      assumptions: [
        'PC-A is configured 192.168.10.10/28 (255.255.255.240). Its default gateway 192.168.10.1 does not exist on this network.',
      ],
    },
  ],
});
