import { describe, expect, it } from 'vitest';
import { findStep, runScenario, type HostState, type SwitchState } from '@/engine';
import { arpLocal } from './arp-local';

const sig = (run: ReturnType<typeof runScenario>) => run.trace.steps.map((s) => `${s.device}:${s.kind}`);
const finalState = (run: ReturnType<typeof runScenario>) => run.trace.steps.at(-1)!.state;

describe('ARP on a local network — cold caches', () => {
  const run = runScenario(arpLocal);

  it('produces the textbook sequence of events', () => {
    expect(sig(run)).toEqual([
      'PC-A:app',
      'PC-A:route-decision',
      'PC-A:arp-lookup',
      'PC-A:arp-request-sent',
      'SW1:mac-learn',
      'SW1:flood',
      'PC-B:arp-learn',
      'PC-B:transmit', // ARP reply
      'PC-C:arp-ignore',
      'SW1:mac-learn',
      'SW1:forward',
      'PC-A:arp-learn',
      'PC-A:transmit', // queued echo request released
      'SW1:mac-learn',
      'SW1:forward',
      'PC-B:icmp-reply',
      'PC-B:route-decision',
      'PC-B:arp-lookup',
      'PC-B:transmit',
      'SW1:mac-learn',
      'SW1:forward',
      'PC-A:complete',
    ]);
  });

  it('floods the broadcast to every other port in the VLAN, never back out of the ingress port', () => {
    const flood = findStep(run.trace, { kind: 'flood', device: 'SW1' })!;
    expect(flood.transmissions!.map((t) => t.from.iface).sort()).toEqual(['Gi1/0/2', 'Gi1/0/3']);
    expect(flood.decision!.rule).toBe('broadcast-flood');
  });

  it('forwards known unicast out of exactly one port', () => {
    const fwd = findStep(run.trace, { kind: 'forward', device: 'SW1', pdu: 'arp-reply' })!;
    expect(fwd.transmissions!.map((t) => t.from.iface)).toEqual(['Gi1/0/1']);
  });

  it('ends with the correct MAC table and ARP caches', () => {
    const w = finalState(run);
    const sw = w['SW1'] as SwitchState;
    expect(sw.macTable.map((e) => `${e.mac}@${e.port}`).sort()).toEqual([
      '00:1a:a0:10:00:0a@Gi1/0/1',
      '00:1a:a0:10:00:14@Gi1/0/2',
    ]);
    expect((w['PC-A'] as HostState).arp.map((e) => e.ip)).toEqual(['192.168.10.20']);
    expect((w['PC-B'] as HostState).arp.map((e) => e.ip)).toEqual(['192.168.10.10']);
    expect((w['PC-C'] as HostState).arp).toEqual([]); // non-target with no prior entry learns nothing
    expect((w['PC-A'] as HostState).pending).toEqual([]);
    expect((w['PC-A'] as HostState).console).toEqual(['Reply from 192.168.10.20: bytes=32 time<1ms TTL=128']);
  });

  it('keeps earlier snapshots immutable (stepping backwards shows the past, not the present)', () => {
    const first = run.trace.steps[0]!.state['SW1'] as SwitchState;
    expect(first.macTable).toEqual([]);
    const afterLearn = findStep(run.trace, { kind: 'mac-learn', device: 'SW1' })!.state['SW1'] as SwitchState;
    expect(afterLearn.macTable).toHaveLength(1);
  });

  it('only PC-A and PC-B ever see the ping; PC-C only sees the ARP broadcast', () => {
    const delivered = run.trace.steps
      .flatMap((s) => s.transmissions ?? [])
      .filter((t) => t.to.device === 'PC-C');
    expect(delivered).toHaveLength(1);
    expect(delivered[0]!.frame.payload.kind).toBe('arp');
  });

  it('is deterministic', () => {
    expect(JSON.stringify(runScenario(arpLocal).trace.steps)).toBe(JSON.stringify(run.trace.steps));
  });
});

