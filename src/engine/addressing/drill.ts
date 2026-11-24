/**
 * Subnetting drill: an endless supply of generated questions, each with a worked answer using the
 * "block size" (a.k.a. magic number) method taught in Module 03:
 *   1. Find the "interesting" octet — the one where the mask is neither 255 nor 0.
 *   2. Block size = 256 − (mask value in that octet).
 *   3. Network = the largest multiple of the block size ≤ the address's value in that octet.
 *   4. Broadcast = network + block size − 1 in that octet, with 255 in every later octet.
 */
import type { Rng } from '../core/rng';
import { intToIp, prefixToMask, subnetInfo, type Ipv4 } from './ipv4';
import { prefixForHosts } from './plan';

export type DrillKind =
  | 'network'
  | 'broadcast'
  | 'first-host'
  | 'last-host'
  | 'usable-hosts'
  | 'mask'
  | 'prefix-for-hosts'
  | 'same-subnet';
export type DrillLevel = 'foundation' | 'core' | 'stretch';

export interface DrillQuestion {
  id: string;
  kind: DrillKind;
  prompt: string;
  /** Canonical answer, shown after answering. */
  answer: string;
  /** Normalised accepted answers. */
  accept: string[];
  /** Worked solution, one line per step. */
  steps: string[];
  inputHint: string;
}

export const DRILL_KINDS: { id: DrillKind; label: string }[] = [
  { id: 'network', label: 'Network address' },
  { id: 'broadcast', label: 'Broadcast address' },
  { id: 'first-host', label: 'First usable host' },
  { id: 'last-host', label: 'Last usable host' },
  { id: 'usable-hosts', label: 'Usable hosts' },
  { id: 'mask', label: 'Prefix → mask' },
  { id: 'prefix-for-hosts', label: 'Prefix for N hosts' },
  { id: 'same-subnet', label: 'Same subnet?' },
];

const PREFIX_RANGE: Record<DrillLevel, [number, number]> = {
  foundation: [24, 30], // interesting octet is the 4th
  core: [17, 30], // 3rd or 4th
  stretch: [9, 30], // any of 2nd–4th
};

function randomAddress(rng: Rng): Ipv4 {
  // Realistic private-looking first octets keep questions familiar.
  const first = [10, 172, 192][rng.int(0, 2)]!;
  const second = first === 172 ? rng.int(16, 31) : first === 192 ? 168 : rng.int(0, 255);
  return [first, second, rng.int(0, 255), rng.int(1, 254)].join('.');
}

/** Worked "block size" explanation for a given address and prefix. */
export function blockSizeSteps(ip: Ipv4, prefix: number): string[] {
  const mask = prefixToMask(prefix);
  const maskOctets = mask.split('.').map(Number);
  const ipOctets = ip.split('.').map(Number);
  const k = maskOctets.findIndex((m) => m !== 255);
  const info = subnetInfo(ip, prefix);
  if (k === -1) return [`/${prefix} is 255.255.255.255: the "subnet" is the single address ${ip}.`];
  const m = maskOctets[k]!;
  const block = 256 - m;
  const v = ipOctets[k]!;
  const netVal = Math.floor(v / block) * block;
  const ord = ['1st', '2nd', '3rd', '4th'][k];
  const steps = [
    `/${prefix} = ${mask}. The interesting octet is the ${ord} (mask value ${m}).`,
    `Block size = 256 − ${m} = ${block}. Subnets start at multiples of ${block} in the ${ord} octet: 0, ${block}, ${block * 2}, ${block * 3}…`,
    `The address has ${v} in that octet. The largest multiple of ${block} not above ${v} is ${netVal}${netVal + block <= 256 ? `; the next subnet starts at ${netVal + block}` : ''}.`,
    `Network = ${info.network} (the octets after the ${ord} are 0). Broadcast = ${info.broadcast ?? info.lastHost} (${netVal + block - 1} in the ${ord} octet, 255 after it).`,
  ];
  if (info.broadcast)
    steps.push(
      `Usable hosts run from ${info.firstHost} to ${info.lastHost}: 2^${32 - prefix} − 2 = ${info.usableHosts}.`,
    );
  else steps.push(info.note ?? '');
  return steps;
}

let counter = 0;

