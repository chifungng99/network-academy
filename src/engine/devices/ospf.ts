/**
 * OSPFv2 on routers (RFC 2328), single area 0:
 *
 *   NEIGHBOURS — Hellos to 224.0.0.5; a neighbour goes Init → 2-Way when it lists our router ID.
 *                Hello/dead intervals and the subnet mask must match.
 *   DR/BDR     — on broadcast (Ethernet) segments, after the wait timer (= dead interval) or as soon
 *                as a Hello names an existing DR/BDR: highest priority, then highest router ID.
 *                DROthers only become adjacent with the DR and BDR.
 *   ADJACENCY  — ExStart/Exchange: each side sends a Database Description of its LSA headers;
 *                Loading: LS Requests for what is missing, answered with LS Updates; then Full.
 *   FLOODING   — LS Updates are acknowledged with LS Acks. On a broadcast segment, others send to
 *                the DR/BDR (224.0.0.6) and the DR re-floods to everyone (224.0.0.5).
 *   SPF        — Dijkstra over Router and Network LSAs, 50 ms after a change (changes are batched);
 *                the results compete with other routes by administrative distance (110).
 *
 * Simplifications (scenario assumptions and ACCURACY.md): Hellos are sent when OSPF starts and when
 * something changes, not every 10 s; dead-interval expiry is not simulated (link failures are seen
 * at once, as on a real interface going down); ExStart/Exchange are compressed into one DBD each
 * way; unicast OSPF packets use the MAC address learned from the neighbour's Hellos (no ARP shown);
 * every LS Update is acknowledged directly; LSAs never age and are not flushed.
 */
import {
  ipToInt,
  maskToPrefix,
  networkAddress,
  parseCidr,
  prefixToMask,
  type Ipv4,
} from '../addressing/ipv4';
import { buildRoutes, describeRoute } from '../behaviours/routing';
import { ipOf } from '../behaviours/ip-node';
import type { SimContext } from '../core/simulator';
import type {
  DeviceSpec,
  InterfaceId,
  InterfaceSpec,
  OspfIface,
  OspfNeighbor,
  OspfState,
  RouterState,
  StateChange,
  StaticRouteSpec,
  Transmission,
} from '../core/types';
import { summarise } from '../pdu/dissect-ospf';
import {
  ETHERTYPE_IPV4,
  IP_PROTO_OSPF,
  OSPF_ALL_DR,
  OSPF_ALL_ROUTERS,
  type EthernetFrame,
  type Ipv4Packet,
  type Lsa,
  type LsaHeader,
  type NetworkLsa,
  type OspfPacket,
  type RouterLink,
  type RouterLsa,
} from '../pdu/types';

const AREA = '0.0.0.0';
const NONE = '0.0.0.0';
const FIRST_SEQ = 0x80000001;
const SPF_DELAY_MS = 50;

const rs = (ctx: SimContext, d: DeviceSpec) => ctx.state<RouterState>(d.id);
const os = (ctx: SimContext, d: DeviceSpec) => rs(ctx, d).ospf!;
function setOspf(ctx: SimContext, d: DeviceSpec, ospf: OspfState) {
  ctx.setState(d.id, { ...rs(ctx, d), ospf });
}

const isLoopback = (i: InterfaceSpec) => /^lo/i.test(i.id);
const ifUp = (ctx: SimContext, d: DeviceSpec, i: InterfaceSpec) =>
  i.up !== false &&
  !(rs(ctx, d).linkDown ?? []).includes(i.id) &&
  (isLoopback(i) || !!ctx.peer({ device: d.id, iface: i.id }));
const keyOf = (h: Pick<LsaHeader, 'type' | 'lsId' | 'advRouter'>) => `${h.type}:${h.lsId}:${h.advRouter}`;
const lsaLabel = (l: Pick<LsaHeader, 'type' | 'lsId'>) =>
  `${l.type === 1 ? 'Router' : 'Network'}-LSA ${l.lsId}`;
const ADJ = ['ExStart', 'Exchange', 'Loading', 'Full'];

export function routerIdOf(d: DeviceSpec): Ipv4 {
  if (d.ospf?.routerId) return d.ospf.routerId;
  const addrs = (loop: boolean) =>
    d.interfaces.filter((i) => i.ip && isLoopback(i) === loop).map((i) => parseCidr(i.ip!).address);
  const pick = (a: Ipv4[]) => a.sort((x, y) => ipToInt(y) - ipToInt(x))[0];
  return pick(addrs(true)) ?? pick(addrs(false)) ?? NONE;
}

export function ospfCost(d: DeviceSpec, i: InterfaceSpec): number {
  if (i.ospf?.cost) return i.ospf.cost;
  if (isLoopback(i)) return 1;
  const ref = d.ospf?.referenceBandwidthMbps ?? 100;
  return Math.max(1, Math.floor(ref / (i.speedMbps ?? 1000)));
}

// ── Sending ─────────────────────────────────────────────────────────────

function mcastMac(ip: Ipv4): string {
  return ip === OSPF_ALL_DR ? '01:00:5e:00:00:06' : '01:00:5e:00:00:05';
}

function send(
  ctx: SimContext,
  d: DeviceSpec,
  ifaceId: InterfaceId,
  dst: Ipv4,
  body: OspfPacket,
  dstMac?: string,
): Transmission | null {
  const ifc = ctx.iface(d.id, ifaceId);
  const src = ipOf(ifc)!;
  const ip: Ipv4Packet = {
    kind: 'ipv4',
    dscp: 48, // CS6, network control
    ecn: 0,
    identification: 0,
    dontFragment: false,
    moreFragments: false,
    fragmentOffset: 0,
    ttl: 1, // OSPF never leaves the link
    protocol: IP_PROTO_OSPF,
    src,
    dst,
    payload: body,
  };
  const frame: EthernetFrame = {
    kind: 'ethernet',
    dst: dstMac ?? mcastMac(dst),
    src: ifc.mac,
    etherType: ETHERTYPE_IPV4,
    payload: ip,
  };
  return ctx.send({ device: d.id, iface: ifaceId }, frame);
}

