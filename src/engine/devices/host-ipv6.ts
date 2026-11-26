/**
 * IPv6 on end hosts: bringing an interface up (link-local + DAD), router discovery (RS/RA),
 * SLAAC, choosing a next hop, ping -6 and echo replies. Output follows Windows' `ping -6` style.
 */
import { ALL_NODES, ALL_ROUTERS, ipv6Network, withIid, type Ipv6 } from '../addressing/ipv6';
import {
  buildIpv6,
  finishDad,
  handleNdTimeout,
  handleNeighborDiscovery,
  interfaceId,
  learnNeighbor,
  linkLocalOf,
  onLinkFor,
  ownAddress,
  sendMulticast,
  sendV6Unicast,
  setV6,
  sourceFor,
  startDad,
  v6,
} from '../behaviours/ipv6-node';
import { nodeState, setNodeState } from '../behaviours/ip-node';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, InterfaceSpec, StateChange } from '../core/types';
import type { EthernetFrame, Icmpv6Message, Ipv6Packet, NdPrefixInfo } from '../pdu/types';

export const PING6_INTERVAL_MS = 1000;
export const PING6_TIMEOUT_MS = 4000;
const PING_ID = 1;
const PING_DATA = Array.from({ length: 32 }, (_, i) => 0x61 + (i % 23));

const v6Ifaces = (device: DeviceSpec) => device.interfaces.filter((i) => i.ipv6);

function print(ctx: SimContext, device: DeviceSpec, line: string) {
  setNodeState(ctx, device, { console: [...nodeState(ctx, device).console, line] });
}

/** Action: the interface comes up — form a link-local address and check it with DAD. */
export function ipv6Up(ctx: SimContext, device: DeviceSpec) {
  for (const ifc of v6Ifaces(device)) {
    if (v6(ctx, device).addresses.some((a) => a.iface === ifc.id)) continue; // already up
    startDad(ctx, device, ifc, {
      iface: ifc.id,
      address: linkLocalOf(device, ifc),
      prefix: 64,
      state: 'tentative',
      origin: 'link-local',
    });
  }
}

/** Timer: DAD finished. A usable link-local address on a SLAAC interface triggers router discovery. */
export function onDadDone(ctx: SimContext, device: DeviceSpec, address: Ipv6) {
  const done = finishDad(ctx, device, address);
  if (!done || done.origin !== 'link-local') return;
  const ifc = ctx.iface(device.id, done.iface);
  if (!ifc.ipv6?.slaac) return;
  const rs: Icmpv6Message = { kind: 'icmpv6', type: 133, code: 0, options: { sourceMac: ifc.mac } };
  ctx.step({
    device: device.id,
    kind: 'ndp',
    layer: 3,
    summary: `${device.label} asks for routers: Router Solicitation to all-routers (ff02::2)`,
    decision: {
      rule: 'rs-sent',
      detail:
        'Routers advertise themselves every few minutes anyway, but a host that has just come up doesn’t want to wait. It sends a Router Solicitation from its new link-local address to the all-routers group.',
    },
  });
  sendMulticast(ctx, device, ifc, buildIpv6(ctx, device, done.address, ALL_ROUTERS, rs, 255));
}

/** Action: send an unsolicited RA for this device's own static prefixes (used to model a rogue router). */
export function sendRouterAdvertisement(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  dst: Ipv6 = ALL_NODES,
  rogue = false,
) {
  const src = sourceFor(ctx, device, ifc.id, 'fe80::');
  if (!src) return;
  const prefixes: NdPrefixInfo[] = v6(ctx, device)
    .addresses.filter((a) => a.iface === ifc.id && a.origin === 'static' && a.prefix === 64)
    .map((a) => ({
      prefix: ipv6Network(a.address, 64),
      prefixLength: 64,
      onLink: true,
      autonomous: true,
      validLifetime: 2592000,
      preferredLifetime: 604800,
    }));
  const ra: Icmpv6Message = {
    kind: 'icmpv6',
    type: 134,
    code: 0,
    curHopLimit: 64,
    managed: Boolean(ifc.ipv6?.managed),
    other: Boolean(ifc.ipv6?.other),
    routerLifetime: 1800,
    reachableTime: 0,
    retransTimer: 0,
    options: { sourceMac: ifc.mac, mtu: 1500, prefixes },
  };
  if (rogue)
    ctx.step({
      device: device.id,
      kind: 'app',
      layer: 3,
      summary: `${device.label} sends a Router Advertisement — but it isn't a router`,
      decision: {
        rule: 'rogue-ra',
        detail:
          'Nothing in Neighbor Discovery proves who is allowed to be a router. Any device on the link can send an RA offering itself as the default gateway and handing out a prefix. This is how “rogue RA” man-in-the-middle and denial-of-service attacks work — and why switches offer RA Guard.',
      },
    });
  sendMulticast(ctx, device, ifc, buildIpv6(ctx, device, src, dst, ra, 255));
}

