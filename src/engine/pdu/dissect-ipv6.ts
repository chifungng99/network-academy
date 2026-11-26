/**
 * IPv6 (RFC 8200) and ICMPv6 (RFC 4443, Neighbor Discovery RFC 4861) serialisation and
 * dissection. ICMPv6 checksums are real: they cover the IPv6 pseudo-header (RFC 8200 §8.1).
 */
import { classifyIpv6, expandIpv6, parseIpv6, solicitedNode, type Ipv6 } from '../addressing/ipv6';
import { macToBytes } from '../addressing/mac';
import { internetChecksum } from './checksum';
import type { Icmpv6Message, Ipv6Packet, NdOptions } from './types';

/** The minimal writer interface dissect.ts provides. */
export interface FieldWriter {
  bytes: number[];
  begin(id: 'ipv6' | 'icmpv6', osi: 3, name: string, summary: string): void;
  end(): void;
  field(
    f: { id: string; name: string; value: string; meaning: string; illustrative?: boolean },
    data: number[],
  ): void;
  bitField(
    f: { id: string; name: string; value: string; offset: number; bits?: string; meaning: string },
    length: number,
  ): void;
  raw(data: number[]): void;
  u16(n: number): number[];
}

const u16 = (n: number) => [(n >>> 8) & 0xff, n & 0xff];
const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];

function optionBytes(o: NdOptions): number[] {
  const out: number[] = [];
  if (o.sourceMac) out.push(1, 1, ...macToBytes(o.sourceMac));
  if (o.targetMac) out.push(2, 1, ...macToBytes(o.targetMac));
  if (o.mtu !== undefined) out.push(5, 1, 0, 0, ...u32(o.mtu));
  for (const p of o.prefixes ?? [])
    out.push(
      3,
      4,
      p.prefixLength,
      (p.onLink ? 0x80 : 0) | (p.autonomous ? 0x40 : 0),
      ...u32(p.validLifetime),
      ...u32(p.preferredLifetime),
      0,
      0,
      0,
      0,
      ...parseIpv6(p.prefix),
    );
  return out;
}

/** ICMPv6 message bytes, with the checksum filled in for the given addresses. */
export function icmpv6Bytes(m: Icmpv6Message, src: Ipv6, dst: Ipv6): number[] {
  let body: number[];
  switch (m.type) {
    case 128:
    case 129:
      body = [...u16(m.identifier), ...u16(m.sequence), ...m.data];
      break;
    case 133:
      body = [0, 0, 0, 0, ...optionBytes(m.options)];
      break;
    case 134:
      body = [
        m.curHopLimit,
        (m.managed ? 0x80 : 0) | (m.other ? 0x40 : 0),
        ...u16(m.routerLifetime),
        ...u32(m.reachableTime),
        ...u32(m.retransTimer),
        ...optionBytes(m.options),
      ];
      break;
    case 135:
      body = [0, 0, 0, 0, ...parseIpv6(m.target), ...optionBytes(m.options)];
      break;
    case 136:
      body = [
        (m.router ? 0x80 : 0) | (m.solicited ? 0x40 : 0) | (m.override ? 0x20 : 0),
        0,
        0,
        0,
        ...parseIpv6(m.target),
        ...optionBytes(m.options),
      ];
      break;
  }
  const msg = [m.type, m.code, 0, 0, ...body];
  const pseudo = [...parseIpv6(src), ...parseIpv6(dst), ...u32(msg.length), 0, 0, 0, 58];
  const c = internetChecksum([...pseudo, ...msg]);
  msg[2] = c >>> 8;
  msg[3] = c & 0xff;
  return msg;
}

export function ipv6Bytes(ip: Ipv6Packet): number[] {
  const payload = icmpv6Bytes(ip.payload, ip.src, ip.dst);
  return [
    0x60 | (ip.trafficClass >>> 4),
    ((ip.trafficClass & 0x0f) << 4) | ((ip.flowLabel >>> 16) & 0x0f),
    ...u16(ip.flowLabel & 0xffff),
    ...u16(payload.length),
    ip.nextHeader,
    ip.hopLimit,
    ...parseIpv6(ip.src),
    ...parseIpv6(ip.dst),
    ...payload,
  ];
}

