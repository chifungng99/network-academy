import { describe, expect, it } from 'vitest';
import {
  arrivals,
  bdpBytes,
  circuitTransfer,
  formatBps,
  formatMs,
  measuredJitter,
  packetTransfer,
  pageLoad,
  probMoreThan,
} from './network-math';

describe('packet vs circuit switching', () => {
  it('a circuit gets a fixed share of the link, after setup', () => {
    const c = circuitTransfer({ fileBits: 8e6, linkBps: 10e6, circuits: 10, setupMs: 200 });
    expect(c.rateBps).toBe(1e6);
    expect(c.ms).toBe(8200);
  });

  it('a packet-switched sender alone gets the whole link, plus store-and-forward delay', () => {
    const p = packetTransfer({ fileBits: 8e6, linkBps: 10e6, activeOthers: 0, hops: 3, packetBytes: 1500 });
    expect(p.rateBps).toBe(10e6);
    expect(p.storeForwardMs).toBeCloseTo(2.4); // two extra hops × 1.2 ms
    expect(p.ms).toBeCloseTo(802.4);
  });

  it('sharing slows a packet-switched sender down', () => {
    const p = packetTransfer({ fileBits: 8e6, linkBps: 10e6, activeOthers: 4, hops: 1, packetBytes: 1500 });
    expect(p.rateBps).toBe(2e6);
    expect(p.ms).toBe(4000);
  });

  it('the classic example: 35 users active 10% of the time rarely exceed 10 at once', () => {
    expect(probMoreThan(35, 0.1, 10)).toBeGreaterThan(0.0003);
    expect(probMoreThan(35, 0.1, 10)).toBeLessThan(0.0006);
    expect(probMoreThan(10, 0.5, 10)).toBeCloseTo(0);
    expect(probMoreThan(1, 1, 0)).toBeCloseTo(1);
  });
});

describe('bandwidth, latency and throughput', () => {
  it('small pages are dominated by latency', () => {
    const r = pageLoad({ sizeBytes: 10_000, bandwidthBps: 100e6, rttMs: 100 });
    expect(r.waitMs).toBe(200);
    expect(r.transferMs).toBeLessThan(r.waitMs / 10);
  });

  it('a 64 KB window limits throughput on long paths', () => {
    const r = pageLoad({ sizeBytes: 10e6, bandwidthBps: 1e9, rttMs: 100, windowBytes: 65535 });
    expect(r.limitedBy).toBe('window');
    expect(r.throughputBps).toBeCloseTo(5_242_800, -2); // 65535 × 8 / 0.1 s ≈ 5.2 Mb/s
  });

  it('on short paths the link is the limit', () => {
    const r = pageLoad({ sizeBytes: 10e6, bandwidthBps: 10e6, rttMs: 2 });
    expect(r.limitedBy).toBe('bandwidth');
    expect(r.throughputBps).toBeCloseTo(9.5e6);
  });

  it('bandwidth-delay product', () => {
    expect(bdpBytes(1e9, 100)).toBe(12_500_000);
  });

  it('jitter: arrivals vary around the base delay and the measure reflects it', () => {
    const a = arrivals({ count: 50, intervalMs: 20, delayMs: 40, jitterMs: 0 });
    expect(measuredJitter(a, 20)).toBe(0);
    const b = arrivals({ count: 50, intervalMs: 20, delayMs: 40, jitterMs: 10 });
    expect(measuredJitter(b, 20)).toBeGreaterThan(2);
    for (let i = 0; i < b.length; i++) expect(Math.abs(b[i]! - i * 20 - 40)).toBeLessThanOrEqual(10);
  });

  it('formats units', () => {
    expect(formatBps(5_242_800)).toBe('5.24 Mb/s');
    expect(formatMs(8200)).toBe('8.20 s');
    expect(formatMs(2.4)).toBe('2.4 ms');
  });
});
