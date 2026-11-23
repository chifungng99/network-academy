/**
 * End host (PC, laptop, server) with a single NIC — modelled on Windows 11 defaults:
 *   - IPv4 TTL 128; ping sends 32 bytes of data, identifier 1, sequence numbers from 1, and waits
 *     4 seconds for each reply before printing "Request timed out."
 *   - ARP: 1 s per attempt, 3 attempts, then "Destination host unreachable" (from the host itself).
 *   - ICMP errors from routers are reported like Windows does ("TTL expired in transit.",
 *     "Destination net unreachable.").
 *
 * The host does not forward packets (IP forwarding disabled), as is normal for end systems.
 */
import { networkAddress, parseCidr, prefixToMask, sameSubnet, type Ipv4 } from '../addressing/ipv4';
import {
  handleArp,
  handleArpTimeout,
  ipOf,
  nextIpId,
  nicAccepts,
  resolveAndSend,
} from '../behaviours/ip-node';
import type { DeviceBehaviour, SimContext } from '../core/simulator';
import type { DeviceSpec, HostState, InterfaceSpec, PendingPacket } from '../core/types';
import { isIcmpError } from '../pdu/dissect';
import {
  IP_PROTO_ICMP,
  WINDOWS_PING_DATA,
  type EthernetFrame,
  type IcmpMessage,
  type Ipv4Packet,
} from '../pdu/types';

export { ARP_MAX_ATTEMPTS, ARP_TIMEOUT_MS } from '../behaviours/ip-node';
export const HOST_TTL = 128;
export const PING_INTERVAL_MS = 1000;
export const PING_TIMEOUT_MS = 4000;
const PING_IDENTIFIER = 1;

function primaryIface(device: DeviceSpec): InterfaceSpec & { ip: string } {
  const i = device.interfaces.find((x) => x.ip);
  if (!i || !i.ip) throw new Error(`Host ${device.id} has no IPv4 address configured`);
  return i as InterfaceSpec & { ip: string };
}

const hostState = (ctx: SimContext, device: DeviceSpec) => ctx.state<HostState>(device.id);

function printLine(ctx: SimContext, device: DeviceSpec, line: string, patch: Partial<HostState> = {}) {
  const s = hostState(ctx, device);
  ctx.setState(device.id, { ...s, ...patch, console: [...s.console, line] });
}

/** The echo sequence number carried by a pending ping, if the packet is one. */
function echoSeq(p: PendingPacket): number | null {
  const ip = p.frame.payload;
  return ip.kind === 'ipv4' && ip.payload.kind === 'icmp' && ip.payload.type === 8
    ? ip.payload.sequence
    : null;
}

export const hostBehaviour: DeviceBehaviour = {
  onAction(ctx, device, action) {
    if (action.type === 'ping') startPing(ctx, device, action.to, 1, action.count ?? 1);
  },

  onTimer(ctx, device, timer) {
    if (timer.type === 'ping-next') {
      startPing(ctx, device, timer.to, timer.seq, timer.count);
      return;
    }
    if (timer.type === 'ping-timeout') {
      const s = hostState(ctx, device);
      if (!s.awaiting.some((a) => a.seq === timer.seq)) return; // answered in time
      printLine(ctx, device, 'Request timed out.', {
        awaiting: s.awaiting.filter((a) => a.seq !== timer.seq),
      });
      ctx.step({
        device: device.id,
        kind: 'ping-timeout',
        layer: 7,
        summary: `${device.label}: Request timed out (no reply to echo ${timer.seq} within ${PING_TIMEOUT_MS / 1000} s)`,
        decision: {
          rule: 'ping-timeout',
          detail:
            'Nothing came back — no reply and no ICMP error. Something on the path silently discarded the request or the reply: a missing route on the way back, a firewall, or a host that could not answer. Ping alone cannot tell you which direction failed.',
        },
      });
      return;
    }
    handleArpTimeout(ctx, device, timer.target, timer.attempt, (dropped) => {
      const me = parseCidr(primaryIface(device).ip).address;
      const seqs = dropped.map(echoSeq).filter((x): x is number => x !== null);
      const s = hostState(ctx, device);
      return {
        detail: `Nothing answered for ${timer.target}. The queued packet(s) are discarded and ping reports "Destination host unreachable" — generated locally by ${device.label}, not by a router.`,
        patch: {
          console: [...s.console, ...seqs.map(() => `Reply from ${me}: Destination host unreachable.`)],
          awaiting: s.awaiting.filter((a) => !seqs.includes(a.seq)),
        },
      };
    });
  },

  onFrame(ctx, device, ingress, frame) {
    const ifc = ctx.iface(device.id, ingress);
    if (!nicAccepts(ctx, device, ifc, frame)) return;
    const p = frame.payload;
    if (p.kind === 'arp') handleArp(ctx, device, ifc, frame, p);
    else handleIpv4(ctx, device, ifc, frame, p);
  },
};

