/**
 * HSRP version 1 (RFC 2281) on router LAN interfaces: two or more routers share a virtual IP and a
 * virtual MAC (0000.0c07.acXX). One is Active and answers for both; one is Standby.
 *
 *   START    — Speak: send Hellos (every 3 s, to 224.0.0.2, UDP 1985) and listen for one hold time.
 *   ELECTION — at the end of Speak: highest priority, then highest interface IP, becomes Active;
 *              the next becomes Standby. A router that hears an Active stays Standby unless it
 *              has a higher priority AND preempt is configured (it sends a Coup).
 *   FAILOVER — the Standby re-arms a hold timer (10 s) on every Hello from the Active. If it expires,
 *              the Standby becomes Active and sends a gratuitous ARP so switches learn the virtual
 *              MAC on its port. Hosts notice nothing: same gateway IP, same gateway MAC.
 *
 * Simplifications (scenario assumptions and ACCURACY.md): one group per interface, Listen/Learn
 * states folded into Speak, no interface tracking, no MD5 authentication, HSRPv1 only.
 */
import type { Ipv4 } from '../addressing/ipv4';
import { ipToInt } from '../addressing/ipv4';
import { ipOf } from '../behaviours/ip-node';
import type { SimContext } from '../core/simulator';
import type {
  DeviceSpec,
  HsrpIfState,
  InterfaceId,
  InterfaceSpec,
  RouterState,
  Transmission,
} from '../core/types';
import {
  ETHERTYPE_ARP,
  ETHERTYPE_IPV4,
  HSRP_GROUP_ADDR,
  HSRP_PORT,
  IP_PROTO_UDP,
  type EthernetFrame,
  type HsrpMessage,
  type Ipv4Packet,
} from '../pdu/types';

const HELLO_MS = 3000;
const HOLD_MS = 10_000;

export function virtualMac(group: number): string {
  return `00:00:0c:07:ac:${group.toString(16).padStart(2, '0')}`;
}

const rs = (ctx: SimContext, d: DeviceSpec) => ctx.state<RouterState>(d.id);
const hs = (ctx: SimContext, d: DeviceSpec, iface: InterfaceId) => rs(ctx, d).hsrp?.[iface];
function setHs(ctx: SimContext, d: DeviceSpec, iface: InterfaceId, s: HsrpIfState) {
  const r = rs(ctx, d);
  ctx.setState(d.id, { ...r, hsrp: { ...(r.hsrp ?? {}), [iface]: s } });
}
const prio = (i: InterfaceSpec) => i.hsrp!.priority ?? 100;

/** True if this interface is Active for an HSRP group whose virtual MAC is `mac`. */
export function hsrpOwnsMac(ctx: SimContext, d: DeviceSpec, ifc: InterfaceSpec, mac: string): boolean {
  return !!ifc.hsrp && hs(ctx, d, ifc.id)?.state === 'Active' && mac === virtualMac(ifc.hsrp.group);
}

/** True if this interface is Active for `ip` (the virtual IP). */
export function hsrpOwnsIp(ctx: SimContext, d: DeviceSpec, ifc: InterfaceSpec, ip: Ipv4): boolean {
  return !!ifc.hsrp && hs(ctx, d, ifc.id)?.state === 'Active' && ip === ifc.hsrp.vip;
}

function message(
  ifc: InterfaceSpec,
  state: HsrpMessage['state'],
  opcode: HsrpMessage['opcode'] = 'hello',
): HsrpMessage {
  return {
    kind: 'hsrp',
    opcode,
    state,
    hellotime: HELLO_MS / 1000,
    holdtime: HOLD_MS / 1000,
    priority: prio(ifc),
    group: ifc.hsrp!.group,
    auth: 'cisco',
    vip: ifc.hsrp!.vip,
  };
}