const common = (o: OspfState) => ({ kind: 'ospf' as const, routerId: o.routerId, area: AREA });

function helloOn(ctx: SimContext, d: DeviceSpec, ifaceId: InterfaceId): Transmission | null {
  const o = os(ctx, d);
  const f = o.ifaces[ifaceId]!;
  const { prefix } = parseCidr(ctx.iface(d.id, ifaceId).ip!);
  return send(ctx, d, ifaceId, OSPF_ALL_ROUTERS, {
    ...common(o),
    type: 1,
    hello: {
      mask: prefixToMask(prefix),
      helloInterval: f.helloInterval,
      deadInterval: f.deadInterval,
      priority: f.priority,
      dr: f.dr,
      bdr: f.bdr,
      neighbors: o.neighbors.filter((n) => n.iface === ifaceId).map((n) => n.routerId),
    },
  });
}

/** Destination for flooding on an interface: DR/BDR multicast from a DROther on a broadcast link. */
function floodDst(f: OspfIface): Ipv4 {
  return f.network === 'broadcast' && f.state === 'DROTHER' ? OSPF_ALL_DR : OSPF_ALL_ROUTERS;
}

/** Floods LSAs to every interface with an adjacent neighbour, except `except` (the one they came in on). */
function flood(
  ctx: SimContext,
  d: DeviceSpec,
  lsas: Lsa[],
  except?: { iface: InterfaceId; fromDr: boolean },
) {
  const o = os(ctx, d);
  const out: Transmission[] = [];
  const ifaces: string[] = [];
  for (const [id, f] of Object.entries(o.ifaces)) {
    const adjacent = o.neighbors.some((n) => n.iface === id && ADJ.includes(n.state));
    if (!adjacent) continue;
    if (except && except.iface === id) {
      // Only the DR re-floods on the segment an update arrived on (and never to a P2P neighbour).
      if (!(f.network === 'broadcast' && f.state === 'DR')) continue;
    }
    const t = send(ctx, d, id, floodDst(f), { ...common(o), type: 4, lsas });
    if (t) {
      out.push(t);
      ifaces.push(`${id} (${floodDst(f)})`);
    }
  }
  return { out, ifaces };
}

// ── Start ───────────────────────────────────────────────────────────────

export function ospfStart(ctx: SimContext, d: DeviceSpec) {
  const routerId = routerIdOf(d);
  const ifaces: Record<InterfaceId, OspfIface> = {};
  for (const i of d.interfaces) {
    if (!i.ospf || !i.ip || !ifUp(ctx, d, i)) continue;
    const network = i.ospf.network ?? 'broadcast';
    ifaces[i.id] = {
      state: isLoopback(i)
        ? 'Loopback'
        : i.ospf.passive
          ? 'Passive'
          : network === 'point-to-point'
            ? 'P2P'
            : 'Waiting',
      network,
      cost: ospfCost(d, i),
      priority: i.ospf.priority ?? 1,
      dr: NONE,
      bdr: NONE,
      helloInterval: i.ospf.helloInterval ?? 10,
      deadInterval: i.ospf.deadInterval ?? 40,
    };
  }
  const o: OspfState = {
    routerId,
    ifaces,
    neighbors: [],
    lsdb: [],
    spfPending: false,
    spfRoutes: [],
    spfRuns: 0,
  };
  ctx.setState(d.id, { ...rs(ctx, d), ospf: o });
  originateRouterLsa(ctx, d, false);
  const out: Transmission[] = [];
  const active = Object.entries(ifaces).filter(([, f]) => ['Waiting', 'P2P'].includes(f.state));
  for (const [id, f] of active) {
    const t = helloOn(ctx, d, id);
    if (t) out.push(t);
    if (f.state === 'Waiting') ctx.schedule(f.deadInterval * 1000, d.id, { type: 'ospf-wait', iface: id });
  }
  const passive = Object.entries(ifaces)
    .filter(([, f]) => f.state === 'Passive' || f.state === 'Loopback')
    .map(([id]) => id);
  const waiting = active.filter(([, f]) => f.state === 'Waiting').map(([id]) => id);
  ctx.step({
    device: d.id,
    kind: 'ospf',
    layer: 3,
    transmissions: out,
    summary: `${d.label} starts OSPF (router ID ${routerId}) and sends Hellos out of ${active.map(([id]) => id).join(', ') || 'no interfaces'}`,
    decision: {
      rule: 'ospf-start',
      detail: `Router ID ${routerId}${d.ospf?.routerId ? ' (configured with router-id)' : d.interfaces.some((i) => isLoopback(i) && i.ip) ? ' — its highest loopback address' : ' — its highest interface address'}. Hellos go to 224.0.0.5 (all OSPF routers) with TTL 1: OSPF only ever talks to directly connected neighbours.${passive.length ? ` ${passive.join(', ')} ${passive.length > 1 ? 'are' : 'is'} passive or loopback: advertised, but no Hellos are sent there.` : ''}${waiting.length ? ` ${waiting.join(', ')} ${waiting.length > 1 ? 'are' : 'is'} a broadcast (Ethernet) network: the router waits ${ifaces[waiting[0]!]!.deadInterval} s (the wait timer) to learn about any existing DR before electing one.` : ''} It also creates its own Router-LSA, describing its interfaces.`,
    },
    changes: [{ device: d.id, table: 'ospf', op: 'add', key: 'router-id', after: routerId }],
  });
}

// ── Receiving ───────────────────────────────────────────────────────────

