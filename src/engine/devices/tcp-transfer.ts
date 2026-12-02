/**
 * Bulk TCP transfers (a file upload to a `tcp-sink` service) with the mechanisms the simple
 * request/response connections in host-apps.ts leave out:
 *
 *   FLOW CONTROL       — the receiver advertises its free buffer space (the window); the sender never
 *                        has more unacknowledged data in flight than that. A slow application fills
 *                        the buffer, the window falls to zero and the sender waits for a window update.
 *   CONGESTION CONTROL — the sender's own limit, the congestion window (cwnd): slow start (+1 MSS per
 *                        ACK, so it doubles every round trip) up to ssthresh, then congestion
 *                        avoidance (about +1 MSS per round trip). In flight ≤ min(cwnd, rwnd).
 *   RETRANSMISSION     — three duplicate ACKs trigger a fast retransmit (ssthresh = cwnd = flight/2,
 *                        Reno-style); otherwise the retransmission timeout (RTO, 1 s initially, doubling)
 *                        fires and cwnd falls back to 1 MSS.
 *
 * Simplifications (scenario assumptions and ACCURACY.md): every segment is acknowledged (no
 * delayed ACKs); no SACK, window scaling, timestamps, persist timer or RTT measurement (RTO stays at
 * its initial 1 s and doubles on back-off); fast recovery without window inflation; relative
 * sequence numbers in the trace text.
 */
import type { Ipv4 } from '../addressing/ipv4';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, HostState, InterfaceSpec, StateChange, TcpFlow } from '../core/types';
import type { EthernetFrame, Ipv4Packet, TcpFlags, TcpSegment } from '../pdu/types';
import { buildIp, primaryIface, sendIp, setHost } from './host-ip';
import { parseCidr } from '../addressing/ipv4';

const MSS = 1460;
const RTO_INITIAL = 1000;
const DEFAULT_BUFFER = 65535;

const hostOf = (ctx: SimContext, d: DeviceSpec) => ctx.state<HostState>(d.id);
const flowsOf = (ctx: SimContext, d: DeviceSpec) => hostOf(ctx, d).flows ?? [];
const myIp = (d: DeviceSpec): Ipv4 => parseCidr(primaryIface(d).ip).address;
const segs = (bytes: number) => Math.round((bytes / MSS) * 10) / 10;
const fmtSegs = (bytes: number) => `${segs(bytes)} MSS`;

function findFlow(ctx: SimContext, d: DeviceSpec, localPort: number, remoteIp: Ipv4, remotePort: number) {
  return flowsOf(ctx, d).find(
    (f) => f.localPort === localPort && f.remoteIp === remoteIp && f.remotePort === remotePort,
  );
}

function saveFlow(ctx: SimContext, d: DeviceSpec, f: TcpFlow) {
  const others = flowsOf(ctx, d).filter(
    (x) => !(x.localPort === f.localPort && x.remoteIp === f.remoteIp && x.remotePort === f.remotePort),
  );
  setHost(ctx, d, { flows: [...others, f] });
}

const sinkOf = (d: DeviceSpec, port: number) => {
  const s = d.services?.find((x) => x.type === 'tcp-sink' && x.port === port);
  return s?.type === 'tcp-sink' ? s : undefined;
};

function segment(f: TcpFlow, flags: TcpFlags, seqRel: number, data = 0, window?: number): TcpSegment {
  return {
    kind: 'tcp',
    srcPort: f.localPort,
    dstPort: f.remotePort,
    seq: (f.iss + 1 + seqRel) >>> 0,
    ack: flags.ack ? (f.irs + 1 + f.rcvNxt) >>> 0 : 0,
    flags,
    window: Math.min(65535, window ?? (f.role === 'receiver' ? f.bufferSize - f.buffered : DEFAULT_BUFFER)),
    mss: flags.syn ? MSS : undefined,
    data: data || undefined,
  };
}

function emit(ctx: SimContext, d: DeviceSpec, f: TcpFlow, seg: TcpSegment) {
  sendIp(ctx, d, buildIp(ctx, d, myIp(d), f.remoteIp, seg), true);
}

function armRto(ctx: SimContext, d: DeviceSpec, f: TcpFlow): TcpFlow {
  const g = { ...f, rtoSince: ctx.now };
  ctx.schedule(g.rto, d.id, { type: 'tcp-rto', localPort: f.localPort, since: ctx.now });
  return g;
}