function handleRouterAdvertisement(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv6Packet,
) {
  const m = ip.payload;
  if (m.type !== 134) return;
  const base = { device: device.id, ingress: ifc.id, frame };
  const changes: StateChange[] = [];
  if (m.options.sourceMac) {
    const c = learnNeighbor(ctx, device, {
      ip: ip.src,
      mac: m.options.sourceMac,
      iface: ifc.id,
      state: 'STALE',
      isRouter: true,
    });
    if (c) changes.push(c);
  }
  const st = v6(ctx, device);
  if (m.routerLifetime > 0 && !st.routers.some((r) => r.address === ip.src)) {
    setV6(ctx, device, {
      routers: [...st.routers, { address: ip.src, iface: ifc.id, lifetime: m.routerLifetime }],
    });
    changes.push({
      device: device.id,
      table: 'ipv6-router',
      op: 'add',
      key: ip.src,
      after: `lifetime ${m.routerLifetime}s`,
    });
  }
  const onLink = [...v6(ctx, device).onLink];
  for (const p of m.options.prefixes ?? [])
    if (p.onLink && !onLink.some((o) => o.network === p.prefix && o.iface === ifc.id))
      onLink.push({ network: p.prefix, prefix: p.prefixLength, iface: ifc.id });
  setV6(ctx, device, { onLink, hopLimit: m.curHopLimit || v6(ctx, device).hopLimit });

  const slaacPrefixes = (m.options.prefixes ?? []).filter((p) => p.autonomous && p.prefixLength === 64);
  const routers = v6(ctx, device).routers;
  ctx.step({
    ...base,
    kind: 'ndp',
    layer: 3,
    summary: `${device.label} processes the Router Advertisement from ${ip.src}: default router${slaacPrefixes.length ? ` and prefix ${slaacPrefixes.map((p) => `${p.prefix}/64`).join(', ')}` : ''}`,
    decision: {
      rule: 'ra-received',
      detail: [
        `Hop limit 255 proves the RA came from this link. ${device.label} adds ${ip.src} — a link-local address — as a default router (lifetime ${m.routerLifetime} s): IPv6 default gateways are normally link-local addresses.`,
        routers.length > 1 ? `It now knows ${routers.length} default routers.` : '',
        slaacPrefixes.length && ifc.ipv6?.slaac
          ? `The prefix has the A flag, so ${device.label} will build its own address in it (SLAAC).`
          : '',
        m.managed
          ? 'M = 1: the network wants hosts to get addresses from a DHCPv6 server (stateful DHCPv6 — not modelled here).'
          : m.other
            ? 'O = 1: get other settings such as DNS servers from DHCPv6 (stateless DHCPv6).'
            : 'M = 0 and O = 0: SLAAC only. (DNS servers can come in an RDNSS option.)',
      ]
        .filter(Boolean)
        .join(' '),
    },
    changes,
  });

  if (!ifc.ipv6?.slaac) return;
  for (const p of slaacPrefixes) {
    const address = withIid(p.prefix, interfaceId(device, ifc));
    if (v6(ctx, device).addresses.some((a) => a.address === address)) continue;
    startDad(ctx, device, ifc, { iface: ifc.id, address, prefix: 64, state: 'tentative', origin: 'slaac' });
  }
}

/** The interface and next hop for a destination, or null if there is no route. */
function routeV6(
  ctx: SimContext,
  device: DeviceSpec,
  dst: Ipv6,
): { ifc: InterfaceSpec; nextHop: Ipv6; how: string } | null {
  const ifcs = v6Ifaces(device);
  if (!ifcs.length) return null;
  if (dst.startsWith('fe80'))
    return { ifc: ifcs[0]!, nextHop: dst, how: 'link-local destination: always on this link' };
  const on = onLinkFor(ctx, device, dst);
  if (on)
    return {
      ifc: ctx.iface(device.id, on.iface),
      nextHop: dst,
      how: `${dst} is in the on-link prefix ${on.network}/${on.prefix}: deliver directly`,
    };
  const r = v6(ctx, device).routers.at(-1);
  if (r)
    return {
      ifc: ctx.iface(device.id, r.iface),
      nextHop: r.address,
      how: `not on-link: send to the default router ${r.address}`,
    };
  return null;
}

