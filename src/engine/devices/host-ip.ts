/**
 * Host IP output: building packets and the local-vs-remote decision that picks the next hop.
 * Shared by ping (host.ts) and the transport/application code (host-apps.ts).
 */
import { networkAddress, parseCidr, prefixToMask, sameSubnet, type Ipv4 } from '../addressing/ipv4';
import { nextIpId, resolveAndSend } from '../behaviours/ip-node';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, HostState, InterfaceSpec } from '../core/types';
import {
  IP_PROTO_ICMP,
  IP_PROTO_TCP,
  IP_PROTO_UDP,
  type IcmpMessage,
  type Ipv4Packet,
  type TcpSegment,
  type UdpDatagram,
} from '../pdu/types';

export const HOST_TTL = 128;

export function primaryIface(device: DeviceSpec): InterfaceSpec & { ip: string } {
  const i = device.interfaces.find((x) => x.ip);
  if (!i || !i.ip) throw new Error(`Host ${device.id} has no IPv4 address configured`);
  return i as InterfaceSpec & { ip: string };
}

export const myAddress = (device: DeviceSpec): Ipv4 => parseCidr(primaryIface(device).ip).address;

export const hostState = (ctx: SimContext, device: DeviceSpec) => ctx.state<HostState>(device.id);

export function setHost(ctx: SimContext, device: DeviceSpec, patch: Partial<HostState>) {
  ctx.setState(device.id, { ...hostState(ctx, device), ...patch });
}

export function printLine(ctx: SimContext, device: DeviceSpec, line: string, patch: Partial<HostState> = {}) {
  const s = hostState(ctx, device);
  ctx.setState(device.id, { ...s, ...patch, console: [...s.console, line] });
}

export function buildIp(
  ctx: SimContext,
  device: DeviceSpec,
  src: Ipv4,
  dst: Ipv4,
  payload: IcmpMessage | UdpDatagram | TcpSegment,
): Ipv4Packet {
  return {
    kind: 'ipv4',
    dscp: 0,
    ecn: 0,
    identification: nextIpId(ctx, device),
    // Windows and Linux set Don't Fragment on TCP (Path MTU Discovery); not on ping or DNS by default.
    dontFragment: payload.kind === 'tcp',
    moreFragments: false,
    fragmentOffset: 0,
    ttl: HOST_TTL,
    protocol: payload.kind === 'icmp' ? IP_PROTO_ICMP : payload.kind === 'udp' ? IP_PROTO_UDP : IP_PROTO_TCP,
    src,
    dst,
    payload,
  };
}

/**
 * IP output. `quiet` (used for packets after the first in a conversation) folds the routing
 * decision into the transmit step when the next hop's MAC is already cached, so traces stay
 * readable; any ARP that is actually needed is still shown in full.
 */
export function sendIp(ctx: SimContext, device: DeviceSpec, packet: Ipv4Packet, quiet = false) {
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
  const cached = hostState(ctx, device).arp.some((e) => e.ip === nextHop);
  if (quiet && cached) {
    resolveAndSend(
      ctx,
      device,
      ifc,
      nextHop,
      packet,
      local
        ? 'Destination is on the local subnet.'
        : `Destination is remote, so the next hop is the default gateway ${nextHop}.`,
      true,
    );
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
