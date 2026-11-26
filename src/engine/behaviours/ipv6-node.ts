/**
 * IPv6 behaviour shared by hosts and routers (RFC 4861 Neighbor Discovery, RFC 4862 SLAAC/DAD):
 * addresses and their states, multicast group membership, the neighbor cache, address
 * resolution with Neighbor Solicitation/Advertisement, duplicate address detection, and sending.
 *
 * Simplifications (docs/ACCURACY.md): no MLD reports, no random delays, one DAD probe, neighbor
 * cache states limited to INCOMPLETE/REACHABLE/STALE, ICMPv6 is the only upper layer.
 */
import {
  ALL_NODES,
  ALL_ROUTERS,
  eui64Iid,
  ipv6InPrefix,
  ipv6Network,
  linkLocalFrom,
  multicastMac,
  normaliseIpv6,
  parseIpv6Cidr,
  randomIid,
  solicitedNode,
  UNSPECIFIED,
  type Ipv6,
} from '../addressing/ipv6';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, InterfaceSpec, Ipv6State, NdEntry, StateChange, V6Address } from '../core/types';
import {
  ETHERTYPE_IPV6,
  IP_PROTO_ICMPV6,
  type EthernetFrame,
  type Icmpv6Message,
  type Ipv6Packet,
} from '../pdu/types';
import { nodeState, setNodeState, transmit } from './ip-node';

export const ND_RETRANS_MS = 1000;
export const ND_MAX_ATTEMPTS = 3;
export const DAD_WAIT_MS = 1000;
export const DEFAULT_HOP_LIMIT = 64;

export const emptyIpv6State = (): Ipv6State => ({
  addresses: [],
  neighbors: [],
  routers: [],
  onLink: [],
  pending: [],
  ndAttempts: {},
  hopLimit: DEFAULT_HOP_LIMIT,
  awaiting: [],
});

/** The interface ID for a device's interface, by its configured method. */
export function interfaceId(device: DeviceSpec, ifc: InterfaceSpec): number[] {
  return ifc.ipv6?.iid === 'random' ? randomIid(`${device.id}/${ifc.id}`) : eui64Iid(ifc.mac);
}

export function linkLocalOf(device: DeviceSpec, ifc: InterfaceSpec): Ipv6 {
  return ifc.ipv6?.linkLocal ? normaliseIpv6(ifc.ipv6.linkLocal) : linkLocalFrom(interfaceId(device, ifc));
}

/** IPv6 state at the start of a simulation: statically configured interfaces are already up. */
export function initialIpv6State(device: DeviceSpec): Ipv6State {
  const st = emptyIpv6State();
  for (const ifc of device.interfaces) {
    const cfg = ifc.ipv6;
    if (!cfg?.addresses?.length) continue;
    st.addresses.push({
      iface: ifc.id,
      address: linkLocalOf(device, ifc),
      prefix: 64,
      state: 'preferred',
      origin: 'link-local',
    });
    for (const a of cfg.addresses) {
      const { address, prefix } = parseIpv6Cidr(a);
      st.addresses.push({ iface: ifc.id, address, prefix, state: 'preferred', origin: 'static' });
      st.onLink.push({ network: ipv6Network(address, prefix), prefix, iface: ifc.id });
    }
    if (cfg.defaultRouter)
      st.routers.push({ address: normaliseIpv6(cfg.defaultRouter), iface: ifc.id, lifetime: 0 });
  }
  return st;
}

export const v6 = (ctx: SimContext, device: DeviceSpec): Ipv6State => nodeState(ctx, device).ipv6;

export function setV6(ctx: SimContext, device: DeviceSpec, patch: Partial<Ipv6State>) {
  setNodeState(ctx, device, { ipv6: { ...v6(ctx, device), ...patch } });
}

/** Multicast groups an interface listens to: all-nodes, all-routers (routers), and a solicited-node group per address. */
export function joinedGroups(ctx: SimContext, device: DeviceSpec, ifcId: string): Ipv6[] {
  const st = v6(ctx, device);
  const mine = st.addresses.filter((a) => a.iface === ifcId && a.state !== 'duplicate');
  if (!mine.length) return [];
  const groups = new Set<Ipv6>([ALL_NODES, ...mine.map((a) => solicitedNode(a.address))]);
  if (device.kind === 'router') groups.add(ALL_ROUTERS);
  return [...groups];
}

