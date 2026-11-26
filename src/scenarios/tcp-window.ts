import { defineScenario, type Topology, type TraceStep } from '@/engine';
import { fileTransfer } from './topologies/file-transfer';

const BYTES = 16 * 1460;
const transfer = (extra: { initialCwndSegments?: number } = {}) => [
  {
    at: 0,
    device: 'PC-A',
    action: { type: 'tcp-transfer' as const, to: '192.168.10.100', port: 9000, bytes: BYTES, ...extra },
  },
];

const dropOnL1 =
  (n: number[]) =>
  (t: Topology): Topology => ({
    ...t,
    links: t.links.map((l) => (l.id === 'L1' ? { ...l, dropTcpData: n } : l)),
  });

const slowReader = (t: Topology): Topology => ({
  ...t,
  devices: t.devices.map((d) =>
    d.id === 'SRV1'
      ? {
          ...d,
          services: [
            { type: 'tcp-sink' as const, port: 9000, bufferBytes: 5840, readBytes: 2920, readEveryMs: 200 },
          ],
        }
      : d,
  ),
});

const cwndSegs = (s: TraceStep) => String(s.decision?.data?.cwndSegments ?? '');

/** Module 11 flagship: how much TCP sends, and what it does when data is lost or the receiver is slow. */
export const tcpWindow = defineScenario({
  id: 'tcp-window',
  title: 'TCP windows: slow start, flow control and retransmission',
  summary:
    'PC-A uploads a 23 KB file (16 segments) to SRV1. Watch how many segments TCP dares to send at once, how that grows, and what happens when a segment is lost or the receiver can’t keep up.',
  defaultLabel: 'Default: no loss, fast receiver',
  topology: fileTransfer,
  actions: transfer(),
  maxSteps: 1500,
  assumptions: [
    'Classic slow start from a congestion window of 1 segment (modern stacks start at 10 — try the what-if). Reno-style loss recovery. Every segment is acknowledged (no delayed ACKs); no SACK or window scaling.',
    'SRV1’s receive buffer is 65,535 bytes and its application reads data as soon as it arrives, unless a what-if says otherwise.',
    'The retransmission timeout starts at 1 second (RFC 6298); this model doesn’t measure the round-trip time to shorten it. Link delays are tiny, so a round trip here is about 0.2 ms.',
  ],
  narration: [
    {
      match: { kind: 'tcp', rule: 'tcp-accept' },
      title: 'The receiver announces its window',
      body: 'In the SYN-ACK, SRV1 advertises a **window** of 65,535 bytes: the free space in its receive buffer. PC-A may never have more unacknowledged data in flight than that — **flow control**, protecting the receiver.',
    },
    {
      match: { kind: 'tcp', rule: 'tcp-send', nth: 1 },
      exceptVariants: ['iw10'],
      title: 'Start small: cwnd = 1 segment',
      body: 'PC-A also keeps a private limit, the **congestion window** (cwnd), protecting the network: it doesn’t know how much the path can take, so it starts with one segment. It may send min(cwnd, window) = 1,460 bytes.',
    },
    {
      match: { kind: 'tcp', rule: 'tcp-send', nth: 3 },
      variants: ['default'],
      title: 'Slow start: doubling every round trip',
      body: 'Each ACK adds one segment to cwnd. One ACK came back, so cwnd is 2; two more come back, it becomes 4; then 8. The number of segments sent per round trip doubles — "slow" start is exponential growth, slow only compared with sending everything at once.',
    },
    {
      match: { kind: 'tcp', rule: 'tcp-fin' },
      variants: ['default', 'iw10'],
      title: 'Done',
      body: 'All 23,360 bytes acknowledged after a handful of round trips. On a real path with a 50 ms round trip, those round trips are the cost of slow start — which is why modern stacks start with 10 segments, and why one large connection beats many tiny ones.',
    },
    {
      variants: ['iw10'],
      match: { kind: 'tcp', rule: 'tcp-send', nth: 1 },
      title: 'Initial window of 10',
      body: 'RFC 6928 lets a sender start with about 10 segments (14,600 bytes). Most web pages’ first data fits in that first flight, saving several round trips. Linux, Windows and macOS all use it.',
    },
    {
      variants: ['loss-fast'],
      match: { kind: 'link-loss' },
      title: 'A segment is lost',
      body: 'The segment carrying bytes 7,301–8,760 is lost on the way to the switch (bit errors or a congested queue).',
    },
    {
      variants: ['loss-fast'],
      match: { kind: 'tcp', rule: 'tcp-out-of-order', nth: 1 },
      title: 'Duplicate ACKs',
      body: 'The next segment arrives with a gap before it. SRV1 holds it (no point throwing it away) but can only acknowledge contiguous data, so it repeats ACK 7,301: a **duplicate ACK**. Every later segment produces another.',
    },
    {
      variants: ['loss-fast'],
      match: { kind: 'tcp', rule: 'tcp-gap-filled' },
      title: 'Gap filled: the ACK jumps',
      body: 'The retransmitted segment fills the hole, so SRV1 can deliver everything it was holding and acknowledges up to byte 16,061 in one go. Only one segment had to be sent twice.',
    },
    {
      variants: ['loss-timeout'],
      match: { kind: 'link-loss' },
      title: 'The last segment is lost',
      body: 'This time the lost segment is the last one. Nothing comes after it, so there are no duplicate ACKs to warn PC-A.',
    },
    {
      variants: ['loss-timeout'],
      match: { kind: 'tcp', rule: 'tcp-rto' },
      title: 'One second of silence',
      body: 'Only the retransmission timer can rescue it: after the RTO (1 s here — nearly 5,000 round trips), PC-A resends. Timeouts are the expensive way to recover, and they also reset cwnd to one segment. Tail losses like this are why modern TCP adds tail-loss probes (RACK-TLP).',
    },
    {
      variants: ['slow-reader'],
      match: { kind: 'tcp', rule: 'tcp-in-order', device: 'SRV1', nth: 2 },
      title: 'The window shrinks',
      body: 'SRV1’s buffer is only 5,840 bytes (4 segments), and its application reads 2,920 bytes every 0.2 s. Data arrives faster than it is read, so every ACK advertises a smaller window.',
    },
    {
      variants: ['slow-reader'],
      match: { kind: 'tcp', rule: 'tcp-send-window-update', nth: 1 },
      title: 'Window update',
      body: 'The application reads 2,920 bytes, freeing room for two segments, and SRV1 says so with an ACK carrying the new window. PC-A sends exactly that much and stops again. The transfer runs at the speed of the slow reader, not the network — flow control at work. A capture showing "TCP ZeroWindow" points to a slow receiver, not a slow network.',
    },
  ],
  checkpoints: [
    {
      id: 'cwnd-after-ack',
      match: { kind: 'tcp', rule: 'tcp-send', nth: 2 },
      exceptVariants: ['iw10', 'slow-reader'],
      prompt:
        'PC-A started with cwnd = 1 segment, and the first segment has just been acknowledged. In slow start, how big is cwnd now?',
      options: [
        { id: '1', label: '1 segment — it never changes' },
        { id: '2', label: '2 segments — one more per ACK' },
        { id: '4', label: '4 segments' },
        { id: '44.9', label: 'The whole receive window (65,535 bytes)' },
      ],
      answer: cwndSegs,
      explanation:
        'In slow start, each ACK adds one MSS to cwnd. Every segment sent produces an ACK, so cwnd doubles every round trip: 1, 2, 4, 8…',
    },
    {
      id: 'fast-retransmit',
      variants: ['loss-fast'],
      match: { kind: 'tcp', rule: 'tcp-fast-retransmit' },
      prompt: 'PC-A has now received three duplicate ACKs, all asking for byte 7,301. What does it do?',
      options: [
        { id: 'fast', label: 'Resends that segment immediately and halves cwnd' },
        { id: 'wait', label: 'Waits for the retransmission timer' },
        { id: 'all', label: 'Resends everything from byte 7,301 onwards' },
        { id: 'reset', label: 'Resets the connection' },
      ],
      answer: (s) => (s.decision?.rule === 'tcp-fast-retransmit' ? 'fast' : 'wait'),
      explanation:
        'Three duplicate ACKs mean data is still flowing but one segment is missing: fast retransmit resends it straight away, and TCP treats it as mild congestion — cwnd is halved rather than reset.',
    },
    {
      id: 'tail-loss',
      variants: ['loss-timeout'],
      match: { kind: 'tcp', rule: 'tcp-rto' },
      prompt: 'The last segment was lost. How does PC-A find out?',
      options: [
        { id: 'timeout', label: 'Its retransmission timer expires' },
        { id: 'dupacks', label: 'Three duplicate ACKs' },
        { id: 'nak', label: 'SRV1 sends a negative acknowledgement' },
        { id: 'icmp', label: 'The switch sends an ICMP error' },
      ],
      answer: (s) => (s.decision?.rule === 'tcp-rto' ? 'timeout' : 'dupacks'),
      explanation:
        'Duplicate ACKs need later segments to arrive. With the last segment lost there are none, so only the RTO can trigger the retransmission. TCP has no negative acknowledgements, and switches don’t report losses.',
    },
    {
      id: 'zero-window',
      variants: ['slow-reader'],
      match: { kind: 'tcp', rule: 'tcp-zero-window', nth: 1 },
      prompt: 'SRV1 advertises a window of 0. What does PC-A do?',
      options: [
        { id: 'wait', label: 'Stops sending until SRV1 announces free space' },
        { id: 'halve', label: 'Halves cwnd and keeps sending' },
        { id: 'retransmit', label: 'Retransmits the last segment' },
        { id: 'close', label: 'Closes the connection' },
      ],
      answer: (s) => (s.decision?.rule === 'tcp-zero-window' ? 'wait' : 'halve'),
      explanation:
        'A zero window is flow control, not congestion: nothing was lost and cwnd is untouched. The sender waits for a window update (and, in real stacks, sends occasional zero-window probes in case that update is lost).',
    },
  ],
  variants: [
    {
      id: 'iw10',
      label: 'Modern initial window (10 segments)',
      description: 'cwnd starts at 10 segments (RFC 6928).',
      actions: transfer({ initialCwndSegments: 10 }),
    },
    {
      id: 'loss-fast',
      label: 'Segment 6 lost (fast retransmit)',
      description: 'The 6th data segment is lost between PC-A and SW1.',
      patchTopology: dropOnL1([6]),
    },
    {
      id: 'loss-timeout',
      label: 'Last segment lost (timeout)',
      description: 'The 16th (last) data segment is lost between PC-A and SW1.',
      patchTopology: dropOnL1([16]),
    },
    {
      id: 'slow-reader',
      label: 'Slow receiving application',
      description: 'SRV1: 5,840-byte buffer; the application reads 2,920 bytes every 0.2 s.',
      patchTopology: slowReader,
    },
  ],
});
