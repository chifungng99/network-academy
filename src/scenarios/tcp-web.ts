import { defineScenario, type Topology } from '@/engine';
import { officeWeb } from './topologies/office-web';

const noWebServer = (t: Topology): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === 'WEB1' ? { ...d, services: [] } : d)),
});

export const tcpWeb = defineScenario({
  id: 'tcp-handshake',
  title: 'A TCP connection, start to finish',
  summary:
    'PC-A’s browser fetches a page from WEB1 on the same LAN: the three-way handshake, an HTTP request and response with real sequence and acknowledgement numbers, and the four-way close.',
  topology: officeWeb,
  actions: [{ at: 0, device: 'PC-A', action: { type: 'http-get', url: 'http://192.168.10.80/' } }],
  assumptions: [
    'PC-A and WEB1 are on the same subnet (no router), and every cache starts empty, so ARP happens first.',
    'The browser uses plain HTTP/1.1 on port 80 with “Connection: close”. Real sites use HTTPS (TLS on port 443) and keep connections open for reuse — covered in the web request journey.',
    'No packet loss, so no retransmissions. The server acknowledges the request together with its response (a “delayed ACK”) rather than in a separate segment.',
    'Sequence numbers start at random values; the packet list shows them relative to the first SYN, as Wireshark does. The packet inspector shows the real 32-bit values.',
    'After the first packet in each direction, a device’s routine route/ARP-cache lookups are folded into its transmit step to keep the trace readable.',
  ],
  narration: [
    {
      match: { kind: 'app', device: 'PC-A' },
      title: 'The browser needs a connection first',
      body: 'HTTP runs on top of **TCP**, which provides a reliable, ordered byte stream between two programs. Before a single byte of the web page can be requested, the two machines must set up a TCP connection.',
    },
    {
      match: { kind: 'tcp', device: 'PC-A', rule: 'tcp-active-open' },
      title: 'Step 1: SYN',
      body: 'PC-A picks an **ephemeral source port** and a random **initial sequence number (ISN)**, and sends a segment with the **SYN** flag: “I want to talk; my numbering starts here.”\n\nThe connection is identified by four values — source IP, source port, destination IP, destination port. That 4-tuple is what firewalls and NAT devices track.',
    },
    {
      match: { kind: 'tcp', device: 'WEB1', rule: 'tcp-passive-open' },
      title: 'Step 2: SYN-ACK',
      body: 'A web server is **listening** on port 80, so WEB1 accepts. Its reply carries two flags: **SYN** (here is *my* starting number) and **ACK** (I got yours). Its acknowledgement number is PC-A’s ISN + 1, because the SYN itself “uses up” one sequence number.',
    },
    {
      match: { kind: 'tcp', device: 'PC-A', rule: 'tcp-established-client' },
      title: 'Step 3: ACK — connection established',
      body: 'PC-A acknowledges WEB1’s SYN. Three segments, one round trip and a half, and both sides know each other’s numbering. Look at the packet list: Seq=0, then Seq=0/Ack=1, then Seq=1/Ack=1.',
    },
    {
      match: { kind: 'app-data', device: 'PC-A', rule: 'http-request' },
      title: 'Data at last: the HTTP request',
      body: 'Now the browser’s request can flow. Open it in the inspector: Ethernet → IPv4 → TCP → HTTP. The TCP header says where these bytes fit in the stream (relative Seq=1); the HTTP text says what the browser wants.',
    },
    {
      match: { kind: 'app-data', device: 'WEB1', rule: 'http-response' },
      title: 'Response — and an acknowledgement',
      body: 'WEB1 replies “200 OK” with the page. Look at its **Ack** number in the packet list: 1 + the length of the request. TCP acknowledges *bytes*, not packets — “I have everything up to here; send byte N next.”',
    },
    {
      match: { kind: 'complete', device: 'PC-A', rule: 'http-received' },
      title: 'The page arrives',
      body: 'One segment is enough for this tiny page. A real page would be split into many segments of up to the MSS (1460 bytes on Ethernet), each acknowledged, with TCP re-sending anything lost.',
    },
    {
      match: { kind: 'tcp', device: 'PC-A', rule: 'tcp-active-close' },
      title: 'Closing: FIN',
      body: 'Each direction is closed separately. PC-A sends **FIN** (“I’ve finished sending”), which also acknowledges the response. Like SYN, a FIN consumes one sequence number.',
    },
    {
      match: { kind: 'tcp', device: 'WEB1', rule: 'tcp-passive-close' },
      title: 'The server closes too',
      body: 'WEB1 acknowledges PC-A’s FIN and sends its own FIN in the same segment. Many captures show this as two separate segments (ACK, then FIN) — both are normal.',
    },
    {
      match: { kind: 'tcp', device: 'PC-A', rule: 'tcp-time-wait' },
      title: 'TIME-WAIT',
      body: 'The side that closed **first** sends the final ACK and lingers in **TIME-WAIT** for twice the maximum segment lifetime. If that ACK were lost, WEB1 would re-send its FIN and PC-A could still answer.\n\nRun `netstat -an` (Windows) or `ss -tan` (Linux/macOS) on a busy machine and you will see these TIME_WAIT entries.',
    },
    {
      match: { kind: 'tcp', device: 'WEB1', rule: 'tcp-closed' },
      title: 'Closed',
      body: 'WEB1 receives the last ACK and forgets the connection. In total: 3 segments to open, 2 to exchange data (plus ACKs), and 3 to close — overhead that HTTP keep-alive, HTTP/2 multiplexing and QUIC all try to avoid.',
    },
    {
      variants: ['port-closed'],
      match: { kind: 'tcp', device: 'WEB1', rule: 'tcp-refused' },
      title: 'Nothing listening: RST',
      body: 'The web service is stopped, so nothing owns port 80. WEB1’s operating system answers the SYN at once with **RST** — “connection refused”.\n\nCompare a firewall that silently **drops** the SYN: the client hears nothing and keeps retrying until it times out. *Refused* (fast) versus *timed out* (slow) is one of the most useful clues when troubleshooting — and the same difference is how port scanners classify ports as **closed** or **filtered**.',
    },
  ],
  checkpoints: [
    {
      id: 'syn-ack-number',
      match: { kind: 'tcp', device: 'WEB1', rule: 'tcp-passive-open' },
      prompt: 'PC-A’s SYN has (relative) Seq=0. What acknowledgement number will WEB1’s SYN-ACK carry?',
      options: [
        { id: '0', label: 'Ack=0' },
        { id: '1', label: 'Ack=1' },
        { id: '1460', label: 'Ack=1460 (the MSS)' },
        { id: 'none', label: 'No acknowledgement — the ACK flag is only set after the handshake' },
      ],
      answer: (step) => (step.decision?.rule === 'tcp-passive-open' ? '1' : 'none'),
      explanation:
        'The SYN occupies one sequence number, so the next byte WEB1 expects from PC-A is ISN + 1 — relative 1. The SYN-ACK has the ACK flag set.',
    },
    {
      id: 'response-ack',
      match: { kind: 'app-data', device: 'WEB1', rule: 'http-response' },
      prompt:
        'PC-A’s HTTP request started at relative Seq=1. What acknowledgement number will WEB1’s response carry?',
      options: [
        { id: 'same', label: 'Ack=1 — nothing new has arrived since the handshake' },
        { id: 'next', label: 'Ack = 1 + the request’s length in bytes' },
        { id: 'one-more', label: 'Ack=2 — one more segment received' },
      ],
      answer: (step) =>
        step.frame &&
        step.frame.payload.kind === 'ipv4' &&
        step.frame.payload.payload.kind === 'tcp' &&
        step.frame.payload.payload.app
          ? 'next'
          : 'same',
      explanation:
        'TCP acknowledges bytes, not segments. The response says “I have everything up to byte 1 + length; send the byte after that next.”',
    },
    {
      id: 'who-time-wait',
      match: { kind: 'tcp', rule: 'tcp-time-wait' },
      prompt: 'Which side of the connection ends up in TIME-WAIT?',
      options: [
        { id: 'client', label: 'PC-A — the side that closed first' },
        { id: 'server', label: 'WEB1 — the server always waits' },
        { id: 'both', label: 'Both' },
        { id: 'neither', label: 'Neither — FIN closes the connection immediately' },
      ],
      answer: (step) => (step.device === 'PC-A' ? 'client' : 'server'),
      explanation:
        'TIME-WAIT belongs to whichever side sends the first FIN (the “active close”). Here that is the browser, because it asked for Connection: close and closed after reading the page.',
    },
    {
      id: 'closed-port',
      match: { kind: 'tcp', device: 'WEB1', rule: 'tcp-refused' },
      prompt:
        'The web service on WEB1 is stopped: nothing listens on port 80. What does WEB1 send back to PC-A’s SYN?',
      options: [
        { id: 'syn-ack', label: 'SYN-ACK — the OS completes the handshake anyway' },
        { id: 'rst', label: 'RST — connection refused' },
        { id: 'nothing', label: 'Nothing — PC-A times out' },
        { id: 'icmp', label: 'ICMP Port Unreachable' },
      ],
      answer: (step) => (step.decision?.rule === 'tcp-refused' ? 'rst' : 'syn-ack'),
      explanation:
        'A host with no listener on a TCP port answers with RST. (ICMP Port Unreachable is the equivalent for UDP; silence usually means a firewall dropped the packet.)',
    },
  ],
  variants: [
    {
      id: 'warm',
      label: 'ARP already done',
      description: 'PC-A and WEB1 already know each other’s MAC addresses: only TCP and HTTP remain.',
      initial: {
        arp: {
          'PC-A': [{ ip: '192.168.10.80', mac: '00:1a:a0:10:00:50', iface: 'eth0', type: 'dynamic' }],
          WEB1: [{ ip: '192.168.10.10', mac: '00:1a:a0:10:00:0a', iface: 'eth0', type: 'dynamic' }],
        },
        mac: {
          SW1: [
            { mac: '00:1a:a0:10:00:0a', vlan: 1, port: 'Gi1/0/1', type: 'dynamic' },
            { mac: '00:1a:a0:10:00:50', vlan: 1, port: 'Gi1/0/2', type: 'dynamic' },
          ],
        },
      },
    },
    {
      id: 'port-closed',
      label: 'The web service is stopped',
      description: 'WEB1 is up and reachable, but nothing is listening on TCP port 80.',
      patchTopology: noWebServer,
      assumptions: ['WEB1 has no service listening on port 80 (e.g. the web server process has crashed).'],
    },
  ],
});