/** Action/timer: ping -6. */
export function startPing6(ctx: SimContext, device: DeviceSpec, to: Ipv6, seq: number, count: number) {
  ctx.step({
    device: device.id,
    kind: 'app',
    layer: 7,
    summary: `${device.label} runs "ping -6 ${to}" (echo ${seq} of ${count})`,
    decision: {
      rule: 'ping6',
      detail: 'An ICMPv6 Echo Request (type 128), carried directly in IPv6 (Next Header 58).',
    },
  });
  const route = routeV6(ctx, device, to);
  const src = route ? sourceFor(ctx, device, route.ifc.id, to) : undefined;
  if (!route || !src) {
    print(ctx, device, 'PING: transmit failed. General failure.');
    ctx.step({
      device: device.id,
      kind: 'no-route',
      layer: 3,
      summary: `${device.label} can't send: ${!src ? 'it has no usable IPv6 address yet' : `no route to ${to} (no on-link prefix matches and no default router)`}`,
      decision: {
        rule: 'v6-no-route',
        detail:
          'Without a matching on-link prefix or a default router learned from an RA, an IPv6 host has nowhere to send the packet.',
      },
    });
    return;
  }
  const st = v6(ctx, device);
  setV6(ctx, device, { awaiting: [...st.awaiting, { seq, to }] });
  ctx.schedule(PING6_TIMEOUT_MS, device.id, { type: 'ping6-timeout', to, seq });
  ctx.step({
    device: device.id,
    kind: 'route-decision',
    layer: 3,
    summary: `${device.label}: ${route.how}`,
    decision: {
      rule: route.nextHop === to ? 'v6-on-link' : 'v6-via-router',
      detail: `Source address ${src}. Next hop ${route.nextHop}.`,
    },
  });
  const echo: Icmpv6Message = {
    kind: 'icmpv6',
    type: 128,
    code: 0,
    identifier: PING_ID,
    sequence: seq,
    data: PING_DATA,
  };
  sendV6Unicast(ctx, device, route.ifc, route.nextHop, buildIpv6(ctx, device, src, to, echo));
  if (seq < count)
    ctx.schedule(PING6_INTERVAL_MS, device.id, { type: 'ping6-next', to, seq: seq + 1, count });
}

export function onPing6Timeout(ctx: SimContext, device: DeviceSpec, seq: number) {
  const st = v6(ctx, device);
  if (!st.awaiting.some((a) => a.seq === seq)) return;
  setV6(ctx, device, { awaiting: st.awaiting.filter((a) => a.seq !== seq) });
  print(ctx, device, 'Request timed out.');
  ctx.step({
    device: device.id,
    kind: 'ping-timeout',
    layer: 7,
    summary: `${device.label}: Request timed out (no reply to echo ${seq})`,
    decision: { rule: 'ping-timeout', detail: 'Nothing came back within the timeout.' },
  });
}

export function onNdTimeout(ctx: SimContext, device: DeviceSpec, target: Ipv6, attempt: number) {
  handleNdTimeout(ctx, device, target, attempt, (dropped) => {
    const st = v6(ctx, device);
    const seqs = dropped.flatMap((p) => (p.payload.type === 128 ? [p.payload.sequence] : []));
    setV6(ctx, device, { awaiting: st.awaiting.filter((a) => !seqs.includes(a.seq)) });
    for (const _ of seqs) print(ctx, device, 'Destination host unreachable.');
  });
}

/** IPv6 input on a host. */
export function hostIpv6Input(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv6Packet,
) {
  const m = ip.payload;
  if (handleNeighborDiscovery(ctx, device, ifc, frame, ip)) return;
  if (m.type === 134) return handleRouterAdvertisement(ctx, device, ifc, frame, ip);
  if (m.type === 133) return; // hosts ignore Router Solicitations
  const mine = ownAddress(ctx, device, ip.dst);
  if (!mine) {
    ctx.step({
      device: device.id,
      kind: 'nic-drop',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} discards the packet: ${ip.dst} is not one of its addresses`,
      decision: { rule: 'v6-not-mine', detail: 'Hosts do not forward packets.' },
    });
    return;
  }
  if (m.type === 128) {
    ctx.step({
      device: device.id,
      kind: 'icmp-reply',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} accepts the ICMPv6 Echo Request from ${ip.src} and replies`,
      decision: {
        rule: 'echo6-request',
        detail:
          'EtherType 0x86DD → IPv6; destination is mine; Next Header 58 → ICMPv6; type 128 = Echo Request.',
      },
    });
    const route = routeV6(ctx, device, ip.src);
    if (!route) return;
    const reply: Icmpv6Message = { ...m, type: 129 };
    sendV6Unicast(ctx, device, route.ifc, route.nextHop, buildIpv6(ctx, device, ip.dst, ip.src, reply));
    return;
  }
  if (m.type === 129) {
    const st = v6(ctx, device);
    if (!st.awaiting.some((a) => a.seq === m.sequence)) return;
    setV6(ctx, device, { awaiting: st.awaiting.filter((a) => a.seq !== m.sequence) });
    const line = `Reply from ${ip.src}: time<1ms`;
    print(ctx, device, line);
    ctx.step({
      device: device.id,
      kind: 'complete',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} receives the Echo Reply: ${line}`,
      decision: {
        rule: 'echo6-reply',
        detail: `Hop limit ${ip.hopLimit}. Windows' ping -6 doesn't print it, but Wireshark shows it.`,
      },
    });
  }
}
