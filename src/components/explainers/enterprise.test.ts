import { describe, expect, it } from 'vitest';
import { fabric } from './fabric';
import { QOS_PRESETS, schedule } from './qos';

const preset = (id: string) => QOS_PRESETS.find((p) => p.id === id)!;
const byId = (r: ReturnType<typeof schedule>) => Object.fromEntries(r.map((x) => [x.id, x]));

describe('spine-leaf fabric', () => {
  const base = { spines: 4, leaves: 6, uplinkGbps: 100, serversPerLeaf: 48, serverGbps: 25, failedSpines: 0 };

  it('oversubscription, paths and hops', () => {
    const r = fabric(base);
    expect(r.downlinkGbps).toBe(1200);
    expect(r.uplinkGbps).toBe(400);
    expect(r.ratio).toBe(3);
    expect(r.paths).toBe(4);
    expect(r.hops).toBe(3);
    expect(r.fabricLinks).toBe(24);
    expect(r.spinePorts).toBe(6);
  });

  it('losing a spine costs capacity, not connectivity', () => {
    const r = fabric({ ...base, failedSpines: 1 });
    expect(r.paths).toBe(3);
    expect(r.hops).toBe(3);
    expect(r.capacityLeft).toBe(0.75);
    expect(r.ratio).toBe(4);
    expect(fabric({ ...base, failedSpines: 4 }).ratio).toBe(Infinity);
  });
});

describe('QoS scheduling', () => {
  it('without congestion nothing is dropped, whatever the scheduler', () => {
    for (const s of ['fifo', 'llq'] as const)
      expect(schedule(preset('normal').load, 100, s).every((r) => r.dropped < 1e-9)).toBe(true);
  });

  it('FIFO under congestion drops the same share from every class, voice included', () => {
    const r = byId(schedule(preset('backup').load, 100, 'fifo'));
    expect(r.voice!.dropped).toBeGreaterThan(1);
    expect(r.voice!.delay).toBe('high');
    expect(r.voice!.dropped / r.voice!.offered).toBeCloseTo(r.scavenger!.dropped / r.scavenger!.offered, 6);
  });

  it('LLQ protects voice and the guarantees; the backups take the loss', () => {
    const r = byId(schedule(preset('backup').load, 100, 'llq'));
    expect(r.voice!.dropped).toBeLessThan(1e-9);
    expect(r.voice!.delay).toBe('low');
    for (const c of ['video', 'business', 'best-effort'] as const) expect(r[c]!.dropped).toBeLessThan(1e-9);
    expect(r.scavenger!.delivered).toBeCloseTo(24, 6);
  });

  it('LLQ polices voice above its cap only when the link is congested', () => {
    const r = byId(schedule(preset('calls').load, 100, 'llq'));
    expect(r.voice!.delivered).toBeCloseTo(10, 6);
    const spare = byId(
      schedule({ voice: 18, video: 10, business: 10, 'best-effort': 10, scavenger: 0 }, 100, 'llq'),
    );
    expect(spare.voice!.delivered).toBe(18);
  });

  it('never delivers more than the link carries', () => {
    for (const p of QOS_PRESETS)
      for (const s of ['fifo', 'llq'] as const)
        expect(schedule(p.load, p.capacity, s).reduce((n, r) => n + r.delivered, 0)).toBeLessThanOrEqual(
          p.capacity + 1e-6,
        );
  });
});
