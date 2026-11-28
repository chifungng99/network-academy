/**
 * NAT with Port Address Translation (PAT, "NAT overload"), following Cisco IOS behaviour:
 *   - Inside → outside: the router routes first, then translates the source address (and port)
 *     to its outside interface address. It keeps the original source port when that port is free
 *     for the protocol; otherwise it picks the next free port from 1024 upwards.
 *   - Outside → inside: the router translates the destination back first, then routes.
 *   - ICMP echo is translated using its identifier as the "port".
 *   - Static entries (port forwards) map an outside port to an inside host permanently.
 * A packet arriving on the outside with no matching translation is not translated; if it is
 * addressed to the router itself, the router handles it as its own traffic.
 */
import { parseCidr, type Ipv4 } from '../addressing/ipv4';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, NatEntry, RouterState } from '../core/types';
import type { Ipv4Packet } from '../pdu/types';

const ep = (ip: Ipv4, port: number) => `${ip}:${port}`;

export function outsideAddress(device: DeviceSpec): Ipv4 | null {
  const o = device.interfaces.find((i) => i.id === device.nat?.outside);
  return o?.ip ? parseCidr(o.ip).address : null;
}

export function staticNatEntries(device: DeviceSpec): NatEntry[] {
  const g = outsideAddress(device);
  if (!device.nat || !g) return [];
  return [
    ...(device.nat.staticNat ?? []).map((m): NatEntry => ({
      proto: 'ip',
      insideLocal: m.insideIp,
      insideGlobal: m.globalIp,
      outside: '---',
      type: 'static',
    })),
    ...(device.nat.staticTcp ?? []).map((m): NatEntry => ({
      proto: 'tcp',
      insideLocal: ep(m.insideIp, m.insidePort),
      insideGlobal: ep(g, m.globalPort),
      outside: '---',
      type: 'static',
    })),
  ];
}

const withSourceIp = (p: Ipv4Packet, ip: Ipv4): Ipv4Packet => ({ ...p, src: ip });
const withDestIp = (p: Ipv4Packet, ip: Ipv4): Ipv4Packet => ({ ...p, dst: ip });

/**
 * Address-only translation, inside → outside: static one-to-one NAT, or dynamic NAT from a pool
 * without overload. Returns the packet, null to drop it (pool exhausted), or undefined when PAT applies.
 */
function natAddressOnly(ctx: SimContext, device: DeviceSpec, p: Ipv4Packet): Ipv4Packet | null | undefined {
  const nat = device.nat!;
  const s = ctx.state<RouterState>(device.id);
  const st = nat.staticNat?.find((m) => m.insideIp === p.src);
  if (st) {
    ctx.step({
      device: device.id,
      kind: 'nat-translate',
      layer: 3,
      summary: `${device.label} translates the source ${p.src} → ${st.globalIp} (static NAT)`,
      decision: {
        rule: 'nat-static-out',
        detail: `ip nat inside source static ${st.insideIp} ${st.globalIp}: a permanent one-to-one mapping. Only the address changes — ports are left alone, because ${st.globalIp} belongs to this one inside host and nobody else. The same entry works in both directions, which is why static NAT is used for servers that must be reachable from outside.`,
      },
    });
    return withSourceIp(p, st.globalIp);
  }
  if (!nat.pool || nat.pool.overload) return undefined;
  let entry = s.nat.find((e) => e.proto === 'ip' && e.type === 'dynamic' && e.insideLocal === p.src);
  let created = false;
  if (!entry) {
    const used = new Set(s.nat.filter((e) => e.proto === 'ip').map((e) => e.insideGlobal));
    const free = nat.pool.addresses.find((a) => !used.has(a));
    if (!free) {
      ctx.step({
        device: device.id,
        kind: 'nat-translate',
        layer: 3,
        summary: `${device.label} drops the packet from ${p.src}: NAT pool ${nat.pool.name} is exhausted`,
        decision: {
          rule: 'nat-pool-exhausted',
          detail: `Dynamic NAT without overload gives each inside host a whole public address from the pool, for as long as its translation lasts. Pool ${nat.pool.name} has ${nat.pool.addresses.length} address${nat.pool.addresses.length === 1 ? '' : 'es'} (${nat.pool.addresses.join(', ')}), all in use, so ${p.src} gets no translation and the packet is dropped — silently: the host just sees its connection time out. (show ip nat statistics counts these as misses.) The usual fix is the overload keyword: PAT on the pool.`,
        },
      });
      return null;
    }
    entry = { proto: 'ip', insideLocal: p.src, insideGlobal: free, outside: '---', type: 'dynamic' };
    ctx.setState(device.id, { ...s, nat: [...s.nat, entry] });
    created = true;
  }
  ctx.step({
    device: device.id,
    kind: 'nat-translate',
    layer: 3,
    summary: `${device.label} translates the source ${p.src} → ${entry.insideGlobal}${created ? ` (dynamic NAT, from pool ${nat.pool.name})` : ''}`,
    decision: {
      rule: created ? 'nat-dynamic-new' : 'nat-dynamic-existing',
      detail: created
        ? `Dynamic NAT: ${p.src} is matched by the NAT access list, and the router takes the next free address in pool ${nat.pool.name}, ${entry.insideGlobal}, for this host alone. Ports are not changed. The address stays with ${p.src} until the translation times out (24 hours by default on IOS for address-only entries) — ${nat.pool.addresses.length - s.nat.filter((e) => e.proto === 'ip' && e.type === 'dynamic').length - 1} left in the pool.`
        : `${p.src} already holds ${entry.insideGlobal} from pool ${nat.pool.name}; the existing translation is reused.`,
    },
    changes: created
      ? [{ device: device.id, table: 'nat', op: 'add', key: entry.insideGlobal, after: entry }]
      : [],
  });
  return withSourceIp(p, entry.insideGlobal);
}