const change = (d: DeviceSpec, f: TcpFlow, after: string): StateChange => ({
  device: d.id,
  table: 'tcp-flow',
  op: 'update',
  key: `${f.localPort} ↔ ${f.remoteIp}:${f.remotePort}`,
  after,
});

// ── Sender ──────────────────────────────────────────────────────────────

export function startTransfer(
  ctx: SimContext,
  d: DeviceSpec,
  a: { to: Ipv4; port: number; bytes: number; initialCwndSegments?: number; srcPort?: number },
) {
  if (!d.interfaces.some((i) => i.ip)) {
    setHost(ctx, d, { console: [...hostOf(ctx, d).console, 'Copy failed: the network is unreachable.'] });
    ctx.step({
      device: d.id,
      kind: 'app',
      layer: 7,
      summary: `${d.label} can't start the transfer: it has no IP address`,
      decision: {
        rule: 'no-address',
        detail:
          "The network adapter has no IPv4 address (DHCP hasn't completed), so the operating system can't open a TCP connection at all.",
      },
    });
    return;
  }
  const s = hostOf(ctx, d);
  const localPort = a.srcPort ?? s.nextPort;
  setHost(ctx, d, { nextPort: Math.max(s.nextPort, localPort) + 1 });
  const f: TcpFlow = {
    role: 'sender',
    localPort,
    remoteIp: a.to,
    remotePort: a.port,
    state: 'SYN-SENT',
    iss: ctx.rng.int(0x10000000, 0x7fffffff),
    irs: 0,
    mss: MSS,
    total: a.bytes,
    sndUna: 0,
    sndNxt: 0,
    cwnd: (a.initialCwndSegments ?? 1) * MSS,
    ssthresh: 64 * 1024,
    rwnd: DEFAULT_BUFFER,
    dupAcks: 0,
    rto: RTO_INITIAL,
    rtoSince: -1,
    retransmissions: 0,
    rcvNxt: 0,
    bufferSize: DEFAULT_BUFFER,
    buffered: 0,
    ooo: [],
    delivered: 0,
  };
  saveFlow(ctx, d, f);
  ctx.step({
    device: d.id,
    kind: 'app',
    layer: 7,
    summary: `${d.label} starts sending a ${a.bytes.toLocaleString('en-GB')}-byte file to ${a.to}:${a.port}`,
    decision: {
      rule: 'tcp-transfer-start',
      detail: `${Math.ceil(a.bytes / MSS)} segments of up to ${MSS} bytes (the MSS) once the connection is open. The congestion window starts at ${a.initialCwndSegments ?? 1} segment${(a.initialCwndSegments ?? 1) > 1 ? 's' : ''}${(a.initialCwndSegments ?? 1) === 10 ? ' — the modern default (RFC 6928)' : ' — classic slow start, which makes the doubling easy to see (modern stacks start at 10)'}.`,
    },
  });
  emit(ctx, d, f, segment(f, { syn: true }, -1));
}

