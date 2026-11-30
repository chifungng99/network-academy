import { describe, expect, it } from 'vitest';
import { runScenario, type HostState, type ScenarioDef } from '@/engine';
import { enterpriseReferenceScenario as sc } from './enterprise-reference';

const run = (v?: string) => runScenario(sc, v ?? null);
const consoleOf = (r: ReturnType<typeof run>, id: string) =>
  (r.trace.steps.at(-1)!.state[id] as HostState).console.join('\n');
const pages = (r: ReturnType<typeof run>, id: string) =>
  r.trace.steps.filter((s) => s.device === id && s.decision?.rule === 'http-received').length;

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

describe('enterprise reference', () => {
  it('the design meets the policy: staff reach servers and internet; guests only the internet', () => {
    const r = run();
    expect(pages(r, 'PC-S')).toBe(2);
    expect(pages(r, 'PC-G')).toBe(1);
    expect(consoleOf(r, 'PC-G')).toContain('administratively prohibited');
    expect(r.checkpoints.map((c) => c.correct)).toEqual(['sub30', 'deny', 'public']);
  });

  it('without the ACL the guest reaches the server — a policy failure, not a connectivity one', () => {
    const r = run('no-acl');
    expect(consoleOf(r, 'PC-G')).toMatch(/Reply from 192\.168\.30\.80/);
  });

  it('a too-broad ACL also blocks the guest’s internet', () => {
    expect(pages(run('acl-too-broad'), 'PC-G')).toBe(0);
    expect(pages(run('acl-too-broad'), 'PC-S')).toBe(2);
  });

  it('a VLAN missing from the trunk leaves guests without a gateway', () => {
    const r = run('trunk-missing-vlan');
    expect(r.trace.steps.some((s) => s.kind === 'arp-failed' && s.device === 'PC-G')).toBe(true);
    expect(pages(r, 'PC-S')).toBe(2);
  });

  it('without NAT for guests, the reply to a private address dies at the ISP', () => {
    const r = run('nat-missing-guests');
    expect(r.trace.steps.some((s) => s.kind === 'no-route' && s.device === 'ISP1')).toBe(true);
    expect(pages(r, 'PC-G')).toBe(0);
    expect(pages(r, 'PC-S')).toBe(2);
  });

  it('every narration and checkpoint resolves', () => integrity(sc));
});