describe('ARP on a local network — what-if variants', () => {
  it('ARP cached: no ARP at all, but the switch still floods the unknown unicast', () => {
    const run = runScenario(arpLocal, 'arp-cached');
    expect(run.trace.steps.some((s) => s.kind === 'arp-request-sent' && s.device === 'PC-A')).toBe(false);
    const flood = findStep(run.trace, { kind: 'flood', device: 'SW1' })!;
    expect(flood.decision!.rule).toBe('unknown-unicast-flood');
    // PC-C's NIC receives the flooded echo request and drops it (wrong destination MAC).
    expect(findStep(run.trace, { kind: 'nic-drop', device: 'PC-C' })).toBeDefined();
    // PC-B has no entry for PC-A, so it must ARP before replying.
    expect(findStep(run.trace, { kind: 'arp-request-sent', device: 'PC-B' })).toBeDefined();
    expect((finalStateOf(run)['PC-A'] as HostState).console[0]).toMatch(/^Reply from 192\.168\.10\.20/);
  });

  it('all warm: the ping is just four transmissions with no flooding', () => {
    const run = runScenario(arpLocal, 'all-warm');
    expect(run.trace.steps.some((s) => s.kind === 'flood')).toBe(false);
    expect(run.trace.steps.flatMap((s) => s.transmissions ?? [])).toHaveLength(4);
  });

  it('PC-B off: three ARP attempts, then "Destination host unreachable" from PC-A itself', () => {
    const run = runScenario(arpLocal, 'pc-b-off');
    const requests = run.trace.steps.filter(
      (s) => s.device === 'PC-A' && (s.kind === 'arp-request-sent' || s.kind === 'arp-retry'),
    );
    expect(requests).toHaveLength(3);
    expect(requests.map((s) => s.time)).toEqual([0, 1000, 2000]);
    const fail = findStep(run.trace, { kind: 'arp-failed', device: 'PC-A' })!;
    expect(fail.time).toBe(3000);
    expect((finalStateOf(run)['PC-A'] as HostState).console).toEqual([
      'Reply from 192.168.10.10: Destination host unreachable.',
    ]);
    // Gi1/0/2 is down, so the flood only reaches PC-C.
    const flood = findStep(run.trace, { kind: 'flood', device: 'SW1' })!;
    expect(flood.transmissions!.map((t) => t.from.iface)).toEqual(['Gi1/0/3']);
  });

  it('wrong mask: PC-A decides PC-B is remote and ARPs for the (non-existent) gateway', () => {
    const run = runScenario(arpLocal, 'wrong-mask');
    const decision = findStep(run.trace, { kind: 'route-decision', device: 'PC-A' })!;
    expect(decision.decision!.rule).toBe('via-gateway');
    const req = findStep(run.trace, { kind: 'arp-request-sent', device: 'PC-A' })!;
    expect(req.frame!.payload).toMatchObject({ kind: 'arp', targetIp: '192.168.10.1' });
    expect(findStep(run.trace, { kind: 'arp-failed', device: 'PC-A' })).toBeDefined();
  });
});

describe('scenario integrity', () => {
  it('every narration entry matches a step in the default run', () => {
    const run = runScenario(arpLocal);
    const unmatched = arpLocal.narration.filter((n) => !findStep(run.trace, n.match));
    expect(unmatched.map((n) => n.title)).toEqual([]);
    expect(run.narration.size).toBe(arpLocal.narration.length);
  });

  it('every checkpoint resolves to a step and a valid option', () => {
    const run = runScenario(arpLocal);
    expect(run.checkpoints).toHaveLength(arpLocal.checkpoints.length);
    for (const c of run.checkpoints) expect(c.checkpoint.options.map((o) => o.id)).toContain(c.correct);
    expect(Object.fromEntries(run.checkpoints.map((c) => [c.checkpoint.id, c.correct]))).toEqual({
      'sw1-broadcast': 'flood',
      'pc-c-reaction': 'ignore',
      'sw1-reply-port': 'gi1',
      'pc-b-needs-arp': 'no',
    });
  });

  it('every variant runs to completion', () => {
    for (const v of arpLocal.variants ?? []) expect(() => runScenario(arpLocal, v.id)).not.toThrow();
  });
});

function finalStateOf(run: ReturnType<typeof runScenario>) {
  return run.trace.steps.at(-1)!.state;
}