/** Sends as much new data as min(cwnd, rwnd) allows. Returns the number of segments sent. */
function trySend(ctx: SimContext, d: DeviceSpec, f0: TcpFlow, reason: string): TcpFlow {
  let f = f0;
  const sent: string[] = [];
  const queue: TcpSegment[] = [];
  const limit = Math.min(f.cwnd, f.rwnd);
  while (f.sndNxt < f.total) {
    const len = Math.min(f.mss, f.total - f.sndNxt);
    if (f.sndNxt - f.sndUna + len > limit) break;
    queue.push(segment(f, { ack: true, psh: f.sndNxt + len >= f.total }, f.sndNxt, len));
    sent.push(`${f.sndNxt + 1}–${f.sndNxt + len}`);
    f = { ...f, sndNxt: f.sndNxt + len };
  }
  const flight = f.sndNxt - f.sndUna;
  if (queue.length && f.rtoSince < 0) f = armRto(ctx, d, f);
  saveFlow(ctx, d, f);
  if (queue.length || (f.rwnd === 0 && f.sndNxt < f.total)) {
    const zero = f.rwnd === 0 && !queue.length;
    ctx.step({
      device: d.id,
      kind: 'tcp',
      layer: 4,
      summary: zero
        ? `${d.label} must stop: the receiver's window is 0`
        : `${d.label} sends ${queue.length} segment${queue.length > 1 ? 's' : ''} (bytes ${sent[0]!.split('–')[0]}–${sent.at(-1)!.split('–')[1]}) — cwnd ${fmtSegs(f.cwnd)}, window ${f.rwnd.toLocaleString('en-GB')} bytes`,
      decision: {
        rule: zero ? 'tcp-zero-window' : 'tcp-send',
        detail: zero
          ? `The receiver has advertised a window of 0: its buffer is full because its application hasn't read the data yet. Flow control says the sender may not send anything until the receiver announces free space (a window update). Nothing is lost — the connection just pauses.`
          : `${reason} TCP may have at most min(cwnd, rwnd) = min(${f.cwnd.toLocaleString('en-GB')}, ${f.rwnd.toLocaleString('en-GB')}) = ${limit.toLocaleString('en-GB')} bytes unacknowledged. Now ${flight.toLocaleString('en-GB')} bytes are in flight. ${f.cwnd < f.ssthresh ? 'In slow start, every ACK adds one MSS to cwnd — so it doubles every round trip.' : 'Above ssthresh, in congestion avoidance, cwnd grows by about one MSS per round trip.'}`,
        data: {
          segments: queue.length,
          cwnd: f.cwnd,
          cwndSegments: segs(f.cwnd),
          rwnd: f.rwnd,
          flight,
          ssthresh: f.ssthresh,
        },
      },
      changes: [change(d, f, `cwnd ${fmtSegs(f.cwnd)}, in flight ${flight}`)],
    });
  }
  for (const seg of queue) emit(ctx, d, f, seg);
  return f;
}

function retransmit(f: TcpFlow): TcpSegment {
  const len = Math.min(f.mss, f.total - f.sndUna);
  return segment(f, { ack: true }, f.sndUna, len);
}

export function rtoExpired(ctx: SimContext, d: DeviceSpec, localPort: number, since: number) {
  const f0 = flowsOf(ctx, d).find((x) => x.role === 'sender' && x.localPort === localPort);
  if (!f0 || f0.rtoSince !== since || f0.sndUna >= f0.total) return;
  const flight = f0.sndNxt - f0.sndUna;
  let f: TcpFlow = {
    ...f0,
    ssthresh: Math.max(Math.floor(flight / 2), 2 * f0.mss),
    cwnd: f0.mss,
    rto: f0.rto * 2,
    sndNxt: f0.sndUna,
    dupAcks: 0,
    recover: undefined,
    retransmissions: f0.retransmissions + 1,
    rtoSince: -1,
  };
  const seg = retransmit(f);
  f = { ...f, sndNxt: f.sndUna + (seg.data ?? 0) };
  f = armRto(ctx, d, f);
  saveFlow(ctx, d, f);
  ctx.step({
    device: d.id,
    kind: 'tcp',
    layer: 4,
    summary: `Retransmission timeout: no ACK for byte ${f.sndUna + 1} after ${f0.rto / 1000} s — ${d.label} resends it and drops cwnd to 1 MSS`,
    decision: {
      rule: 'tcp-rto',
      detail: `The retransmission timer (RTO, ${f0.rto / 1000} s) expired with data still unacknowledged, and no duplicate ACKs came to warn earlier — typical when the last segments of a transfer are lost, because no later segments arrive to trigger them. TCP assumes serious congestion: ssthresh = half the data in flight (${f.ssthresh.toLocaleString('en-GB')} bytes), cwnd = 1 MSS (back to slow start), and the RTO doubles to ${f.rto / 1000} s in case the network is badly overloaded.`,
      data: { cwnd: f.cwnd, ssthresh: f.ssthresh },
    },
    changes: [change(d, f, `RTO — cwnd 1 MSS, ssthresh ${f.ssthresh}`)],
  });
  emit(ctx, d, f, seg);
}