function sendHello(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  opcode: HsrpMessage['opcode'] = 'hello',
) {
  const s = hs(ctx, d, ifc.id)!;
  const state = s.state === 'Active' ? 'active' : s.state === 'Standby' ? 'standby' : 'speak';
  const ip: Ipv4Packet = {
    kind: 'ipv4',
    dscp: 48,
    ecn: 0,
    identification: 0,
    dontFragment: false,
    moreFragments: false,
    fragmentOffset: 0,
    ttl: 1,
    protocol: IP_PROTO_UDP,
    src: ipOf(ifc)!,
    dst: HSRP_GROUP_ADDR,
    payload: {
      kind: 'udp',
      srcPort: HSRP_PORT,
      dstPort: HSRP_PORT,
      data: [],
      app: message(ifc, state, opcode),
    },
  };
  // The Active router sends from the virtual MAC, so switches learn where the gateway is.
  const frame: EthernetFrame = {
    kind: 'ethernet',
    dst: '01:00:5e:00:00:02',
    src: s.state === 'Active' ? virtualMac(ifc.hsrp!.group) : ifc.mac,
    etherType: ETHERTYPE_IPV4,
    payload: ip,
  };
  return ctx.send({ device: d.id, iface: ifc.id }, frame);
}

function gratuitousArp(ctx: SimContext, d: DeviceSpec, ifc: InterfaceSpec) {
  const vmac = virtualMac(ifc.hsrp!.group);
  const frame: EthernetFrame = {
    kind: 'ethernet',
    dst: 'ff:ff:ff:ff:ff:ff',
    src: vmac,
    etherType: ETHERTYPE_ARP,
    payload: {
      kind: 'arp',
      op: 2,
      senderMac: vmac,
      senderIp: ifc.hsrp!.vip,
      targetMac: 'ff:ff:ff:ff:ff:ff',
      targetIp: ifc.hsrp!.vip,
    },
  };
  return ctx.send({ device: d.id, iface: ifc.id }, frame);
}

const usable = (ctx: SimContext, d: DeviceSpec, ifc: InterfaceSpec) =>
  ifc.up !== false && !(rs(ctx, d).linkDown ?? []).includes(ifc.id);

// ── Timers ──────────────────────────────────────────────────────────────

export function hsrpStart(ctx: SimContext, d: DeviceSpec, iface: InterfaceId) {
  const ifc = ctx.iface(d.id, iface);
  if (!usable(ctx, d, ifc)) return;
  setHs(ctx, d, iface, { state: 'Speak', peers: [], holdSince: -1 });
  const t = sendHello(ctx, d, ifc);
  ctx.schedule(HELLO_MS, d.id, { type: 'hsrp-hello', iface });
  ctx.schedule(HOLD_MS, d.id, { type: 'hsrp-speak-end', iface });
  ctx.step({
    device: d.id,
    kind: 'fhrp',
    layer: 7,
    transmissions: t ? [t] : [],
    summary: `${d.label} starts HSRP group ${ifc.hsrp!.group} on ${iface} (virtual IP ${ifc.hsrp!.vip}, priority ${prio(ifc)}) — Speak`,
    decision: {
      rule: 'hsrp-start',
      detail: `standby ${ifc.hsrp!.group} ip ${ifc.hsrp!.vip}${prio(ifc) !== 100 ? `, standby ${ifc.hsrp!.group} priority ${prio(ifc)}` : ''}${ifc.hsrp!.preempt ? `, standby ${ifc.hsrp!.group} preempt` : ''}. ${d.label} announces itself with Hellos to 224.0.0.2 (UDP 1985) every ${HELLO_MS / 1000} s and listens for ${HOLD_MS / 1000} s (the hold time) before the election. Its real address on the LAN is ${ipOf(ifc)}; the hosts never use it.`,
    },
    changes: [{ device: d.id, table: 'hsrp', op: 'add', key: `group ${ifc.hsrp!.group}`, after: 'Speak' }],
  });
}