export function ospfInput(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  pkt: OspfPacket,
) {
  const o = rs(ctx, d).ospf;
  const f = o?.ifaces[ifc.id];
  // Not running OSPF on this interface, or passive: the packet is ignored.
  if (!o || !f || f.state === 'Passive' || f.state === 'Loopback') return;
  // 224.0.0.6 is for the DR and BDR only; other routers' NICs don't join that group.
  if (ip.dst === OSPF_ALL_DR && f.state !== 'DR' && f.state !== 'BDR') return;
  const base = { device: d.id, ingress: ifc.id, frame, layer: 3 as const };
  if (pkt.type === 1) return hello(ctx, d, ifc, frame, ip, pkt, base);
  const nbr = o.neighbors.find((n) => n.routerId === pkt.routerId && n.iface === ifc.id);
  if (!nbr) return;
  if (pkt.type === 2) return dbd(ctx, d, nbr, pkt, base);
  if (pkt.type === 3) return lsr(ctx, d, nbr, pkt, base);
  if (pkt.type === 4) return lsu(ctx, d, nbr, pkt, base);
  return lsack(ctx, d, nbr, pkt, base);
}

type Base = { device: string; ingress: InterfaceId; frame: EthernetFrame; layer: 3 };

function updateNeighbor(ctx: SimContext, d: DeviceSpec, n: OspfNeighbor) {
  const o = os(ctx, d);
  setOspf(ctx, d, {
    ...o,
    neighbors: o.neighbors.map((x) => (x.routerId === n.routerId && x.iface === n.iface ? n : x)),
  });
}