// ── Ping ────────────────────────────────────────────────────────────────

function startPing(ctx: SimContext, device: DeviceSpec, to: Ipv4, seq: number, count: number) {
  const me = parseCidr(primaryIface(device).ip).address;
  ctx.step({
    device: device.id,
    kind: 'app',
    layer: 7,
    summary: `${device.label} runs "ping ${to}" (echo ${seq} of ${count})`,
    decision: {
      rule: 'ping',
      detail: `The ping utility asks the operating system to send an ICMP Echo Request from ${me} to ${to}. ICMP travels directly inside IP — there is no TCP or UDP, so no ports.`,
    },
  });
  const s = hostState(ctx, device);
  ctx.setState(device.id, { ...s, awaiting: [...s.awaiting, { seq, to }] });
  ctx.schedule(PING_TIMEOUT_MS, device.id, { type: 'ping-timeout', to, seq });
  const echo: IcmpMessage = {
    kind: 'icmp',
    type: 8,
    code: 0,
    identifier: PING_IDENTIFIER,
    sequence: seq,
    data: WINDOWS_PING_DATA,
  };
  sendIp(ctx, device, buildIp(ctx, device, me, to, echo));
  if (seq < count) ctx.schedule(PING_INTERVAL_MS, device.id, { type: 'ping-next', to, seq: seq + 1, count });
}

function buildIp(
  ctx: SimContext,
  device: DeviceSpec,
  src: Ipv4,
  dst: Ipv4,
  payload: IcmpMessage,
): Ipv4Packet {
  return {
    kind: 'ipv4',
    dscp: 0,
    ecn: 0,
    identification: nextIpId(ctx, device),
    dontFragment: false,
    moreFragments: false,
    fragmentOffset: 0,
    ttl: HOST_TTL,
    protocol: IP_PROTO_ICMP,
    src,
    dst,
    payload,
  };
}

// ── IP output: the local-vs-remote decision, then ARP ────────────────────

function sendIp(ctx: SimContext, device: DeviceSpec, packet: Ipv4Packet) {
  const ifc = primaryIface(device);
  const { address, prefix } = parseCidr(ifc.ip);
  const mask = prefixToMask(prefix);
  const local = sameSubnet(packet.dst, address, prefix);
  const myNet = networkAddress(address, prefix);
  const dstNet = networkAddress(packet.dst, prefix);
  const nextHop = local ? packet.dst : device.gateway;

  const comparison = `My network: ${address} AND ${mask} = ${myNet}. Destination: ${packet.dst} AND ${mask} = ${dstNet}.`;
  if (!nextHop) {
    // State first, then the step: each step snapshots the world as it is at that moment.
    const l4 = packet.payload;
    const isPing = l4.kind === 'icmp' && l4.type === 8;
    if (l4.kind === 'icmp' && isPing) {
      const seq = l4.sequence;
      printLine(ctx, device, 'PING: transmit failed. General failure.', {
        awaiting: hostState(ctx, device).awaiting.filter((a) => a.seq !== seq),
      });
    }
    ctx.step({
      device: device.id,
      kind: 'no-route',
      layer: 3,
      summary: `${device.label} has no route to ${packet.dst}: it is not local and no default gateway is configured`,
      decision: {
        rule: 'no-gateway',
        detail: `${comparison} Different networks, and there is no default gateway to hand the packet to, so ${device.label} discards it${isPing ? '' : ' silently'}.`,
      },
    });
    return;
  }
  ctx.step({
    device: device.id,
    kind: 'route-decision',
    layer: 3,
    summary: local
      ? `${packet.dst} is on ${device.label}'s own subnet, so it will deliver the packet directly`
      : `${packet.dst} is on a different subnet, so ${device.label} will send the packet to its default gateway ${device.gateway}`,
    decision: {
      rule: local ? 'same-subnet' : 'via-gateway',
      detail: local
        ? `${comparison} Same network → the next hop is the destination itself.`
        : `${comparison} Different networks → the next hop is the default gateway (${device.gateway}). The IP destination stays ${packet.dst}; only the MAC destination will be the gateway's.`,
      data: { myNet, dstNet, mask, nextHop },
    },
  });
  resolveAndSend(ctx, device, ifc, nextHop, packet);
}

