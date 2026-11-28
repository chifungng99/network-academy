/**
 * Windows-style tracert: ICMP Echo Requests with TTL 1, 2, 3… Each router that drops a probe
 * because its TTL ran out sends ICMP Time Exceeded, revealing itself; the destination answers with
 * an Echo Reply. One probe per hop here (Windows sends three).
 */
import type { Ipv4 } from '../addressing/ipv4';
import { parseCidr } from '../addressing/ipv4';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, HostState, InterfaceSpec } from '../core/types';
import type { EthernetFrame, IcmpMessage, Ipv4Packet } from '../pdu/types';
import { buildIp, primaryIface, printLine, sendIp, setHost } from './host-ip';

export const TRACE_ID = 0x7472;
const TIMEOUT_MS = 4000;
const PAD = (n: number) => String(n).padStart(3, ' ');

const st = (ctx: SimContext, d: DeviceSpec) => ctx.state<HostState>(d.id);

function probe(ctx: SimContext, d: DeviceSpec, to: Ipv4, hop: number) {
  const me = parseCidr(primaryIface(d).ip).address;
  const echo: IcmpMessage = {
    kind: 'icmp',
    type: 8,
    code: 0,
    identifier: TRACE_ID,
    sequence: hop,
    data: new Array(64).fill(0),
  };
  const ip = { ...buildIp(ctx, d, me, to, echo), ttl: hop };
  ctx.schedule(TIMEOUT_MS, d.id, { type: 'trace-timeout', hop });
  ctx.step({
    device: d.id,
    kind: 'app',
    layer: 3,
    summary: `${d.label} sends traceroute probe ${hop}: an Echo Request to ${to} with TTL ${hop}`,
    decision: {
      rule: 'trace-probe',
      detail:
        hop === 1
          ? `tracert sends its first probe with a TTL of 1: the first router will decrement it to 0, discard the packet and report back with ICMP Time Exceeded — revealing its address.`
          : `TTL ${hop}: this probe will get ${hop - 1} router${hop > 2 ? 's' : ''} further before the TTL runs out.`,
    },
  });
  sendIp(ctx, d, ip as Ipv4Packet, hop > 1);
}

export function startTraceroute(ctx: SimContext, d: DeviceSpec, to: Ipv4, maxHops = 30) {
  setHost(ctx, d, { trace: { to, hop: 1, maxHops, done: false } });
  printLine(ctx, d, `Tracing route to ${to} over a maximum of ${maxHops} hops`);
  probe(ctx, d, to, 1);
}

function next(ctx: SimContext, d: DeviceSpec) {
  const t = st(ctx, d).trace!;
  if (t.hop >= t.maxHops) {
    setHost(ctx, d, { trace: { ...t, done: true } });
    printLine(ctx, d, 'Trace complete.');
    ctx.step({
      device: d.id,
      kind: 'complete',
      layer: 3,
      summary: `${d.label} stops after ${t.maxHops} hops without reaching ${t.to}`,
      decision: {
        rule: 'trace-max-hops',
        detail: `tracert gives up at its maximum hop count (${t.maxHops}; change it with -h). The destination never answered — the path ends somewhere in the hops above, or loops.`,
      },
    });
    return;
  }
  setHost(ctx, d, { trace: { ...t, hop: t.hop + 1 } });
  probe(ctx, d, t.to, t.hop + 1);
}

export function traceTimeout(ctx: SimContext, d: DeviceSpec, hop: number) {
  const t = st(ctx, d).trace;
  if (!t || t.done || t.hop !== hop) return;
  printLine(ctx, d, `${PAD(hop)}     *        Request timed out.`);
  ctx.step({
    device: d.id,
    kind: 'ping-timeout',
    layer: 3,
    summary: `${d.label}: no answer for hop ${hop} — tracert prints *`,
    decision: {
      rule: 'trace-star',
      detail: `Nothing came back within ${TIMEOUT_MS / 1000} s for the probe with TTL ${hop}. The router at that hop may not send Time Exceeded messages (a filter or policy), or they are dropped on the way back. A * doesn't mean the path is broken — if later hops answer, traffic is passing through it.`,
    },
  });
  next(ctx, d);
}

/**
 * Handles ICMP that belongs to a traceroute. Returns true if it did.
 * `original` is the echo sequence number embedded in an ICMP error, if any.
 */
export function traceInput(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  icmp: IcmpMessage,
): boolean {
  const t = st(ctx, d).trace;
  if (!t || t.done) return false;
  const base = { device: d.id, ingress: ifc.id, frame, layer: 3 as const, kind: 'complete' as const };
  if (icmp.type === 0 && icmp.identifier === TRACE_ID) {
    if (icmp.sequence !== t.hop) return true;
    printLine(ctx, d, `${PAD(t.hop)}    <1 ms  ${ip.src}`);
    printLine(ctx, d, 'Trace complete.');
    setHost(ctx, d, { trace: { ...t, done: true } });
    ctx.step({
      ...base,
      summary: `Hop ${t.hop}: the destination ${ip.src} answers with an Echo Reply — trace complete`,
      decision: {
        rule: 'trace-complete',
        detail: `The probe with TTL ${t.hop} reached ${ip.src} itself, which answered the Echo Request normally. The path is ${t.hop - 1} router${t.hop === 2 ? '' : 's'} long.`,
        data: { hop: t.hop, from: ip.src },
      },
    });
    return true;
  }
  if (icmp.type !== 11 && icmp.type !== 3) return false;
  const id = icmp.data.length >= 28 && icmp.data[20] === 8 ? (icmp.data[24]! << 8) | icmp.data[25]! : -1;
  const seq = icmp.data.length >= 28 ? (icmp.data[26]! << 8) | icmp.data[27]! : -1;
  if (id !== TRACE_ID) return false;
  if (seq !== t.hop) return true;
  if (icmp.type === 11) {
    printLine(ctx, d, `${PAD(t.hop)}    <1 ms  ${ip.src}`);
    ctx.step({
      ...base,
      summary: `Hop ${t.hop}: ${ip.src} reports Time Exceeded`,
      decision: {
        rule: 'trace-hop',
        detail: `The router at hop ${t.hop} decremented the TTL to 0 and sent ICMP Time Exceeded back from ${ip.src}: the address of the interface the error left by, towards us (RFC 1812). Usually that is also where the probe came in, but with asymmetric routing it may not be. tracert prints that address and sends the next probe with TTL ${t.hop + 1}.`,
        data: { hop: t.hop, from: ip.src },
      },
    });
    next(ctx, d);
    return true;
  }
  const what =
    icmp.code === 0
      ? 'Destination net unreachable'
      : icmp.code === 1
        ? 'Destination host unreachable'
        : 'Destination unreachable';
  printLine(ctx, d, `${PAD(t.hop)}  ${ip.src}  reports: ${what}.`);
  printLine(ctx, d, 'Trace complete.');
  setHost(ctx, d, { trace: { ...t, done: true } });
  ctx.step({
    ...base,
    summary: `Hop ${t.hop}: ${ip.src} reports: ${what}`,
    decision: {
      rule: 'trace-unreachable',
      detail: `The router at ${ip.src} has no route to ${t.to}, so the trace ends there — exactly where to look: that router's routing table.`,
      data: { hop: t.hop, from: ip.src },
    },
  });
  return true;
}
