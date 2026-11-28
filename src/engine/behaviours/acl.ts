/**
 * IPv4 access lists, following Cisco IOS:
 *   - Entries are checked top-down in sequence order; the first match decides. A packet that
 *     matches nothing is denied by the implicit "deny any" at the end, which isn't counted.
 *   - Standard ACLs match the source address only; extended ACLs match protocol, source and
 *     destination addresses, ports, ICMP type and TCP "established".
 *   - Addresses use wildcard masks: a 0 bit must match, a 1 bit is ignored.
 *   - An inbound ACL is checked before NAT and routing; an outbound ACL after them. Outbound ACLs
 *     don't filter packets the router itself originates.
 *   - A denied packet is dropped and the router sends ICMP Destination Unreachable, code 13
 *     (administratively prohibited), unless the packet is itself an ICMP error.
 */
import { ipToInt, type Ipv4 } from '../addressing/ipv4';
import type { SimContext } from '../core/simulator';
import type {
  AclAddress,
  AclEntry,
  AclPort,
  AclSpec,
  DeviceSpec,
  InterfaceSpec,
  RouterState,
} from '../core/types';
import type { EthernetFrame, Ipv4Packet } from '../pdu/types';

interface AddrMatch {
  addr: number;
  wildcard: number;
}

export function parseAclAddress(a: AclAddress): AddrMatch {
  const t = a.trim().split(/\s+/);
  if (t[0] === 'any') return { addr: 0, wildcard: 0xffffffff };
  if (t[0] === 'host') return { addr: ipToInt(t[1]!), wildcard: 0 };
  return { addr: ipToInt(t[0]!), wildcard: t[1] ? ipToInt(t[1]) : 0 };
}

const addrMatches = (a: AclAddress, ip: Ipv4) => {
  const m = parseAclAddress(a);
  return ((ipToInt(ip) ^ m.addr) & ~m.wildcard) >>> 0 === 0;
};

const portMatches = (p: AclPort | undefined, port: number | undefined) => {
  if (!p) return true;
  if (port === undefined) return false;
  switch (p.op) {
    case 'eq':
      return port === p.port;
    case 'neq':
      return port !== p.port;
    case 'gt':
      return port > p.port;
    case 'lt':
      return port < p.port;
    case 'range':
      return port >= p.from && port <= p.to;
  }
};

const ICMP_TYPE: Record<NonNullable<AclEntry['icmpType']>, number> = {
  echo: 8,
  'echo-reply': 0,
  unreachable: 3,
  'time-exceeded': 11,
};

const PROTO_NUM = { tcp: 6, udp: 17, icmp: 1 } as const;

/** Whether one entry matches a packet. */
export function entryMatches(acl: AclSpec, e: AclEntry, p: Ipv4Packet): boolean {
  if (!addrMatches(e.src, p.src)) return false;
  if (acl.type === 'standard') return true;
  const proto = e.protocol ?? 'ip';
  if (proto !== 'ip' && p.protocol !== PROTO_NUM[proto]) return false;
  if (!addrMatches(e.dst ?? 'any', p.dst)) return false;
  const l4 = p.payload;
  if (proto === 'tcp' || proto === 'udp') {
    const ports = l4.kind === 'tcp' || l4.kind === 'udp' ? l4 : undefined;
    if (!portMatches(e.srcPort, ports?.srcPort) || !portMatches(e.dstPort, ports?.dstPort)) return false;
    if (e.established && !(l4.kind === 'tcp' && (l4.flags.ack || l4.flags.rst))) return false;
  }
  if (proto === 'icmp' && e.icmpType && !(l4.kind === 'icmp' && l4.type === ICMP_TYPE[e.icmpType]))
    return false;
  return true;
}

export const seqOf = (acl: AclSpec, i: number) => acl.entries[i]!.seq ?? (i + 1) * 10;

const PORT_NAMES: Record<number, string> = {
  20: 'ftp-data',
  21: 'ftp',
  22: '22',
  23: 'telnet',
  25: 'smtp',
  53: 'domain',
  80: 'www',
  110: 'pop3',
  443: '443',
};
const portText = (p?: AclPort) =>
  !p ? '' : p.op === 'range' ? ` range ${p.from} ${p.to}` : ` ${p.op} ${PORT_NAMES[p.port] ?? p.port}`;

function addrText(a: AclAddress, standard: boolean): string {
  const t = a.trim().split(/\s+/);
  if (t[0] === 'any' || t[0] === 'host') return standard && t[0] === 'host' ? t[1]! : t.join(' ');
  if (!t[1] || t[1] === '0.0.0.0') return standard ? t[0]! : `host ${t[0]}`;
  return standard ? `${t[0]}, wildcard bits ${t[1]}` : `${t[0]} ${t[1]}`;
}

