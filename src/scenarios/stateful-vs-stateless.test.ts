import { describe, expect, it } from 'vitest';
import { runScenario, type HostState, type RouterState, type ScenarioDef } from './test-helpers';
import { statefulVsStateless as sc } from './stateful-vs-stateless';

type Run = ReturnType<typeof runScenario>;
const con = (r: Run, id: string) => (r.trace.steps.at(-1)!.state[id] as HostState).console;
const ok = (r: Run, id: string, re: RegExp) => con(r, id).some((l) => re.test(l));

/** [PC-A browses out, PC-A pings out, EXT1 reaches DMZ web, EXT1 pings DMZ, DMZ pings inside] */
const outcome = (r: Run) => [
  ok(r, 'PC-A', /^HTTP\/1\.1 200 OK/),
  ok(r, 'PC-A', /^Reply from 198\.51\.100\.80: bytes/),
  ok(r, 'EXT1', /^HTTP\/1\.1 200 OK/),
  ok(r, 'EXT1', /^Reply from 203\.0\.113\.10: bytes/),
  ok(r, 'DMZ-WEB', /^Reply from 192\.168\.10\.10: bytes/),
];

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

describe('stateful vs stateless filtering', () => {
  it.each([
    ['default', [true, true, true, false, false]],
    ['acl-only', [false, false, true, false, true]],
    ['acl-established', [true, false, true, false, true]],
    ['no-filtering', [true, true, true, true, true]],
  ] as const)('%s: who gets through', (v, expected) => {
    expect(outcome(runScenario(sc, v === 'default' ? null : v))).toEqual(expected);
  });

  it('inspect records sessions, and replies are matched to them', () => {
    const r = runScenario(sc);
    const sessions = (r.trace.steps.at(-1)!.state['FW1'] as RouterState).fwSessions!;
    expect(sessions.map((s) => `${s.proto} ${s.zones}`)).toEqual([
      'tcp INSIDE → OUTSIDE',
      'icmp INSIDE → OUTSIDE',
      'tcp OUTSIDE → DMZ',
    ]);
    expect(r.trace.steps.filter((s) => s.decision?.rule === 'fw-session-return').length).toBeGreaterThan(3);
  });

  it('firewall drops are silent; ACL denies answer with ICMP', () => {
    expect(con(runScenario(sc), 'EXT1')).toContain('Request timed out.');
    expect(con(runScenario(sc, 'acl-only'), 'EXT1')).toContain(
      'Reply from 198.51.100.1: Communication administratively prohibited.',
    );
  });

  it('every narration and checkpoint resolves', () => integrity(sc));
});