function senderInput(ctx: SimContext, d: DeviceSpec, f0: TcpFlow, seg: TcpSegment, base: StepBase) {
  // SYN-ACK
  if (seg.flags.syn && seg.flags.ack && f0.state === 'SYN-SENT') {
    let f: TcpFlow = {
      ...f0,
      state: 'ESTABLISHED',
      irs: seg.seq,
      rwnd: seg.window,
      mss: Math.min(MSS, seg.mss ?? MSS),
    };
    saveFlow(ctx, d, f);
    ctx.step({
      ...base,
      kind: 'tcp',
      layer: 4,
      summary: `${d.label}: SYN-ACK received — connection open; the receiver's window is ${seg.window.toLocaleString('en-GB')} bytes`,
      decision: {
        rule: 'tcp-established',
        detail: `The receiver announced its window (free buffer space): ${seg.window.toLocaleString('en-GB')} bytes. That is the flow-control limit. The sender also keeps its own, private limit — the congestion window — which starts small because it knows nothing about the network yet.`,
      },
    });
    emit(ctx, d, f, segment(f, { ack: true }, 0));
    f = trySend(
      ctx,
      d,
      flowsOf(ctx, d).find((x) => x.localPort === f.localPort && x.role === 'sender')!,
      'The connection is open.',
    );
    return;
  }
  // FIN-ACK from the receiver after our FIN
  if (seg.flags.fin && (f0.state === 'FIN-WAIT-1' || f0.state === 'FIN-WAIT-2')) {
    const f: TcpFlow = { ...f0, state: 'TIME-WAIT', rcvNxt: f0.rcvNxt + 1 };
    saveFlow(ctx, d, f);
    ctx.step({
      ...base,
      kind: 'tcp',
      layer: 4,
      summary: `${d.label} acknowledges the receiver's FIN — TIME-WAIT; the transfer is complete`,
      decision: {
        rule: 'tcp-closed',
        detail: `All ${f.total.toLocaleString('en-GB')} bytes were acknowledged${f.retransmissions ? ` (${f.retransmissions} retransmission${f.retransmissions > 1 ? 's' : ''} along the way)` : ''}. Both sides have sent FIN, so the connection is closed; ${d.label} waits in TIME-WAIT in case its last ACK is lost.`,
      },
    });
    emit(ctx, d, f, segment(f, { ack: true }, f.total + 1));
    return;
  }
  if (!seg.flags.ack) return;
  const ackRel = ((seg.ack - f0.iss - 1) >>> 0) | 0;
  // Our FIN acknowledged
  if (f0.state === 'FIN-WAIT-1' && ackRel === f0.total + 1) {
    saveFlow(ctx, d, { ...f0, state: 'FIN-WAIT-2' });
    return;
  }
  if (f0.state !== 'ESTABLISHED') return;

  // New data acknowledged
  if (ackRel > f0.sndUna) {
    const acked = ackRel - f0.sndUna;
    let f: TcpFlow = {
      ...f0,
      sndUna: ackRel,
      sndNxt: Math.max(f0.sndNxt, ackRel),
      rwnd: seg.window,
      dupAcks: 0,
    };
    let how: string;
    if (f0.recover !== undefined) {
      if (ackRel >= f0.recover) {
        f = { ...f, cwnd: f.ssthresh, recover: undefined };
        how = `The retransmission filled the gap: this ACK covers everything sent before the loss. Fast recovery ends with cwnd = ssthresh = ${fmtSegs(f.cwnd)} — half what it was, not back to 1 MSS.`;
      } else how = 'A partial ACK: more of the data sent before the loss is still missing.';
    } else if (f.cwnd < f.ssthresh) {
      f = { ...f, cwnd: f.cwnd + f.mss };
      how = `Slow start: cwnd grows by one MSS for this ACK, to ${fmtSegs(f.cwnd)}.`;
    } else {
      f = { ...f, cwnd: f.cwnd + Math.max(1, Math.floor((f.mss * f.mss) / f.cwnd)) };
      how = `Congestion avoidance: cwnd grows by MSS²/cwnd, about one MSS per round trip — now ${fmtSegs(f.cwnd)}.`;
    }
    f = { ...f, rtoSince: -1, rto: RTO_INITIAL };
    if (f.sndUna < f.sndNxt) f = armRto(ctx, d, f);
    saveFlow(ctx, d, f);
    ctx.step({
      ...base,
      kind: 'tcp',
      layer: 4,
      summary: `${d.label} receives ACK ${ackRel + 1}: ${acked.toLocaleString('en-GB')} more bytes acknowledged — cwnd ${fmtSegs(f.cwnd)}`,
      decision: {
        rule: 'tcp-ack',
        detail: `The ACK number means "I have everything before byte ${ackRel + 1}". ${how} The receiver's window is now ${seg.window.toLocaleString('en-GB')} bytes.`,
        data: { cwnd: f.cwnd, cwndSegments: segs(f.cwnd), rwnd: f.rwnd },
      },
    });
    if (f.sndUna >= f.total) return finish(ctx, d, f);
    trySend(ctx, d, f, 'The ACK freed room in the window.');
    return;
  }

  // Window update (same ACK, different window, nothing in flight)
  if (ackRel === f0.sndUna && seg.window !== f0.rwnd && f0.sndNxt === f0.sndUna) {
    const f = { ...f0, rwnd: seg.window };
    saveFlow(ctx, d, f);
    ctx.step({
      ...base,
      kind: 'tcp',
      layer: 4,
      summary: `${d.label} receives a window update: the receiver has ${seg.window.toLocaleString('en-GB')} bytes free`,
      decision: {
        rule: 'tcp-window-update',
        detail:
          'The receiving application has read some data, freeing buffer space, so the receiver tells the sender with an ACK carrying the new window. The sender may continue.',
      },
    });
    trySend(ctx, d, f, 'The window has opened again.');
    return;
  }

  // Duplicate ACK
  if (ackRel === f0.sndUna && f0.sndNxt > f0.sndUna && !seg.data) {
    const dup = f0.dupAcks + 1;
    if (dup === 3 && f0.recover === undefined) {
      const flight = f0.sndNxt - f0.sndUna;
      const ssthresh = Math.max(Math.floor(flight / 2), 2 * f0.mss);
      let f: TcpFlow = {
        ...f0,
        dupAcks: dup,
        ssthresh,
        cwnd: ssthresh,
        recover: f0.sndNxt,
        retransmissions: f0.retransmissions + 1,
        rwnd: seg.window,
      };
      f = armRto(ctx, d, { ...f, rtoSince: -1 });
      saveFlow(ctx, d, f);
      const rs = retransmit(f);
      ctx.step({
        ...base,
        kind: 'tcp',
        layer: 4,
        summary: `Third duplicate ACK for byte ${ackRel + 1} — fast retransmit: ${d.label} resends it at once and halves cwnd to ${fmtSegs(ssthresh)}`,
        decision: {
          rule: 'tcp-fast-retransmit',
          detail: `Three ACKs in a row asking for the same byte mean later segments are arriving but one in the middle is missing. Rather than wait for the ${f0.rto / 1000}-second timer, TCP resends the missing segment now (fast retransmit, RFC 5681) and treats the loss as a sign of mild congestion: ssthresh and cwnd become half the data in flight (${ssthresh.toLocaleString('en-GB')} bytes).`,
          data: { cwnd: f.cwnd, ssthresh },
        },
        changes: [change(d, f, `fast retransmit — cwnd ${fmtSegs(ssthresh)}`)],
      });
      emit(ctx, d, f, rs);
      return;
    }
    saveFlow(ctx, d, { ...f0, dupAcks: dup, rwnd: seg.window });
    ctx.step({
      ...base,
      kind: 'tcp',
      layer: 4,
      summary: `${d.label} receives duplicate ACK #${dup} — still asking for byte ${ackRel + 1}`,
      decision: {
        rule: 'tcp-dup-ack',
        detail: `The receiver is getting segments, but not the one starting at byte ${ackRel + 1}, so it repeats its last ACK. ${dup < 3 ? `TCP waits for three duplicates before acting, since segments can also just arrive out of order.` : ''}`,
        data: { dupAcks: dup },
      },
    });
  }
}

