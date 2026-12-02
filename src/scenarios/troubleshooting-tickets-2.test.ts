import { describe, expect, it } from 'vitest';
import { runScenario, type HostState, type ScenarioDef, type SwitchState } from '@/engine';
import { diagnose, troubleshootingTickets2 as sc } from './troubleshooting-tickets-2';

const run = (v?: string) => runScenario(sc, v ?? null);
const last = (r: ReturnType<typeof run>) => r.trace.steps.at(-1)!.state;
const consoleOf = (r: ReturnType<typeof run>) => (last(r)['PC-A'] as HostState).console.join('\n');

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

describe('troubleshooting tickets 2', () => {
  it('the baseline gets a lease through the trunk and the relay, then loads the app over the WAN', () => {
    const r = run();
    expect(diagnose(r.trace)).toBe('none');
    const pc = last(r)['PC-A'] as HostState;
    expect(pc.dhcp?.state).toBe('BOUND');
    expect(pc.dhcp?.lease?.ip).toBe('192.168.10.100');
    expect(consoleOf(r)).toContain('200 OK');
  });

  it('the baseline upload loses nothing and retransmits nothing', () => {
    const r = run('baseline-upload');
    expect(diagnose(r.trace)).toBe('none');
    const flow = (last(r)['PC-A'] as HostState).flows?.[0];
    expect(flow?.retransmissions).toBe(0);
    expect(flow?.sndUna).toBe(flow?.total);
  });

  it('each ticket’s cause is read from the trace, and every ticket has a different one', () => {
    const tickets = (sc.variants ?? []).filter((v) => v.id.startsWith('ticket-'));
    const causes = Object.fromEntries(tickets.map((v) => [v.id, diagnose(run(v.id).trace)]));
    expect(causes).toEqual({
      'ticket-7': 'vlan',
      'ticket-8': 'relay',
      'ticket-9': 'route',
      'ticket-10': 'duplex',
    });
  });

  it('the diagnosis checkpoint’s answer matches the injected fault', () => {
    for (const v of (sc.variants ?? []).filter((x) => x.id.startsWith('ticket-'))) {
      const r = run(v.id);
      const cp = r.checkpoints.find((c) => c.checkpoint.id === `diagnose-${v.id}`)!;
      expect(cp.correct).toBe(diagnose(r.trace));
      expect(cp.stepIndex).toBeGreaterThan(0);
    }
  });

  it('native VLAN mismatch: the Discover lands in VLAN 99 on SW2 and never reaches R1; APIPA follows', () => {
    const r = run('ticket-7');
    const learn = r.trace.steps.find((s) => s.kind === 'mac-learn' && s.device === 'SW2')!;
    expect(learn.summary).toContain('VLAN 99');
    expect(r.trace.steps.some((s) => s.device === 'R1')).toBe(false);
    expect((last(r)['PC-A'] as HostState).dhcp?.state).toBe('APIPA');
  });

  it('missing relay and missing route fail in different places', () => {
    expect(run('ticket-8').trace.steps.some((s) => s.decision?.rule === 'broadcast-not-forwarded')).toBe(
      true,
    );
    const r9 = run('ticket-9');
    expect((last(r9)['PC-A'] as HostState).dhcp?.state).toBe('BOUND');
    expect(consoleOf(r9)).toContain('Destination net unreachable (from 192.168.10.1)');
  });

  it('duplex mismatch: late collisions at the half-duplex end, CRC errors at the full-duplex end, and a timeout', () => {
    const r = run('ticket-10');
    const end = last(r);
    expect((end['SW1'] as SwitchState).ifErrors?.['Gi1/0/1']).toEqual({ crc: 0, lateCollisions: 2 });
    expect((end['PC-A'] as HostState).ifErrors?.['eth0']).toEqual({ crc: 2, lateCollisions: 0 });
    expect(r.trace.steps.some((s) => s.decision?.rule === 'tcp-fast-retransmit')).toBe(true);
    expect(r.trace.steps.some((s) => s.decision?.rule === 'tcp-rto')).toBe(true);
    const flow = (end['PC-A'] as HostState).flows?.[0];
    expect(flow?.sndUna).toBe(flow?.total);
    // The web page still loads: small requests don't collide.
    expect(consoleOf(r)).toContain('200 OK');
  });

  it('loss on a link whose ends agree about duplex leaves the error counters alone', () => {
    const r = runScenario(
      {
        ...sc,
        variants: [
          {
            id: 'x',
            label: 'x',
            description: 'x',
            actions: sc.variants![0]!.actions,
            patchTopology: (t) => ({
              ...t,
              links: t.links.map((l) => (l.id === 'L1' ? { ...l, dropTcpData: [6] } : l)),
            }),
          },
        ],
      },
      'x',
    );
    expect(r.trace.steps.some((s) => s.kind === 'link-loss')).toBe(true);
    expect((last(r)['SW1'] as SwitchState).ifErrors).toBeUndefined();
  });

  it('every narration and checkpoint resolves', () => integrity(sc));
});
