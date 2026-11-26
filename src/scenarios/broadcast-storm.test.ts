import { describe, expect, it } from 'vitest';
import { findStep, runScenario, type HostState } from './test-helpers';
import { broadcastStorm } from './broadcast-storm';

const run = (v?: string) => runScenario(broadcastStorm, v ?? null);

describe('broadcast storm', () => {
  const r = run();

  it('never ends: the run stops at the step limit with frames still in flight', () => {
    const last = r.trace.steps.at(-1)!;
    expect(last.kind).toBe('sim-limit');
    expect(last.decision!.data!.inFlight as number).toBeGreaterThan(0);
  });

  it('MAC addresses flap between ports and PC-B answers the same request repeatedly', () => {
    const moves = r.trace.steps.filter((s) => s.decision?.rule === 'learn-move');
    expect(moves.length).toBeGreaterThan(5);
    expect(r.trace.steps.filter((s) => s.kind === 'arp-learn' && s.device === 'PC-B').length).toBeGreaterThan(
      2,
    );
  });

  it('with spanning tree on, the broadcast is discarded at the blocked port and the ping works', () => {
    const s = run('stp');
    expect(s.trace.steps.at(-1)!.kind).not.toBe('sim-limit');
    expect(findStep(s.trace, { kind: 'filter', rule: 'stp-discard' })).toBeDefined();
    expect((s.trace.steps.at(-1)!.state['PC-A'] as HostState).console).toEqual([
      'Reply from 192.168.50.11: bytes=32 time<1ms TTL=128',
    ]);
  });

  it('every narration entry and checkpoint resolves in the runs it applies to', () => {
    for (const v of [undefined, 'stp']) {
      const x = run(v);
      const id = v ?? 'default';
      for (const n of broadcastStorm.narration) {
        if ((n.variants && !n.variants.includes(id)) || n.exceptVariants?.includes(id)) continue;
        expect([...x.narration.values()], `${id}: ${n.title}`).toContain(n);
      }
      for (const c of x.checkpoints) expect(c.checkpoint.options.map((o) => o.id)).toContain(c.correct);
    }
    expect(Object.fromEntries(r.checkpoints.map((c) => [c.checkpoint.id, c.correct]))).toEqual({
      flap: 'move',
      'no-ttl': 'flood',
    });
  });
});
