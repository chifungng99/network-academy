/**
 * Behaviour shared by every device with an IP stack (hosts, servers, routers):
 * the NIC address filter, ARP (RFC 826 receive logic, requests, retries, queueing),
 * framing and transmission. Device-specific logic (ping, routing) lives in devices/*.
 */
import { acceptsV6MulticastMac } from './ipv6-node';
import { parseCidr, type Ipv4 } from '../addressing/ipv4';
import { BROADCAST_MAC, isBroadcastMac, isGroupMac, ZERO_MAC } from '../addressing/mac';
import type { SimContext } from '../core/simulator';
import type {
  ArpEntry,
  DeviceSpec,
  DeviceState,
  InterfaceSpec,
  IpNodeState,
  PendingPacket,
  StateChange,
} from '../core/types';
import {
  ETHERTYPE_ARP,
  ETHERTYPE_IPV4,
  OSPF_TYPE_NAME,
  type ArpPacket,
  type EthernetFrame,
  type Ipv4Packet,
} from '../pdu/types';

export const ARP_TIMEOUT_MS = 1000;
export const ARP_MAX_ATTEMPTS = 3;

type IpNode = IpNodeState & { kind: 'host' | 'router' };

export function nodeState(ctx: SimContext, device: DeviceSpec): IpNode {
  return ctx.state(device.id) as IpNode;
}

export function setNodeState(ctx: SimContext, device: DeviceSpec, patch: Partial<IpNodeState>) {
  ctx.setState(device.id, { ...nodeState(ctx, device), ...patch } as DeviceState);
}

export function ipOf(ifc: InterfaceSpec): Ipv4 | null {
  return ifc.ip ? parseCidr(ifc.ip).address : null;
}

/** Takes the next IP identification value for packets this device originates. */
export function nextIpId(ctx: SimContext, device: DeviceSpec): number {
  const id = nodeState(ctx, device).ipId;
  setNodeState(ctx, device, { ipId: (id + 1) & 0xffff });
  return id;
}

/** Layer 2 receive filter. Returns false (and records a step) if the NIC discards the frame. */
export function nicAccepts(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
): boolean {
  // Spanning-tree BPDUs go to a reserved bridge group address that end stations don't listen to.
  // Dropped silently (no step) to keep traces readable.
  if (frame.payload.kind === 'bpdu') return false;
  if (frame.dst.startsWith('33:33:')) {
    // IPv6 multicast: the NIC only accepts groups this interface has joined (RFC 2464 §7).
    if (acceptsV6MulticastMac(ctx, device, ifc, frame.dst)) return true;
    ctx.step({
      device: device.id,
      kind: 'nic-drop',
      layer: 2,
      ingress: ifc.id,
      frame,
      summary: `${device.label}'s NIC discards the frame: it hasn't joined the multicast group ${frame.dst}`,
      decision: {
        rule: 'nic-mcast-filter',
        detail:
          'IPv6 multicast frames go to 33:33:xx:xx:xx:xx addresses. The NIC is told which groups the host has joined and silently drops the rest — so, unlike an ARP broadcast, most devices never have to process a Neighbor Solicitation that isn’t for them.',
      },
    });
    return false;
  }
  if (frame.dst === ifc.mac || isBroadcastMac(frame.dst) || isGroupMac(frame.dst)) return true;
  ctx.step({
    device: device.id,
    kind: 'nic-drop',
    layer: 2,
    ingress: ifc.id,
    frame,
    summary: `${device.label}'s NIC discards the frame: it is addressed to ${frame.dst}, not to ${ifc.mac}`,
    decision: {
      rule: 'nic-mac-filter',
      detail:
        'A NIC only passes up frames addressed to its own MAC, broadcast, or multicast groups it has joined (unless in promiscuous mode, as used by packet capture tools).',
    },
  });
  return false;
}

