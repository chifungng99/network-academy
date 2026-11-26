import { describe, expect, it } from 'vitest';
import { findStep, runScenario, type HostState, type SwitchState } from './test-helpers';
import { portSecurity } from './port-security';

const run = (v?: string) => runScenario(portSecurity, v ?? null);
const final = <T>(r: ReturnType<typeof run>, id: string) => r.trace.steps.at(-1)!.state[id] as T;

describe('port security', () => {
  it('shutdown: the second MAC err-disables the port and PC-A loses connectivity too', () => {
    const r = run();
    const sw = final<SwitchState>(r, 'SW1');
    expect(sw.errDisabled).toEqual(['Gi1/0/1']);
    expect(sw.secureMacs['Gi1/0/1']).toEqual(['00:1a:a0:10:00:0a']);
    expect(sw.violations['Gi1/0/1']).toBe(1);
    expect(
      findStep(r.trace, { kind: 'filter', device: 'SW1', rule: 'port-security-shutdown' }),
    ).toBeDefined();
    expect(final<HostState>(r, 'PC-A').console).toEqual([
      'Reply from 192.168.10.100: bytes=32 time<1ms TTL=128',
      'Request timed out.',
    ]);
  });

  it('restrict: drops and counts ROGUE’s frames; PC-A keeps working', () => {
    const r = run('restrict');
    const sw = final<SwitchState>(r, 'SW1');
    expect(sw.errDisabled).toEqual([]);
    expect(sw.violations['Gi1/0/1']).toBeGreaterThan(0);
    expect(final<HostState>(r, 'PC-A').console.at(-1)).toMatch(/^Reply from 192\.168\.10\.100/);
  });

  it('protect: drops silently without counting', () => {
    const r = run('protect');
    const sw = final<SwitchState>(r, 'SW1');
    expect(sw.errDisabled).toEqual([]);
    expect(sw.violations['Gi1/0/1'] ?? 0).toBe(0);
    expect(findStep(r.trace, { kind: 'filter', device: 'SW1', rule: 'port-security-protect' })).toBeDefined();
    expect(final<HostState>(r, 'PC-A').console.at(-1)).toMatch(/^Reply from 192\.168\.10\.100/);
  });

  it('every narration entry and checkpoint matches in the runs it applies to', () => {
    for (const v of [undefined, ...(portSecurity.variants ?? []).map((x) => x.id)]) {
      const r = run(v);
      for (const n of portSecurity.narration) {
        if (n.variants ? !v || !n.variants.includes(v) : v !== undefined) continue;
        if (v && n.exceptVariants?.includes(v)) continue;
        expect(findStep(r.trace, n.match), `${v}: ${n.title}`).toBeDefined();
      }
      for (const c of r.checkpoints) expect(c.checkpoint.options.map((o) => o.id)).toContain(c.correct);
    }
  });
});
