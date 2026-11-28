/**
 * IPv4 router, modelled on Cisco IOS behaviour:
 *   1. Accept frames addressed to the ingress interface's MAC (or broadcast); answer ARP for its
 *      own interface addresses.
 *   2. Packet for one of its own addresses → process it (answers pings).
 *   3. Otherwise forward: check TTL (≤ 1 → discard + ICMP Time Exceeded), look up the destination
 *      in the routing table (longest prefix match; no match → discard + ICMP Net Unreachable),
 *      decrement TTL, then re-frame the packet for the next hop: NEW source MAC (the exit
 *      interface) and NEW destination MAC (the next hop, via ARP). IP addresses do not change.
 *
 *   4. NAT/PAT (behaviours/nat.ts): outside → inside packets are translated before routing;
 *      inside → outside packets are translated after routing.
 *
 * Simplifications (scenario assumptions): no ICMP rate limiting; ARP failure on the exit
 * interface drops the packet silently (IOS behaviour for incomplete ARP); no ACLs yet.
 */
import type { Ipv4 } from '../addressing/ipv4';
import {
  handleArp,
  handleArpTimeout,
  ipOf,
  nextIpId,
  nicAccepts,
  resolveAndSend,
} from '../behaviours/ip-node';
import { aclPermits } from '../behaviours/acl';
import { firewallPermits } from '../behaviours/firewall';
import { ipsecInput, ipsecOutbound } from './ipsec';
import { flowCount, netflowExport } from './monitoring';
import { manualChange } from './automation';
import { natInbound, natOutbound } from '../behaviours/nat';
import { describeRoute, forwardingAddress, isConnected, lookupRoute } from '../behaviours/routing';
import type { DeviceBehaviour, SimContext } from '../core/simulator';
import type { DeviceSpec, InterfaceSpec, RouterState } from '../core/types';
import { ipv4Bytes, isIcmpError } from '../pdu/dissect';
import {
  IP_PROTO_ICMP,
  IP_PROTO_TCP,
  type EthernetFrame,
  type IcmpMessage,
  type Ipv4Packet,
  type TcpSegment,
} from '../pdu/types';

/** Cisco IOS originates packets (pings, ICMP errors) with TTL 255. */
export const ROUTER_TTL = 255;

import { routerIpv6Input, routerNdTimeout } from './router-ipv6';
import { dhcpRouterInput } from './dhcp';
import { longIfName, routerLog } from './logging';
import {
  hsrpArpReply,
  hsrpHelloTimer,
  hsrpHoldExpired,
  hsrpInput,
  hsrpLinkDown,
  hsrpOwnsIp,
  hsrpOwnsMac,
  hsrpSpeakEnd,
  hsrpStart,
} from './hsrp';

const isMulticastIp = (ip: string) => {
  const first = Number(ip.split('.')[0]);
  return first >= 224 && first <= 239;
};
import { ospfInput, ospfLinkDown, ospfStart, rebuildRoutes, runSpf, waitTimerExpired } from './ospf';

const routerState = (ctx: SimContext, device: DeviceSpec) => ctx.state<RouterState>(device.id);