/** Whether the NIC passes up an IPv6 multicast frame: only for groups this interface has joined (RFC 2464 §7). */
export function acceptsV6MulticastMac(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  mac: string,
): boolean {
  return joinedGroups(ctx, device, ifc.id).some((g) => multicastMac(g) === mac);
}

export function ownAddress(
  ctx: SimContext,
  device: DeviceSpec,
  address: Ipv6,
  includeTentative = false,
): V6Address | undefined {
  return v6(ctx, device).addresses.find(
    (a) =>
      a.address === address && (a.state === 'preferred' || (includeTentative && a.state === 'tentative')),
  );
}

/** Best source address for a destination: link-local for link-local/multicast destinations, else a global one. */
export function sourceFor(ctx: SimContext, device: DeviceSpec, ifcId: string, dst: Ipv6): Ipv6 | undefined {
  const usable = v6(ctx, device).addresses.filter((a) => a.iface === ifcId && a.state === 'preferred');
  const linkScope = dst.startsWith('fe80') || dst.startsWith('ff02');
  const ll = usable.find((a) => a.origin === 'link-local');
  const global = usable.find((a) => a.origin !== 'link-local');
  return (linkScope ? ll : (global ?? ll))?.address;
}

export function buildIpv6(
  ctx: SimContext,
  device: DeviceSpec,
  src: Ipv6,
  dst: Ipv6,
  payload: Icmpv6Message,
  hopLimit?: number,
): Ipv6Packet {
  return {
    kind: 'ipv6',
    trafficClass: 0,
    flowLabel: 0,
    nextHeader: IP_PROTO_ICMPV6,
    hopLimit: hopLimit ?? v6(ctx, device).hopLimit,
    src,
    dst,
    payload,
  };
}

export function frameFor(ifc: InterfaceSpec, dstMac: string, packet: Ipv6Packet): EthernetFrame {
  return { kind: 'ethernet', dst: dstMac, src: ifc.mac, etherType: ETHERTYPE_IPV6, payload: packet };
}

function neighborChange(device: DeviceSpec, before: NdEntry | undefined, after: NdEntry): StateChange {
  return {
    device: device.id,
    table: 'ndp',
    op: before ? 'update' : 'add',
    key: after.ip,
    before: before ? `${before.mac ?? '(incomplete)'} ${before.state}` : undefined,
    after: `${after.mac ?? '(incomplete)'} ${after.state}${after.isRouter ? ' router' : ''}`,
  };
}

/** Adds or updates a neighbor cache entry and returns the state change. */
export function learnNeighbor(ctx: SimContext, device: DeviceSpec, entry: NdEntry): StateChange | null {
  const st = v6(ctx, device);
  const before = st.neighbors.find((n) => n.ip === entry.ip && n.iface === entry.iface);
  if (
    before &&
    before.mac === entry.mac &&
    before.state === entry.state &&
    before.isRouter === entry.isRouter
  )
    return null;
  setV6(ctx, device, { neighbors: [...st.neighbors.filter((n) => n !== before), entry] });
  return neighborChange(device, before, entry);
}

/** Sends a multicast IPv6 packet (MAC derived from the group). */
export function sendMulticast(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  packet: Ipv6Packet,
  why?: string,
) {
  transmit(ctx, device, ifc, frameFor(ifc, multicastMac(packet.dst), packet), why);
}

/**
 * Sends a unicast IPv6 packet to `nextHop` on `ifc`, resolving its MAC with Neighbor Discovery
 * first if it isn't in the neighbor cache (the IPv6 counterpart of resolveAndSend for ARP).
 */