export function hsrpHelloTimer(ctx: SimContext, d: DeviceSpec, iface: InterfaceId) {
  const ifc = ctx.iface(d.id, iface);
  const s = hs(ctx, d, iface);
  if (!s || s.state === 'Init' || !usable(ctx, d, ifc)) return;
  const t = sendHello(ctx, d, ifc);
  ctx.schedule(HELLO_MS, d.id, { type: 'hsrp-hello', iface });
  ctx.step({
    device: d.id,
    kind: 'fhrp',
    layer: 7,
    transmissions: t ? [t] : [],
    summary: `${d.label} sends its HSRP Hello (${s.state})`,
    decision: {
      rule: 'hsrp-hello-sent',
      detail: `Every ${HELLO_MS / 1000} s. ${s.state === 'Active' ? 'As Active, it sends from the virtual MAC, so switches keep the virtual MAC on this port.' : 'The other routers use these Hellos to know it is alive.'}`,
    },
  });
}

function best(ifc: InterfaceSpec, peers: HsrpIfState['peers']) {
  const me = { ip: ipOf(ifc)!, priority: prio(ifc) };
  const all = [me, ...peers.filter((p) => p.state !== 'active')];
  return all.sort((a, b) => b.priority - a.priority || ipToInt(b.ip) - ipToInt(a.ip))[0]!;
}

export function hsrpSpeakEnd(ctx: SimContext, d: DeviceSpec, iface: InterfaceId) {
  const ifc = ctx.iface(d.id, iface);
  const s = hs(ctx, d, iface);
  if (!s || s.state !== 'Speak') return;
  const active = s.peers.find((p) => p.state === 'active' && ctx.now - p.lastHeard <= HOLD_MS);
  const winner = best(ifc, s.peers);
  const iWin = !active && winner.ip === ipOf(ifc);
  setHs(ctx, d, iface, { ...s, state: iWin ? 'Active' : 'Standby', holdSince: active ? s.holdSince : -1 });
  const out: Transmission[] = [];
  if (iWin) {
    const h = sendHello(ctx, d, ifc);
    const g = gratuitousArp(ctx, d, ifc);
    if (h) out.push(h);
    if (g) out.push(g);
  }
  ctx.step({
    device: d.id,
    kind: 'fhrp',
    layer: 7,
    transmissions: out,
    summary: iWin
      ? `${d.label} becomes HSRP Active for ${ifc.hsrp!.vip}`
      : `${d.label} becomes HSRP Standby (${active ? `${active.ip} is already Active` : `${winner.ip} has the higher priority`})`,
    decision: {
      rule: iWin ? 'hsrp-active' : 'hsrp-standby',
      detail: iWin
        ? `The hold time is over and no Active router was heard. ${d.label} has the highest priority (${prio(ifc)})${s.peers.some((p) => p.priority === prio(ifc)) ? ', and on a tie the highest IP address' : ''}, so it takes the Active role: it now answers ARP for ${ifc.hsrp!.vip} with the virtual MAC ${virtualMac(ifc.hsrp!.group)} and forwards everything sent to that MAC. It announces itself with a gratuitous ARP.`
        : active
          ? `An Active router (${active.ip}) already exists. HSRP is not pre-emptive by default, so ${d.label} becomes Standby even if its priority is higher — it will take over only if the Active goes silent for the hold time.`
          : `${winner.ip} has the higher priority (${winner.priority} vs ${prio(ifc)}), so it becomes Active; ${d.label} becomes Standby and watches the Active's Hellos.`,
    },
    changes: [
      {
        device: d.id,
        table: 'hsrp',
        op: 'update',
        key: `group ${ifc.hsrp!.group}`,
        before: 'Speak',
        after: iWin ? 'Active' : 'Standby',
      },
    ],
  });
}