export const routerBehaviour: DeviceBehaviour = {
  onAction(ctx, device, action) {
    if (action.type === 'set-config') manualChange(ctx, device, action.facts, action.who, action.why);
  },
  onTimer(ctx, device, timer) {
    if (timer.type === 'nd-timeout') return routerNdTimeout(ctx, device, timer.target, timer.attempt);
    if (timer.type === 'ospf-start') return ospfStart(ctx, device);
    if (timer.type === 'netflow-export') return netflowExport(ctx, device, (p) => routerSend(ctx, device, p));
    if (timer.type === 'ospf-wait') return waitTimerExpired(ctx, device, timer.iface);
    if (timer.type === 'ospf-spf') return runSpf(ctx, device);
    if (timer.type === 'link-down') return linkDown(ctx, device, timer.iface);
    if (timer.type === 'hsrp-start') return hsrpStart(ctx, device, timer.iface);
    if (timer.type === 'hsrp-hello') return hsrpHelloTimer(ctx, device, timer.iface);
    if (timer.type === 'hsrp-speak-end') return hsrpSpeakEnd(ctx, device, timer.iface);
    if (timer.type === 'hsrp-hold') return hsrpHoldExpired(ctx, device, timer.iface, timer.since);
    if (timer.type !== 'arp-timeout') return;
    handleArpTimeout(ctx, device, timer.target, timer.attempt, () => ({
      detail: `Nothing answered for ${timer.target}, so ${device.label} discards the packets waiting for it. A router does not tell the sender about an ARP failure; the sender's ping simply times out.`,
    }));
  },

  onFrame(ctx, device, ingress, frame) {
    const ifc = ctx.iface(device.id, ingress);
    // As HSRP Active, the NIC also accepts frames for the virtual MAC.
    if (!hsrpOwnsMac(ctx, device, ifc, frame.dst) && !nicAccepts(ctx, device, ifc, frame)) return;
    const p = frame.payload;
    if (p.kind === 'bpdu') return;
    if (p.kind === 'arp' && p.op === 1 && hsrpOwnsIp(ctx, device, ifc, p.targetIp)) {
      hsrpArpReply(ctx, device, ifc, frame);
      return;
    }
    if (p.kind === 'arp') {
      handleArp(ctx, device, ifc, frame, p);
      return;
    }
    if (p.kind === 'ipv6') {
      routerIpv6Input(ctx, device, ifc, frame, p);
      return;
    }
    if (p.payload.kind === 'ospf') {
      ospfInput(ctx, device, ifc, frame, p, p.payload);
      return;
    }
    if (p.payload.kind === 'udp' && p.payload.app?.kind === 'hsrp') {
      hsrpInput(ctx, device, ifc, frame, p, p.payload.app);
      return;
    }
    if (dhcpRouterInput(ctx, device, ifc, frame, p, (pkt) => routerSend(ctx, device, pkt))) return;
    if (isMulticastIp(p.dst)) return; // other multicast: not routed in this model
    // An inbound access list is checked first, before NAT and routing.
    if (!aclPermits(ctx, device, ifc, 'in', p, frame, () => sendIcmpError(ctx, device, ifc, p, 3, 13)))
      return;
    // IPsec: IKE and ESP addressed to this router (an ESP packet's contents are then forwarded).
    if (
      ipsecInput(
        ctx,
        device,
        ifc,
        frame,
        p,
        (pkt) => routerSend(ctx, device, pkt),
        (inner) => forward(ctx, device, ifc, frame, inner),
      )
    )
      return;
    // NAT: traffic arriving on the outside interface is translated back before anything else.
    const pkt = natInbound(ctx, device, ifc.id, p) ?? p;
    const mine = device.interfaces.find((i) => ipOf(i) === pkt.dst || hsrpOwnsIp(ctx, device, i, pkt.dst));
    if (mine) receiveForMe(ctx, device, ifc, frame, pkt);
    else forward(ctx, device, ifc, frame, pkt);
  },
};

/** The link on an interface failed: connected routes go, and OSPF loses the neighbours there. */
function linkDown(ctx: SimContext, device: DeviceSpec, iface: string) {
  const s = routerState(ctx, device);
  ctx.setState(device.id, { ...s, linkDown: [...(s.linkDown ?? []), iface] });
  const before = routerState(ctx, device).routes.map(describeRoute);
  hsrpLinkDown(ctx, device, iface);
  const { lost, out } = ospfLinkDown(ctx, device, iface);
  const after = rebuildRoutes(ctx, device).map(describeRoute);
  const removed = before.filter((r) => !after.includes(r));
  ctx.step({
    device: device.id,
    kind: 'link-down',
    layer: 1,
    transmissions: out,
    summary: `${device.label} ${iface} goes down${lost.length ? `: OSPF neighbour ${lost.join(', ')} lost` : ''}`,
    decision: {
      rule: 'interface-down',
      detail: `${iface} is down/down. Its connected and local routes leave the routing table${removed.length ? ` (${removed.join('; ')})` : ''}, along with any route through it.${
        lost.length
          ? ` OSPF sees the interface go down and drops the neighbour at once — no need to wait for the ${40} s dead interval, which only matters when a neighbour falls silent while the link stays up. ${device.label} re-originates its Router-LSA without that link and floods it to its remaining neighbours.`
          : ''
      }`,
    },
    changes: removed.map((r) => ({
      device: device.id,
      table: 'route' as const,
      op: 'remove' as const,
      key: r,
      before: r,
    })),
  });
  if (!device.logging && !device.snmp) return;
  const name = longIfName(iface);
  routerLog(
    ctx,
    device,
    [
      { severity: 3, text: `%LINK-3-UPDOWN: Interface ${name}, changed state to down` },
      { severity: 5, text: `%LINEPROTO-5-UPDOWN: Line protocol on Interface ${name}, changed state to down` },
      ...lost.map((rid) => ({
        severity: 5,
        text: `%OSPF-5-ADJCHG: Process 1, Nbr ${rid} on ${name} from FULL to DOWN, Neighbor Down: Interface down or detached`,
      })),
    ],
    (p) => routerSend(ctx, device, p),
    { ifIndex: device.interfaces.findIndex((i) => i.id === iface) + 1, iface },
  );
}

