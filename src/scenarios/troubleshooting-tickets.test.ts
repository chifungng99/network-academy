import { describe, expect, it } from 'vitest';
import { runScenario, type HostState, type ScenarioDef } from '@/engine';
import { diagnose, troubleshootingTickets as sc } from './troubleshooting-tickets';

const run = (v?: string) => runScenario(sc, v ?? null);
const consoleOf = (r: ReturnType<typeof run>) => (r.trace.steps.at(-1)!.state['PC-A'] as HostState).console;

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

describe('troubleshooting tickets', () => {
  it('the baseline loads the page: DNS, TCP, HTTP', () => {
    const r = run();
    expect(diagnose(r.trace)).toBe('none');
    expect(r.trace.steps.some((s) => s.decision?.rule === 'http-received')).toBe(true);
  });

  it('each ticket’s cause is read from the trace, and every ticket has a different one', () => {
    const causes = Object.fromEntries((sc.variants ?? []).map((v) => [v.id, diagnose(run(v.id).trace)]));
    expect(causes).toEqual({
      'ticket-1': 'gateway',
      'ticket-2': 'dns',
      'ticket-3': 'acl',
      'ticket-4': 'mask',
      'ticket-5': 'return',
      'ticket-6': 'service',
    });
  });

  it('the diagnosis checkpoint’s answer matches the injected fault', () => {
    for (const v of sc.variants ?? []) {
      const r = run(v.id);
      const cp = r.checkpoints.find((c) => c.checkpoint.id === `diagnose-${v.id}`)!;
      expect(cp.correct).toBe(diagnose(r.trace));
      // Asked before the last step of the evidence, never after it.
      expect(cp.stepIndex).toBeGreaterThan(0);
    }
  });

  it('a wrong gateway and a wrong mask look alike to the user but differ in the ARP target', () => {
    const arpTarget = (id: string) =>
      run(id).trace.steps.find((s) => s.kind === 'arp-request-sent' && s.device === 'PC-A')!.summary;
    expect(arpTarget('ticket-1')).toContain('192.168.10.254');
    expect(arpTarget('ticket-4')).toContain('192.168.30.53');
  });

  it('the client reports refused, prohibited and non-existent differently', () => {
    expect(consoleOf(run('ticket-2')).join('\n')).toContain('Non-existent domain');
    expect(consoleOf(run('ticket-3')).join('\n')).toContain('administratively prohibited');
    expect(consoleOf(run('ticket-6')).join('\n')).toContain('connection refused');
  });

  it('every narration and checkpoint resolves', () => integrity(sc));
});