export function sendV6Unicast(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  nextHop: Ipv6,
  packet: Ipv6Packet,
  why?: string,
) {
  const st = v6(ctx, device);
  const n = st.neighbors.find((x) => x.ip === nextHop && x.iface === ifc.id && x.mac);
  if (n?.mac) {
    transmit(ctx, device, ifc, frameFor(ifc, n.mac, packet), why);
    return;
  }
  const already = st.pending.some((p) => p.nextHop === nextHop);
  setV6(ctx, device, { pending: [...st.pending, { nextHop, iface: ifc.id, packet }] });
  ctx.step({
    device: device.id,
    kind: 'ndp',
    layer: 3,
    summary: `Neighbor cache miss: ${device.label} doesn't know the MAC address for ${nextHop}`,
    decision: {
      rule: 'nd-miss',
      detail: already
        ? `Resolution of ${nextHop} is already in progress; the packet waits in the queue.`
        : `IPv6 has no ARP. ${device.label} queues the packet and sends a Neighbor Solicitation — an ICMPv6 message — to ${nextHop}'s solicited-node multicast group.`,
    },
  });
  if (!already) solicit(ctx, device, ifc, nextHop, 1);
}

/** Sends a Neighbor Solicitation for address resolution. */
export function solicit(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  target: Ipv6,
  attempt: number,
) {
  const src = sourceFor(ctx, device, ifc.id, target) ?? UNSPECIFIED;
  const group = solicitedNode(target);
  const ns: Icmpv6Message = { kind: 'icmpv6', type: 135, code: 0, target, options: { sourceMac: ifc.mac } };
  const st = v6(ctx, device);
  setV6(ctx, device, { ndAttempts: { ...st.ndAttempts, [target]: attempt } });
  if (attempt === 1)
    learnNeighbor(ctx, device, { ip: target, iface: ifc.id, state: 'INCOMPLETE', isRouter: false });
  sendMulticast(
    ctx,
    device,
    ifc,
    buildIpv6(ctx, device, src, group, ns, 255),
    `Neighbor Solicitation ${attempt} of ${ND_MAX_ATTEMPTS}: “who has ${target}?”, to ${group} (MAC ${multicastMac(group)}). Only interfaces that joined that group accept it.`,
  );
  ctx.schedule(ND_RETRANS_MS, device.id, { type: 'nd-timeout', target, attempt });
}

export function handleNdTimeout(
  ctx: SimContext,
  device: DeviceSpec,
  target: Ipv6,
  attempt: number,
  onFail: (dropped: Ipv6Packet[]) => void,
) {
  const st = v6(ctx, device);
  if (st.neighbors.some((n) => n.ip === target && n.mac)) return; // resolved
  const pend = st.pending.filter((p) => p.nextHop === target);
  if (!pend.length) return;
  if (attempt < ND_MAX_ATTEMPTS) {
    solicit(ctx, device, ctx.iface(device.id, pend[0]!.iface), target, attempt + 1);
    return;
  }
  setV6(ctx, device, {
    pending: st.pending.filter((p) => p.nextHop !== target),
    neighbors: st.neighbors.filter((n) => !(n.ip === target && !n.mac)),
  });
  ctx.step({
    device: device.id,
    kind: 'ndp',
    layer: 3,
    summary: `${device.label} gives up resolving ${target}: no Neighbor Advertisement after ${ND_MAX_ATTEMPTS} solicitations`,
    decision: { rule: 'nd-failed', detail: 'The queued packets are discarded.' },
  });
  onFail(pend.map((p) => p.packet));
}