function receiveForMe(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
) {
  const icmp = ip.payload;
  if (icmp.kind === 'icmp' && icmp.type === 8) {
    ctx.step({
      device: device.id,
      kind: 'icmp-reply',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${ip.dst} is one of ${device.label}'s own addresses: it answers the ping itself`,
      decision: {
        rule: 'echo-request',
        detail: `The packet is addressed to the router (a "local" /32 route), so it is processed rather than forwarded. The Echo Reply is sent back to ${ip.src}.`,
      },
    });
    originate(ctx, device, ip.dst, ip.src, { ...icmp, type: 0 });
    return;
  }
  if (icmp.kind === 'tcp' && icmp.flags.syn && !icmp.flags.ack) {
    ctx.step({
      device: device.id,
      kind: 'tcp',
      layer: 4,
      ingress: ifc.id,
      frame,
      summary: `Nothing on ${device.label} listens on TCP ${icmp.dstPort}${device.nat?.outside === ifc.id ? ', and no NAT translation matches' : ''}: it answers with RST`,
      decision: {
        rule: 'router-tcp-refused',
        detail:
          device.nat?.outside === ifc.id
            ? `This connection attempt came from outside to ${ip.dst}:${icmp.dstPort}. No inside host started a conversation that would have created a translation, and there is no static port forward for this port, so NAT has nowhere to send it — the packet is the router’s own, and the router has no such service. Unsolicited inbound connections therefore fail. NAT hides inside hosts as a side effect; it is not a firewall policy.`
            : `The router has no service on port ${icmp.dstPort}.`,
      },
    });
    const rst: TcpSegment = {
      kind: 'tcp',
      srcPort: icmp.dstPort,
      dstPort: icmp.srcPort,
      seq: 0,
      ack: (icmp.seq + 1) >>> 0,
      flags: { rst: true, ack: true },
      window: 0,
    };
    originate(ctx, device, ip.dst, ip.src, rst);
    return;
  }
  ctx.step({
    device: device.id,
    kind: 'deliver',
    layer: 3,
    ingress: ifc.id,
    frame,
    summary: `${device.label} receives a packet addressed to itself and has nothing more to do with it`,
    decision: {
      rule: 'to-router',
      detail: 'Packets addressed to the router are handled by its own control plane, not forwarded.',
    },
  });
}

