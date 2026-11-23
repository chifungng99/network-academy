import { defineScenario, type Topology } from '@/engine';
import { twoSubnetOffice } from './topologies/two-subnet-office';

const SRV = '192.168.20.10';
const R1_GI00_MAC = '00:1e:7a:a1:00:00';
const R1_GI01_MAC = '00:1e:7a:a1:00:01';

const patchDevice = (
  t: Topology,
  id: string,
  patch: (d: Topology['devices'][number]) => Topology['devices'][number],
): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === id ? patch(d) : d)),
});

export const remoteDelivery = defineScenario({
  id: 'remote-delivery',
  title: 'Remote delivery through a router',
  summary:
    'PC-A (192.168.10.10) pings SRV1 (192.168.20.10) on a different subnet. Every cache is empty. Follow the packet across two Ethernet links and one router — and watch which addresses change at each hop.',
  topology: twoSubnetOffice,
  actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: SRV, count: 1 } }],
  assumptions: [
    'Two subnets: 192.168.10.0/24 (users) and 192.168.20.0/24 (servers), joined by R1. Each host’s default gateway is R1’s interface in its subnet (.1).',
    'At the start, every ARP cache and MAC address table is empty.',
    'Hosts behave like Windows 11 (TTL 128, 32-byte ping, 4-second ping timeout). R1 behaves like Cisco IOS: connected and local routes are created from its interface addresses.',
    'R1 has no access lists, NAT or firewall rules, and no dynamic routing — both subnets are directly connected to it.',
    'Times are illustrative; the animation is slowed down so you can follow it.',
    'MAC addresses are fictional. Host MACs end in the hex of their IP’s last octet; R1’s end in a1:00:00 (Gi0/0) and a1:00:01 (Gi0/1).',
  ],
  narration: [
    {
      match: { kind: 'app', device: 'PC-A' },
      title: 'PC-A pings a server on another subnet',
      body: 'Same ping as before, but SRV1 is on 192.168.20.0/24 — a different network from PC-A’s 192.168.10.0/24. A switch alone cannot connect two subnets; that is a router’s job.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'route-decision', device: 'PC-A' },
      title: 'Remote → hand it to the default gateway',
      body: 'PC-A ANDs both addresses with its mask: 192.168.10.0 vs 192.168.20.0. Different networks, so PC-A does not try to reach SRV1 directly. It will hand the packet to its **default gateway**, R1 at 192.168.10.1.\n\nThis is the single most important decision a host makes, and it is made entirely from the host’s own IP address and subnet mask.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'arp-request-sent', device: 'PC-A' },
      title: 'ARP for the gateway, not the server',
      body: '“Who has **192.168.10.1**?” — not 192.168.20.10. PC-A can only deliver frames to devices on its own link, so it needs the MAC address of the next hop: the router.\n\nPC-A will never learn SRV1’s MAC address. It doesn’t need to — and ARP couldn’t find it anyway, because ARP broadcasts stop at the router.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'arp-learn', device: 'R1', nth: 1 },
      title: 'R1 answers for its own interface',
      body: 'The broadcast reached PC-B and R1’s Gi0/0. 192.168.10.1 is R1’s address on that interface, so R1 caches PC-A’s mapping and replies with Gi0/0’s MAC address. A router answers ARP exactly like a host — separately on each interface.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'transmit', device: 'PC-A', pdu: 'icmp-echo-request' },
      title: 'Two destinations in one frame',
      body: 'Open this frame in the inspector. The **Ethernet destination is R1** (00:1e:7a:a1:00:00) but the **IP destination is SRV1** (192.168.20.10).\n\nThat is the whole idea of routing: the Layer 2 address says “next hop”, the Layer 3 address says “final destination”.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      title: 'R1 decapsulates and consults its routing table',
      body: 'The frame was addressed to R1, so R1 strips the Ethernet header and reads the IP header. The packet is not for R1 itself — it is for 192.168.20.10 — so R1 **routes** it.\n\nOpen R1’s device tables: two connected routes (C) and two local /32 routes (L), created automatically from its interface addresses. 192.168.20.10 falls inside 192.168.20.0/24, reachable directly out of Gi0/1. R1 also decrements the TTL: 128 → 127.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'arp-request-sent', device: 'R1' },
      title: 'Now R1 needs ARP — on the other side',
      body: 'SRV1 is directly connected to Gi0/1, so the next hop is SRV1 itself. R1 doesn’t know its MAC address yet, so it holds the packet and ARPs out of **Gi0/1** — a completely separate broadcast domain. PC-A and PC-B never see this broadcast.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'transmit', device: 'R1', pdu: 'icmp-echo-request' },
      title: 'A brand-new frame, the same packet',
      body: 'Compare this frame with the one PC-A sent:\n\n- **Source MAC**: now R1’s Gi0/1 (was PC-A).\n- **Destination MAC**: now SRV1 (was R1’s Gi0/0).\n- **Source and destination IP**: unchanged.\n- **TTL**: 127 (was 128), and the header checksum was recalculated.\n\nMAC addresses are rewritten at every router hop; IP addresses travel end to end (until NAT enters the picture, in Module 14).',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'icmp-reply', device: 'SRV1' },
      title: 'SRV1 replies',
      body: 'The Echo Request arrives with TTL 127. SRV1 answers to the packet’s **source IP**, 192.168.10.10 — it has never heard of PC-A’s MAC address, and doesn’t need to.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'route-decision', device: 'SRV1' },
      title: 'The return trip is a separate decision',
      body: 'SRV1 makes its own local-or-remote decision: 192.168.10.10 is not in 192.168.20.0/24, so the reply goes to **SRV1’s** default gateway, 192.168.20.1.\n\nThe return path depends on SRV1’s configuration, not PC-A’s. If SRV1 had no gateway (try the what-if), the request would arrive but no reply could ever leave.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'arp-lookup', device: 'SRV1' },
      title: 'No ARP needed on the way back',
      body: 'SRV1 learned R1 Gi0/1’s MAC address from R1’s ARP request a moment ago. The same trick happens at R1 on the user side: it learned PC-A’s MAC from PC-A’s original ARP request.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'route-lookup', device: 'R1', nth: 2 },
      title: 'R1 routes the reply',
      body: 'Same process in reverse: 192.168.10.10 matches the connected route 192.168.10.0/24 out of Gi0/0. TTL 128 → 127. R1 already has PC-A in its ARP table, so it can send immediately.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    {
      match: { kind: 'complete', device: 'PC-A' },
      title: 'Reply from 192.168.20.10 — TTL=127',
      body: 'Success. **TTL=127** is the giveaway: Windows starts at 128 and one router subtracted 1. Compare TTL=128 in the same-subnet ARP lesson. Reading TTLs in ping replies is a quick way to estimate how many routers sit on a path.\n\nNow try the what-ifs — especially “SRV1 has no default gateway”.',
      exceptVariants: ['no-route', 'wrong-gateway'],
    },
    // ── Variant: SRV1 has no default gateway ──
    {
      variants: ['srv-no-gateway'],
      match: { kind: 'no-route', device: 'SRV1' },
      title: 'The request arrived — the reply cannot leave',
      body: 'SRV1 received the Echo Request and built a reply to 192.168.10.10. But that address is not on SRV1’s subnet, and SRV1 has **no default gateway**, so it has nowhere to send it. The reply is discarded inside SRV1.\n\nEverything from PC-A to SRV1 worked perfectly. The fault is entirely on the return path.',
    },
    {
      variants: ['srv-no-gateway'],
      match: { kind: 'ping-timeout', device: 'PC-A' },
      title: '“Request timed out” — but the request got there',
      body: 'After 4 seconds with no reply (and no ICMP error, because nothing on the path reported a problem), PC-A gives up.\n\nThis is why a failed ping does not tell you *which direction* failed. A packet capture on SRV1 would show the requests arriving. Asymmetric faults like this — a missing gateway or a missing return route — are among the most common causes of “it can’t be the network, the packets are getting there”.',
    },
    // ── Variant: wrong gateway on PC-A ──
    {
      variants: ['wrong-gateway'],
      match: { kind: 'route-decision', device: 'PC-A' },
      title: 'PC-A trusts its (wrong) configuration',
      body: 'The local-or-remote decision is correct: SRV1 is remote. But the default gateway is configured as 192.168.10.254 — an address no device has. PC-A has no way to know that; it simply follows its settings.',
    },
    {
      variants: ['wrong-gateway'],
      match: { kind: 'arp-request-sent', device: 'PC-A' },
      title: '“Who has 192.168.10.254?” — nobody',
      body: 'R1 receives the broadcast but ignores it: .254 is not its address. PC-B ignores it too.',
    },
    {
      variants: ['wrong-gateway'],
      match: { kind: 'arp-failed', device: 'PC-A' },
      title: 'Destination host unreachable — from PC-A itself',
      body: 'After three unanswered ARP requests, PC-A reports **“Reply from 192.168.10.10: Destination host unreachable.”** — its own address. No packet ever left the local network.\n\nOn a help desk this looks like “the internet is down for this one PC, but it can still reach printers on its own floor”. `ipconfig` shows the mistyped gateway; `arp -a` shows no entry for it.',
    },
    // ── Variant: no route on R1 ──
    {
      variants: ['no-route'],
      match: { kind: 'app', device: 'PC-A' },
      title: 'PC-A pings 10.99.99.99',
      body: 'A destination outside both subnets. PC-A will hand the packet to R1 as usual — the question is what R1 does with it.',
    },
    {
      variants: ['no-route'],
      match: { kind: 'no-route', device: 'R1' },
      title: 'R1 has no route — and no default route',
      body: 'R1’s table holds only 192.168.10.0/24 and 192.168.20.0/24 (plus its own /32s). 10.99.99.99 matches none of them, and there is no 0.0.0.0/0 “gateway of last resort”. A router never guesses: the packet is dropped.',
    },
    {
      variants: ['no-route'],
      match: { kind: 'icmp-error', device: 'R1' },
      title: 'R1 tells the sender',
      body: 'Unlike a silent drop, R1 sends an **ICMP Destination Unreachable (net unreachable)** back to 192.168.10.10. It is a new packet *from R1*, carrying the first bytes of PC-A’s original packet so PC-A can match it.',
    },
    {
      variants: ['no-route'],
      match: { kind: 'complete', device: 'PC-A' },
      title: '“Reply from 192.168.10.1: Destination net unreachable.”',
      body: 'Read the address in the message: the reply came from **R1**, not from 10.99.99.99. That tells you exactly where the path broke — the router that had no route. In a real network, this is where you would check that router’s routing table (`show ip route`).',
    },
  ],
  checkpoints: [
    {
      id: 'pc-a-arp-target',
      match: { kind: 'arp-request-sent', device: 'PC-A' },
      prompt:
        'PC-A’s ARP cache is empty and the destination is on another subnet. Which IP address will PC-A’s ARP request ask about?',
      options: [
        { id: 'server', label: 'The destination’s IP address' },
        { id: 'gateway', label: 'The default gateway configured on PC-A' },
        { id: 'far-gateway', label: '192.168.20.1 — the router interface in the server’s subnet' },
        { id: 'none', label: 'None — the ping is broadcast instead' },
      ],
      answer: (step) => {
        const p = step.frame?.payload;
        const t = p && p.kind === 'arp' ? p.targetIp : null;
        if (!t) return 'none';
        return t === SRV ? 'server' : t === '192.168.20.1' ? 'far-gateway' : 'gateway';
      },
      explanation:
        'A host only ever ARPs for its next hop. SRV1 is on another subnet, so the next hop is the default gateway. ARP broadcasts never cross the router, so asking for SRV1 would get no answer.',
    },
    {
      id: 'pc-a-frame-addresses',
      match: { kind: 'transmit', device: 'PC-A', pdu: 'icmp-echo-request' },
      prompt:
        'PC-A now sends the Echo Request towards the remote destination. What are the destination MAC and destination IP addresses in the frame?',
      options: [
        { id: 'router-mac-server-ip', label: 'MAC: R1’s Gi0/0 · IP: the destination being pinged' },
        { id: 'server-both', label: 'MAC and IP: both the destination’s' },
        { id: 'router-both', label: 'MAC: R1’s Gi0/0 · IP: R1’s own address (192.168.10.1)' },
        { id: 'broadcast', label: 'MAC: ff:ff:ff:ff:ff:ff (broadcast) · IP: the destination' },
      ],
      answer: (step) => {
        const f = step.frame!;
        const ip = f.payload.kind === 'ipv4' ? f.payload.dst : null;
        if (f.dst === 'ff:ff:ff:ff:ff:ff') return 'broadcast';
        if (f.dst !== R1_GI00_MAC) return 'server-both';
        return ip === '192.168.10.1' ? 'router-both' : 'router-mac-server-ip';
      },
      explanation:
        'Layer 2 addresses the next hop on this link (R1); Layer 3 addresses the final destination (SRV1). The IP destination is never changed to the router’s address.',
    },
    {
      id: 'r1-route-choice',
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      prompt: 'R1 looks up 192.168.20.10 in its routing table. Which entry matches?',
      options: [
        { id: 'c10', label: 'C 192.168.10.0/24 — connected, Gi0/0' },
        { id: 'c20', label: 'C 192.168.20.0/24 — connected, Gi0/1' },
        { id: 'l20', label: 'L 192.168.20.1/32 — local, Gi0/1' },
        { id: 'none', label: 'None — R1 would need a static route first' },
      ],
      answer: (step) => {
        const chosen = String(step.decision?.data?.chosen ?? '');
        return chosen.includes('192.168.20.0/24')
          ? 'c20'
          : chosen.includes('192.168.10.0/24')
            ? 'c10'
            : chosen.includes('192.168.20.1/32')
              ? 'l20'
              : 'none';
      },
      explanation:
        '192.168.20.10 is inside 192.168.20.0/24. The /32 local route matches only R1’s own address (192.168.20.1). Directly connected networks are added automatically when an interface gets an address — no static route needed.',
    },
    {
      id: 'r1-rewrite',
      match: { kind: 'transmit', device: 'R1', pdu: 'icmp-echo-request' },
      prompt:
        'R1 forwards the packet out of Gi0/1 towards SRV1. Compared with the frame PC-A originally sent, what has changed?',
      options: [
        {
          id: 'macs-ttl',
          label: 'Both MAC addresses are new, the IP addresses are the same, TTL is one lower',
        },
        { id: 'dst-mac-only', label: 'Only the destination MAC address' },
        { id: 'ips', label: 'The source IP becomes R1’s, so SRV1 replies to R1' },
        { id: 'nothing', label: 'Nothing — routers forward frames unchanged' },
      ],
      answer: (step) => {
        const f = step.frame!;
        const ip = f.payload.kind === 'ipv4' ? f.payload : null;
        if (f.src === R1_GI01_MAC && ip?.src === '192.168.10.10' && ip.ttl === 127) return 'macs-ttl';
        if (ip?.src !== '192.168.10.10') return 'ips';
        return 'dst-mac-only';
      },
      explanation:
        'A router builds a new frame for every link: its own exit-interface MAC as the source, the next hop’s MAC as the destination. The IP header keeps the original source and destination; only the TTL (and therefore the header checksum) changes.',
    },
  ],
  variants: [
    {
      id: 'warm',
      label: 'Everything already learned',
      description: 'All ARP caches and MAC tables are populated — the steady state of a working network.',
      initial: {
        arp: {
          'PC-A': [{ ip: '192.168.10.1', mac: R1_GI00_MAC, iface: 'eth0', type: 'dynamic' }],
          R1: [
            { ip: '192.168.10.10', mac: '00:1a:a0:10:00:0a', iface: 'Gi0/0', type: 'dynamic' },
            { ip: SRV, mac: '00:1a:a0:20:00:0a', iface: 'Gi0/1', type: 'dynamic' },
          ],
          SRV1: [{ ip: '192.168.20.1', mac: R1_GI01_MAC, iface: 'eth0', type: 'dynamic' }],
        },
        mac: {
          SW1: [
            { mac: '00:1a:a0:10:00:0a', vlan: 1, port: 'Gi1/0/1', type: 'dynamic' },
            { mac: R1_GI00_MAC, vlan: 1, port: 'Gi1/0/24', type: 'dynamic' },
          ],
          SW2: [
            { mac: '00:1a:a0:20:00:0a', vlan: 1, port: 'Gi1/0/1', type: 'dynamic' },
            { mac: R1_GI01_MAC, vlan: 1, port: 'Gi1/0/24', type: 'dynamic' },
          ],
        },
      },
      assumptions: ['All relevant ARP entries and MAC table entries already exist.'],
    },
    {
      id: 'srv-no-gateway',
      label: 'SRV1 has no default gateway',
      description:
        'Someone built SRV1 with an IP address and mask but forgot the default gateway. PC-A’s request will arrive — what happens to the reply?',
      patchTopology: (t) => patchDevice(t, 'SRV1', (d) => ({ ...d, gateway: undefined })),
      assumptions: ['SRV1 is configured 192.168.20.10/24 with no default gateway.'],
    },
    {
      id: 'wrong-gateway',
      label: 'PC-A’s gateway is set to a wrong address',
      description: 'PC-A’s default gateway is mistyped as 192.168.10.254, an address no device uses.',
      patchTopology: (t) => patchDevice(t, 'PC-A', (d) => ({ ...d, gateway: '192.168.10.254' })),
      assumptions: ['PC-A’s default gateway is 192.168.10.254, which does not exist.'],
    },
    {
      id: 'no-route',
      label: 'Ping a network R1 has no route to',
      description: 'PC-A pings 10.99.99.99. R1 has only its two connected networks and no default route.',
      actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '10.99.99.99', count: 1 } }],
      assumptions: ['R1’s routing table contains only its two connected subnets — no default route.'],
    },
  ],
});