// ── IPv4 input ───────────────────────────────────────────────────────────

const ICMP_ERROR_TEXT: Record<string, string> = {
  '11:0': 'TTL expired in transit.',
  '3:0': 'Destination net unreachable.',
  '3:1': 'Destination host unreachable.',
  '3:3': 'Destination port unreachable.',
  '3:13': 'Communication administratively prohibited.',
};

function handleIpv4(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
) {
  const me = ipOf(ifc);
  if (ip.dst !== me) {
    ctx.step({
      device: device.id,
      kind: 'nic-drop',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} discards the packet: ${ip.dst} is not its IP address, and hosts do not route`,
      decision: {
        rule: 'not-my-ip',
        detail: 'End hosts have IP forwarding disabled, so a packet for another IP address is dropped.',
      },
    });
    return;
  }
  const icmp = ip.payload;
  if (icmp.kind !== 'icmp') return;

  if (icmp.type === 8) {
    ctx.step({
      device: device.id,
      kind: 'icmp-reply',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} accepts the Echo Request from ${ip.src} and prepares an Echo Reply`,
      decision: {
        rule: 'echo-request',
        detail: `Decapsulation: the destination MAC matched (${frame.dst}), EtherType 0x0800 → IPv4; destination IP ${ip.dst} is mine; protocol 1 → ICMP; type 8 = Echo Request. The reply copies the identifier, sequence number and data, and is addressed back to ${ip.src}.`,
      },
    });
    sendIp(ctx, device, buildIp(ctx, device, me, ip.src, { ...icmp, type: 0 }));
    return;
  }

  const s = hostState(ctx, device);
  if (icmp.type === 0) {
    if (!s.awaiting.some((a) => a.seq === icmp.sequence)) return; // late or unexpected reply
    const line = `Reply from ${ip.src}: bytes=${icmp.data.length} time<1ms TTL=${ip.ttl}`;
    printLine(ctx, device, line, { awaiting: s.awaiting.filter((a) => a.seq !== icmp.sequence) });
    const hops = guessHops(ip.ttl);
    ctx.step({
      device: device.id,
      kind: 'complete',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} receives the Echo Reply: ${line}`,
      decision: {
        rule: 'echo-reply',
        detail: `The identifier and sequence number match the request that was sent, so ping reports success. ${
          hops === 0
            ? `TTL=${ip.ttl}: no router decremented it, which confirms the two hosts are on the same network.`
            : hops !== null
              ? `TTL=${ip.ttl}: the reply most likely started at ${ip.ttl + hops} (a typical OS default) and crossed ${hops} router${hops > 1 ? 's' : ''}, each subtracting 1.`
              : `TTL=${ip.ttl}.`
        }`,
      },
    });
    return;
  }

  if (isIcmpError(icmp.type)) {
    // The error carries the original IP header + 8 bytes: bytes 26–27 are our echo sequence number.
    const seq = icmp.data.length >= 28 && icmp.data[20] === 8 ? (icmp.data[26]! << 8) | icmp.data[27]! : null;
    if (seq === null || !s.awaiting.some((a) => a.seq === seq)) return;
    const text = ICMP_ERROR_TEXT[`${icmp.type}:${icmp.code}`] ?? `ICMP type ${icmp.type} code ${icmp.code}.`;
    const line = `Reply from ${ip.src}: ${text}`;
    printLine(ctx, device, line, { awaiting: s.awaiting.filter((a) => a.seq !== seq) });
    ctx.step({
      device: device.id,
      kind: 'complete',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} receives an ICMP error from ${ip.src}: ${text}`,
      decision: {
        rule: 'icmp-error-received',
        detail: `The message embeds the start of ${device.label}'s original Echo Request (sequence ${seq}), so ping can match it and print the error instead of waiting for a timeout. Note who sent it: ${ip.src} — the router that gave up, not the destination.`,
      },
    });
  }
}

/** Common initial TTLs are 64, 128 and 255; the hop count is the distance to the next one up. */
function guessHops(ttl: number): number | null {
  for (const start of [64, 128, 255]) if (ttl <= start && start - ttl < 32) return start - ttl;
  return null;
}