export function hsrpHoldExpired(ctx: SimContext, d: DeviceSpec, iface: InterfaceId, since: number) {
  const ifc = ctx.iface(d.id, iface);
  const s = hs(ctx, d, iface);
  if (!s || s.holdSince !== since || s.state !== 'Standby' || !usable(ctx, d, ifc)) return;
  const old = s.peers.find((p) => p.state === 'active');
  setHs(ctx, d, iface, { ...s, state: 'Active', peers: s.peers.filter((p) => p.state !== 'active') });
  const out: Transmission[] = [];
  const h = sendHello(ctx, d, ifc);
  const g = gratuitousArp(ctx, d, ifc);
  if (h) out.push(h);
  if (g) out.push(g);
  ctx.step({
    device: d.id,
    kind: 'fhrp',
    layer: 7,
    transmissions: out,
    summary: `${d.label} has heard nothing from the Active router for ${HOLD_MS / 1000} s — it takes over as HSRP Active`,
    decision: {
      rule: 'hsrp-failover',
      detail: `The last Hello from ${old?.ip ?? 'the Active router'} was ${HOLD_MS / 1000} s ago (the hold time). ${d.label} becomes Active for ${ifc.hsrp!.vip} and sends a gratuitous ARP from the virtual MAC ${virtualMac(ifc.hsrp!.group)}: switches move that MAC to ${d.label}'s port. The hosts keep the same gateway IP and the same gateway MAC in their ARP caches, so they carry on without noticing. Faster failover needs shorter timers (standby 1 timers msec 200 msec 750) or BFD.`,
    },
    changes: [
      {
        device: d.id,
        table: 'hsrp',
        op: 'update',
        key: `group ${ifc.hsrp!.group}`,
        before: 'Standby',
        after: 'Active',
      },
    ],
  });
}

/** The link on an HSRP interface went down: the group stops on it (Init). */
export function hsrpLinkDown(ctx: SimContext, d: DeviceSpec, iface: InterfaceId) {
  const s = hs(ctx, d, iface);
  if (s) setHs(ctx, d, iface, { ...s, state: 'Init', peers: [] });
}

// ── Receiving ───────────────────────────────────────────────────────────