type Proto = NatEntry['proto'];

function portsOf(p: Ipv4Packet): { proto: Proto; src: number; dst: number } | null {
  const l4 = p.payload;
  if (l4.kind === 'tcp' || l4.kind === 'udp') return { proto: l4.kind, src: l4.srcPort, dst: l4.dstPort };
  if (l4.kind === 'icmp' && (l4.type === 8 || l4.type === 0))
    return { proto: 'icmp', src: l4.identifier, dst: l4.identifier };
  return null;
}

function withSource(p: Ipv4Packet, ip: Ipv4, port: number): Ipv4Packet {
  const l4 = p.payload;
  if (l4.kind === 'icmp') return { ...p, src: ip, payload: { ...l4, identifier: port } };
  return { ...p, src: ip, payload: { ...l4, srcPort: port } } as Ipv4Packet;
}

function withDest(p: Ipv4Packet, ip: Ipv4, port: number): Ipv4Packet {
  const l4 = p.payload;
  if (l4.kind === 'icmp') return { ...p, dst: ip, payload: { ...l4, identifier: port } };
  return { ...p, dst: ip, payload: { ...l4, dstPort: port } } as Ipv4Packet;
}

const split = (s: string): [Ipv4, number] => {
  const [ip, port] = s.split(':');
  return [ip!, Number(port)];
};

/**
 * Inside → outside (after routing). Returns the translated packet, the original if this router
 * does not translate it, or null if it must be dropped (dynamic NAT pool exhausted).
 */