/** An entry as `show access-lists` prints it (without the sequence number or match count). */
export function aclEntryText(acl: AclSpec, e: AclEntry): string {
  if (acl.type === 'standard') return `${e.action} ${addrText(e.src, true)}`;
  const proto = e.protocol ?? 'ip';
  return [
    e.action,
    proto,
    addrText(e.src, false) + portText(e.srcPort),
    addrText(e.dst ?? 'any', false) + portText(e.dstPort),
    e.icmpType ?? '',
    e.established ? 'established' : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/** The ACL's heading in `show access-lists`. */
export const aclHeading = (acl: AclSpec) =>
  `${acl.type === 'standard' ? 'Standard' : 'Extended'} IP access list ${acl.name}`;

export function evaluateAcl(acl: AclSpec, p: Ipv4Packet): { index: number | null; permit: boolean } {
  const i = acl.entries.findIndex((e) => entryMatches(acl, e, p));
  return i < 0 ? { index: null, permit: false } : { index: i, permit: acl.entries[i]!.action === 'permit' };
}

const describePacket = (p: Ipv4Packet) => {
  const l4 = p.payload;
  if (l4.kind === 'tcp' || l4.kind === 'udp')
    return `${l4.kind.toUpperCase()} ${p.src}:${l4.srcPort} → ${p.dst}:${l4.dstPort}`;
  if (l4.kind === 'icmp')
    return `ICMP ${l4.type === 8 ? 'echo request' : l4.type === 0 ? 'echo reply' : `type ${l4.type}`} ${p.src} → ${p.dst}`;
  return `${p.src} → ${p.dst}`;
};

/**
 * Checks a packet against the ACL applied in `direction` on `ifc`, if any, and records one step.
 * Returns true if the packet may continue. On a deny, `reject` is called to send the ICMP error.
 */
export function aclPermits(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  direction: 'in' | 'out',
  p: Ipv4Packet,
  frame: EthernetFrame | undefined,
  reject: () => void,
): boolean {
  const name = ifc.accessGroup?.[direction];
  if (!name) return true;
  const acl = device.acls?.find((a) => a.name === name);
  if (!acl) return true; // IOS: an access-group naming a non-existent ACL permits everything
  const { index, permit } = evaluateAcl(acl, p);
  const s = ctx.state<RouterState>(device.id);
  if (index !== null) {
    const hits = [...(s.aclHits?.[acl.name] ?? acl.entries.map(() => 0))];
    hits[index] = (hits[index] ?? 0) + 1;
    ctx.setState(device.id, { ...s, aclHits: { ...s.aclHits, [acl.name]: hits } });
  }
  const where = `${direction === 'in' ? 'inbound on' : 'outbound on'} ${ifc.id}`;
  const line = index === null ? null : `${seqOf(acl, index)} ${aclEntryText(acl, acl.entries[index]!)}`;
  const earlier = index ?? acl.entries.length;
  ctx.step({
    device: device.id,
    kind: 'acl',
    layer: acl.type === 'standard' ? 3 : 4,
    ingress: direction === 'in' ? ifc.id : undefined,
    frame,
    summary: `${device.label} ${permit ? 'permits' : 'denies'} ${describePacket(p)}: ${line ? `ACL ${acl.name} line ${line}` : `no line of ACL ${acl.name} matches — implicit deny`}`,
    decision: {
      rule: permit ? 'acl-permit' : index === null ? 'acl-implicit-deny' : 'acl-deny',
      detail: `Access list ${acl.name} (${acl.type}) is applied ${where}${direction === 'in' ? ', so it is checked as the packet arrives, before routing' : ', so it is checked after routing, as the packet leaves'}. ${
        acl.type === 'standard'
          ? `A standard ACL looks only at the source address, ${p.src}. `
          : `An extended ACL can match protocol, source, destination and ports: here ${describePacket(p)}. `
      }${
        earlier > 0
          ? `${earlier === 1 ? 'The first line does' : `The first ${earlier} lines do`} not match${index === null ? '' : ';'} `
          : ''
      }${
        index === null
          ? `${earlier > 0 ? '— and ' : ''}nothing else is left: every ACL ends with an invisible "deny any", so the packet is dropped.`
          : `line ${seqOf(acl, index)} (${aclEntryText(acl, acl.entries[index]!)}) matches first, so the packet is ${permit ? 'permitted' : 'denied'} and no later line is checked.`
      }${permit ? '' : ` ${device.label} drops it and tells the sender with ICMP Destination Unreachable, code 13 (administratively prohibited).`}`,
      data: { acl: acl.name, line: index === null ? null : seqOf(acl, index), permit },
    },
  });
  if (!permit) reject();
  return permit;
}
