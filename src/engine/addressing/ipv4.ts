/**
 * IPv4 addressing and subnet maths.
 * Addresses are handled as unsigned 32-bit integers internally (always normalised with `>>> 0`,
 * because JavaScript bitwise operators produce signed 32-bit results).
 */

export type Ipv4 = string;

export interface Ipv4Cidr {
  address: Ipv4;
  prefix: number;
}

const OCTET_RE = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;

export function isValidIpv4(input: string): boolean {
  const parts = input.trim().split('.');
  return parts.length === 4 && parts.every((p) => OCTET_RE.test(p));
}

export function ipToInt(ip: Ipv4): number {
  if (!isValidIpv4(ip)) throw new Error(`Invalid IPv4 address: "${ip}"`);
  return (
    ip
      .trim()
      .split('.')
      .reduce((acc, octet) => (acc << 8) | Number(octet), 0) >>> 0
  );
}

export function intToIp(n: number): Ipv4 {
  const u = n >>> 0;
  return [u >>> 24, (u >>> 16) & 0xff, (u >>> 8) & 0xff, u & 0xff].join('.');
}

export function ipToBytes(ip: Ipv4): number[] {
  const n = ipToInt(ip);
  return [n >>> 24, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}

export function bytesToIp(bytes: ArrayLike<number>): Ipv4 {
  return Array.from(bytes).slice(0, 4).join('.');
}

export function prefixToMaskInt(prefix: number): number {
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32)
    throw new Error(`Invalid prefix length: /${prefix}`);
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}

export function prefixToMask(prefix: number): Ipv4 {
  return intToIp(prefixToMaskInt(prefix));
}

/** Returns the prefix length for a valid (contiguous) subnet mask, or throws. */
export function maskToPrefix(mask: Ipv4): number {
  const n = ipToInt(mask);
  const inverted = ~n >>> 0;
  // A valid mask is a run of 1s followed by a run of 0s, so its inverse + 1 is a power of two.
  if ((inverted & (inverted + 1)) !== 0) throw new Error(`Not a valid subnet mask: ${mask}`);
  let prefix = 0;
  for (let bit = 31; bit >= 0 && (n >>> bit) & 1; bit--) prefix++;
  return prefix;
}

export function isValidMask(mask: string): boolean {
  if (!isValidIpv4(mask)) return false;
  try {
    maskToPrefix(mask);
    return true;
  } catch {
    return false;
  }
}

/** Accepts "192.168.1.10/24" or "192.168.1.10 255.255.255.0". */
export function parseCidr(input: string): Ipv4Cidr {
  const s = input.trim();
  const slash = s.split('/');
  if (slash.length === 2) {
    const prefix = Number(slash[1]);
    prefixToMaskInt(prefix);
    if (!isValidIpv4(slash[0]!)) throw new Error(`Invalid IPv4 address: "${slash[0]}"`);
    return { address: slash[0]!.trim(), prefix };
  }
  const space = s.split(/\s+/);
  if (space.length === 2) return { address: space[0]!, prefix: maskToPrefix(space[1]!) };
  throw new Error(`Expected address/prefix, got "${input}"`);
}

export function formatCidr(c: Ipv4Cidr): string {
  return `${c.address}/${c.prefix}`;
}

export function networkAddress(ip: Ipv4, prefix: number): Ipv4 {
  return intToIp((ipToInt(ip) & prefixToMaskInt(prefix)) >>> 0);
}

export function broadcastAddress(ip: Ipv4, prefix: number): Ipv4 {
  return intToIp((ipToInt(ip) | ~prefixToMaskInt(prefix)) >>> 0);
}

/** True when both addresses fall in the same network for the given prefix length. */
export function sameSubnet(a: Ipv4, b: Ipv4, prefix: number): boolean {
  const mask = prefixToMaskInt(prefix);
  return (ipToInt(a) & mask) >>> 0 === (ipToInt(b) & mask) >>> 0;
}

export function inSubnet(ip: Ipv4, network: Ipv4Cidr): boolean {
  return sameSubnet(ip, network.address, network.prefix);
}

export interface SubnetInfo {
  input: Ipv4;
  prefix: number;
  mask: Ipv4;
  wildcard: Ipv4;
  network: Ipv4;
  broadcast: Ipv4 | null;
  firstHost: Ipv4 | null;
  lastHost: Ipv4 | null;
  totalAddresses: number;
  usableHosts: number;
  /** Special-case explanation for /31 and /32. */
  note?: string;
}

/**
 * Full subnet breakdown. /31 (RFC 3021 point-to-point links) and /32 (host routes, loopbacks)
 * are handled explicitly because the usual "minus two" rule does not apply to them.
 */
