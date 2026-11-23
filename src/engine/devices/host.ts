/**
 * End host (PC, laptop, server) with a single NIC — modelled on Windows 11 defaults:
 *   - IPv4 TTL 128; ping sends 32 bytes of data, identifier 1, sequence numbers from 1.
 *   - ARP: 1 s per attempt, 3 attempts, then "Destination host unreachable".
 *   - ARP cache updates follow RFC 826: a host that is the target of an ARP message records the
 *     sender's mapping; a host that is not the target only *updates* an entry it already has.
 *
 * The host does not forward packets (IP forwarding disabled), as is normal for end systems.
 */
import { networkAddress, parseCidr, prefixToMask, sameSubnet, type Ipv4 } from '../addressing/ipv4';
import { BROADCAST_MAC, isBroadcastMac, isGroupMac, ZERO_MAC } from '../addressing/mac';
import type { DeviceBehaviour, SimContext } from '../core/simulator';
import type { ArpEntry, DeviceSpec, HostState, InterfaceSpec, StateChange } from '../core/types';
import {
  ETHERTYPE_ARP,
  ETHERTYPE_IPV4,
  IP_PROTO_ICMP,
  WINDOWS_PING_DATA,
  type ArpPacket,
  type EthernetFrame,
  type IcmpMessage,
  type Ipv4Packet,
} from '../pdu/types';

export const ARP_TIMEOUT_MS = 1000;
export const ARP_MAX_ATTEMPTS = 3;
export const HOST_TTL = 128;
export const PING_INTERVAL_MS = 1000;
const PING_IDENTIFIER = 1;

function primaryIface(device: DeviceSpec): InterfaceSpec & { ip: string } {
  const i = device.interfaces.find((x) => x.ip);
  if (!i || !i.ip) throw new Error(`Host ${device.id} has no IPv4 address configured`);
  return i as InterfaceSpec & { ip: string };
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
    // ARP timeout: still unresolved?
    const s = ctx.state<HostState>(device.id);
    if (s.arpAttempts[timer.target] !== timer.attempt) return; // resolved, or a newer attempt is running
    const ifc = primaryIface(device);
    if (timer.attempt < ARP_MAX_ATTEMPTS) {
      sendArpRequest(ctx, device, ifc, timer.target, timer.attempt + 1);
      return;
    }
    const dropped = s.pending.filter((p) => p.nextHop === timer.target);
    const { [timer.target]: _gone, ...attempts } = s.arpAttempts;
    const myIp = parseCidr(ifc.ip).address;
    const lines = dropped.map(() => `Reply from ${myIp}: Destination host unreachable.`);
    ctx.setState(device.id, {
      ...s,
      pending: s.pending.filter((p) => p.nextHop !== timer.target),
      arpAttempts: attempts,
      console: [...s.console, ...lines],
    });
    ctx.step({
      device: device.id,
      kind: 'arp-failed',
      layer: 2,
      summary: `${device.label} gives up: no ARP reply for ${timer.target} after ${ARP_MAX_ATTEMPTS} attempts`,
      decision: {
        rule: 'arp-timeout',
        detail: `Nothing answered for ${timer.target}. The queued packet(s) are discarded and ping reports "Destination host unreachable" — generated locally by ${device.label}, not by a router.`,
      },
      changes: dropped.map((p) => ({
        device: device.id,
        table: 'pending',
        op: 'remove',
        key: p.nextHop,
        before: p,
      })),
    });
  },

  onFrame(ctx, device, ingress, frame) {
    const ifc = ctx.iface(device.id, ingress);
    // ── NIC filter (Layer 2) ─────────────────────────────────────────────
    if (frame.dst !== ifc.mac && !isBroadcastMac(frame.dst) && !isGroupMac(frame.dst)) {
      ctx.step({
        device: device.id,
        kind: 'nic-drop',
        layer: 2,
        ingress,
        frame,
        summary: `${device.label}'s NIC discards the frame: it is addressed to ${frame.dst}, not to ${ifc.mac}`,
        decision: {
          rule: 'nic-mac-filter',
          detail:
            'A NIC only passes up frames addressed to its own MAC, broadcast, or multicast groups it has joined (unless in promiscuous mode, as used by packet capture tools).',
        },
      });
      return;
    }
    const p = frame.payload;
    if (p.kind === 'arp') handleArp(ctx, device, ifc, frame, p);
    else handleIpv4(ctx, device, ifc, frame, p);
  },
};

// ── Ping ────────────────────────────────────────────────────────────────