export function hsrpInput(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  m: HsrpMessage,
) {
  const s = hs(ctx, d, ifc.id);
  if (!ifc.hsrp || !s || s.state === 'Init' || m.group !== ifc.hsrp.group) return;
  const peers = [
    ...s.peers.filter((p) => p.ip !== ip.src),
    { ip: ip.src, priority: m.priority, state: m.state, lastHeard: ctx.now },
  ];
  let next: HsrpIfState = { ...s, peers };
  const out: Transmission[] = [];
  let rule = 'hsrp-hello';
  let summary = `${d.label} hears ${ip.src}'s HSRP Hello (${m.state}, priority ${m.priority})`;
  let detail = `${d.label} is ${s.state}. It notes the other router's state and priority.`;
  const iAmBetter =
    prio(ifc) > m.priority || (prio(ifc) === m.priority && ipToInt(ipOf(ifc)!) > ipToInt(ip.src));
  if (m.state === 'active') {
    if (s.state === 'Active' && iAmBetter) {
      // Two actives (e.g. after a partition): the better one stays Active.
      detail = `Both claim Active; ${d.label} has the higher priority, so it stays Active.`;
    } else if (s.state === 'Active') {
      next = { ...next, state: 'Standby', holdSince: ctx.now };
      ctx.schedule(HOLD_MS, d.id, { type: 'hsrp-hold', iface: ifc.id, since: ctx.now });
      rule = 'hsrp-standby';
      summary = `${d.label} hears a better Active router (${ip.src}) and becomes Standby`;
      detail = `${ip.src} is Active with priority ${m.priority}, higher than ${d.label}'s ${prio(ifc)}. Only one router can be Active, so ${d.label} steps back to Standby.`;
    } else if ((s.state === 'Standby' || s.state === 'Speak') && iAmBetter && ifc.hsrp.preempt) {
      next = {
        ...next,
        state: 'Active',
        peers: peers
          .filter((p) => p.ip !== ip.src)
          .concat({ ip: ip.src, priority: m.priority, state: 'speak', lastHeard: ctx.now }),
      };
      setHs(ctx, d, ifc.id, next);
      const c = sendHello(ctx, d, ifc, 'coup');
      const g = gratuitousArp(ctx, d, ifc);
      if (c) out.push(c);
      if (g) out.push(g);
      rule = 'hsrp-coup';
      summary = `${d.label} has the higher priority and preempt: it sends a Coup and takes over as Active`;
      detail = `${ip.src} is Active with priority ${m.priority}, but ${d.label} has ${prio(ifc)} and standby ${ifc.hsrp.group} preempt is configured, so it takes over at once (a Coup message) and announces the virtual MAC with a gratuitous ARP. The old Active drops back. Without preempt ${d.label} would settle for Standby.`;
      ctx.step({
        device: d.id,
        kind: 'fhrp',
        layer: 7,
        ingress: ifc.id,
        frame,
        transmissions: out,
        summary,
        decision: { rule, detail },
        changes: [
          {
            device: d.id,
            table: 'hsrp',
            op: 'update',
            key: `group ${ifc.hsrp.group}`,
            before: s.state,
            after: 'Active',
          },
        ],
      });
      return;
    } else {
      // Standby (or Speak): track the Active's Hellos; re-arm the hold timer.
      next = { ...next, holdSince: ctx.now };
      ctx.schedule(HOLD_MS, d.id, { type: 'hsrp-hold', iface: ifc.id, since: ctx.now });
      detail = `${ip.src} is the Active router. ${d.label} (${s.state}) resets its ${HOLD_MS / 1000}-second hold timer: if no Hello arrives before it expires, ${d.label} will take over.${s.state === 'Standby' && iAmBetter && !ifc.hsrp.preempt ? ` ${d.label} has the higher priority, but without preempt it does not take over a working Active router.` : ''}`;
    }
  } else if (m.opcode === 'coup' && s.state === 'Active') {
    next = { ...next, state: 'Standby', holdSince: ctx.now };
    ctx.schedule(HOLD_MS, d.id, { type: 'hsrp-hold', iface: ifc.id, since: ctx.now });
    rule = 'hsrp-standby';
    summary = `${d.label} receives a Coup from ${ip.src} and becomes Standby`;
    detail = 'A higher-priority router with preempt has taken the Active role.';
  }
  setHs(ctx, d, ifc.id, next);
  ctx.step({
    device: d.id,
    kind: 'fhrp',
    layer: 7,
    ingress: ifc.id,
    frame,
    transmissions: out,
    summary,
    decision: { rule, detail },
    changes:
      next.state !== s.state
        ? [
            {
              device: d.id,
              table: 'hsrp',
              op: 'update',
              key: `group ${ifc.hsrp.group}`,
              before: s.state,
              after: next.state,
            },
          ]
        : [],
  });
}

/** ARP request for the virtual IP on an Active interface: reply with the virtual MAC. */
export function hsrpArpReply(ctx: SimContext, d: DeviceSpec, ifc: InterfaceSpec, frame: EthernetFrame) {
  const p = frame.payload;
  if (p.kind !== 'arp') return;
  const vmac = virtualMac(ifc.hsrp!.group);
  const reply: EthernetFrame = {
    kind: 'ethernet',
    dst: p.senderMac,
    src: vmac,
    etherType: ETHERTYPE_ARP,
    payload: {
      kind: 'arp',
      op: 2,
      senderMac: vmac,
      senderIp: p.targetIp,
      targetMac: p.senderMac,
      targetIp: p.senderIp,
    },
  };
  const t = ctx.send({ device: d.id, iface: ifc.id }, reply);
  ctx.step({
    device: d.id,
    kind: 'fhrp',
    layer: 2,
    ingress: ifc.id,
    frame,
    transmissions: t ? [t] : [],
    summary: `${d.label} (HSRP Active) answers the ARP for ${p.targetIp} with the virtual MAC ${vmac}`,
    decision: {
      rule: 'hsrp-arp',
      detail: `${p.targetIp} is the HSRP virtual IP, and ${d.label} is Active, so it replies — with the virtual MAC ${vmac} (0000.0c07.ac + group number), not its own. The host caches that MAC for its gateway; whichever router is Active later will accept frames sent to it.`,
    },
  });
}