function finish(ctx: SimContext, d: DeviceSpec, f0: TcpFlow) {
  const f: TcpFlow = { ...f0, state: 'FIN-WAIT-1', rtoSince: -1 };
  saveFlow(ctx, d, f);
  ctx.step({
    device: d.id,
    kind: 'tcp',
    layer: 4,
    summary: `${d.label}: all ${f.total.toLocaleString('en-GB')} bytes acknowledged — it closes its side with FIN`,
    decision: {
      rule: 'tcp-fin',
      detail:
        'Every byte has been acknowledged, so the sender has nothing left to send and closes its direction of the connection.',
    },
  });
  emit(ctx, d, f, segment(f, { fin: true, ack: true }, f.total));
}

// ── Receiver ────────────────────────────────────────────────────────────

type StepBase = { device: string; ingress: string; frame: EthernetFrame };

function receiverInput(ctx: SimContext, d: DeviceSpec, f0: TcpFlow, seg: TcpSegment, base: StepBase) {
  if (seg.flags.fin) {
    const f: TcpFlow = { ...f0, state: 'LAST-ACK', rcvNxt: f0.rcvNxt + 1 };
    saveFlow(ctx, d, f);
    ctx.step({
      ...base,
      kind: 'tcp',
      layer: 4,
      summary: `${d.label} receives the sender's FIN: all ${f0.delivered.toLocaleString('en-GB')} bytes arrived; it closes too (FIN-ACK)`,
      decision: {
        rule: 'tcp-fin-received',
        detail:
          'The file is complete. The receiver acknowledges the FIN and sends its own in the same segment.',
      },
    });
    emit(ctx, d, f, segment(f, { fin: true, ack: true }, 0));
    return;
  }
  const len = seg.data ?? 0;
  if (!len) {
    if (f0.state === 'SYN-RECEIVED') saveFlow(ctx, d, { ...f0, state: 'ESTABLISHED' });
    if (f0.state === 'LAST-ACK') {
      saveFlow(ctx, d, { ...f0, state: 'CLOSED' });
      ctx.step({
        ...base,
        kind: 'tcp',
        layer: 4,
        summary: `${d.label} receives the last ACK — connection closed`,
        decision: {
          rule: 'tcp-receiver-closed',
          detail:
            'Its FIN has been acknowledged, so the receiver frees the connection at once (only the side that closed first waits in TIME-WAIT).',
        },
      });
    }
    return;
  }
  const start = ((seg.seq - f0.irs - 1) >>> 0) | 0;
  const sink = sinkOf(d, f0.localPort);
  const readsAll = !sink?.readBytes;
  let f: TcpFlow = { ...f0, state: 'ESTABLISHED' };
  let what: string;
  let rule: string;
  if (start === f.rcvNxt) {
    let next = start + len;
    let filled = 0;
    let ooo = [...f.ooo].sort((a, b) => a[0] - b[0]);
    while (ooo.length && ooo[0]![0] <= next) {
      next = Math.max(next, ooo[0]![1]);
      filled += 1;
      ooo = ooo.slice(1);
    }
    const added = next - f.rcvNxt;
    f = {
      ...f,
      rcvNxt: next,
      ooo,
      delivered: f.delivered + added,
      buffered: readsAll ? 0 : f.buffered + added,
    };
    rule = filled ? 'tcp-gap-filled' : 'tcp-in-order';
    what = filled
      ? `This is the missing segment. With it, the ${filled} segment${filled > 1 ? 's' : ''} held out of order can be delivered too, so the ACK jumps ahead to byte ${next + 1}.`
      : `In order: bytes ${start + 1}–${start + len}. ${d.label} acknowledges with ACK ${next + 1} ("send me byte ${next + 1} next").`;
  } else if (start > f.rcvNxt) {
    f = { ...f, ooo: [...f.ooo, [start, start + len]] };
    rule = 'tcp-out-of-order';
    what = `Bytes ${start + 1}–${start + len} arrived, but byte ${f.rcvNxt + 1} hasn't: there is a gap. ${d.label} keeps this segment and repeats its last ACK (${f.rcvNxt + 1}) — a duplicate ACK.`;
  } else {
    rule = 'tcp-duplicate-data';
    what = `Bytes ${start + 1}–${start + len} were already received; ${d.label} just acknowledges again.`;
  }
  const window = f.bufferSize - f.buffered;
  saveFlow(ctx, d, f);
  ctx.step({
    ...base,
    kind: 'tcp',
    layer: 4,
    summary:
      rule === 'tcp-out-of-order'
        ? `${d.label} receives bytes ${start + 1}–${start + len} out of order — duplicate ACK ${f.rcvNxt + 1}`
        : `${d.label} receives bytes ${start + 1}–${start + len} — ACK ${f.rcvNxt + 1}, window ${window.toLocaleString('en-GB')}`,
    decision: {
      rule,
      detail: `${what} ${readsAll ? 'The application reads the data at once, so the buffer stays empty and the window stays fully open.' : `The application hasn't read it yet: ${f.buffered.toLocaleString('en-GB')} of ${f.bufferSize.toLocaleString('en-GB')} buffer bytes are in use, so the advertised window shrinks to ${window.toLocaleString('en-GB')}.`}`,
      data: { window, buffered: f.buffered },
    },
    changes: [change(d, f, `received ${f.delivered}, buffer ${f.buffered}/${f.bufferSize}`)],
  });
  emit(ctx, d, f, segment(f, { ack: true }, 0));
}

