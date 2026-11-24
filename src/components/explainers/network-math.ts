/**
 * Small, pure calculations behind the Module 01 explainers. They are deliberately simple models
 * (stated in each explainer) — good for intuition, not for capacity planning.
 */

export interface CircuitResult {
  /** Bits per second reserved for this call. */
  rateBps: number;
  ms: number;
}

/** Circuit switching (TDM): a fixed share of the link is reserved for the whole call after a setup phase. */
export function circuitTransfer(o: {
  fileBits: number;
  linkBps: number;
  circuits: number;
  setupMs: number;
}): CircuitResult {
  const rateBps = o.linkBps / o.circuits;
  return { rateBps, ms: o.setupMs + (o.fileBits / rateBps) * 1000 };
}

export interface PacketResult {
  /** Average rate this sender gets while others share the link. */
  rateBps: number;
  ms: number;
  /** Extra delay from store-and-forward at each hop. */
  storeForwardMs: number;
}

/**
 * Packet switching: no setup; the link is shared with whoever else is sending at the same moment.
 * Each router must receive a whole packet before forwarding it (store-and-forward).
 */
export function packetTransfer(o: {
  fileBits: number;
  linkBps: number;
  /** Average number of other senders active at the same time. */
  activeOthers: number;
  hops: number;
  packetBytes: number;
}): PacketResult {
  const rateBps = o.linkBps / (1 + Math.max(0, o.activeOthers));
  const storeForwardMs = Math.max(0, o.hops - 1) * ((o.packetBytes * 8) / o.linkBps) * 1000;
  return { rateBps, storeForwardMs, ms: (o.fileBits / rateBps) * 1000 + storeForwardMs };
}

/** P(X > k) for X ~ Binomial(n, p): the chance more than k of n independent users are active at once. */
export function probMoreThan(n: number, p: number, k: number): number {
  let cdf = 0;
  let coeff = 1; // C(n, 0)
  for (let i = 0; i <= Math.min(k, n); i++) {
    if (i > 0) coeff = (coeff * (n - i + 1)) / i;
    cdf += coeff * p ** i * (1 - p) ** (n - i);
  }
  return Math.max(0, 1 - cdf);
}

export interface PageLoad {
  /** Throughput actually achieved, after overhead and the TCP window limit. */
  throughputBps: number;
  limitedBy: 'bandwidth' | 'window';
  /** Two round trips (connect, request) before data flows. */
  waitMs: number;
  transferMs: number;
  totalMs: number;
}

/**
 * Time to fetch one object over a fresh TCP connection: one RTT for the handshake, one for the
 * request to reach the server and the first data to come back, then the transfer at whichever is
 * lower — the link's usable bandwidth or what the receive window allows per round trip.
 */
export function pageLoad(o: {
  sizeBytes: number;
  bandwidthBps: number;
  rttMs: number;
  windowBytes?: number;
  /** Fraction of the link left after Ethernet/IP/TCP headers (~0.95 for full-size frames). */
  efficiency?: number;
}): PageLoad {
  const window = o.windowBytes ?? 65535;
  const eff = o.efficiency ?? 0.95;
  const byBandwidth = o.bandwidthBps * eff;
  const byWindow = o.rttMs > 0 ? (window * 8) / (o.rttMs / 1000) : Infinity;
  const throughputBps = Math.min(byBandwidth, byWindow);
  const waitMs = 2 * o.rttMs;
  const transferMs = ((o.sizeBytes * 8) / throughputBps) * 1000;
  return {
    throughputBps,
    limitedBy: byWindow < byBandwidth ? 'window' : 'bandwidth',
    waitMs,
    transferMs,
    totalMs: waitMs + transferMs,
  };
}

/** Bandwidth-delay product: how many bytes are "in flight" on the path during one round trip. */
export function bdpBytes(bandwidthBps: number, rttMs: number): number {
  return (bandwidthBps * (rttMs / 1000)) / 8;
}

/**
 * Arrival times of packets sent at a steady interval over a path with a base one-way delay plus
 * jitter (a deterministic pseudo-random variation of up to ±jitterMs, never below zero delay).
 */
export function arrivals(o: {
  count: number;
  intervalMs: number;
  delayMs: number;
  jitterMs: number;
  seed?: number;
}): number[] {
  let h = o.seed ?? 12345;
  const rand = () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return ((h >>> 8) & 0xffff) / 0xffff; // 0..1
  };
  return Array.from({ length: o.count }, (_, i) => {
    const sent = i * o.intervalMs;
    const delay = Math.max(0, o.delayMs + (rand() * 2 - 1) * o.jitterMs);
    return sent + delay;
  });
}

/** Mean absolute difference between consecutive inter-arrival gaps and the send interval — a simple jitter measure. */
export function measuredJitter(arr: number[], intervalMs: number): number {
  if (arr.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < arr.length; i++) total += Math.abs(arr[i]! - arr[i - 1]! - intervalMs);
  return total / (arr.length - 1);
}

/** Human-friendly bits-per-second. */
export function formatBps(bps: number): string {
  if (!Number.isFinite(bps)) return '∞';
  if (bps >= 1e9) return `${+(bps / 1e9).toPrecision(3)} Gb/s`;
  if (bps >= 1e6) return `${+(bps / 1e6).toPrecision(3)} Mb/s`;
  if (bps >= 1e3) return `${+(bps / 1e3).toPrecision(3)} kb/s`;
  return `${Math.round(bps)} b/s`;
}

/** Human-friendly duration. */
export function formatMs(ms: number): string {
  if (ms >= 10_000) return `${(ms / 1000).toFixed(1)} s`;
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  if (ms >= 10) return `${Math.round(ms)} ms`;
  return `${ms.toFixed(1)} ms`;
}

/** Human-friendly bytes (decimal units, as networking uses). */
export function formatBytes(b: number): string {
  if (b >= 1e9) return `${+(b / 1e9).toPrecision(3)} GB`;
  if (b >= 1e6) return `${+(b / 1e6).toPrecision(3)} MB`;
  if (b >= 1e3) return `${+(b / 1e3).toPrecision(3)} kB`;
  return `${Math.round(b)} B`;
}