const KIND_TEXT: Record<string, string> = {
  unspecified: 'the unspecified address — used before the sender has an address of its own',
  'link-local': 'a link-local address: valid only on this link, never routed',
  multicast: 'a multicast group',
  documentation: 'a global unicast address from the documentation prefix 2001:db8::/32',
  'global-unicast': 'a global unicast address, routable on the internet',
  'unique-local': 'a unique local address (like private IPv4 space)',
};

function describeAddr(a: Ipv6): string {
  const k = classifyIpv6(a);
  if (k === 'multicast') {
    if (a === 'ff02::1') return 'all-nodes multicast (every IPv6 device on the link)';
    if (a === 'ff02::2') return 'all-routers multicast';
    if (a.startsWith('ff02::1:ff'))
      return 'a solicited-node multicast group: only the device(s) whose address ends in the same 24 bits listen';
  }
  return KIND_TEXT[k] ?? k;
}

const ICMPV6_NAMES: Record<number, string> = {
  128: 'Echo (ping) request',
  129: 'Echo (ping) reply',
  133: 'Router Solicitation',
  134: 'Router Advertisement',
  135: 'Neighbor Solicitation',
  136: 'Neighbor Advertisement',
};

export function writeIpv6(w: FieldWriter, ip: Ipv6Packet) {
  const payload = icmpv6Bytes(ip.payload, ip.src, ip.dst);
  w.begin('ipv6', 3, 'Internet Protocol version 6', `${ip.src} → ${ip.dst}`);
  const start = w.bytes.length;
  w.bitField(
    {
      id: 'ipv6.version',
      name: 'Version',
      value: '6',
      offset: start,
      bits: '0110 ....',
      meaning: 'IP version 6.',
    },
    1,
  );
  w.bitField(
    {
      id: 'ipv6.tclass',
      name: 'Traffic class',
      value: String(ip.trafficClass),
      offset: start,
      meaning: 'DSCP and ECN, exactly as in IPv4’s second byte. 0 = best effort.',
    },
    2,
  );
  w.raw([0x60 | (ip.trafficClass >>> 4), ((ip.trafficClass & 0x0f) << 4) | ((ip.flowLabel >>> 16) & 0x0f)]);
  w.field(
    {
      id: 'ipv6.flow',
      name: 'Flow label',
      value: `0x${ip.flowLabel.toString(16).padStart(5, '0')}`,
      meaning:
        'Lets routers keep packets of one flow on the same path (e.g. for load balancing). 0 = not used.',
    },
    u16(ip.flowLabel & 0xffff),
  );
  w.field(
    {
      id: 'ipv6.plen',
      name: 'Payload length',
      value: `${payload.length} bytes`,
      meaning: 'Length of everything after this fixed 40-byte header (unlike IPv4’s total length).',
    },
    u16(payload.length),
  );
  w.field(
    {
      id: 'ipv6.nxt',
      name: 'Next header',
      value: `ICMPv6 (${ip.nextHeader})`,
      meaning:
        'What follows the header — like IPv4’s Protocol field. It can also point to an extension header (fragment, routing…), which then has its own Next Header.',
    },
    [ip.nextHeader],
  );
  w.field(
    {
      id: 'ipv6.hlim',
      name: 'Hop limit',
      value: String(ip.hopLimit),
      meaning:
        ip.hopLimit === 255
          ? 'IPv6’s TTL. Neighbor Discovery always uses 255, and receivers reject ND messages with any other value — proof the message was not forwarded from another link.'
          : 'IPv6’s TTL: every router decrements it, and the packet is discarded at 0.',
    },
    [ip.hopLimit],
  );
  w.field(
    {
      id: 'ipv6.src',
      name: 'Source address',
      value: ip.src,
      meaning: `${describeAddr(ip.src)}. Full form: ${expandIpv6(ip.src)}.`,
    },
    parseIpv6(ip.src),
  );
  w.field(
    {
      id: 'ipv6.dst',
      name: 'Destination address',
      value: ip.dst,
      meaning: `${describeAddr(ip.dst)}. Full form: ${expandIpv6(ip.dst)}.`,
    },
    parseIpv6(ip.dst),
  );
  w.end();
  writeIcmpv6(w, ip, payload);
}

