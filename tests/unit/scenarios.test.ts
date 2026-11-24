import { describe, expect, it } from 'vitest';
import { findStep, narrationApplies, runScenario } from '@/engine';
import { scenarios } from '@/scenarios';

/** Integrity checks for every scenario and every what-if variant. */
describe.each(Object.values(scenarios).map((s) => [s.id, s] as const))('scenario %s', (_id, sc) => {
  const runs = [null, ...(sc.variants ?? []).map((v) => v.id)];

  it.each(runs.map((v) => [v ?? 'default']))(
    '%s runs, and its checkpoints resolve to valid options',
    (runId) => {
      const r = runScenario(sc, runId === 'default' ? null : runId);
      expect(r.trace.steps.length).toBeGreaterThan(0);
      for (const c of r.checkpoints)
        expect(
          c.checkpoint.options.map((o) => o.id),
          `${runId}: ${c.checkpoint.id}`,
        ).toContain(c.correct);
    },
  );

  it('every general narration entry matches a step in the default run', () => {
    const r = runScenario(sc);
    const unmatched = sc.narration.filter(
      (n) => !n.variants && narrationApplies(n, 'default') && !findStep(r.trace, n.match),
    );
    expect(unmatched.map((n) => n.title)).toEqual([]);
  });

  it('every variant-specific narration entry matches a step in its variant', () => {
    for (const n of sc.narration.filter((x) => x.variants)) {
      for (const v of n.variants!)
        expect(
          findStep(runScenario(sc, v === 'default' ? null : v).trace, n.match),
          `${v}: ${n.title}`,
        ).toBeDefined();
    }
  });

  it('every checkpoint is asked in at least one run', () => {
    const asked = new Set(runs.flatMap((v) => runScenario(sc, v).checkpoints.map((c) => c.checkpoint.id)));
    expect(sc.checkpoints.filter((c) => !asked.has(c.id)).map((c) => c.id)).toEqual([]);
  });

  it('is deterministic', () => {
    expect(JSON.stringify(runScenario(sc).trace.steps.map((s) => s.summary))).toBe(
      JSON.stringify(runScenario(sc).trace.steps.map((s) => s.summary)),
    );
  });
});