export function describeFrame(frame: EthernetFrame): string {
  const inner = frame.payload;
  if (inner.kind === 'bpdu') return 'a spanning-tree BPDU';
  if (inner.kind === 'arp') return inner.op === 2 ? `an ARP reply to ${frame.dst}` : 'an ARP request';
  if (inner.kind === 'ipv6') {
    const names: Record<number, string> = {
      128: 'an ICMPv6 Echo Request',
      129: 'an ICMPv6 Echo Reply',
      133: 'a Router Solicitation',
      134: 'a Router Advertisement',
      135: `a Neighbor Solicitation for ${inner.payload.type === 135 ? inner.payload.target : ''}`,
      136: 'a Neighbor Advertisement',
    };
    return `${names[inner.payload.type] ?? 'an ICMPv6 message'} to ${inner.dst}`;
  }
  const l4 = inner.payload;
  if (l4.kind === 'icmp') {
    const name =
      l4.type === 8
        ? 'Echo Request'
        : l4.type === 0
          ? 'Echo Reply'
          : l4.type === 11
            ? 'Time Exceeded message'
            : l4.type === 3
              ? 'Destination Unreachable message'
              : 'message';
    return `an ICMP ${name} for ${inner.dst}`;
  }
  if (l4.kind === 'tcp') {
    const f = l4.flags;
    const what =
      l4.app?.kind === 'http'
        ? `an HTTP ${l4.app.startLine.startsWith('HTTP/') ? 'response' : 'request'} (TCP)`
        : l4.app?.kind === 'tls'
          ? `TLS ${l4.app.records
              .map((r) => (r.encrypted ? 'encrypted data' : r.label))
              .filter((x, i, a) => a.indexOf(x) === i && x !== 'ChangeCipherSpec')
              .join(' + ')} (TCP)`
          : f.rst
            ? 'a TCP RST'
            : f.syn
              ? f.ack
                ? 'a TCP SYN-ACK'
                : 'a TCP SYN'
              : f.fin
                ? 'a TCP FIN'
                : 'a TCP ACK';
    return `${what} for ${inner.dst}:${l4.dstPort}`;
  }
  if (l4.kind === 'ospf') return `an OSPF ${OSPF_TYPE_NAME[l4.type]} to ${inner.dst}`;
  if (l4.kind === 'esp') return `an ESP packet (IPsec, SPI 0x${l4.spi.toString(16)}) to ${inner.dst}`;
  if (l4.app?.kind === 'netflow') return `a NetFlow export (${l4.app.records.length} flows) to ${inner.dst}`;
  if (l4.app?.kind === 'ikev2')
    return `an IKEv2 ${l4.app.exchange} ${l4.app.response ? 'response' : 'request'} to ${inner.dst}`;
  if (l4.app?.kind === 'dns')
    return `a DNS ${l4.app.qr ? 'response' : 'query'} for ${inner.dst}:${l4.dstPort}`;
  if (l4.app?.kind === 'hsrp') return `an HSRP ${l4.app.opcode} to ${inner.dst}`;
  if (l4.app?.kind === 'dhcp') return `a DHCP ${l4.app.type} to ${inner.dst}`;
  if (l4.app?.kind === 'syslog') return `a syslog message to ${inner.dst}`;
  if (l4.app?.kind === 'snmp') return `an SNMP trap to ${inner.dst}`;
  if (l4.app?.kind === 'quic')
    return `a QUIC datagram (${l4.app.packets.map((p) => p.type).join(' + ')}) for ${inner.dst}:${l4.dstPort}`;
  return `an IPv4 packet for ${inner.dst}`;
}

export function transmit(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  why?: string,
) {
  const tx = ctx.send({ device: device.id, iface: ifc.id }, frame);
  ctx.step({
    device: device.id,
    kind: 'transmit',
    layer: 2,
    frame,
    transmissions: tx ? [tx] : [],
    summary: `${device.label} sends ${describeFrame(frame)} out of ${ifc.id}, in an Ethernet frame addressed to ${frame.dst}`,
    decision: {
      rule: 'transmit',
      detail:
        why ??
        `Encapsulation complete: data → ${frame.payload.kind === 'arp' ? 'ARP message' : 'IP packet'} → Ethernet frame (source ${frame.src}, destination ${frame.dst}). The NIC turns it into signals on the cable.`,
    },
  });
}

/**
 * Frames an IP packet for `nextHop` and sends it out of `ifc`, resolving the next hop's MAC with
 * ARP first if necessary (the packet waits in a queue meanwhile).
 */
export function resolveAndSend(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  nextHop: Ipv4,
  packet: Ipv4Packet,
  note?: string,
  /** Skip the separate ARP-lookup step when the cache already has the answer. */
  quiet = false,
) {
  const frame: EthernetFrame = {
    kind: 'ethernet',
    dst: ZERO_MAC,
    src: ifc.mac,
    etherType: ETHERTYPE_IPV4,
    payload: packet,
  };
  const s = nodeState(ctx, device);
  const entry = s.arp.find((e) => e.ip === nextHop);
  if (entry && quiet) {
    transmit(
      ctx,
      device,
      ifc,
      { ...frame, dst: entry.mac },
      `${note ? `${note} ` : ''}Next hop ${nextHop} → ${entry.mac} (from the ARP cache).`,
    );
    return;
  }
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
    transmit(ctx, device, ifc, { ...frame, dst: entry.mac }, note);
    return;
  }
  const inProgress = s.arpAttempts[nextHop] !== undefined;
  const pending: PendingPacket = { nextHop, iface: ifc.id, frame, note };
  setNodeState(ctx, device, { pending: [...s.pending, pending] });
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