function hello(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  pkt: Extract<OspfPacket, { type: 1 }>,
  base: Base,
) {
  let o = os(ctx, d);
  const f = o.ifaces[ifc.id]!;
  const h = pkt.hello;
  const { prefix } = parseCidr(ifc.ip!);
  const mismatch =
    h.helloInterval !== f.helloInterval
      ? `hello interval ${h.helloInterval} s vs ${f.helloInterval} s`
      : h.deadInterval !== f.deadInterval
        ? `dead interval ${h.deadInterval} s vs ${f.deadInterval} s`
        : f.network === 'broadcast' && maskToPrefix(h.mask) !== prefix
          ? `subnet mask ${h.mask} vs ${prefixToMask(prefix)}`
          : null;
  if (mismatch) {
    ctx.step({
      ...base,
      kind: 'ospf',
      summary: `${d.label} ignores ${pkt.routerId}'s Hello on ${ifc.id}: ${mismatch.split(' vs ')[0]!.replace(/ [\d./]+( s)?$/, '')} mismatch`,
      decision: {
        rule: 'ospf-hello-mismatch',
        detail: `The Hello says ${mismatch.split(' vs ')[0]}, but ${ifc.id} is configured with ${mismatch.split(' vs ')[1]}. Hello and dead intervals (and, on broadcast networks, the subnet mask) must match exactly, so ${d.label} discards the Hello and the routers never become neighbours. On IOS, debug ip ospf hello shows "Mismatched hello parameters".`,
      },
    });
    return;
  }
  const existing = o.neighbors.find((n) => n.routerId === pkt.routerId && n.iface === ifc.id);
  const seesMe = h.neighbors.includes(o.routerId);
  const changes: StateChange[] = [];
  let nbr: OspfNeighbor = existing
    ? { ...existing, priority: h.priority, dr: h.dr, bdr: h.bdr }
    : {
        routerId: pkt.routerId,
        iface: ifc.id,
        ip: ip.src,
        mac: frame.src,
        priority: h.priority,
        state: 'Init',
        dr: h.dr,
        bdr: h.bdr,
      };
  const before = existing?.state;
  if (seesMe && nbr.state === 'Init') nbr = { ...nbr, state: '2-Way' };
  if (!existing) o = { ...o, neighbors: [...o.neighbors, nbr] };
  else o = { ...o, neighbors: o.neighbors.map((n) => (n === existing ? nbr : n)) };
  setOspf(ctx, d, o);
  if (before !== nbr.state)
    changes.push({
      device: d.id,
      table: 'ospf',
      op: existing ? 'update' : 'add',
      key: `${nbr.routerId} ${ifc.id}`,
      before,
      after: nbr.state,
    });

  const out: Transmission[] = [];
  // A new neighbour gets a Hello straight back, so it can see us listed and reach 2-Way.
  if (!existing) {
    const t = helloOn(ctx, d, ifc.id);
    if (t) out.push(t);
  }
  let note = '';
  const declaresRole = h.dr === ip.src || h.bdr === ip.src;
  const fNow = os(ctx, d).ifaces[ifc.id]!;
  if (nbr.state === '2-Way' && before !== '2-Way' && !ADJ.includes(before ?? '')) {
    if (fNow.network === 'point-to-point') {
      out.push(...startAdjacency(ctx, d, nbr.routerId, ifc.id));
      note =
        ' On a point-to-point link there is no DR: the two routers become adjacent straight away and start exchanging their databases (ExStart).';
    } else if (fNow.state === 'Waiting') {
      if (declaresRole) {
        note = ` The Hello names ${h.dr !== NONE ? `a DR (${h.dr})` : `a BDR (${h.bdr})`} already, so ${d.label} stops waiting and runs the election now.`;
        out.push(...elect(ctx, d, ifc.id));
      } else
        note = ` ${ifc.id} is still in its wait timer, so no DR has been elected yet: neighbours stay at 2-Way for now.`;
    } else {
      out.push(...elect(ctx, d, ifc.id));
      out.push(...adjacencies(ctx, d, ifc.id));
    }
  } else if (
    fNow.network === 'broadcast' &&
    fNow.state !== 'Waiting' &&
    existing &&
    (existing.dr !== h.dr || existing.bdr !== h.bdr)
  ) {
    out.push(...elect(ctx, d, ifc.id));
  }
  const after = os(ctx, d).neighbors.find((n) => n.routerId === nbr.routerId && n.iface === ifc.id)!;
  const summary = !existing
    ? `${d.label} hears a Hello from ${pkt.routerId} on ${ifc.id}: new neighbour (${after.state === '2-Way' ? '2-Way — it already lists us' : 'Init'})`
    : before !== after.state
      ? `${d.label} sees its own router ID in ${pkt.routerId}'s Hello: neighbour ${before} → ${after.state}`
      : `${d.label} receives ${pkt.routerId}'s Hello on ${ifc.id}: nothing new`;
  ctx.step({
    ...base,
    kind: 'ospf',
    transmissions: out,
    summary,
    decision: {
      rule: !existing ? 'ospf-new-neighbor' : before !== after.state ? 'ospf-2way' : 'ospf-hello',
      detail: `Hello from router ${pkt.routerId} (${ip.src}): priority ${h.priority}, DR ${h.dr}, BDR ${h.bdr}, neighbours listed: ${h.neighbors.join(', ') || 'none'}. Timers and mask match.${
        !existing
          ? seesMe
            ? ' It already lists our router ID, so the relationship is two-way at once.'
            : ` Our router ID isn't listed yet, so the neighbour is in Init. ${d.label} replies with a Hello of its own listing ${pkt.routerId}.`
          : before !== after.state
            ? ' Our router ID is in its neighbour list: both routers now hear each other — 2-Way.'
            : ''
      }${note}`,
      data: { neighbor: pkt.routerId, state: after.state },
    },
    changes,
  });
}

/** DR/BDR election on a broadcast interface (RFC 2328 §9.4, simplified). Returns Hellos sent. */
function elect(ctx: SimContext, d: DeviceSpec, ifaceId: InterfaceId): Transmission[] {
  const o = os(ctx, d);
  const f = o.ifaces[ifaceId]!;
  const me = { rid: o.routerId, ip: ipOf(ctx.iface(d.id, ifaceId))!, prio: f.priority, dr: f.dr, bdr: f.bdr };
  const cands = [
    me,
    ...o.neighbors
      .filter((n) => n.iface === ifaceId && n.state !== 'Init')
      .map((n) => ({ rid: n.routerId, ip: n.ip, prio: n.priority, dr: n.dr, bdr: n.bdr })),
  ].filter((c) => c.prio > 0);
  const best = (cs: typeof cands) => cs.sort((a, b) => b.prio - a.prio || ipToInt(b.rid) - ipToInt(a.rid))[0];
  const pickBdr = (excl?: string) => {
    const pool = cands.filter((c) => c.dr !== c.ip && c.ip !== excl);
    return best(pool.filter((c) => c.bdr === c.ip)) ?? best(pool);
  };
  let bdr = pickBdr();
  const dr = best(cands.filter((c) => c.dr === c.ip)) ?? bdr;
  if (dr && bdr && dr.ip === bdr.ip) bdr = pickBdr(dr.ip);
  const drIp = dr?.ip ?? NONE;
  const bdrIp = bdr?.ip ?? NONE;
  const state = drIp === me.ip ? 'DR' : bdrIp === me.ip ? 'BDR' : 'DROTHER';
  if (f.dr === drIp && f.bdr === bdrIp && f.state === state) return [];
  setOspf(ctx, d, { ...o, ifaces: { ...o.ifaces, [ifaceId]: { ...f, dr: drIp, bdr: bdrIp, state } } });
  const t = helloOn(ctx, d, ifaceId);
  return t ? [t] : [];
}

/** Starts adjacencies the election calls for on a broadcast interface. */
function adjacencies(ctx: SimContext, d: DeviceSpec, ifaceId: InterfaceId): Transmission[] {
  const o = os(ctx, d);
  const f = o.ifaces[ifaceId]!;
  const out: Transmission[] = [];
  for (const n of o.neighbors.filter((x) => x.iface === ifaceId && x.state === '2-Way')) {
    const adj = f.state === 'DR' || f.state === 'BDR' || n.ip === f.dr || n.ip === f.bdr;
    if (adj) out.push(...startAdjacency(ctx, d, n.routerId, ifaceId));
  }
  return out;
}

export function waitTimerExpired(ctx: SimContext, d: DeviceSpec, ifaceId: InterfaceId) {
  const f = rs(ctx, d).ospf?.ifaces[ifaceId];
  if (!f || f.state !== 'Waiting') return;
  const out = [...elect(ctx, d, ifaceId)];
  out.push(...adjacencies(ctx, d, ifaceId));
  const g = os(ctx, d).ifaces[ifaceId]!;
  const adj = os(ctx, d)
    .neighbors.filter((n) => n.iface === ifaceId && n.state === 'ExStart')
    .map((n) => n.routerId);
  ctx.step({
    device: d.id,
    kind: 'ospf',
    layer: 3,
    transmissions: out,
    summary: `${d.label} ${ifaceId}: wait timer over — DR ${g.dr}, BDR ${g.bdr}; ${d.label} is ${g.state === 'DROTHER' ? 'a DROther' : `the ${g.state}`}`,
    decision: {
      rule: 'ospf-dr-election',
      detail: `After ${g.deadInterval} s nobody has claimed to be DR, so the routers on this segment elect one from the neighbours they can see two-way: highest priority wins, then highest router ID. The BDR is chosen first, then the DR (the BDR is promoted if no router already claims to be DR). The election is not pre-emptive: a better router that arrives later does not take over. ${g.state === 'DR' || g.state === 'BDR' ? `As ${g.state}, ${d.label} becomes adjacent with every other router on the segment` : `As a DROther, ${d.label} becomes adjacent only with the DR and BDR; with other DROthers it stays at 2-Way`}${adj.length ? ` — starting with ${adj.join(', ')}` : ''}.`,
      data: { dr: g.dr, bdr: g.bdr, state: g.state },
    },
    changes: [
      {
        device: d.id,
        table: 'ospf',
        op: 'update',
        key: `${ifaceId} role`,
        before: 'Waiting',
        after: g.state,
      },
    ],
  });
}

/** ExStart: send our Database Description (headers of every LSA we hold). */
function startAdjacency(ctx: SimContext, d: DeviceSpec, rid: Ipv4, ifaceId: InterfaceId): Transmission[] {
  const o = os(ctx, d);
  const n = o.neighbors.find((x) => x.routerId === rid && x.iface === ifaceId)!;
  if (n.sentDbd) return [];
  updateNeighbor(ctx, d, { ...n, state: n.state === '2-Way' ? 'ExStart' : n.state, sentDbd: true });
  const master = ipToInt(o.routerId) > ipToInt(rid);
  const t = send(
    ctx,
    d,
    ifaceId,
    n.ip,
    {
      ...common(o),
      type: 2,
      dbd: {
        mtu: 1500,
        init: true,
        more: false,
        master,
        seq: 1000 + (ipToInt(o.routerId) % 1000),
        headers: o.lsdb.map(summarise),
      },
    },
    n.mac,
  );
  return t ? [t] : [];
}

function dbd(
  ctx: SimContext,
  d: DeviceSpec,
  nbr: OspfNeighbor,
  pkt: Extract<OspfPacket, { type: 2 }>,
  base: Base,
) {
  const o = os(ctx, d);
  const out: Transmission[] = [];
  if (!nbr.sentDbd) out.push(...startAdjacency(ctx, d, nbr.routerId, nbr.iface));
  const need = pkt.dbd.headers.filter((h) => {
    const mine = os(ctx, d).lsdb.find((l) => keyOf(l) === keyOf(h));
    return !mine || mine.seq < h.seq;
  });
  const n = os(ctx, d).neighbors.find((x) => x.routerId === nbr.routerId && x.iface === nbr.iface)!;
  const master = ipToInt(pkt.routerId) > ipToInt(o.routerId) ? pkt.routerId : o.routerId;
  if (need.length) {
    updateNeighbor(ctx, d, { ...n, state: 'Loading', pending: need.map(keyOf) });
    const t = send(
      ctx,
      d,
      nbr.iface,
      nbr.ip,
      {
        ...common(o),
        type: 3,
        requests: need.map(({ type, lsId, advRouter }) => ({ type, lsId, advRouter })),
      },
      nbr.mac,
    );
    if (t) out.push(t);
  } else {
    updateNeighbor(ctx, d, { ...n, state: 'Full', pending: [] });
    out.push(...becameFull(ctx, d, nbr.iface));
  }
  const after = os(ctx, d).neighbors.find((x) => x.routerId === nbr.routerId && x.iface === nbr.iface)!;
  ctx.step({
    ...base,
    kind: 'ospf',
    transmissions: out,
    summary: need.length
      ? `${d.label} compares ${nbr.routerId}'s database summary with its own and requests ${need.length} LSA${need.length > 1 ? 's' : ''} (Loading)`
      : `${d.label} compares ${nbr.routerId}'s database summary: nothing missing — neighbour Full`,
    decision: {
      rule: need.length ? 'ospf-loading' : 'ospf-full',
      detail: `The Database Description lists ${pkt.dbd.headers.length} LSA header${pkt.dbd.headers.length === 1 ? '' : 's'}: ${pkt.dbd.headers.map(lsaLabel).join(', ') || 'none'}. ${master} has the higher router ID, so it is the master of the exchange (ExStart → Exchange). ${
        need.length
          ? `${d.label} doesn't have ${need.map(lsaLabel).join(', ')} (or has an older copy), so it sends a Link State Request for ${need.length > 1 ? 'them' : 'it'}.`
          : `${d.label} already has every LSA listed, at least as new, so there is nothing to request: the neighbour goes straight to Full.`
      }`,
      data: { neighbor: nbr.routerId, state: after.state },
    },
    changes: [
      {
        device: d.id,
        table: 'ospf',
        op: 'update',
        key: `${nbr.routerId} ${nbr.iface}`,
        before: nbr.state,
        after: after.state,
      },
    ],
  });
}

function lsr(
  ctx: SimContext,
  d: DeviceSpec,
  nbr: OspfNeighbor,
  pkt: Extract<OspfPacket, { type: 3 }>,
  base: Base,
) {
  const o = os(ctx, d);
  const lsas = pkt.requests
    .map((r) => o.lsdb.find((l) => keyOf(l) === keyOf(r)))
    .filter((l): l is Lsa => !!l);
  const t = send(ctx, d, nbr.iface, nbr.ip, { ...common(o), type: 4, lsas }, nbr.mac);
  ctx.step({
    ...base,
    kind: 'ospf',
    transmissions: t ? [t] : [],
    summary: `${d.label} answers ${nbr.routerId}'s request with a Link State Update (${lsas.map(lsaLabel).join(', ')})`,
    decision: {
      rule: 'ospf-lsr',
      detail: `A Link State Request names exact LSAs (type, link-state ID, advertising router). ${d.label} sends the full LSAs back in a Link State Update.`,
    },
  });
}