export function appRead(
  ctx: SimContext,
  d: DeviceSpec,
  localPort: number,
  remoteIp: Ipv4,
  remotePort: number,
) {
  const f0 = findFlow(ctx, d, localPort, remoteIp, remotePort);
  const sink = sinkOf(d, localPort);
  if (!f0 || !sink?.readBytes || f0.state === 'CLOSED' || f0.state === 'LAST-ACK') return;
  ctx.schedule(sink.readEveryMs ?? 100, d.id, { type: 'tcp-app-read', localPort, remoteIp, remotePort });
  if (f0.buffered === 0) return;
  const before = f0.bufferSize - f0.buffered;
  const f = { ...f0, buffered: Math.max(0, f0.buffered - sink.readBytes) };
  saveFlow(ctx, d, f);
  const after = f.bufferSize - f.buffered;
  // Announce the window when it reopens from zero (or from less than one segment).
  if (before < f.mss && after >= f.mss) {
    ctx.step({
      device: d.id,
      kind: 'tcp',
      layer: 4,
      summary: `${d.label}'s application reads ${sink.readBytes.toLocaleString('en-GB')} bytes — it sends a window update (window ${after.toLocaleString('en-GB')})`,
      decision: {
        rule: 'tcp-send-window-update',
        detail: `The application reads ${sink.readBytes.toLocaleString('en-GB')} bytes every ${(sink.readEveryMs ?? 100) / 1000} s. Reading frees buffer space; now that at least one full segment fits, ${d.label} tells the sender with an ACK carrying the new window.`,
      },
    });
    emit(ctx, d, f, segment(f, { ack: true }, 0));
  }
}