export function sendArpRequest(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  target: Ipv4,
  attempt: number,
) {
  const me = ipOf(ifc)!;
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
  const s = nodeState(ctx, device);
  setNodeState(ctx, device, { arpAttempts: { ...s.arpAttempts, [target]: attempt } });
  const tx = ctx.send({ device: device.id, iface: ifc.id }, frame);
  ctx.step({
    device: device.id,
    kind: attempt === 1 ? 'arp-request-sent' : 'arp-retry',
    layer: 2,
    frame,
    transmissions: tx ? [tx] : [],
    summary:
      attempt === 1
        ? `${device.label} broadcasts an ARP request out of ${ifc.id}: "Who has ${target}? Tell ${me}"`
        : `No reply yet — ${device.label} sends ARP request ${attempt} of ${ARP_MAX_ATTEMPTS} for ${target}`,
    decision: {
      rule: attempt === 1 ? 'arp-broadcast' : 'arp-retry',
      detail: `Sent to ff:ff:ff:ff:ff:ff because ${device.label} does not know which device has ${target} — every device in the broadcast domain must receive the question.`,
    },
  });
  ctx.schedule(ARP_TIMEOUT_MS, device.id, { type: 'arp-timeout', target, attempt });
}

/**
 * ARP timer expiry: retry, or give up and discard the queued packets. `onGiveUp` lets the device
 * add its own consequences (e.g. a host printing "Destination host unreachable").
 */
export function handleArpTimeout(
  ctx: SimContext,
  device: DeviceSpec,
  target: Ipv4,
  attempt: number,
  onGiveUp: (dropped: PendingPacket[]) => {
    detail: string;
    patch?: Partial<IpNodeState> & Record<string, unknown>;
  },
) {
  const s = nodeState(ctx, device);
  if (s.arpAttempts[target] !== attempt) return; // resolved meanwhile, or a newer attempt is running
  if (attempt < ARP_MAX_ATTEMPTS) {
    const ifcId = s.pending.find((p) => p.nextHop === target)?.iface;
    const ifc = device.interfaces.find((i) => i.id === ifcId) ?? device.interfaces.find((i) => i.ip)!;
    sendArpRequest(ctx, device, ifc, target, attempt + 1);
    return;
  }
  const dropped = s.pending.filter((p) => p.nextHop === target);
  const { [target]: _gone, ...attempts } = s.arpAttempts;
  const consequence = onGiveUp(dropped);
  ctx.setState(device.id, {
    ...nodeState(ctx, device),
    pending: s.pending.filter((p) => p.nextHop !== target),
    arpAttempts: attempts,
    ...consequence.patch,
  } as DeviceState);
  ctx.step({
    device: device.id,
    kind: 'arp-failed',
    layer: 2,
    summary: `${device.label} gives up: no ARP reply for ${target} after ${ARP_MAX_ATTEMPTS} attempts`,
    decision: { rule: 'arp-timeout', detail: consequence.detail },
    changes: dropped.map((p) => ({
      device: device.id,
      table: 'pending',
      op: 'remove',
      key: p.nextHop,
      before: p,
    })),
  });
}

/** ARP input, following RFC 826's "merge" logic. Replies to requests for this interface's address. */
export function handleArp(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  arp: ArpPacket,
) {
  const me = ipOf(ifc);
  const s = nodeState(ctx, device);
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
  setNodeState(ctx, device, {
    arp: arpTable,
    arpAttempts: attempts,
    pending: s.pending.filter((p) => p.nextHop !== arp.senderIp),
  });

  const role =
    arp.op === 1 && isTarget
      ? `The request asks for ${arp.targetIp}, which is ${device.label}'s address${device.kind === 'router' ? ` on ${ifc.id}` : ''}. Before replying, it records the asker's mapping (${arp.senderIp} → ${arp.senderMac}) — it will almost certainly need it to send its reply traffic.`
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
    const out = device.interfaces.find((i) => i.id === p.iface) ?? ifc;
    transmit(
      ctx,
      device,
      out,
      { ...p.frame, dst: arp.senderMac },
      p.note ??
        `The packet that was waiting for ARP can now be framed with destination MAC ${arp.senderMac} and sent.`,
    );
  }
}