/** Handles Neighbor Solicitations and Advertisements. Returns true if the message was ND. */
export function handleNeighborDiscovery(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv6Packet,
): boolean {
  const m = ip.payload;
  const base = { device: device.id, ingress: ifc.id, frame };
  if (m.type === 135) {
    const mine = v6(ctx, device).addresses.find((a) => a.address === m.target && a.iface === ifc.id);
    if (!mine) {
      ctx.step({
        ...base,
        kind: 'nic-drop',
        layer: 3,
        summary: `${device.label} ignores the Neighbor Solicitation: ${m.target} is not its address`,
        decision: {
          rule: 'ns-not-mine',
          detail:
            'It shares the last 24 bits (so the same solicited-node group), but the full target address is someone else’s.',
        },
      });
      return true;
    }
    if (ip.src === UNSPECIFIED) {
      // Duplicate Address Detection probe for an address we use.
      if (mine.state === 'tentative') {
        // Both are probing the same address at once: RFC 4862 treats it as a duplicate too.
        markDuplicate(
          ctx,
          device,
          mine,
          base,
          'Another device is probing the same tentative address at the same moment.',
        );
        return true;
      }
      ctx.step({
        ...base,
        kind: 'ndp',
        layer: 3,
        summary: `${device.label} defends ${m.target}: another device wants to use it (Duplicate Address Detection)`,
        decision: {
          rule: 'dad-defend',
          detail: `The solicitation comes from :: — the sender has no address yet and is checking whether ${m.target} is free. It is ${device.label}’s, so ${device.label} answers to all-nodes (the prober has no address to reply to).`,
        },
      });
      const na: Icmpv6Message = {
        kind: 'icmpv6',
        type: 136,
        code: 0,
        target: m.target,
        router: device.kind === 'router',
        solicited: false,
        override: true,
        options: { targetMac: ifc.mac },
      };
      sendMulticast(ctx, device, ifc, buildIpv6(ctx, device, m.target, ALL_NODES, na, 255));
      return true;
    }
    if (mine.state !== 'preferred') return true;
    const change = m.options.sourceMac
      ? learnNeighbor(ctx, device, {
          ip: ip.src,
          mac: m.options.sourceMac,
          iface: ifc.id,
          state: 'STALE',
          isRouter: false,
        })
      : null;
    ctx.step({
      ...base,
      kind: 'ndp',
      layer: 3,
      summary: `${device.label} answers the Neighbor Solicitation: ${m.target} is at ${ifc.mac}`,
      decision: {
        rule: 'ns-for-me',
        detail: `The target is ${device.label}’s own address. Like an ARP target, it also caches the asker’s MAC from the source link-layer address option (state STALE), then replies with a unicast Neighbor Advertisement.`,
      },
      changes: change ? [change] : [],
    });
    const na: Icmpv6Message = {
      kind: 'icmpv6',
      type: 136,
      code: 0,
      target: m.target,
      router: device.kind === 'router',
      solicited: true,
      override: true,
      options: { targetMac: ifc.mac },
    };
    sendV6Unicast(
      ctx,
      device,
      ifc,
      ip.src,
      buildIpv6(ctx, device, m.target, ip.src, na, 255),
      'Neighbor Advertisement, unicast back to the solicitor.',
    );
    return true;
  }
  if (m.type === 136) {
    const st = v6(ctx, device);
    const tentative = st.addresses.find((a) => a.address === m.target && a.state === 'tentative');
    if (tentative) {
      markDuplicate(
        ctx,
        device,
        tentative,
        base,
        `${m.options.targetMac ?? 'Another device'} already uses ${m.target}.`,
      );
      return true;
    }
    const mac = m.options.targetMac;
    if (!mac) return true;
    const change = learnNeighbor(ctx, device, {
      ip: m.target,
      mac,
      iface: ifc.id,
      state: m.solicited ? 'REACHABLE' : 'STALE',
      isRouter: m.router,
    });
    const queued = st.pending.filter((p) => p.nextHop === m.target);
    ctx.step({
      ...base,
      kind: 'ndp',
      layer: 3,
      summary: `${device.label} learns ${m.target} → ${mac} from the Neighbor Advertisement`,
      decision: {
        rule: 'na-learn',
        detail: `The neighbor cache entry becomes ${m.solicited ? 'REACHABLE (it answered our solicitation)' : 'STALE'}.${queued.length ? ` ${queued.length} queued packet${queued.length > 1 ? 's' : ''} can now be sent.` : ''}`,
      },
      changes: change ? [change] : [],
    });
    if (queued.length) {
      setV6(ctx, device, { pending: v6(ctx, device).pending.filter((p) => p.nextHop !== m.target) });
      for (const q of queued)
        transmit(
          ctx,
          device,
          ctx.iface(device.id, q.iface),
          frameFor(ctx.iface(device.id, q.iface), mac, q.packet),
        );
    }
    return true;
  }
  return false;
}

