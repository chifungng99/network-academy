import { describe, expect, it } from 'vitest';
import { runScenario, type HostState, type RouterState, type ScenarioDef } from './test-helpers';
import { configDrift as sc, STANDARD } from './config-drift';

type Run = ReturnType<typeof runScenario>;
const st = (r: Run) => r.trace.steps.at(-1)!.state;
const ctrl = (r: Run) => (st(r)['CTRL'] as HostState).console;
const siem = (r: Run) => (st(r)['SIEM1'] as HostState).nmsLog ?? [];
const rules = (r: Run) =>
  r.trace.steps
    .filter((s) => s.kind === 'automation' && s.decision?.rule !== 'ansible-recap')
    .map((s) => `${s.decision?.rule}`);

function integrity(s: ScenarioDef) {
  for (const v of [undefined, ...(s.variants ?? []).map((x) => x.id)]) {
    const r = runScenario(s, v ?? null);
    const id = v ?? 'default';
    for (const n of s.narration) {
      if ((n.variants && !n.variants.includes(id)) || n.exceptVariants?.includes(id)) continue;
      expect([...r.narration.values()], `${s.id} ${id}: ${n.title}`).toContain(n);
    }
    for (const c of s.checkpoints) {
      if ((c.variants && !c.variants.includes(id)) || c.exceptVariants?.includes(id)) continue;
      const hit = r.checkpoints.find((x) => x.checkpoint.id === c.id);
      expect(hit, `${s.id} ${id}: ${c.id}`).toBeDefined();
      expect(c.options.map((o) => o.id)).toContain(hit!.correct);
    }
  }
}

describe('configuration drift', () => {
  it('check finds R1’s drift, apply fixes it, the hand edit on R2 is reverted, and R1 is left alone', () => {
    const r = runScenario(sc);
    expect(rules(r)).toEqual([
      'ansible-would-change',
      'ansible-ok',
      'ansible-changed',
      'ansible-ok',
      'manual-change',
      'ansible-ok',
      'ansible-changed',
    ]);
    expect((st(r)['R1'] as RouterState).runningConfig).toEqual(STANDARD);
    expect((st(r)['R2'] as RouterState).runningConfig).toEqual(STANDARD);
    expect(ctrl(r)).toContain('R1      : ok=1    changed=1    unreachable=0    failed=0');
  });

  it('the logging fix has a real effect: only the failure after the fix reaches the SIEM', () => {
    const lines = siem(runScenario(sc));
    expect(lines.some((l) => l.includes('GigabitEthernet0/2'))).toBe(true);
    expect(lines.some((l) => l.includes('GigabitEthernet0/0'))).toBe(false);
  });

  it('check mode never changes anything', () => {
    const r = runScenario(sc, 'check-only');
    expect(rules(r).filter((x) => x === 'ansible-changed')).toEqual([]);
    expect((st(r)['R1'] as RouterState).runningConfig).toBeUndefined();
    expect(siem(r)).toEqual([]);
  });

  it('without automation the drift persists and nothing reaches the SIEM from R1', () => {
    const r = runScenario(sc, 'no-automation');
    expect(siem(r)).toEqual([]);
    expect((st(r)['R2'] as RouterState).runningConfig?.['transport input']).toBe('telnet ssh');
  });

  it('every narration and checkpoint resolves', () => integrity(sc));
});