function forward(
  ctx: SimContext,
  device: DeviceSpec,
  ingress: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
) {
  // NetFlow counts every packet the router is asked to route (ip flow ingress).
  flowCount(ctx, device, ingress, ip);
  // ── TTL ────────────────────────────────────────────────────────────────
  if (ip.ttl <= 1) {
    ctx.step({
      device: device.id,
      kind: 'ttl-expired',
      layer: 3,
      ingress: ingress.id,
      frame,
      summary: `${device.label} discards the packet: its TTL is ${ip.ttl}, and forwarding would take it to 0`,
      decision: {
        rule: 'ttl-expired',
        detail: `Every router decrements TTL by 1 and must not forward a packet whose TTL would reach 0. This stops packets circling forever in a routing loop. ${
          device.suppressTimeExceeded
            ? `Normally it would report this with ICMP Time Exceeded, but ${device.label} is set up not to: a security policy filters ICMP Time Exceeded at this hop, so the sender hears nothing.`
            : `${device.label} reports it to the sender with ICMP Time Exceeded — the same message traceroute uses to discover each hop.`
        }`,
      },
    });
    if (!device.suppressTimeExceeded) sendIcmpError(ctx, device, ingress, ip, 11, 0);
    return;
  }

  // ── Routing table lookup ───────────────────────────────────────────────
  const { routes } = routerState(ctx, device);
  const { best, candidates, why } = lookupRoute(routes, ip.dst);
  if (!best) {
    ctx.step({
      device: device.id,
      kind: 'no-route',
      layer: 3,
      ingress: ingress.id,
      frame,
      summary: `${device.label} has no route to ${ip.dst}: the packet is discarded`,
      decision: {
        rule: 'no-route',
        detail: `${why} ${device.label} drops the packet and tells the sender with ICMP Destination Unreachable (code 0, net unreachable).`,
      },
    });
    sendIcmpError(ctx, device, ingress, ip, 3, 0);
    return;
  }

  const exit = device.interfaces.find((i) => i.id === best.iface)!;
  const nextHop = forwardingAddress(best, ip.dst);
  const viaNextHop = !isConnected(best);
  const sourceName: Record<string, string> = {
    static: 'a static route',
    ospf: 'a route learned from OSPF',
    eigrp: 'a route learned from EIGRP',
    rip: 'a route learned from RIP',
    bgp: 'a route learned from BGP',
  };
  const howReached = !viaNextHop
    ? `The destination's network is directly attached to ${exit.id}, so the next hop is the destination itself.`
    : !best.nextHop
      ? `The route names only an exit interface (${exit.id}), so ${device.label} treats ${ip.dst} as if it were on that link and ARPs for it directly — which only works if something answers (proxy ARP). Prefer routes with a next-hop address on Ethernet.`
      : best.gateway && best.gateway !== best.nextHop
        ? `It is ${sourceName[best.source]} via ${best.nextHop}, which is not on a connected subnet; ${device.label} looks up ${best.nextHop} in turn (a recursive lookup) and finds it reachable via ${best.gateway} out of ${exit.id}.`
        : `It is ${sourceName[best.source]}: "send it to ${best.nextHop}", which is reachable out of ${exit.id}.`;
  const forwarded: Ipv4Packet = { ...ip, ttl: ip.ttl - 1 };
  ctx.step({
    device: device.id,
    kind: 'route-lookup',
    layer: 3,
    ingress: ingress.id,
    frame,
    summary: `${device.label} looks up ${ip.dst}: best match ${best.network}/${best.prefix} → ${viaNextHop ? (best.nextHop ? `next hop ${best.nextHop}` : 'exit interface') : 'directly connected'}, out of ${exit.id}`,
    decision: {
      rule: !viaNextHop
        ? 'connected-route'
        : best.prefix === 0
          ? 'default-route'
          : best.source === 'static'
            ? 'static-route'
            : `${best.source}-route`,
      detail: `Decapsulation stops at Layer 3: the frame was addressed to ${device.label}'s ${ingress.id} MAC, but the packet is for ${ip.dst}. ${why} ${howReached} TTL ${ip.ttl} → ${forwarded.ttl}; the header checksum is recalculated.`,
      data: {
        candidates: candidates.map(describeRoute),
        chosen: describeRoute(best),
        nextHop,
        exit: exit.id,
      },
    },
  });
  // A zone-based firewall checks traffic between zones once the exit interface is known (before NAT).
  if (!firewallPermits(ctx, device, ingress, exit, forwarded, frame)) return;
  // IPsec: protected traffic is encrypted into the tunnel (or triggers IKE) instead of being sent as is.
  if (ipsecOutbound(ctx, device, exit, forwarded, (pkt) => routerSend(ctx, device, pkt))) return;
  // NAT happens after routing for inside → outside traffic.
  const out = natOutbound(ctx, device, ingress.id, exit.id, forwarded);
  if (!out) return; // dynamic NAT pool exhausted: dropped (the step explains)
  // An outbound access list is checked last, after routing and NAT.
  if (
    !aclPermits(ctx, device, exit, 'out', out, undefined, () =>
      sendIcmpError(ctx, device, ingress, forwarded, 3, 13),
    )
  )
    return;
  const translated = out !== forwarded;
  resolveAndSend(
    ctx,
    device,
    exit,
    nextHop,
    out,
    translated
      ? `Re-framed for the next link with ${device.label}'s ${exit.id} MAC as the source. After NAT the packet now comes from ${out.src}; the destination ${out.dst} is unchanged.`
      : `Re-framed for the next link: source MAC is now ${device.label}'s ${exit.id} (${exit.mac}) and destination MAC is the next hop ${nextHop}. The source and destination IP addresses are unchanged (${ip.src} → ${ip.dst}); only the TTL went down by one.`,
    // For TCP/UDP flows, fold ARP-cache hits into the transmit step to keep traces readable.
    out.payload.kind !== 'icmp',
  );
}