function startPing(ctx: SimContext, device: DeviceSpec, to: Ipv4, seq: number, count: number) {
  const ifc = primaryIface(device);
  const me = parseCidr(ifc.ip).address;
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
  const s = ctx.state<HostState>(device.id);
  const id = s.ipId;
  ctx.setState(device.id, { ...s, ipId: (id + 1) & 0xffff });
  return {
    kind: 'ipv4',
    dscp: 0,
    ecn: 0,
    identification: id,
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
    const s = ctx.state<HostState>(device.id);
    ctx.setState(device.id, { ...s, console: [...s.console, 'PING: transmit failed. General failure.'] });
    ctx.step({
      device: device.id,
      kind: 'no-route',
      layer: 3,
      summary: `${device.label} has no route to ${packet.dst}: it is not local and no default gateway is configured`,
      decision: {
        rule: 'no-gateway',
        detail: `${comparison} Different networks, and there is no default gateway to hand the packet to.`,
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

  const frame: EthernetFrame = {
    kind: 'ethernet',
    dst: ZERO_MAC,
    src: ifc.mac,
    etherType: ETHERTYPE_IPV4,
    payload: packet,
  };
  const s = ctx.state<HostState>(device.id);
  const entry = s.arp.find((e) => e.ip === nextHop);
  if (entry) {
    ctx.step({
      device: device.id,
      kind: 'arp-lookup',
      layer: 2,
      summary: `ARP cache hit: ${nextHop} is at ${entry.mac}`,
      decision: {
        rule: 'arp-hit',
        detail: `${device.label} already knows the MAC address for the next hop ${nextHop}, so it can build the Ethernet frame immediately.`,
        data: { ip: nextHop, mac: entry.mac },
      },
    });
    transmit(ctx, device, ifc, { ...frame, dst: entry.mac });
    return;
  }

  const inProgress = s.arpAttempts[nextHop] !== undefined;
  const pending = { nextHop, iface: ifc.id, frame };
  ctx.setState(device.id, { ...s, pending: [...s.pending, pending] });
  ctx.step({
    device: device.id,
    kind: 'arp-lookup',
    layer: 2,
    summary: `ARP cache miss: ${device.label} doesn't know the MAC address for ${nextHop}`,
    decision: {
      rule: 'arp-miss',
      detail: inProgress
        ? `An ARP request for ${nextHop} is already outstanding; the packet waits in the queue.`
        : `Without the next hop's MAC address the Ethernet frame cannot be built. The packet is held while ${device.label} asks with ARP.`,
      data: { ip: nextHop },
    },
    changes: [{ device: device.id, table: 'pending', op: 'add', key: nextHop, after: pending }],
  });
  if (!inProgress) sendArpRequest(ctx, device, ifc, nextHop, 1);
}

function sendArpRequest(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec & { ip: string },
  target: Ipv4,
  attempt: number,
) {
  const me = parseCidr(ifc.ip).address;
  const arp: ArpPacket = {
    kind: 'arp',
    op: 1,
    senderMac: ifc.mac,
    senderIp: me,
    targetMac: ZERO_MAC,
    targetIp: target,
  };
  const frame: EthernetFrame = {
    kind: 'ethernet',
    dst: BROADCAST_MAC,
    src: ifc.mac,
    etherType: ETHERTYPE_ARP,
    payload: arp,
  };
  const s = ctx.state<HostState>(device.id);
  ctx.setState(device.id, { ...s, arpAttempts: { ...s.arpAttempts, [target]: attempt } });
  const tx = ctx.send({ device: device.id, iface: ifc.id }, frame);
  ctx.step({
    device: device.id,
    kind: attempt === 1 ? 'arp-request-sent' : 'arp-retry',
    layer: 2,
    frame,
    transmissions: tx ? [tx] : [],
    summary:
      attempt === 1
        ? `${device.label} broadcasts an ARP request: "Who has ${target}? Tell ${me}"`
        : `No reply yet — ${device.label} sends ARP request ${attempt} of ${ARP_MAX_ATTEMPTS} for ${target}`,
    decision: {
      rule: attempt === 1 ? 'arp-broadcast' : 'arp-retry',
      detail: `Sent to ff:ff:ff:ff:ff:ff because ${device.label} does not know which device has ${target} — every device in the broadcast domain must receive the question.`,
    },
  });
  ctx.schedule(ARP_TIMEOUT_MS, device.id, { type: 'arp-timeout', target, attempt });
}

function transmit(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  why?: string,
) {
  const tx = ctx.send({ device: device.id, iface: ifc.id }, frame);
  const inner = frame.payload;
  const what =
    inner.kind === 'arp'
      ? inner.op === 2
        ? `an ARP reply to ${frame.dst}`
        : 'an ARP request'
      : inner.payload.kind === 'icmp'
        ? `an ICMP Echo ${inner.payload.type === 8 ? 'Request' : 'Reply'} to ${inner.dst}`
        : `an IPv4 packet to ${inner.dst}`;
  ctx.step({
    device: device.id,
    kind: 'transmit',
    layer: 2,
    frame,
    transmissions: tx ? [tx] : [],
    summary: `${device.label} sends ${what}, inside an Ethernet frame addressed to ${frame.dst}`,
    decision: {
      rule: 'transmit',
      detail:
        why ??
        `Encapsulation complete: data → ${inner.kind === 'arp' ? 'ARP message' : 'IP packet'} → Ethernet frame (source ${frame.src}, destination ${frame.dst}). The NIC turns it into signals on the cable.`,
    },
  });
}

// ── ARP input (RFC 826 merge logic) ──────────────────────────────────────

function handleArp(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  arp: ArpPacket,
) {
  const me = ifc.ip ? parseCidr(ifc.ip).address : null;
  const s = ctx.state<HostState>(device.id);
  const existing = s.arp.find((e) => e.ip === arp.senderIp);
  const isTarget = arp.targetIp === me;

  if (!isTarget && !existing) {
    ctx.step({
      device: device.id,
      kind: 'arp-ignore',
      layer: 2,
      ingress: ifc.id,
      frame,
      summary: `${device.label} ignores the ARP ${arp.op === 1 ? 'request' : 'reply'}: ${arp.targetIp} is not its address`,
      decision: {
        rule: 'arp-not-target',
        detail: `${device.label} (${me ?? 'no IP'}) had to receive and examine this broadcast, but it is not the target and has no existing entry for ${arp.senderIp}, so it discards it. Every broadcast costs every device in the VLAN some processing.`,
      },
    });
    return;
  }

  const entry: ArpEntry = {
    ip: arp.senderIp,
    mac: arp.senderMac,
    iface: ifc.id,
    type: 'dynamic',
    updatedAt: ctx.now,
  };
  const op: StateChange['op'] = !existing ? 'add' : existing.mac === arp.senderMac ? 'refresh' : 'update';
  const arpTable = existing ? s.arp.map((e) => (e === existing ? entry : e)) : [...s.arp, entry];
  const { [arp.senderIp]: _resolved, ...attempts } = s.arpAttempts;
  const released = s.pending.filter((p) => p.nextHop === arp.senderIp);
  ctx.setState(device.id, {
    ...s,
    arp: arpTable,
    arpAttempts: attempts,
    pending: s.pending.filter((p) => p.nextHop !== arp.senderIp),
  });

  const role =
    arp.op === 1 && isTarget
      ? `The request asks for ${arp.targetIp}, which is ${device.label}'s address. Before replying, it records the asker's mapping (${arp.senderIp} → ${arp.senderMac}) — it will almost certainly need it to send its reply traffic.`
      : arp.op === 2 && isTarget
        ? `This is the answer ${device.label} was waiting for: ${arp.senderIp} is at ${arp.senderMac}.`
        : `${device.label} is not the target, but already had an entry for ${arp.senderIp}, so it updates it (RFC 826 "merge").`;
  ctx.step({
    device: device.id,
    kind: 'arp-learn',
    layer: 2,
    ingress: ifc.id,
    frame,
    summary: `${device.label} ${op === 'add' ? 'adds' : 'updates'} ARP entry ${arp.senderIp} → ${arp.senderMac}`,
    decision: {
      rule: arp.op === 1 && isTarget ? 'arp-request-for-me' : isTarget ? 'arp-reply-for-me' : 'arp-merge',
      detail: role,
    },
    changes: [
      { device: device.id, table: 'arp', op, key: arp.senderIp, before: existing, after: entry },
      ...released.map((p): StateChange => ({
        device: device.id,
        table: 'pending',
        op: 'remove',
        key: p.nextHop,
        before: p,
      })),
    ],
  });

  if (arp.op === 1 && isTarget && me) {
    const reply: ArpPacket = {
      kind: 'arp',
      op: 2,
      senderMac: ifc.mac,
      senderIp: me,
      targetMac: arp.senderMac,
      targetIp: arp.senderIp,
    };
    transmit(
      ctx,
      device,
      ifc,
      { kind: 'ethernet', dst: arp.senderMac, src: ifc.mac, etherType: ETHERTYPE_ARP, payload: reply },
      `The ARP reply is unicast straight back to ${arp.senderMac}: ${device.label} now knows exactly who asked, so there is no need to broadcast.`,
    );
  }

  for (const p of released) {
    transmit(
      ctx,
      device,
      ifc,
      { ...p.frame, dst: arp.senderMac },
      `The packet that was waiting for ARP can now be framed with destination MAC ${arp.senderMac} and sent.`,
    );
  }
}

// ── IPv4 input ───────────────────────────────────────────────────────────

function handleIpv4(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
) {
  const me = ifc.ip ? parseCidr(ifc.ip).address : null;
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
        detail: `Decapsulation: the destination MAC matched (${frame.dst}), EtherType 0x0800 → IPv4; destination IP ${ip.dst} is mine; protocol 1 → ICMP; type 8 = Echo Request. The reply copies the identifier, sequence number and data.`,
      },
    });
    const reply: IcmpMessage = { ...icmp, type: 0 };
    sendIp(ctx, device, buildIp(ctx, device, me, ip.src, reply));
    return;
  }

  if (icmp.type === 0) {
    const line = `Reply from ${ip.src}: bytes=${icmp.data.length} time<1ms TTL=${ip.ttl}`;
    const s = ctx.state<HostState>(device.id);
    ctx.setState(device.id, { ...s, console: [...s.console, line] });
    ctx.step({
      device: device.id,
      kind: 'complete',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} receives the Echo Reply: ${line}`,
      decision: {
        rule: 'echo-reply',
        detail: `The identifier and sequence number match the request that was sent, so ping reports success. TTL=${ip.ttl}: no router decremented it, which confirms the two hosts are on the same network.`,
      },
    });
  }
}