function lsu(
  ctx: SimContext,
  d: DeviceSpec,
  nbr: OspfNeighbor,
  pkt: Extract<OspfPacket, { type: 4 }>,
  base: Base,
) {
  const o = os(ctx, d);
  const fresh = pkt.lsas.filter((l) => {
    const mine = o.lsdb.find((x) => keyOf(x) === keyOf(l));
    return !mine || mine.seq < l.seq;
  });
  if (!fresh.length) {
    // A copy we already have (an implicit acknowledgement) — but it still satisfies a pending request.
    const n = o.neighbors.find((x) => x.routerId === nbr.routerId && x.iface === nbr.iface)!;
    if (n.state === 'Loading') {
      const pending = (n.pending ?? []).filter((k) => !pkt.lsas.some((l) => keyOf(l) === k));
      if (!pending.length) {
        updateNeighbor(ctx, d, { ...n, pending, state: 'Full' });
        const out = becameFull(ctx, d, nbr.iface);
        ctx.step({
          ...base,
          kind: 'ospf',
          transmissions: out,
          summary: `${d.label} already has these LSAs (they arrived by another path) — neighbour ${nbr.routerId} is now Full`,
          decision: {
            rule: 'ospf-full',
            detail: `Everything ${d.label} requested from ${nbr.routerId} is now in its database — some copies came by flooding from another neighbour first. The request list is empty, so the adjacency is Full.`,
            data: { full: true },
          },
          changes: [
            {
              device: d.id,
              table: 'ospf',
              op: 'update',
              key: `${nbr.routerId} ${nbr.iface}`,
              before: 'Loading',
              after: 'Full',
            },
          ],
        });
      } else updateNeighbor(ctx, d, { ...n, pending });
    }
    return;
  }
  const lsdb = [...o.lsdb.filter((x) => !fresh.some((l) => keyOf(l) === keyOf(x))), ...fresh];
  setOspf(ctx, d, { ...os(ctx, d), lsdb });
  const out: Transmission[] = [];
  const ack = send(ctx, d, nbr.iface, nbr.ip, { ...common(o), type: 5, acks: fresh.map(summarise) }, nbr.mac);
  if (ack) out.push(ack);
  const f = o.ifaces[nbr.iface]!;
  const fromDr = f.network === 'broadcast' && nbr.ip === f.dr;
  const fl = flood(ctx, d, fresh, { iface: nbr.iface, fromDr });
  out.push(...fl.out);
  // Loading → Full once everything requested has arrived.
  const n = os(ctx, d).neighbors.find((x) => x.routerId === nbr.routerId && x.iface === nbr.iface)!;
  let full = false;
  if (n.state === 'Loading') {
    const pending = (n.pending ?? []).filter((k) => !pkt.lsas.some((l) => keyOf(l) === k));
    updateNeighbor(ctx, d, { ...n, pending, state: pending.length ? 'Loading' : 'Full' });
    if (!pending.length) {
      full = true;
      out.push(...becameFull(ctx, d, nbr.iface));
    }
  }
  scheduleSpf(ctx, d);
  ctx.step({
    ...base,
    kind: 'ospf',
    transmissions: out,
    summary: `${d.label} installs ${fresh.map(lsaLabel).join(', ')} from ${nbr.routerId}${full ? ` — neighbour ${nbr.routerId} is now Full` : ''}`,
    decision: {
      rule: full ? 'ospf-full' : fresh.some((l) => l.type === 2) ? 'ospf-lsu-network' : 'ospf-lsu',
      detail: `${fresh.length > 1 ? 'These LSAs are' : 'This LSA is'} new or newer (higher sequence number) than ${d.label}'s copy, so ${d.label} adds ${fresh.length > 1 ? 'them' : 'it'} to its link-state database and acknowledges with an LS Acknowledgment.${
        fl.ifaces.length
          ? ` It floods ${fresh.length > 1 ? 'them' : 'it'} on out of ${fl.ifaces.join(', ')}, so every router ends up with the same database.`
          : ''
      }${fromDr ? '' : f.network === 'broadcast' && f.state === 'DR' ? ' As DR, it re-floods the update to every router on the segment (224.0.0.5).' : ''}${full ? ` All requested LSAs have arrived: the adjacency with ${nbr.routerId} is Full.` : ''} SPF will run shortly to recompute routes.`,
      data: { lsas: fresh.map(lsaLabel), full },
    },
    changes: fresh.map((l) => ({
      device: d.id,
      table: 'ospf' as const,
      op: 'add' as const,
      key: lsaLabel(l),
      after: `seq 0x${l.seq.toString(16)}`,
    })),
  });
}

