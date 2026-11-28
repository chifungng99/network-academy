/**
 * A stateful zone-based firewall, modelled on the Cisco IOS zone-based policy firewall:
 *   - Interfaces belong to security zones. Traffic between interfaces in the same zone flows freely;
 *     traffic between zones needs a zone-pair policy. With no policy — or when no rule of the
 *     policy matches — it is dropped (the "class-default" drop). Drops are silent.
 *   - `inspect` lets matching traffic through AND records a session, so the replies are let back
 *     in automatically, whatever the reverse zone-pair says. `pass` lets traffic through in that
 *     direction only, with no session (stateless).
 *   - Traffic to or from the router itself (the "self" zone) is not filtered in this model.
 * The check happens after routing (so the exit zone is known) and before NAT on the way out;
 * on the way in, NAT has already translated the destination back, so sessions use inside-local
 * addresses throughout.
 */
import type { SimContext } from '../core/simulator';
import type { AclSpec, DeviceSpec, FwSession, InterfaceSpec, RouterState, ZoneRule } from '../core/types';
import type { EthernetFrame, Ipv4Packet } from '../pdu/types';
import { entryMatches } from './acl';

type Proto = FwSession['proto'];

function flowOf(p: Ipv4Packet): { proto: Proto; sp: number; dp: number } {
  const l4 = p.payload;
  if (l4.kind === 'tcp' || l4.kind === 'udp') return { proto: l4.kind, sp: l4.srcPort, dp: l4.dstPort };
  if (l4.kind === 'icmp') return { proto: 'icmp', sp: l4.identifier, dp: l4.identifier };
  return { proto: 'ip', sp: 0, dp: 0 };
}

const ep = (ip: string, port: number, proto: Proto) => (proto === 'ip' ? ip : `${ip}:${port}`);

const describe = (p: Ipv4Packet) => {
  const f = flowOf(p);
  const what =
    f.proto === 'icmp'
      ? (p.payload as { type: number }).type === 8
        ? 'ICMP echo request'
        : (p.payload as { type: number }).type === 0
          ? 'ICMP echo reply'
          : 'ICMP'
      : f.proto.toUpperCase();
  return `${what} ${ep(p.src, f.sp, f.proto)} → ${ep(p.dst, f.dp, f.proto)}`;
};

/** Whether a rule's match conditions (if any) cover the packet; reuses extended-ACL matching. */
function ruleMatches(r: ZoneRule, p: Ipv4Packet): boolean {
  if (!r.match) return true;
  const acl: AclSpec = { name: r.name ?? 'match', type: 'extended', entries: [] };
  return entryMatches(
    acl,
    {
      action: 'permit',
      protocol: r.match.protocol ?? 'ip',
      src: r.match.src ?? 'any',
      dst: r.match.dst ?? 'any',
      dstPort: r.match.dstPort,
      icmpType: r.match.icmpType,
    },
    p,
  );
}

export const ruleText = (r: ZoneRule) =>
  `${r.action} ${
    r.match
      ? [
          r.match.protocol ?? 'ip',
          r.match.src ?? 'any',
          r.match.dst ?? 'any',
          r.match.dstPort && 'port' in r.match.dstPort ? `eq ${r.match.dstPort.port}` : '',
          r.match.icmpType ?? '',
        ]
          .filter(Boolean)
          .join(' ')
      : 'any'
  }`;

/**
 * Checks a forwarded packet. Returns true if it may continue. Records a step whenever the packet
 * crosses between zones.
 */
