import { describe, expect, it } from 'vitest';
import { runScenario, type HostState, type RouterState, type ScenarioDef } from './test-helpers';
import { aclFiltering } from './acl-filtering';

type Run = ReturnType<typeof runScenario>;
const out = (r: Run, id: string) => (r.trace.steps.at(-1)!.state[id] as HostState).console;
const hits = (r: Run) => (r.trace.steps.at(-1)!.state['R1'] as RouterState).aclHits;
const PROHIBITED = 'Reply from 192.168.20.1: Communication administratively prohibited.';

/** [guest→server ping blocked, guest web page loads, guest→staff ping OK, staff→server ping OK] */
function outcome(r: Run) {
  const g = out(r, 'PC-G');
  return [
    g[0] === PROHIBITED,
    g.some((l) => l.startsWith('HTTP/1.1 200 OK')),
    g.some((l) => l.startsWith('Reply from 192.168.10.10: bytes')),
    out(r, 'PC-U').some((l) => l.startsWith('Reply from 192.168.30.10: bytes')),
  ];
}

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

describe('access lists', () => {
  it.each([
    ['default', [true, false, true, true], { 'GUEST-IN': [2, 1] }],
    ['web-allowed', [true, true, true, true], { 'GUEST-IN': [5, 1, 1] }],
    ['wrong-order', [false, true, true, true], { 'GUEST-IN': [7, 0] }],
    ['missing-permit', [true, false, false, true], { 'GUEST-IN': [2] }],
    ['standard-near-source', [true, false, false, true], { '20': [3, 0] }],
    ['standard-near-destination', [true, false, true, true], { '20': [2, 1] }],
    ['wrong-direction', [false, true, true, true], { 'GUEST-IN': [0, 5] }],
  ] as const)('%s: outcome and hit counts', (v, expected, expectedHits) => {
    const r = runScenario(aclFiltering, v === 'default' ? null : v);
    expect(outcome(r)).toEqual(expected);
    expect(hits(r)).toEqual(expectedHits);
  });

  it('a denied packet gets ICMP unreachable code 13 from the interface facing the sender', () => {
    const r = runScenario(aclFiltering);
    const err = r.trace.steps.find((s) => s.kind === 'icmp-error' && s.device === 'R1')!;
    expect(err.summary).toContain('Destination Unreachable');
    expect(out(r, 'PC-G')[0]).toBe(PROHIBITED);
  });

  it('the implicit deny is its own rule and is not counted', () => {
    const r = runScenario(aclFiltering, 'missing-permit');
    expect(r.trace.steps.some((s) => s.decision?.rule === 'acl-implicit-deny')).toBe(true);
    expect(hits(r)).toEqual({ 'GUEST-IN': [2] });
  });

  it('every narration and checkpoint resolves', () => integrity(aclFiltering));
});