function lsack(
  ctx: SimContext,
  d: DeviceSpec,
  nbr: OspfNeighbor,
  pkt: Extract<OspfPacket, { type: 5 }>,
  base: Base,
) {
  ctx.step({
    ...base,
    kind: 'ospf',
    summary: `${d.label} receives ${nbr.routerId}'s acknowledgement for ${pkt.acks.map(lsaLabel).join(', ')}`,
    decision: {
      rule: 'ospf-lsack',
      detail:
        'The flooded LSAs arrived safely, so nothing will be retransmitted. (Unacknowledged LSAs are resent every 5 seconds.)',
    },
  });
}

/** A neighbour reached Full: describe the new adjacency in our Router-LSA (and Network-LSA as DR). */
function becameFull(ctx: SimContext, d: DeviceSpec, ifaceId: InterfaceId): Transmission[] {
  const out = originateRouterLsa(ctx, d, true);
  const f = os(ctx, d).ifaces[ifaceId]!;
  if (f.network === 'broadcast' && f.state === 'DR') out.push(...originateNetworkLsa(ctx, d, ifaceId));
  return out;
}

// ── Originating LSAs ────────────────────────────────────────────────────

function routerLinks(ctx: SimContext, d: DeviceSpec): RouterLink[] {
  const o = os(ctx, d);
  const links: RouterLink[] = [];
  for (const [id, f] of Object.entries(o.ifaces)) {
    const ifc = ctx.iface(d.id, id);
    if (!ifUp(ctx, d, ifc)) continue;
    const { address, prefix } = parseCidr(ifc.ip!);
    const stub = (): RouterLink => ({
      type: 'stub',
      linkId: f.state === 'Loopback' ? address : networkAddress(address, prefix),
      linkData: prefixToMask(f.state === 'Loopback' ? 32 : prefix),
      metric: f.cost,
    });
    const full = o.neighbors.filter((n) => n.iface === id && n.state === 'Full');
    if (f.network === 'point-to-point' && f.state === 'P2P') {
      for (const n of full)
        links.push({ type: 'p2p', linkId: n.routerId, linkData: address, metric: f.cost });
      links.push(stub());
    } else if (f.network === 'broadcast' && ['DR', 'BDR', 'DROTHER'].includes(f.state)) {
      const transit = (f.state === 'DR' && full.length > 0) || full.some((n) => n.ip === f.dr);
      links.push(transit ? { type: 'transit', linkId: f.dr, linkData: address, metric: f.cost } : stub());
    } else links.push(stub());
  }
  return links;
}