function markDuplicate(
  ctx: SimContext,
  device: DeviceSpec,
  a: V6Address,
  base: { device: string; ingress: string; frame: EthernetFrame },
  why: string,
) {
  const st = v6(ctx, device);
  setV6(ctx, device, { addresses: st.addresses.map((x) => (x === a ? { ...x, state: 'duplicate' } : x)) });
  setNodeState(ctx, device, {
    console: [...nodeState(ctx, device).console, `Duplicate address detected: ${a.address} is not used.`],
  });
  ctx.step({
    ...base,
    kind: 'ndp',
    layer: 3,
    summary: `${device.label} detects a duplicate address: ${a.address} is already in use, so it won't use it`,
    decision: {
      rule: 'dad-duplicate',
      detail: `${why} Duplicate Address Detection failed, so the address stays unusable (state: duplicate). ${a.origin === 'link-local' ? 'Without a link-local address the interface can’t do IPv6 at all — an administrator must step in.' : 'Other addresses on the interface keep working.'}`,
    },
    changes: [
      {
        device: device.id,
        table: 'ipv6-addr',
        op: 'update',
        key: a.address,
        before: 'tentative',
        after: 'duplicate',
      },
    ],
  });
}

/** Starts Duplicate Address Detection for a new tentative address (RFC 4862 §5.4). */
export function startDad(ctx: SimContext, device: DeviceSpec, ifc: InterfaceSpec, a: V6Address) {
  const st = v6(ctx, device);
  setV6(ctx, device, { addresses: [...st.addresses, a] });
  const group = solicitedNode(a.address);
  ctx.step({
    device: device.id,
    kind: 'ndp',
    layer: 3,
    summary: `${device.label} forms ${a.origin === 'link-local' ? 'its link-local address' : 'a global address'} ${a.address} — tentative until Duplicate Address Detection passes`,
    decision: {
      rule: a.origin === 'link-local' ? 'v6-link-local' : 'slaac-address',
      detail:
        a.origin === 'link-local'
          ? `Every IPv6 interface makes a link-local address as soon as it comes up: the prefix fe80::/64 plus a 64-bit interface ID${ifc.ipv6?.iid === 'random' ? ' (random, for privacy)' : ` (modified EUI-64 from the MAC ${ifc.mac})`}. No router or DHCP is needed. Before using it, the host checks nobody else has it.`
          : `SLAAC: the advertised /64 prefix plus the host’s own interface ID${ifc.ipv6?.iid === 'random' ? ' (random, for privacy)' : ' (modified EUI-64)'}. The router never assigns it and keeps no record of it.`,
    },
    changes: [{ device: device.id, table: 'ipv6-addr', op: 'add', key: a.address, after: 'tentative' }],
  });
  const ns: Icmpv6Message = { kind: 'icmpv6', type: 135, code: 0, target: a.address, options: {} };
  sendMulticast(
    ctx,
    device,
    ifc,
    buildIpv6(ctx, device, UNSPECIFIED, group, ns, 255),
    `Duplicate Address Detection: a Neighbor Solicitation for its own tentative address, from :: (it may not use the address yet) to the solicited-node group ${group}. If anyone answers, the address is taken.`,
  );
  ctx.schedule(DAD_WAIT_MS, device.id, { type: 'dad-done', address: a.address });
}

/** DAD timer: no defence arrived, so the address becomes preferred. Returns the address if it did. */
export function finishDad(ctx: SimContext, device: DeviceSpec, address: Ipv6): V6Address | null {
  const st = v6(ctx, device);
  const a = st.addresses.find((x) => x.address === address);
  if (!a || a.state !== 'tentative') return null;
  const done: V6Address = { ...a, state: 'preferred' };
  setV6(ctx, device, { addresses: st.addresses.map((x) => (x === a ? done : x)) });
  ctx.step({
    device: device.id,
    kind: 'ndp',
    layer: 3,
    summary: `No reply in ${DAD_WAIT_MS / 1000} s: ${address} is unique, so ${device.label} starts using it (state: preferred)`,
    decision: {
      rule: 'dad-ok',
      detail:
        'Duplicate Address Detection passed: nobody defended the address, so it moves from tentative to preferred.',
    },
    changes: [
      {
        device: device.id,
        table: 'ipv6-addr',
        op: 'update',
        key: address,
        before: 'tentative',
        after: 'preferred',
      },
    ],
  });
  return done;
}

/** The on-link prefix (if any) a destination falls into. */
export function onLinkFor(ctx: SimContext, device: DeviceSpec, dst: Ipv6) {
  return v6(ctx, device).onLink.find((p) => ipv6InPrefix(dst, p.network, p.prefix));
}
