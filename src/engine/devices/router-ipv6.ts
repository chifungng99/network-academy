/**
 * IPv6 on routers: answering Router Solicitations with Router Advertisements (RFC 4861 §6),
 * answering pings to its own addresses, and forwarding between connected prefixes with the
 * hop limit decremented. Routes are the connected /64s; no static or dynamic IPv6 routing yet.
 */
import type { Ipv6 } from '../addressing/ipv6';
import {
  buildIpv6,
  handleNdTimeout,
  handleNeighborDiscovery,
  learnNeighbor,
  onLinkFor,
  ownAddress,
  sendV6Unicast,
} from '../behaviours/ipv6-node';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, InterfaceSpec, StateChange } from '../core/types';
import type { EthernetFrame, Icmpv6Message, Ipv6Packet } from '../pdu/types';
import { sendRouterAdvertisement } from './host-ipv6';

export function routerNdTimeout(ctx: SimContext, device: DeviceSpec, target: Ipv6, attempt: number) {
  handleNdTimeout(ctx, device, target, attempt, () => {});
}

export function routerIpv6Input(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv6Packet,
) {
  const m = ip.payload;
  const base = { device: device.id, ingress: ifc.id, frame };
  if (handleNeighborDiscovery(ctx, device, ifc, frame, ip)) return;

  if (m.type === 133) {
    if (!ifc.ipv6?.advertise) return;
    const changes: StateChange[] = [];
    if (m.options.sourceMac && ip.src !== '::') {
      const c = learnNeighbor(ctx, device, {
        ip: ip.src,
        mac: m.options.sourceMac,
        iface: ifc.id,
        state: 'STALE',
        isRouter: false,
      });
      if (c) changes.push(c);
    }
    ctx.step({
      ...base,
      kind: 'ndp',
      layer: 3,
      summary: `${device.label} answers the Router Solicitation with a Router Advertisement to all-nodes`,
      decision: {
        rule: 'rs-received',
        detail: `${device.label} is configured to advertise on ${ifc.id} (Cisco: ipv6 unicast-routing is on, and the interface has a /64). The RA carries its link-local address as the gateway, the prefix(es) for SLAAC, the M/O flags, the MTU and the hop limit. It goes to ff02::1, so every host on the link hears it.`,
      },
      changes,
    });
    sendRouterAdvertisement(ctx, device, ifc);
    return;
  }
  if (m.type === 134) {
    ctx.step({
      ...base,
      kind: 'ndp',
      layer: 3,
      summary: `${device.label} sees another Router Advertisement from ${ip.src} on ${ifc.id}`,
      decision: {
        rule: 'ra-heard-by-router',
        detail:
          'Routers don’t take default gateways from RAs, so it is ignored here — but hosts on this link will believe it.',
      },
    });
    return;
  }

  if (ownAddress(ctx, device, ip.dst)) {
    if (m.type !== 128) return;
    ctx.step({
      ...base,
      kind: 'icmp-reply',
      layer: 3,
      summary: `${ip.dst} is one of ${device.label}'s own addresses: it answers the ping itself`,
      decision: {
        rule: 'echo6-request',
        detail: 'Addressed to the router, so processed rather than forwarded.',
      },
    });
    const reply: Icmpv6Message = { ...m, type: 129 };
    const out = onLinkFor(ctx, device, ip.src);
    const egress = out ? ctx.iface(device.id, out.iface) : ifc;
    sendV6Unicast(ctx, device, egress, ip.src, buildIpv6(ctx, device, ip.dst, ip.src, reply, 64));
    return;
  }
  if (ip.dst.startsWith('ff')) return; // other multicast: not for routing in this model

  // ── Forwarding ──
  if (ip.src.startsWith('fe80') || ip.dst.startsWith('fe80')) {
    ctx.step({
      ...base,
      kind: 'no-route',
      layer: 3,
      summary: `${device.label} drops the packet: link-local addresses are never routed`,
      decision: {
        rule: 'v6-link-local-scope',
        detail:
          'fe80::/10 addresses are valid only on one link, so a router must not forward packets to or from them.',
      },
    });
    return;
  }
  if (ip.hopLimit <= 1) {
    ctx.step({
      ...base,
      kind: 'ttl-expired',
      layer: 3,
      summary: `${device.label} discards the packet: hop limit expired`,
      decision: {
        rule: 'v6-hop-limit',
        detail: 'Like IPv4’s TTL. (The ICMPv6 Time Exceeded message is not modelled yet.)',
      },
    });
    return;
  }
  const route = onLinkFor(ctx, device, ip.dst);
  if (!route) {
    ctx.step({
      ...base,
      kind: 'no-route',
      layer: 3,
      summary: `${device.label} has no IPv6 route to ${ip.dst}: the packet is dropped`,
      decision: { rule: 'v6-no-route', detail: 'Only connected prefixes are routed in this model.' },
    });
    return;
  }
  const egress = ctx.iface(device.id, route.iface);
  ctx.step({
    ...base,
    kind: 'route-lookup',
    layer: 3,
    summary: `${device.label} looks up ${ip.dst}: ${route.network}/${route.prefix} is directly connected on ${egress.id}`,
    decision: {
      rule: 'v6-connected',
      detail: `Longest prefix match works exactly as for IPv4 (show ipv6 route: C ${route.network}/${route.prefix}). The hop limit drops from ${ip.hopLimit} to ${ip.hopLimit - 1}. There is no header checksum to recompute — IPv6 dropped it.`,
    },
  });
  sendV6Unicast(ctx, device, egress, ip.dst, { ...ip, hopLimit: ip.hopLimit - 1 });
}