/** Routes and sends a complete packet the router has built (e.g. a relayed DHCP message). */
export function routerSend(ctx: SimContext, device: DeviceSpec, packet: Ipv4Packet): boolean {
  const { routes } = routerState(ctx, device);
  const { best } = lookupRoute(routes, packet.dst);
  if (!best) return false;
  const exit = device.interfaces.find((i) => i.id === best.iface)!;
  resolveAndSend(ctx, device, exit, forwardingAddress(best, packet.dst), packet);
  return true;
}

/** Sends a packet that the router itself creates (ping reply, ICMP error, TCP reset). */
function originate(
  ctx: SimContext,
  device: DeviceSpec,
  src: Ipv4,
  dst: Ipv4,
  payload: IcmpMessage | TcpSegment,
) {
  const { routes } = routerState(ctx, device);
  const { best } = lookupRoute(routes, dst);
  if (!best) return; // nowhere to send it: silently dropped (as IOS would)
  const exit = device.interfaces.find((i) => i.id === best.iface)!;
  const packet: Ipv4Packet = {
    kind: 'ipv4',
    dscp: 0,
    ecn: 0,
    identification: nextIpId(ctx, device),
    dontFragment: false,
    moreFragments: false,
    fragmentOffset: 0,
    ttl: ROUTER_TTL,
    protocol: payload.kind === 'icmp' ? IP_PROTO_ICMP : IP_PROTO_TCP,
    src,
    dst,
    payload,
  };
  resolveAndSend(ctx, device, exit, forwardingAddress(best, dst), packet);
}

/**
 * ICMP error back to the original sender (RFC 792 / RFC 1812): carries the original IP header plus
 * the first 8 bytes of its payload. Never sent in response to another ICMP error.
 */
function sendIcmpError(
  ctx: SimContext,
  device: DeviceSpec,
  ingress: InterfaceSpec,
  original: Ipv4Packet,
  type: 3 | 11,
  code: number,
) {
  if (original.payload.kind === 'icmp' && isIcmpError(original.payload.type)) return;
  // RFC 1812 4.3.2.4: source the error from the interface it is sent out of (towards the sender).
  const back = lookupRoute(routerState(ctx, device).routes, original.src).best;
  const exit = back && device.interfaces.find((i) => i.id === back.iface);
  const src = (exit && ipOf(exit)) ?? ipOf(ingress) ?? ipOf(device.interfaces.find((i) => i.ip)!)!;
  const data = ipv4Bytes(original).slice(0, 28);
  ctx.step({
    device: device.id,
    kind: 'icmp-error',
    layer: 3,
    summary: `${device.label} sends ICMP ${type === 11 ? 'Time Exceeded' : 'Destination Unreachable'} back to ${original.src}`,
    decision: {
      rule: type === 11 ? 'icmp-time-exceeded' : 'icmp-unreachable',
      detail: `The error is a brand-new packet from ${src} — the interface it leaves by, towards ${original.src}${exit && exit.id !== ingress.id ? ` (not ${ipOf(ingress)}, where the bad packet arrived)` : ', which here is also where the bad packet arrived'}. It carries the original IP header and first 8 bytes, so the sender can match it to the packet that failed.`,
    },
  });
  originate(ctx, device, src, original.src, { kind: 'icmp', type, code, identifier: 0, sequence: 0, data });
}
