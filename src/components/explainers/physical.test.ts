import { describe, expect, it } from 'vitest';
import { negotiate, pickMedia, poeBudget, simulateTraffic } from './physical';

describe('auto-negotiation', () => {
  it('auto + auto → 1000 full', () => {
    const r = negotiate({ mode: 'auto' }, { mode: 'auto' });
    expect(r.a).toMatchObject({ speed: 1000, duplex: 'full' });
    expect(r.mismatch).toBe(false);
  });

  it('forced 100/full + auto → the auto side falls back to half duplex: mismatch', () => {
    const r = negotiate({ mode: 'forced', speed: 100, duplex: 'full' }, { mode: 'auto' });
    expect(r.up).toBe(true);
    expect(r.a).toMatchObject({ speed: 100, duplex: 'full' });
    expect(r.b).toMatchObject({ speed: 100, duplex: 'half' });
    expect(r.mismatch).toBe(true);
  });

  it('forced 100/half + auto → both half: no mismatch', () => {
    expect(negotiate({ mode: 'auto' }, { mode: 'forced', speed: 100, duplex: 'half' }).mismatch).toBe(false);
  });

  it('different forced speeds → link down', () => {
    expect(
      negotiate({ mode: 'forced', speed: 10, duplex: 'full' }, { mode: 'forced', speed: 100, duplex: 'full' })
        .up,
    ).toBe(false);
  });

  it('forced 1000 against auto is flagged as not linking', () => {
    expect(negotiate({ mode: 'forced', speed: 1000, duplex: 'full' }, { mode: 'auto' }).up).toBe(false);
  });
});

describe('traffic over the link', () => {
  const mismatch = negotiate({ mode: 'forced', speed: 100, duplex: 'full' }, { mode: 'auto' });
  const good = negotiate({ mode: 'auto' }, { mode: 'auto' });

  it('a healthy full-duplex link has no errors', () => {
    const t = simulateTraffic(good, 1000, 0.5);
    expect(t.a).toMatchObject({ collisions: 0, crc: 0, runts: 0, lateCollisions: 0 });
    expect(t.deliveredAtoB).toBe(t.a.framesSent);
  });

  it('a duplex mismatch shows late collisions on the half side and runts/CRC on the full side', () => {
    const t = simulateTraffic(mismatch, 1000, 0.5);
    expect(t.b.lateCollisions).toBeGreaterThan(0); // b is the half-duplex side
    expect(t.a.crc).toBeGreaterThan(0);
    expect(t.a.runts).toBe(t.a.crc);
    expect(t.a.lateCollisions).toBe(0);
    expect(t.deliveredAtoB).toBe(t.a.framesSent); // the full side's frames still arrive
    expect(t.deliveredBtoA).toBeLessThan(t.b.framesSent);
  });

  it('errors grow with load', () => {
    expect(simulateTraffic(mismatch, 1000, 0.8).a.crc).toBeGreaterThan(
      simulateTraffic(mismatch, 1000, 0.1).a.crc,
    );
  });
});

describe('media and PoE', () => {
  it('100 m at 10 Gb/s needs Cat6a or fibre, not Cat6', () => {
    const names = pickMedia({ metres: 100, speedGbps: 10, harshEnvironment: false }).map(
      (m) => `${m.standard} ${m.medium}`,
    );
    expect(names.some((n) => n.includes('Cat6a'))).toBe(true);
    expect(names.some((n) => n.includes('Cat6 ') || n.endsWith('Cat6'))).toBe(false);
  });

  it('between buildings, only fibre is offered', () => {
    expect(pickMedia({ metres: 300, speedGbps: 1, harshEnvironment: true }).every((m) => m.emiImmune)).toBe(
      true,
    );
  });

  it('long runs need single-mode', () => {
    expect(
      pickMedia({ metres: 5000, speedGbps: 10, harshEnvironment: false }).every(
        (m) => m.kind === 'singlemode',
      ),
    ).toBe(true);
  });

  it('PoE budget at the switch uses PSE power', () => {
    // 10 × PoE+ APs (30 W) + 20 × PoE phones (15.4 W)
    expect(
      poeBudget([
        { type: 1, count: 10 },
        { type: 0, count: 20 },
      ]),
    ).toBeCloseTo(608);
  });
});