function writeOptions(w: FieldWriter, o: NdOptions, prefix: string) {
  if (o.sourceMac)
    w.field(
      {
        id: `${prefix}.slla`,
        name: 'Option: Source link-layer address',
        value: o.sourceMac,
        meaning:
          'The sender’s MAC, so the receiver can add it to its neighbor cache without asking — the IPv6 equivalent of the ARP sender fields.',
      },
      [1, 1, ...macToBytes(o.sourceMac)],
    );
  if (o.targetMac)
    w.field(
      {
        id: `${prefix}.tlla`,
        name: 'Option: Target link-layer address',
        value: o.targetMac,
        meaning: 'The answer: the MAC address for the target IPv6 address.',
      },
      [2, 1, ...macToBytes(o.targetMac)],
    );
  if (o.mtu !== undefined)
    w.field(
      {
        id: `${prefix}.mtu`,
        name: 'Option: MTU',
        value: String(o.mtu),
        meaning: 'The link MTU hosts should use.',
      },
      [5, 1, 0, 0, ...u32(o.mtu)],
    );
  for (const [i, p] of (o.prefixes ?? []).entries())
    w.field(
      {
        id: `${prefix}.prefix.${i}`,
        name: 'Option: Prefix information',
        value: `${p.prefix}/${p.prefixLength} · L=${p.onLink ? 1 : 0} A=${p.autonomous ? 1 : 0} · valid ${p.validLifetime}s, preferred ${p.preferredLifetime}s`,
        meaning:
          'L (on-link): addresses in this prefix are reachable directly, without the router. A (autonomous): hosts may build their own address from this /64 with SLAAC. The lifetimes say how long the prefix (and any address made from it) stays valid and preferred.',
      },
      optionBytes({ prefixes: [p] }),
    );
}