// ── Entry point ─────────────────────────────────────────────────────────

/** Handles a TCP segment if it belongs to a bulk transfer. Returns false otherwise. */
export function flowInput(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  seg: TcpSegment,
): boolean {
  const base: StepBase = { device: d.id, ingress: ifc.id, frame };
  const f = findFlow(ctx, d, seg.dstPort, ip.src, seg.srcPort);
  if (f) {
    if (f.role === 'sender') senderInput(ctx, d, f, seg, base);
    else receiverInput(ctx, d, f, seg, base);
    return true;
  }
  const sink = sinkOf(d, seg.dstPort);
  if (!sink || !seg.flags.syn || seg.flags.ack) return false;
  const nf: TcpFlow = {
    role: 'receiver',
    localPort: seg.dstPort,
    remoteIp: ip.src,
    remotePort: seg.srcPort,
    state: 'SYN-RECEIVED',
    iss: ctx.rng.int(0x10000000, 0x7fffffff),
    irs: seg.seq,
    mss: Math.min(MSS, seg.mss ?? MSS),
    total: 0,
    sndUna: 0,
    sndNxt: 0,
    cwnd: MSS,
    ssthresh: 65535,
    rwnd: seg.window,
    dupAcks: 0,
    rto: RTO_INITIAL,
    rtoSince: -1,
    retransmissions: 0,
    rcvNxt: 0,
    bufferSize: sink.bufferBytes ?? DEFAULT_BUFFER,
    buffered: 0,
    ooo: [],
    delivered: 0,
  };
  saveFlow(ctx, d, nf);
  if (sink.readBytes)
    ctx.schedule(sink.readEveryMs ?? 100, d.id, {
      type: 'tcp-app-read',
      localPort: nf.localPort,
      remoteIp: nf.remoteIp,
      remotePort: nf.remotePort,
    });
  ctx.step({
    ...base,
    kind: 'tcp',
    layer: 4,
    summary: `${d.label} accepts the connection on port ${seg.dstPort}: SYN-ACK with window ${Math.min(65535, nf.bufferSize).toLocaleString('en-GB')}`,
    decision: {
      rule: 'tcp-accept',
      detail: `The receive buffer for this connection is ${nf.bufferSize.toLocaleString('en-GB')} bytes, so that is the window ${d.label} advertises: the sender may have at most that much unacknowledged data in flight.${sink.readBytes ? ` This receiving application is slow: it reads only ${sink.readBytes.toLocaleString('en-GB')} bytes every ${(sink.readEveryMs ?? 100) / 1000} s.` : ''}`,
    },
  });
  emit(ctx, d, nf, segment(nf, { syn: true, ack: true }, -1));
  return true;
}