export function subnetInfo(ip: Ipv4, prefix: number): SubnetInfo {
  const maskInt = prefixToMaskInt(prefix);
  const net = (ipToInt(ip) & maskInt) >>> 0;
  const bcast = (net | ~maskInt) >>> 0;
  const total = 2 ** (32 - prefix);
  const base = {
    input: ip,
    prefix,
    mask: intToIp(maskInt),
    wildcard: intToIp(~maskInt >>> 0),
    network: intToIp(net),
    totalAddresses: total,
  };
  if (prefix === 32) {
    return {
      ...base,
      broadcast: null,
      firstHost: intToIp(net),
      lastHost: intToIp(net),
      usableHosts: 1,
      note: 'A /32 identifies exactly one address. Used for host routes and loopback interfaces, not for a LAN.',
    };
  }
  if (prefix === 31) {
    return {
      ...base,
      broadcast: null,
      firstHost: intToIp(net),
      lastHost: intToIp(bcast),
      usableHosts: 2,
      note: 'RFC 3021: on a point-to-point link there is no need for network or broadcast addresses, so both addresses are usable.',
    };
  }
  return {
    ...base,
    broadcast: intToIp(bcast),
    firstHost: intToIp(net + 1),
    lastHost: intToIp(bcast - 1),
    usableHosts: total - 2,
  };
}

export type Ipv4Category =
  | 'private'
  | 'public'
  | 'loopback'
  | 'link-local'
  | 'cgnat'
  | 'documentation'
  | 'multicast'
  | 'this-network'
  | 'limited-broadcast'
  | 'reserved';

interface RangeDef {
  cidr: string;
  category: Ipv4Category;
  label: string;
  rfc: string;
}

/** Special-purpose ranges, most specific first. Source: IANA IPv4 Special-Purpose Address Registry. */
export const SPECIAL_RANGES: RangeDef[] = [
  { cidr: '255.255.255.255/32', category: 'limited-broadcast', label: 'Limited broadcast', rfc: 'RFC 919' },
  { cidr: '0.0.0.0/8', category: 'this-network', label: '"This network"', rfc: 'RFC 791' },
  { cidr: '10.0.0.0/8', category: 'private', label: 'Private (RFC 1918)', rfc: 'RFC 1918' },
  { cidr: '100.64.0.0/10', category: 'cgnat', label: 'Carrier-grade NAT shared space', rfc: 'RFC 6598' },
  { cidr: '127.0.0.0/8', category: 'loopback', label: 'Loopback', rfc: 'RFC 1122' },
  { cidr: '169.254.0.0/16', category: 'link-local', label: 'Link-local (APIPA)', rfc: 'RFC 3927' },
  { cidr: '172.16.0.0/12', category: 'private', label: 'Private (RFC 1918)', rfc: 'RFC 1918' },
  { cidr: '192.0.2.0/24', category: 'documentation', label: 'Documentation (TEST-NET-1)', rfc: 'RFC 5737' },
  { cidr: '192.168.0.0/16', category: 'private', label: 'Private (RFC 1918)', rfc: 'RFC 1918' },
  { cidr: '198.18.0.0/15', category: 'reserved', label: 'Benchmarking', rfc: 'RFC 2544' },
  {
    cidr: '198.51.100.0/24',
    category: 'documentation',
    label: 'Documentation (TEST-NET-2)',
    rfc: 'RFC 5737',
  },
  { cidr: '203.0.113.0/24', category: 'documentation', label: 'Documentation (TEST-NET-3)', rfc: 'RFC 5737' },
  { cidr: '224.0.0.0/4', category: 'multicast', label: 'Multicast (former Class D)', rfc: 'RFC 5771' },
  { cidr: '240.0.0.0/4', category: 'reserved', label: 'Reserved (former Class E)', rfc: 'RFC 1112' },
];

export function classifyIpv4(ip: Ipv4): { category: Ipv4Category; label: string; rfc?: string } {
  for (const r of SPECIAL_RANGES) {
    const c = parseCidr(r.cidr);
    if (inSubnet(ip, c)) return { category: r.category, label: r.label, rfc: r.rfc };
  }
  return { category: 'public', label: 'Public (globally routable)' };
}

/** Historical classful category, by leading bits. Classful addressing was replaced by CIDR in 1993. */
export function classfulClass(ip: Ipv4): 'A' | 'B' | 'C' | 'D' | 'E' {
  const first = ipToInt(ip) >>> 24;
  if (first < 128) return 'A';
  if (first < 192) return 'B';
  if (first < 224) return 'C';
  if (first < 240) return 'D';
  return 'E';
}

export function toBinaryOctets(ip: Ipv4): string[] {
  return ipToBytes(ip).map((b) => b.toString(2).padStart(8, '0'));
}