function writeIcmpv6(w: FieldWriter, ip: Ipv6Packet, bytes: number[]) {
  const m = ip.payload;
  w.begin('icmpv6', 3, 'Internet Control Message Protocol v6', ICMPV6_NAMES[m.type] ?? `Type ${m.type}`);
  w.field(
    {
      id: 'icmpv6.type',
      name: 'Type',
      value: `${ICMPV6_NAMES[m.type] ?? 'Unknown'} (${m.type})`,
      meaning:
        m.type >= 133 && m.type <= 137
          ? 'Neighbor Discovery (RFC 4861): the ICMPv6 messages that replace ARP, router discovery and redirects.'
          : 'ICMPv6 carries errors and diagnostics for IPv6, like ICMP for IPv4 — and much more.',
    },
    [m.type],
  );
  w.field(
    { id: 'icmpv6.code', name: 'Code', value: String(m.code), meaning: 'Sub-type; 0 for these messages.' },
    [m.code],
  );
  w.field(
    {
      id: 'icmpv6.checksum',
      name: 'Checksum',
      value: `0x${((bytes[2]! << 8) | bytes[3]!).toString(16).padStart(4, '0')}`,
      meaning:
        'Mandatory in IPv6 (the IPv6 header has no checksum of its own). It covers a pseudo-header with both addresses, so a misdelivered packet is detected.',
    },
    [bytes[2]!, bytes[3]!],
  );
  switch (m.type) {
    case 128:
    case 129:
      w.field(
        {
          id: 'icmpv6.id',
          name: 'Identifier',
          value: `0x${m.identifier.toString(16).padStart(4, '0')}`,
          meaning: 'Matches replies to the ping process.',
        },
        u16(m.identifier),
      );
      w.field(
        {
          id: 'icmpv6.seq',
          name: 'Sequence number',
          value: String(m.sequence),
          meaning: 'Matches each reply to its request.',
        },
        u16(m.sequence),
      );
      w.field(
        {
          id: 'icmpv6.data',
          name: 'Data',
          value: `${m.data.length} bytes`,
          meaning: 'Echoed back unchanged.',
          illustrative: true,
        },
        m.data,
      );
      break;
    case 133:
      w.field({ id: 'icmpv6.rs.reserved', name: 'Reserved', value: '0', meaning: 'Unused.' }, [0, 0, 0, 0]);
      writeOptions(w, m.options, 'icmpv6.rs');
      break;
    case 134:
      w.field(
        {
          id: 'icmpv6.ra.hlim',
          name: 'Cur hop limit',
          value: String(m.curHopLimit),
          meaning: 'The hop limit hosts should put in packets they send.',
        },
        [m.curHopLimit],
      );
      w.field(
        {
          id: 'icmpv6.ra.flags',
          name: 'Flags',
          value: `M=${m.managed ? 1 : 0} O=${m.other ? 1 : 0}`,
          meaning:
            'M (managed): get addresses from a DHCPv6 server (stateful). O (other): get other settings such as DNS servers from DHCPv6 (stateless DHCPv6). Both 0: SLAAC only — DNS can still come in an RDNSS option (RFC 8106).',
        },
        [(m.managed ? 0x80 : 0) | (m.other ? 0x40 : 0)],
      );
      w.field(
        {
          id: 'icmpv6.ra.lifetime',
          name: 'Router lifetime',
          value: `${m.routerLifetime} s`,
          meaning:
            'How long hosts may use this router as a default gateway. 0 means “I am not a default router”.',
        },
        u16(m.routerLifetime),
      );
      w.field(
        {
          id: 'icmpv6.ra.reachable',
          name: 'Reachable time',
          value: `${m.reachableTime} ms`,
          meaning: '0 = use the host’s default.',
        },
        u32(m.reachableTime),
      );
      w.field(
        {
          id: 'icmpv6.ra.retrans',
          name: 'Retrans timer',
          value: `${m.retransTimer} ms`,
          meaning: 'Time between Neighbor Solicitations; 0 = host default (1 s).',
        },
        u32(m.retransTimer),
      );
      writeOptions(w, m.options, 'icmpv6.ra');
      break;
    case 135:
      w.field({ id: 'icmpv6.ns.reserved', name: 'Reserved', value: '0', meaning: 'Unused.' }, [0, 0, 0, 0]);
      w.field(
        {
          id: 'icmpv6.ns.target',
          name: 'Target address',
          value: m.target,
          meaning: `The address being asked about. The request goes to its solicited-node group, ${solicitedNode(m.target)}, so only the owner (and the rare device sharing the last 24 bits) has to process it — unlike an ARP broadcast.`,
        },
        parseIpv6(m.target),
      );
      writeOptions(w, m.options, 'icmpv6.ns');
      break;
    case 136:
      w.field(
        {
          id: 'icmpv6.na.flags',
          name: 'Flags',
          value: `R=${m.router ? 1 : 0} S=${m.solicited ? 1 : 0} O=${m.override ? 1 : 0}`,
          meaning:
            'R: the sender is a router. S: this answers a solicitation. O: override any existing cache entry.',
        },
        [(m.router ? 0x80 : 0) | (m.solicited ? 0x40 : 0) | (m.override ? 0x20 : 0), 0, 0, 0],
      );
      w.field(
        {
          id: 'icmpv6.na.target',
          name: 'Target address',
          value: m.target,
          meaning: 'The address this advertisement is about.',
        },
        parseIpv6(m.target),
      );
      writeOptions(w, m.options, 'icmpv6.na');
      break;
  }
  w.end();
}

export function icmpv6Name(type: number): string {
  return ICMPV6_NAMES[type] ?? `ICMPv6 type ${type}`;
}
