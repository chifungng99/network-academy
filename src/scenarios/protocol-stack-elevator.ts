import { defineScenario, type Topology, type TraceStep } from '@/engine';
import { twoSubnetOffice } from './topologies/two-subnet-office';

/**
 * Module 02 flagship: the "protocol stack elevator". A plain-HTTP page request crosses a switch,
 * a router and another switch, with every cache already warm so each step is about the layers:
 * what the sender wraps, how far up each device unwraps, and what the router rewrites.
 */

const SRV = '192.168.20.10';

const withWebServer = (t: Topology): Topology => ({
  ...t,
  devices: t.devices.map((d) =>
    d.id === 'SRV1'
      ? {
          ...d,
          model: 'Intranet web server (Linux, nginx)',
          services: [{ type: 'http' as const, port: 80, site: 'intranet.corp.example' }],
        }
      : d,
  ),
});

const WARM = {
  arp: {
    'PC-A': [{ ip: '192.168.10.1', mac: '00:1e:7a:a1:00:00', iface: 'eth0', type: 'dynamic' as const }],
    R1: [
      { ip: '192.168.10.10', mac: '00:1a:a0:10:00:0a', iface: 'Gi0/0', type: 'dynamic' as const },
      { ip: SRV, mac: '00:1a:a0:20:00:0a', iface: 'Gi0/1', type: 'dynamic' as const },
    ],
    SRV1: [{ ip: '192.168.20.1', mac: '00:1e:7a:a1:00:01', iface: 'eth0', type: 'dynamic' as const }],
  },
  mac: {
    SW1: [
      { mac: '00:1a:a0:10:00:0a', port: 'Gi1/0/1', vlan: 1, type: 'dynamic' as const },
      { mac: '00:1e:7a:a1:00:00', port: 'Gi1/0/24', vlan: 1, type: 'dynamic' as const },
    ],
    SW2: [
      { mac: '00:1a:a0:20:00:0a', port: 'Gi1/0/1', vlan: 1, type: 'dynamic' as const },
      { mac: '00:1e:7a:a1:00:01', port: 'Gi1/0/24', vlan: 1, type: 'dynamic' as const },
    ],
  },
};

const layerOption = (step: TraceStep) => `l${step.layer}`;