export function generateDrill(
  rng: Rng,
  level: DrillLevel,
  kinds: DrillKind[] = DRILL_KINDS.map((k) => k.id),
): DrillQuestion {
  const kind = kinds[rng.int(0, kinds.length - 1)]!;
  const [lo, hi] = PREFIX_RANGE[level];
  const prefix = rng.int(lo, hi);
  const ip = randomAddress(rng);
  const info = subnetInfo(ip, prefix);
  const id = `drill-${++counter}`;
  const ipQ = (field: string, value: string): DrillQuestion => ({
    id,
    kind,
    prompt: `What is the ${field} of ${ip}/${prefix}?`,
    answer: value,
    accept: [value],
    steps: blockSizeSteps(ip, prefix),
    inputHint: 'e.g. 192.168.1.0',
  });

  switch (kind) {
    case 'network':
      return ipQ('network address', info.network);
    case 'broadcast':
      return ipQ('broadcast address', info.broadcast!);
    case 'first-host':
      return ipQ('first usable host address', info.firstHost!);
    case 'last-host':
      return ipQ('last usable host address', info.lastHost!);
    case 'usable-hosts':
      return {
        id,
        kind,
        prompt: `How many usable host addresses does a /${prefix} subnet have?`,
        answer: String(info.usableHosts),
        accept: [String(info.usableHosts)],
        steps: [
          `A /${prefix} leaves 32 − ${prefix} = ${32 - prefix} host bits.`,
          `2^${32 - prefix} = ${info.totalAddresses} addresses in total.`,
          `Subtract the network and broadcast addresses: ${info.totalAddresses} − 2 = ${info.usableHosts}.`,
        ],
        inputHint: 'a number',
      };
    case 'mask': {
      const mask = prefixToMask(prefix);
      const k = Math.floor(prefix / 8);
      return {
        id,
        kind,
        prompt: `Write /${prefix} as a dotted-decimal subnet mask.`,
        answer: mask,
        accept: [mask],
        steps: [
          `/${prefix} means ${prefix} ones followed by ${32 - prefix} zeros.`,
          `${k} full octet${k === 1 ? '' : 's'} of ones = ${Array(k).fill('255').join('.') || '(none)'}.`,
          `The remaining ${prefix - k * 8} one-bit${prefix - k * 8 === 1 ? '' : 's'} in the next octet = ${mask.split('.')[k] ?? ''} (128, 192, 224, 240, 248, 252, 254 for 1–7 bits).`,
          `Mask = ${mask}.`,
        ],
        inputHint: 'e.g. 255.255.255.0',
      };
    }
    case 'prefix-for-hosts': {
      const choices = [2, 5, 6, 12, 14, 25, 30, 50, 60, 100, 120, 200, 254, 300, 500, 1000, 2000, 4000];
      const hosts = choices[rng.int(0, level === 'foundation' ? 10 : choices.length - 1)]!;
      const p = prefixForHosts(hosts);
      return {
        id,
        kind,
        prompt: `What is the longest prefix (smallest subnet) that can hold ${hosts} hosts? Answer like /26.`,
        answer: `/${p}`,
        accept: [`/${p}`, String(p)],
        steps: [
          `You need ${hosts} usable addresses, plus the network and broadcast addresses: ${hosts + 2}.`,
          `The smallest power of two ≥ ${hosts + 2} is ${2 ** (32 - p)} = 2^${32 - p}, so ${32 - p} host bits.`,
          `Prefix = 32 − ${32 - p} = /${p} (${2 ** (32 - p) - 2} usable).`,
        ],
        inputHint: 'e.g. /26',
      };
    }
    case 'same-subnet': {
      // Second address is either in the same subnet or just across a boundary.
      const net = subnetInfo(ip, prefix);
      const size = net.totalAddresses;
      const netInt =
        ip.split('.').reduce((a, o) => a * 256 + Number(o), 0) -
        (ip.split('.').reduce((a, o) => a * 256 + Number(o), 0) % size);
      const same = rng.next() < 0.5;
      const offset = same
        ? rng.int(1, Math.max(1, size - 2))
        : size + rng.int(1, Math.max(1, Math.min(size, 200)));
      const other = intToIp(netInt + offset);
      const otherNet = subnetInfo(other, prefix).network;
      const answer = otherNet === net.network ? 'yes' : 'no';
      return {
        id,
        kind,
        prompt: `With mask /${prefix}, are ${ip} and ${other} on the same subnet? Answer yes or no.`,
        answer,
        accept: answer === 'yes' ? ['yes', 'y'] : ['no', 'n'],
        steps: [
          ...blockSizeSteps(ip, prefix).slice(0, 3),
          `${ip} is in ${net.network}/${prefix}; ${other} is in ${otherNet}/${prefix}.`,
          answer === 'yes'
            ? 'Same network address → same subnet: they can talk directly (no router).'
            : 'Different network addresses → different subnets: traffic between them must go through a router.',
        ],
        inputHint: 'yes or no',
      };
    }
  }
}

export function checkDrillAnswer(q: DrillQuestion, input: string): boolean {
  const n = input.trim().toLowerCase().replace(/\s+/g, '');
  return q.accept.some((a) => a.toLowerCase() === n);
}
