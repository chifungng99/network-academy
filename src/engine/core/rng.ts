/**
 * Seeded pseudo-random number generator (mulberry32). Values that are random in real life
 * (ICMP identifiers, IP IDs, ephemeral ports, TCP initial sequence numbers) come from here, so a
 * scenario always produces exactly the same trace — which keeps tests and screenshots stable.
 */
export interface Rng {
  next(): number;
  int(min: number, max: number): number;
}

export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, int: (min, max) => min + Math.floor(next() * (max - min + 1)) };
}