function install(ctx: SimContext, d: DeviceSpec, lsa: Lsa) {
  const o = os(ctx, d);
  setOspf(ctx, d, { ...o, lsdb: [...o.lsdb.filter((l) => keyOf(l) !== keyOf(lsa)), lsa] });
}

/** (Re)originates our Router-LSA if its links changed; floods it if `doFlood`. */
function originateRouterLsa(ctx: SimContext, d: DeviceSpec, doFlood: boolean): Transmission[] {
  const o = os(ctx, d);
  const links = routerLinks(ctx, d);
  const old = o.lsdb.find((l) => l.type === 1 && l.advRouter === o.routerId) as RouterLsa | undefined;
  if (old && JSON.stringify(old.links) === JSON.stringify(links)) return [];
  const lsa: RouterLsa = {
    type: 1,
    lsId: o.routerId,
    advRouter: o.routerId,
    seq: old ? old.seq + 1 : FIRST_SEQ,
    age: 1,
    links,
  };
  install(ctx, d, lsa);
  scheduleSpf(ctx, d);
  return doFlood ? flood(ctx, d, [lsa]).out : [];
}

function originateNetworkLsa(ctx: SimContext, d: DeviceSpec, ifaceId: InterfaceId): Transmission[] {
  const o = os(ctx, d);
  const ifc = ctx.iface(d.id, ifaceId);
  const { address, prefix } = parseCidr(ifc.ip!);
  const attached = [
    o.routerId,
    ...o.neighbors.filter((n) => n.iface === ifaceId && n.state === 'Full').map((n) => n.routerId),
  ];
  const old = o.lsdb.find((l) => l.type === 2 && l.lsId === address) as NetworkLsa | undefined;
  if (old && old.attached.join() === attached.join()) return [];
  const lsa: NetworkLsa = {
    type: 2,
    lsId: address,
    advRouter: o.routerId,
    seq: old ? old.seq + 1 : FIRST_SEQ,
    age: 1,
    mask: prefixToMask(prefix),
    attached,
  };
  install(ctx, d, lsa);
  scheduleSpf(ctx, d);
  return flood(ctx, d, [lsa]).out;
}

// ── Link failure ────────────────────────────────────────────────────────

export function ospfLinkDown(
  ctx: SimContext,
  d: DeviceSpec,
  ifaceId: InterfaceId,
): { lost: string[]; out: Transmission[] } {
  const o = rs(ctx, d).ospf;
  if (!o) return { lost: [], out: [] };
  const lost = o.neighbors.filter((n) => n.iface === ifaceId).map((n) => n.routerId);
  const ifaces = { ...o.ifaces };
  delete ifaces[ifaceId];
  setOspf(ctx, d, { ...o, ifaces, neighbors: o.neighbors.filter((n) => n.iface !== ifaceId) });
  const out = originateRouterLsa(ctx, d, true);
  return { lost, out };
}

// ── SPF ─────────────────────────────────────────────────────────────────

function scheduleSpf(ctx: SimContext, d: DeviceSpec) {
  const o = os(ctx, d);
  if (o.spfPending) return;
  setOspf(ctx, d, { ...o, spfPending: true });
  ctx.schedule(SPF_DELAY_MS, d.id, { type: 'ospf-spf' });
}

interface Hop {
  iface: InterfaceId;
  ip?: Ipv4;
}