export function natOutbound(
  ctx: SimContext,
  device: DeviceSpec,
  ingressId: string,
  exitId: string,
  p: Ipv4Packet,
): Ipv4Packet | null {
  const nat = device.nat;
  if (!nat || exitId !== nat.outside || !nat.inside.includes(ingressId)) return p;
  const addressOnly = natAddressOnly(ctx, device, p);
  if (addressOnly !== undefined) return addressOnly;
  const global = nat.pool?.overload ? nat.pool.addresses[0]! : outsideAddress(device);
  const ports = portsOf(p);
  if (!global || !ports) return p;
  const s = ctx.state<RouterState>(device.id);
  const local = ep(p.src, ports.src);
  let entry = s.nat.find((e) => e.proto === ports.proto && e.insideLocal === local);
  let created = false;
  if (!entry) {
    const used = new Set(s.nat.filter((e) => e.proto === ports.proto).map((e) => split(e.insideGlobal)[1]));
    let port = ports.src;
    if (used.has(port)) for (port = 1024; used.has(port); port++);
    entry = {
      proto: ports.proto,
      insideLocal: local,
      insideGlobal: ep(global, port),
      outside: ep(p.dst, ports.dst),
      type: 'dynamic',
    };
    ctx.setState(device.id, { ...s, nat: [...s.nat, entry] });
    created = true;
  }
  const [gip, gport] = split(entry.insideGlobal);
  const out = withSource(p, gip, gport);
  const portChanged = gport !== ports.src;
  ctx.step({
    device: device.id,
    kind: 'nat-translate',
    layer: 4,
    summary: `${device.label} translates the source ${local} → ${entry.insideGlobal}${created ? ' (new translation)' : ''}`,
    decision: {
      rule: created ? 'nat-new' : 'nat-existing',
      detail: `The packet is going from an inside interface (${ingressId}) out of the outside interface (${exitId}), so PAT replaces the private source address with ${nat.pool?.overload ? `the first address of pool ${nat.pool.name}, ${gip} (overload)` : `the router's public address ${gip}`}. ${
        created
          ? portChanged
            ? `Port ${ports.src} is already in use by another inside host for ${ports.proto.toUpperCase()}, so the router picks a different port, ${gport}, to tell the two conversations apart.`
            : `It keeps the original ${ports.proto === 'icmp' ? 'ICMP identifier' : 'source port'} (${gport}) because it is not already in use.`
          : 'An existing translation for this conversation is reused.'
      } The router records the mapping so replies can be translated back. Checksums are recalculated because addresses and ports changed.`,
    },
    changes: created
      ? [{ device: device.id, table: 'nat', op: 'add', key: entry.insideGlobal, after: entry }]
      : [],
  });
  return out;
}

/**
 * Outside → inside (before routing). Returns the translated packet, or null when no translation
 * matches (the packet is then handled normally — e.g. as traffic to the router itself).
 */
export function natInbound(
  ctx: SimContext,
  device: DeviceSpec,
  ingressId: string,
  p: Ipv4Packet,
): Ipv4Packet | null {
  const nat = device.nat;
  if (!nat || ingressId !== nat.outside) return null;
  const s = ctx.state<RouterState>(device.id);
  const ipEntry = s.nat.find((e) => e.proto === 'ip' && e.insideGlobal === p.dst);
  if (ipEntry) {
    ctx.step({
      device: device.id,
      kind: 'nat-translate',
      layer: 3,
      summary: `${device.label} translates the destination ${p.dst} → ${ipEntry.insideLocal}`,
      decision: {
        rule: ipEntry.type === 'static' ? 'nat-static-in' : 'nat-dynamic-return',
        detail:
          ipEntry.type === 'static'
            ? `Static NAT maps ${ipEntry.insideGlobal} to ${ipEntry.insideLocal} permanently, so a connection from the internet to ${ipEntry.insideGlobal} — any port — is translated and routed inside, even though nothing inside started it. That is the point of static NAT for a server, and also its risk: every port on the inside host is exposed unless an ACL or firewall filters it.`
            : `${ipEntry.insideGlobal} is on loan from the pool to ${ipEntry.insideLocal}, so the router rewrites the destination back before routing it inside.`,
      },
    });
    return withDestIp(p, ipEntry.insideLocal);
  }
  const ports = portsOf(p);
  if (!ports) return null;
  const entry = s.nat.find((e) => e.proto === ports.proto && e.insideGlobal === ep(p.dst, ports.dst));
  if (!entry) return null;
  const [lip, lport] = split(entry.insideLocal);
  ctx.step({
    device: device.id,
    kind: 'nat-translate',
    layer: 4,
    summary: `${device.label} translates the destination ${entry.insideGlobal} → ${entry.insideLocal}`,
    decision: {
      rule: entry.type === 'static' ? 'nat-static-inbound' : 'nat-return',
      detail:
        entry.type === 'static'
          ? `A static translation (port forward) maps ${entry.insideGlobal} to ${entry.insideLocal}, so this connection from the internet is let through to the inside host — even though nothing inside started it.`
          : `This packet arrived on the outside interface addressed to ${entry.insideGlobal}. The NAT table shows that belongs to ${entry.insideLocal}, so the router rewrites the destination back before routing it inside. Only packets that match a translation get in this way.`,
    },
  });
  return withDest(p, lip, lport);
}
