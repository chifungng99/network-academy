/**
 * Address planning: splitting a network into equal subnets, VLSM allocation, and summarisation.
 * Pure functions over the IPv4 helpers; used by the explainers and the drill.
 */
import { intToIp, ipToInt, parseCidr, prefixToMaskInt, type Ipv4, type Ipv4Cidr } from './ipv4';

export interface Block {
  network: Ipv4;
  prefix: number;
  broadcast: Ipv4;
  /** First and last usable host (null for /31 and /32 handling, see usableRange). */
  firstHost: Ipv4 | null;
  lastHost: Ipv4 | null;
  size: number;
  usable: number;
}

function blockSize(prefix: number): number {
  return 2 ** (32 - prefix);
}

export function usableHosts(prefix: number): number {
  if (prefix === 32) return 1;
  if (prefix === 31) return 2; // RFC 3021 point-to-point
  return blockSize(prefix) - 2;
}

export function makeBlock(networkInt: number, prefix: number): Block {
  const size = blockSize(prefix);
  const net = networkInt >>> 0;
  const last = (net + size - 1) >>> 0;
  const special = prefix >= 31;
  return {
    network: intToIp(net),
    prefix,
    broadcast: intToIp(last),
    firstHost: special ? intToIp(net) : intToIp(net + 1),
    lastHost: special ? intToIp(last) : intToIp(last - 1),
    size,
    usable: usableHosts(prefix),
  };
}

export function normalise(c: Ipv4Cidr): { int: number; prefix: number } {
  return { int: (ipToInt(c.address) & prefixToMaskInt(c.prefix)) >>> 0, prefix: c.prefix };
}

/** Splits `base` into equal subnets of `newPrefix`. Returns at most `limit` (the count is exact). */
export function splitNetwork(
  base: string,
  newPrefix: number,
  limit = 256,
): { count: number; subnets: Block[] } {
  const { int, prefix } = normalise(parseCidr(base));
  if (newPrefix < prefix || newPrefix > 32)
    throw new Error(`New prefix /${newPrefix} must be between /${prefix} and /32`);
  const count = 2 ** (newPrefix - prefix);
  const size = blockSize(newPrefix);
  const subnets: Block[] = [];
  for (let i = 0; i < Math.min(count, limit); i++) subnets.push(makeBlock(int + i * size, newPrefix));
  return { count, subnets };
}

/** Smallest prefix whose subnet has at least `hosts` usable addresses (classic "minus two" rule). */
export function prefixForHosts(hosts: number): number {
  if (!Number.isInteger(hosts) || hosts < 1) throw new Error('Hosts must be a positive whole number');
  for (let p = 30; p >= 0; p--) if (blockSize(p) - 2 >= hosts) return p;
  throw new Error('Too many hosts for IPv4');
}

export interface VlsmRequest {
  name: string;
  hosts: number;
}

export interface VlsmAllocation extends Block {
  name: string;
  hostsRequired: number;
  /** Usable addresses left unused in this subnet. */
  spare: number;
}

export interface VlsmResult {
  base: Block;
  allocations: VlsmAllocation[];
  /** Requests that did not fit. */
  unallocated: (VlsmRequest & { prefix: number })[];
  usedAddresses: number;
  /** Free blocks remaining, largest aligned blocks first in address order. */
  free: Block[];
}

/**
 * VLSM: allocate the largest requirements first. Allocating in decreasing size from the start of
 * the range keeps every subnet aligned on its own boundary without any gaps.
 */
export function planVlsm(base: string, requests: VlsmRequest[]): VlsmResult {
  const { int, prefix } = normalise(parseCidr(base));
  const baseBlock = makeBlock(int, prefix);
  const end = int + baseBlock.size;
  const sorted = requests
    .map((r, i) => ({ ...r, i, prefix: prefixForHosts(r.hosts) }))
    .sort((a, b) => a.prefix - b.prefix || a.i - b.i);
  let cursor = int;
  const allocations: VlsmAllocation[] = [];
  const unallocated: VlsmResult['unallocated'] = [];
  for (const r of sorted) {
    const size = blockSize(r.prefix);
    if (r.prefix < prefix || cursor + size > end) {
      unallocated.push({ name: r.name, hosts: r.hosts, prefix: r.prefix });
      continue;
    }
    const b = makeBlock(cursor, r.prefix);
    allocations.push({ ...b, name: r.name, hostsRequired: r.hosts, spare: b.usable - r.hosts });
    cursor += size;
  }
  return {
    base: baseBlock,
    allocations,
    unallocated,
    usedAddresses: cursor - int,
    free: freeBlocks(cursor, end),
  };
}

/** Decomposes [start, end) into the largest aligned CIDR blocks. */
export function freeBlocks(start: number, end: number): Block[] {
  const out: Block[] = [];
  let cur = start;
  while (cur < end) {
    let p = 32;
    // Grow the block while it stays aligned and inside the range.
    while (p > 0) {
      const size = blockSize(p - 1);
      if (cur % size !== 0 || cur + size > end) break;
      p--;
    }
    out.push(makeBlock(cur, p));
    cur += blockSize(p);
  }
  return out;
}

export interface Summary {
  summary: Block;
  /** True when the summary covers exactly the given networks and nothing else. */
  exact: boolean;
  /** Addresses covered by the summary that are not in any of the given networks. */
  extraAddresses: number;
  commonBits: number;
}

/** Smallest single prefix that covers every given network (route summarisation / supernetting). */
export function summarise(networks: string[]): Summary {
  if (networks.length === 0) throw new Error('Give at least one network');
  const blocks = networks.map((n) => normalise(parseCidr(n)));
  const starts = blocks.map((b) => b.int);
  const ends = blocks.map((b) => b.int + blockSize(b.prefix) - 1);
  const lo = Math.min(...starts);
  const hi = Math.max(...ends);
  let p = Math.min(...blocks.map((b) => b.prefix));
  while (p > 0 && (lo & prefixToMaskInt(p)) >>> 0 !== (hi & prefixToMaskInt(p)) >>> 0) p--;
  const net = (lo & prefixToMaskInt(p)) >>> 0;
  const summary = makeBlock(net, p);
  // Covered addresses = union of the given blocks (they may overlap).
  const sorted = blocks.map((b) => [b.int, b.int + blockSize(b.prefix)] as const).sort((a, b) => a[0] - b[0]);
  let covered = 0;
  let curEnd = -1;
  for (const [s, e] of sorted) {
    if (e <= curEnd) continue;
    covered += e - Math.max(s, curEnd);
    curEnd = Math.max(curEnd, e);
  }
  const extra = summary.size - covered;
  return { summary, exact: extra === 0, extraAddresses: extra, commonBits: p };
}
