/**
 * IPv6 address utilities (RFC 4291 architecture, RFC 5952 text representation, RFC 4862 and
 * RFC 4291 appendix A modified EUI-64). Pure functions on the canonical compressed text form.
 */
import { macToBytes, type MacAddr } from './mac';

export type Ipv6 = string;

export class Ipv6ParseError extends Error {}

/** Parses an IPv6 address (with optional "::" compression) into 16 bytes. */
export function parseIpv6(text: string): number[] {
  const s = text.trim().toLowerCase();
  if (!/^[0-9a-f:]+$/.test(s) || s.split('::').length > 2)
    throw new Ipv6ParseError(`Not an IPv6 address: ${text}`);
  const [head, tail] = s.includes('::') ? s.split('::') : [s, undefined];
  const parts = (x: string | undefined) => (x ? x.split(':') : []);
  const h = parts(head);
  const t = parts(tail);
  const missing = 8 - h.length - t.length;
  if (tail === undefined ? h.length !== 8 : missing < 1)
    throw new Ipv6ParseError(`Wrong number of groups: ${text}`);
  const groups = [...h, ...Array(tail === undefined ? 0 : missing).fill('0'), ...t];
  const bytes: number[] = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) throw new Ipv6ParseError(`Bad group "${g}" in ${text}`);
    const n = parseInt(g, 16);
    bytes.push(n >> 8, n & 0xff);
  }
  return bytes;
}

export function isValidIpv6(text: string): boolean {
  try {
    parseIpv6(text);
    return true;
  } catch {
    return false;
  }
}

const groupsOf = (b: number[]) => Array.from({ length: 8 }, (_, i) => (b[2 * i]! << 8) | b[2 * i + 1]!);

/** RFC 5952 canonical form: lower case, no leading zeros, the longest run (≥ 2) of zero groups as "::". */
export function formatIpv6(bytes: number[]): Ipv6 {
  const g = groupsOf(bytes);
  let best = -1;
  let bestLen = 1;
  for (let i = 0; i < 8;) {
    if (g[i] !== 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < 8 && g[j] === 0) j++;
    if (j - i > bestLen) {
      best = i;
      bestLen = j - i;
    }
    i = j;
  }
  const hex = g.map((x) => x.toString(16));
  if (best < 0) return hex.join(':');
  return `${hex.slice(0, best).join(':')}::${hex.slice(best + bestLen).join(':')}`;
}

/** Normalises any valid text form to the canonical compressed form. */
export const normaliseIpv6 = (text: string): Ipv6 => formatIpv6(parseIpv6(text));

/** The full form: eight groups of four hex digits. */
export function expandIpv6(text: string): string {
  return groupsOf(parseIpv6(text))
    .map((x) => x.toString(16).padStart(4, '0'))
    .join(':');
}

export function parseIpv6Cidr(text: string): { address: Ipv6; prefix: number } {
  const [a, p] = text.split('/');
  const prefix = p === undefined ? 128 : Number(p);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 128)
    throw new Ipv6ParseError(`Bad prefix length in ${text}`);
  return { address: normaliseIpv6(a!), prefix };
}

/** The network (prefix) part of an address, as an address with the host bits zeroed. */
export function ipv6Network(address: Ipv6, prefix: number): Ipv6 {
  const b = parseIpv6(address);
  return formatIpv6(
    b.map((x, i) =>
      i * 8 >= prefix ? 0 : i * 8 + 8 <= prefix ? x : x & (0xff << (8 - (prefix - i * 8))) & 0xff,
    ),
  );
}

export function ipv6InPrefix(address: Ipv6, network: Ipv6, prefix: number): boolean {
  return ipv6Network(address, prefix) === ipv6Network(network, prefix);
}

/** Modified EUI-64 interface identifier from a 48-bit MAC: insert ff:fe in the middle and flip the U/L bit. */
export function eui64Iid(mac: MacAddr): number[] {
  const m = macToBytes(mac);
  return [m[0]! ^ 0x02, m[1]!, m[2]!, 0xff, 0xfe, m[3]!, m[4]!, m[5]!];
}

/** A deterministic, random-looking interface ID (stands in for RFC 7217 / RFC 8981 identifiers). */
export function randomIid(seed: string): number[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return Array.from({ length: 8 }, (_, i) => {
    h = (Math.imul(h, 1103515245) + 12345 + i) >>> 0;
    // Clear the U/L bit position's meaning: random IIDs are not derived from a MAC.
    return i === 0 ? (h >>> 16) & 0xfd : (h >>> 16) & 0xff;
  });
}

/** Combines a /64 prefix and an interface ID. */
export function withIid(prefix64: Ipv6, iid: number[]): Ipv6 {
  const p = parseIpv6(prefix64);
  return formatIpv6([...p.slice(0, 8), ...iid]);
}

export const linkLocalFrom = (iid: number[]): Ipv6 => withIid('fe80::', iid);

/** Solicited-node multicast group (RFC 4291 §2.7.1): ff02::1:ff + the low 24 bits of the address. */
export function solicitedNode(address: Ipv6): Ipv6 {
  const b = parseIpv6(address);
  return formatIpv6([0xff, 0x02, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x01, 0xff, b[13]!, b[14]!, b[15]!]);
}

/** Ethernet MAC for an IPv6 multicast group (RFC 2464 §7): 33:33 + the low 32 bits. */
export function multicastMac(group: Ipv6): MacAddr {
  const b = parseIpv6(group);
  return ['33', '33', ...b.slice(12).map((x) => x.toString(16).padStart(2, '0'))].join(':');
}

export const ALL_NODES = 'ff02::1';
export const ALL_ROUTERS = 'ff02::2';
export const UNSPECIFIED = '::';

export type Ipv6Kind =
  | 'unspecified'
  | 'loopback'
  | 'link-local'
  | 'unique-local'
  | 'multicast'
  | 'documentation'
  | 'global-unicast'
  | 'ipv4-mapped'
  | 'other';

/** Classifies an address by its prefix (RFC 4291, RFC 4193, RFC 3849). */
export function classifyIpv6(address: Ipv6): Ipv6Kind {
  const b = parseIpv6(address);
  if (b.every((x) => x === 0)) return 'unspecified';
  if (b.slice(0, 15).every((x) => x === 0) && b[15] === 1) return 'loopback';
  if (b.slice(0, 10).every((x) => x === 0) && b[10] === 0xff && b[11] === 0xff) return 'ipv4-mapped';
  if (b[0] === 0xff) return 'multicast';
  if (b[0] === 0xfe && (b[1]! & 0xc0) === 0x80) return 'link-local';
  if ((b[0]! & 0xfe) === 0xfc) return 'unique-local';
  if (b[0] === 0x20 && b[1] === 0x01 && b[2] === 0x0d && b[3] === 0xb8) return 'documentation';
  if ((b[0]! & 0xe0) === 0x20) return 'global-unicast';
  return 'other';
}

/** Multicast scope from the fourth hex digit (ff02:: = link-local scope 2). */
export function multicastScope(address: Ipv6): number {
  return parseIpv6(address)[1]! & 0x0f;
}