export function firewallPermits(
  ctx: SimContext,
  device: DeviceSpec,
  ingress: InterfaceSpec,
  exit: InterfaceSpec,
  p: Ipv4Packet,
  frame: EthernetFrame,
): boolean {
  const fw = device.firewall;
  if (!fw) return true;
  const from = fw.zones[ingress.id];
  const to = fw.zones[exit.id];
  if (from && from === to) return true; // same zone: no policy needed
  const s = ctx.state<RouterState>(device.id);
  const sessions = s.fwSessions ?? [];
  const f = flowOf(p);
  const src = ep(p.src, f.sp, f.proto);
  const dst = ep(p.dst, f.dp, f.proto);
  const base = {
    device: device.id,
    kind: 'firewall' as const,
    layer: 4 as const,
    ingress: ingress.id,
    frame,
  };
  const zones = `${from ?? '(none)'} → ${to ?? '(none)'}`;

  if (!from || !to) {
    ctx.step({
      ...base,
      summary: `${device.label} drops ${describe(p)}: ${!from ? ingress.id : exit.id} is not in any zone`,
      decision: {
        rule: 'fw-unzoned',
        detail: `On a zone-based firewall, traffic between an interface in a zone and one that isn't in any zone is always dropped. Every interface that should carry traffic needs a zone.`,
      },
    });
    return false;
  }

  // A reply (or a later packet) of a session opened by an inspect rule.
  const idx = sessions.findIndex(
    (x) =>
      x.proto === f.proto &&
      ((x.initiator === dst && x.responder === src) || (x.initiator === src && x.responder === dst)),
  );
  if (idx >= 0) {
    const sess = sessions[idx]!;
    const reply = sess.initiator === dst;
    const tcp = p.payload.kind === 'tcp' ? p.payload : undefined;
    const updated: FwSession = {
      ...sess,
      packets: sess.packets + 1,
      state: tcp?.flags.fin || tcp?.flags.rst ? 'closing' : sess.state,
    };
    ctx.setState(device.id, { ...s, fwSessions: sessions.map((x, i) => (i === idx ? updated : x)) });
    if (reply)
      ctx.step({
        ...base,
        summary: `${device.label} lets ${describe(p)} back in: it belongs to a session opened from ${sess.zones.split(' → ')[0]}`,
        decision: {
          rule: 'fw-session-return',
          detail: `No policy allows ${zones} traffic, but this packet matches an entry in the session table: ${sess.initiator} ↔ ${sess.responder} (${sess.proto}), opened when the conversation was inspected on its way out. The firewall knows a reply when it sees one — addresses and ports reversed — and lets only that back in. A stateless ACL can't do this.`,
          data: { session: `${sess.initiator} ↔ ${sess.responder}` },
        },
      });
    return true;
  }

  const rule = fw.rules.find((r) => r.from === from && r.to === to && ruleMatches(r, p));
  const anyPolicy = fw.rules.some((r) => r.from === from && r.to === to);
  if (!rule || rule.action === 'drop') {
    ctx.step({
      ...base,
      summary: `${device.label} drops ${describe(p)} (${zones}): ${rule ? 'the policy drops it' : anyPolicy ? 'no rule of the policy matches' : 'there is no policy for this zone pair'}`,
      decision: {
        rule: rule ? 'fw-drop' : anyPolicy ? 'fw-default-drop' : 'fw-no-policy',
        detail: rule
          ? `The ${zones} policy says drop for this traffic (${ruleText(rule)}).`
          : anyPolicy
            ? `The ${zones} policy has rules, but none matches ${describe(p)}, so it falls to the class-default action: drop.`
            : `Traffic from ${from} to ${to} is only allowed if a zone-pair policy says so, and there is none. Default deny between zones — the firewall equivalent of the implicit deny.`,
        data: { zones },
      },
    });
    return false;
  }

  if (rule.action === 'pass') {
    ctx.step({
      ...base,
      summary: `${device.label} passes ${describe(p)} (${zones}) without tracking it`,
      decision: {
        rule: 'fw-pass',
        detail: `The rule is "pass" (${ruleText(rule)}): allowed in this direction only, like an ACL permit. No session is recorded, so replies need their own rule in the other direction.`,
      },
    });
    return true;
  }

  const sess: FwSession = {
    proto: f.proto,
    initiator: src,
    responder: dst,
    zones,
    state: 'open',
    packets: 1,
  };
  ctx.setState(device.id, { ...s, fwSessions: [...sessions, sess] });
  ctx.step({
    ...base,
    summary: `${device.label} inspects ${describe(p)} (${zones}) and records a session`,
    decision: {
      rule: 'fw-inspect-new',
      detail: `The ${zones} policy says inspect (${ruleText(rule)}). The packet is allowed, and the firewall adds ${src} ↔ ${dst} (${f.proto}) to its session table. From now on, replies to this conversation are let back in automatically — and nothing else from ${to} is.`,
      data: { session: `${src} ↔ ${dst}` },
    },
    changes: [{ device: device.id, table: 'session', op: 'add', key: `${src} ↔ ${dst}`, after: sess }],
  });
  return true;
}
