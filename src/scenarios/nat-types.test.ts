import { describe, expect, it } from 'vitest';
import { packetRows, runScenario, type HostState, type RouterState, type ScenarioDef } from './test-helpers';
import { natTypes } from './nat-types';

const nat = (r: ReturnType<typeof runScenario>) => (r.trace.steps.at(-1)!.state['R1'] as RouterState).nat;
const got = (r: ReturnType<typeof runScenario>, id: string) =>
  r.trace.steps.some((s) => s.device === id && s.kind === 'complete' && s.decision?.rule === 'http-received');

function integrity(sc: ScenarioDef) {
  for (const v of [undefined, ...(sc.variants ?? []).map((x) => x.id)]) {
    const r = runScenario(sc, v ?? null);
    const id = v ?? 'default';
    for (const n of sc.narration) {
      if ((n.variants && !n.variants.includes(id)) || n.exceptVariants?.includes(id)) continue;
      expect([...r.narration.values()], `${sc.id} ${id}: ${n.title}`).toContain(n);
    }
    for (const c of sc.checkpoints) {
      if ((c.variants && !c.variants.includes(id)) || c.exceptVariants?.includes(id)) continue;
      const hit = r.checkpoints.find((x) => x.checkpoint.id === c.id);
      expect(hit, `${sc.id} ${id}: ${c.id}`).toBeDefined();
      expect(c.options.map((o) => o.id)).toContain(hit!.correct);
    }
  }
}

describe('static NAT, dynamic NAT and PAT', () => {
  it('dynamic NAT lends one address per host until the pool runs out', () => {
    const r = runScenario(natTypes);
    expect(nat(r).map((e) => [e.proto, e.insideGlobal, e.insideLocal, e.type])).toEqual([
      ['ip', '203.0.113.20', '192.168.10.50', 'static'],
      ['ip', '203.0.113.17', '192.168.10.10', 'dynamic'],
      ['ip', '203.0.113.18', '192.168.10.20', 'dynamic'],
    ]);
    expect([got(r, 'PC-A'), got(r, 'PC-B'), got(r, 'PC-C')]).toEqual([true, true, false]);
    expect(r.trace.steps.some((s) => s.decision?.rule === 'nat-pool-exhausted')).toBe(true);
  });

  it('dynamic NAT changes only the address, not the port', () => {
    const r = runScenario(natTypes);
    const out = packetRows(r.trace).find(
      (p) => p.where.startsWith('R1 Gi0/1') && p.source === '203.0.113.17',
    )!;
    const tcp = (out.transmission.frame.payload as { payload: { srcPort: number } }).payload;
    expect(tcp.srcPort).toBe(50010);
  });

  it('static NAT publishes the server to the internet, inbound and outbound', () => {
    expect(got(runScenario(natTypes), 'EXT1')).toBe(true);
    const r = runScenario(natTypes, 'server-outbound');
    expect(got(r, 'SRV1')).toBe(true);
    expect(
      packetRows(r.trace).some((p) => p.where.startsWith('R1 Gi0/1') && p.source === '203.0.113.20'),
    ).toBe(true);
  });

  it('overload shares the first pool address; interface PAT uses the outside address', () => {
    for (const [v, g] of [
      ['overload', '203.0.113.17'],
      ['interface-pat', '203.0.113.2'],
    ] as const) {
      const r = runScenario(natTypes, v);
      expect([got(r, 'PC-A'), got(r, 'PC-B'), got(r, 'PC-C')]).toEqual([true, true, true]);
      const dyn = nat(r).filter((e) => e.type === 'dynamic');
      expect(dyn).toHaveLength(3);
      expect(dyn.every((e) => e.proto === 'tcp' && e.insideGlobal.startsWith(`${g}:`))).toBe(true);
    }
  });

  it('PC-C is left waiting when the pool is exhausted', () => {
    const r = runScenario(natTypes);
    expect((r.trace.steps.at(-1)!.state['PC-C'] as HostState).tcp?.[0]?.state).toBe('SYN-SENT');
  });

  it('every narration and checkpoint resolves', () => integrity(natTypes));
});