export const protocolStackElevator = defineScenario({
  id: 'protocol-stack-elevator',
  title: 'The protocol stack elevator',
  summary:
    'PC-A asks SRV1 for a web page. Watch the request go down PC-A’s stack, across the wire as bits, up and down again inside each switch and the router, and up SRV1’s stack — one header at a time. Open the Layers view.',
  defaultLabel: 'Default: a web request (caches warm)',
  topology: withWebServer(twoSubnetOffice),
  initial: WARM,
  actions: [{ at: 0, device: 'PC-A', action: { type: 'http-get', url: `http://${SRV}/` } }],
  assumptions: [
    'PC-A fetches http://192.168.20.10/ — plain HTTP by IP address, so there is no DNS and no TLS to distract from the layers.',
    'Every ARP cache and MAC address table is already filled, so the only frames are the TCP connection and the HTTP request and response.',
    'Two subnets joined by R1; SW1 and SW2 are Layer 2 switches. Placing protocols in the OSI model is partly convention: the Layers view uses the usual teaching positions.',
    'The Layers view shows headers with their real sizes. Ethernet’s preamble and the inter-frame gap (which the physical layer adds) are not shown.',
  ],
  narration: [
    {
      match: { kind: 'app', device: 'PC-A' },
      title: 'It starts at the top: Layer 7',
      body: 'The browser wants a page. That request is **application data** — Layer 7. It knows nothing about cables, MAC addresses or routers; it hands its request down to the layers below and lets them deliver it.\n\nSwitch to the **Layers** tab if it isn’t open, and keep it open as you step.',
    },
    {
      match: { kind: 'tcp', device: 'PC-A', rule: 'tcp-active-open' },
      title: 'Layer 4 sets up a conversation',
      body: 'Before any data can go, TCP (Layer 4, Transport) opens a connection with a **SYN**. A segment with just a TCP header — no application data yet. TCP adds **ports**: 80 for the web server, a random one for the browser.',
    },
    {
      match: { kind: 'transmit', device: 'PC-A', nth: 1 },
      title: 'Down the stack: encapsulation',
      exceptVariants: ['ping'],
      body: 'Watch the Layers view: TCP’s **segment** gets an **IP header** (Layer 3) to become a **packet**, which gets an **Ethernet header and FCS** (Layer 2) to become a **frame**, which the network card sends as **bits** (Layer 1).\n\nEach layer treats everything above it as payload and adds only its own header.',
    },
    {
      match: { kind: 'forward', device: 'SW1', nth: 1 },
      title: 'A switch only goes up to Layer 2',
      body: 'SW1 reads the bits back into a frame, checks the **destination MAC** in the Ethernet header, finds it in its MAC table and forwards the frame out of one port. It never looks at the IP header or above — those are hatched in the Layers view: carried, not read.',
    },
    {
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      title: 'A router goes up to Layer 3',
      exceptVariants: ['ping'],
      body: 'The frame was addressed to R1’s MAC, so R1 strips the Ethernet header and reads the **IP header**: destination 192.168.20.10. Its routing table says that network is directly connected on Gi0/1. TCP and HTTP are still untouched.',
    },
    {
      match: { kind: 'transmit', device: 'R1', nth: 1 },
      title: '…and back down with a new Layer 2',
      body: 'R1 decrements the TTL and wraps the **same IP packet** in a **brand-new Ethernet header**: its own Gi0/1 MAC as the source, SRV1’s MAC as the destination, a new FCS. That is why MAC addresses change at every router hop but IP addresses don’t.',
    },
    {
      match: { kind: 'tcp', device: 'SRV1', rule: 'tcp-passive-open' },
      title: 'Up SRV1’s stack to Layer 4',
      body: 'SRV1 unwraps Ethernet (it’s for my MAC), then IP (it’s for my address, protocol 6 = TCP), then reads the TCP header: a SYN to port 80, where the web server is listening. It replies SYN-ACK, which goes down SRV1’s stack and back through the network the same way.',
    },
    {
      match: { kind: 'transmit', device: 'PC-A', pdu: 'http-request' },
      title: 'Now with Layer 7 data inside',
      body: 'With the connection open, PC-A sends the actual request. This time the PDU carries **HTTP** data inside the TCP segment. Compare the header sizes in the Layers view: 14 + 20 + 20 bytes of headers, plus the request itself, plus a 4-byte FCS.',
    },
    {
      match: { kind: 'app-data', device: 'SRV1', rule: 'http-response' },
      title: 'All the way up to Layer 7',
      body: 'Only SRV1 — the destination — unwraps every layer and reads the HTTP request. It builds the response at Layer 7 and the whole process runs in reverse.',
    },
    {
      match: { kind: 'complete', device: 'PC-A' },
      title: 'The elevator, end to end',
      body: '**Hosts** use all the layers. **Routers** go up to Layer 3. **Switches** go up to Layer 2. Every device reads only the headers it needs, and each layer talks only to the same layer on the other side — TCP to TCP, IP to IP — using the layers below as its delivery service.\n\nTry the what-if: a ping only goes up to Layer 3 even at the hosts, because ICMP has no transport layer.',
    },
    {
      variants: ['ping'],
      match: { kind: 'app', device: 'PC-A' },
      title: 'A ping starts at Layer 3',
      body: 'Ping uses **ICMP**, which travels directly inside IP. There is no TCP or UDP header and no port — so this time the stack only has three layers of headers to add.',
    },
    {
      variants: ['ping'],
      match: { kind: 'transmit', device: 'PC-A', nth: 1 },
      title: 'Down three layers',
      body: 'The ICMP Echo Request gets an IP header (protocol 1 = ICMP), then an Ethernet header and FCS, then goes out as bits. Compare the Layers view with the web request: no Layer 4 header at all.',
    },
    {
      variants: ['ping'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'Only three layers',
      body: 'Every device stopped at Layer 3 or below. Because ICMP sits inside IP, firewalls often treat it separately from TCP and UDP — and why “ping works but the website doesn’t” points to a problem at Layer 4 or above.',
    },
  ],
  checkpoints: [
    {
      id: 'outermost',
      exceptVariants: ['ping'],
      match: { kind: 'transmit', device: 'PC-A', nth: 1 },
      prompt: 'PC-A’s SYN leaves the network card. Which header is on the outside of the PDU?',
      options: [
        { id: 'tcp', label: 'The TCP header' },
        { id: 'ip', label: 'The IP header' },
        { id: 'eth', label: 'The Ethernet header' },
      ],
      answer: (step) => (step.frame ? 'eth' : 'tcp'),
      explanation:
        'Encapsulation works from the top down, so the last header added — Ethernet, at Layer 2 — is on the outside. The receiver reads it first.',
    },
    {
      id: 'switch-depth',
      match: { kind: 'forward', device: 'SW1', nth: 1 },
      prompt: 'How far up the stack does SW1 go to decide where to send the frame?',
      options: [
        { id: 'l1', label: 'Layer 1 — it just repeats the bits' },
        { id: 'l2', label: 'Layer 2 — it reads the destination MAC' },
        { id: 'l3', label: 'Layer 3 — it reads the destination IP' },
        { id: 'l4', label: 'Layer 4 — it reads the port number' },
      ],
      answer: layerOption,
      explanation:
        'A Layer 2 switch reads the Ethernet header — the destination MAC — and nothing above it. (Repeating bits without reading them is what a hub did.)',
    },
    {
      id: 'router-depth',
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      prompt: 'How far up the stack does R1 go to forward this packet?',
      options: [
        { id: 'l2', label: 'Layer 2' },
        { id: 'l3', label: 'Layer 3' },
        { id: 'l4', label: 'Layer 4' },
        { id: 'l7', label: 'Layer 7' },
      ],
      answer: layerOption,
      explanation:
        'Routing decisions use the destination IP address in the Layer 3 header. Plain routers never need to read TCP or HTTP (firewalls and load balancers do — they go higher).',
    },
    {
      id: 'server-depth',
      match: { kind: 'app-data', device: 'SRV1', rule: 'http-response' },
      prompt: 'SRV1 receives the HTTP request. How far up its stack does it unwrap it?',
      options: [
        { id: 'l3', label: 'Layer 3' },
        { id: 'l4', label: 'Layer 4' },
        { id: 'l7', label: 'Layer 7 — the web server reads the request' },
      ],
      answer: layerOption,
      explanation:
        'The destination host unwraps every layer: the request is for its web server application at Layer 7.',
    },
  ],
  variants: [
    {
      id: 'ping',
      label: 'A ping instead of a web request',
      description: 'PC-A pings SRV1: ICMP has no transport layer.',
      actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: SRV, count: 1 } }],
      initial: WARM,
    },
  ],
});