/** Shortest-path tree from this router over the LSDB; returns OSPF routes (one spec per next hop). */
export function spf(
  o: OspfState,
  myIface: (ip: Ipv4) => InterfaceId | undefined,
  nbrIp: (rid: Ipv4) => Hop | undefined,
) {
  const routers = new Map(o.lsdb.filter((l): l is RouterLsa => l.type === 1).map((l) => [l.lsId, l]));
  const nets = new Map(o.lsdb.filter((l): l is NetworkLsa => l.type === 2).map((l) => [l.lsId, l]));
  const dist = new Map<string, number>();
  const hops = new Map<string, Hop[]>();
  const done = new Set<string>();
  const root = `R:${o.routerId}`;
  dist.set(root, 0);
  hops.set(root, []);
  const edges = (v: string): { to: string; cost: number; via?: Ipv4 }[] => {
    if (v.startsWith('R:')) {
      const r = routers.get(v.slice(2));
      if (!r) return [];
      const e: { to: string; cost: number; via?: Ipv4 }[] = [];
      for (const k of r.links) {
        if (k.type === 'p2p') {
          const back = routers.get(k.linkId)?.links.some((x) => x.type === 'p2p' && x.linkId === r.lsId);
          if (back) e.push({ to: `R:${k.linkId}`, cost: k.metric });
        } else if (k.type === 'transit') {
          const n = nets.get(k.linkId);
          if (n?.attached.includes(r.lsId)) e.push({ to: `N:${k.linkId}`, cost: k.metric, via: k.linkData });
        }
      }
      return e;
    }
    const n = nets.get(v.slice(2));
    if (!n) return [];
    return n.attached
      .filter((rid) => routers.get(rid)?.links.some((x) => x.type === 'transit' && x.linkId === n.lsId))
      .map((rid) => ({
        to: `R:${rid}`,
        cost: 0,
        via: routers.get(rid)!.links.find((x) => x.type === 'transit' && x.linkId === n.lsId)!.linkData,
      }));
  };
  for (;;) {
    let u: string | undefined;
    for (const [k, v] of dist) if (!done.has(k) && (u === undefined || v < dist.get(u)!)) u = k;
    if (u === undefined) break;
    done.add(u);
    for (const e of edges(u)) {
      if (done.has(e.to)) continue;
      const nd = dist.get(u)! + e.cost;
      let h: Hop[];
      if (u === root && e.to.startsWith('N:')) h = [{ iface: myIface(e.via!)! }];
      else if (u === root) {
        const hop = nbrIp(e.to.slice(2));
        h = hop ? [hop] : [];
      } else if (u.startsWith('N:') && hops.get(u)!.every((x) => !x.ip))
        h = hops.get(u)!.map((x) => ({ iface: x.iface, ip: e.via }));
      else h = hops.get(u)!;
      const cur = dist.get(e.to);
      if (cur === undefined || nd < cur) {
        dist.set(e.to, nd);
        hops.set(e.to, [...h]);
      } else if (nd === cur) {
        const merged = [...hops.get(e.to)!];
        for (const x of h) if (!merged.some((y) => y.iface === x.iface && y.ip === x.ip)) merged.push(x);
        hops.set(e.to, merged);
      }
    }
  }
  // Prefixes: transit networks and every router's stub links.
  const best = new Map<string, { cost: number; hops: Hop[] }>();
  const offer = (pfx: string, cost: number, h: Hop[]) => {
    const cur = best.get(pfx);
    if (!cur || cost < cur.cost) best.set(pfx, { cost, hops: [...h] });
    else if (cost === cur.cost)
      for (const x of h) if (!cur.hops.some((y) => y.ip === x.ip && y.iface === x.iface)) cur.hops.push(x);
  };
  for (const [v, cost] of dist) {
    if (v === root) continue;
    if (v.startsWith('N:')) {
      const n = nets.get(v.slice(2))!;
      offer(`${networkAddress(n.lsId, maskToPrefix(n.mask))}/${maskToPrefix(n.mask)}`, cost, hops.get(v)!);
    } else {
      for (const k of routers.get(v.slice(2))?.links ?? [])
        if (k.type === 'stub')
          offer(`${k.linkId}/${maskToPrefix(k.linkData)}`, cost + k.metric, hops.get(v)!);
    }
  }
  const mine = routers.get(o.routerId);
  const connected = new Set(
    (mine?.links ?? []).flatMap((k) =>
      k.type === 'stub' ? [`${k.linkId}/${maskToPrefix(k.linkData)}`] : [],
    ),
  );
  const specs: StaticRouteSpec[] = [];
  for (const [pfx, r] of [...best].sort(
    (a, b) => ipToInt(a[0].split('/')[0]!) - ipToInt(b[0].split('/')[0]!),
  )) {
    if (connected.has(pfx)) continue;
    for (const h of r.hops)
      if (h.ip) specs.push({ to: pfx, via: h.ip, learned: { protocol: 'ospf', metric: r.cost } });
  }
  return specs;
}

/** The routing table from configuration, link state and the latest OSPF results. */
export function rebuildRoutes(ctx: SimContext, d: DeviceSpec) {
  const s = rs(ctx, d);
  const down = s.linkDown ?? [];
  const routes = buildRoutes({
    ...d,
    interfaces: d.interfaces.map((i) => (down.includes(i.id) ? { ...i, up: false } : i)),
    routes: [...(d.routes ?? []), ...(s.ospf?.spfRoutes ?? [])],
  });
  ctx.setState(d.id, { ...rs(ctx, d), routes });
  return routes;
}

export function runSpf(ctx: SimContext, d: DeviceSpec) {
  const o = os(ctx, d);
  const myIface = (ip: Ipv4) => d.interfaces.find((i) => i.ip && parseCidr(i.ip).address === ip)?.id;
  const nbrIp = (rid: Ipv4) => {
    const n = o.neighbors.find((x) => x.routerId === rid && x.state === 'Full');
    return n ? { iface: n.iface, ip: n.ip } : undefined;
  };
  const before = rs(ctx, d)
    .routes.filter((r) => r.source === 'ospf')
    .map(describeRoute);
  const spfRoutes = spf(o, myIface, nbrIp);
  setOspf(ctx, d, { ...o, spfPending: false, spfRoutes, spfRuns: o.spfRuns + 1 });
  const after = rebuildRoutes(ctx, d)
    .filter((r) => r.source === 'ospf')
    .map(describeRoute);
  const added = after.filter((r) => !before.includes(r));
  const removed = before.filter((r) => !after.includes(r));
  ctx.step({
    device: d.id,
    kind: 'ospf',
    layer: 3,
    summary: `${d.label} runs SPF: ${after.length} OSPF route${after.length === 1 ? '' : 's'}${added.length || removed.length ? ` (${[added.length && `${added.length} new`, removed.length && `${removed.length} removed`].filter(Boolean).join(', ')})` : ', no change'}`,
    decision: {
      rule: 'ospf-spf',
      detail: `Dijkstra's shortest-path-first algorithm over the ${o.lsdb.length} LSAs in the database: ${d.label} builds a tree with itself at the root, adding the cheapest unvisited router or network each time, and every prefix advertised in the tree becomes a route with the total cost as its metric. Equal-cost paths are all kept. ${after.length ? `Routes: ${after.join('; ')}.` : 'No routes beyond its own connected networks yet.'}`,
      data: { routes: after, added, removed },
    },
    changes: [
      ...added.map((r) => ({ device: d.id, table: 'route' as const, op: 'add' as const, key: r, after: r })),
      ...removed.map((r) => ({
        device: d.id,
        table: 'route' as const,
        op: 'remove' as const,
        key: r,
        before: r,
      })),
    ],
  });
}
