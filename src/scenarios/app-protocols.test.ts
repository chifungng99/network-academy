import { describe, expect, it } from 'vitest';
import {
  dissectFrame,
  packetRows,
  runScenario,
  type HostState,
  type RouterState,
  type ScenarioDef,
} from './test-helpers';
import { syslogSnmp } from './syslog-snmp';
import { traceroute } from './traceroute';

const last = (r: ReturnType<typeof runScenario>) => r.trace.steps.at(-1)!.state;
const out = (r: ReturnType<typeof runScenario>) => (last(r)['PC-A'] as HostState).console;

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

describe('traceroute', () => {
  it('lists every router, then the destination', () => {
    expect(out(runScenario(traceroute))).toEqual([
      'Tracing route to 192.168.30.10 over a maximum of 30 hops',
      '  1    <1 ms  192.168.1.1',
      '  2    <1 ms  10.0.12.2',
      '  3    <1 ms  10.0.23.2',
      '  4    <1 ms  192.168.30.10',
      'Trace complete.',
    ]);
  });

  it('probes carry TTL 1, 2, 3, 4 and routers answer with Time Exceeded', () => {
    const r = runScenario(traceroute);
    const probes = packetRows(r.trace).filter(
      (p) => p.where.startsWith('PC-A') && p.info.includes('Echo (ping) request'),
    );
    expect(probes.map((p) => (p.transmission.frame.payload as { ttl: number }).ttl)).toEqual([1, 2, 3, 4]);
    expect(
      packetRows(r.trace).filter((p) => p.info.includes('Time-to-live exceeded')).length,
    ).toBeGreaterThanOrEqual(3);
  });

  it('prints * for a silent hop and carries on', () => {
    const lines = out(runScenario(traceroute, 'no-icmp'));
    expect(lines[2]).toBe('  2     *        Request timed out.');
    expect(lines[4]).toBe('  4    <1 ms  192.168.30.10');
  });

  it('stops at the router with no route', () => {
    expect(out(runScenario(traceroute, 'missing-route')).slice(-2)).toEqual([
      '  3  10.0.12.2  reports: Destination net unreachable.',
      'Trace complete.',
    ]);
  });

  it('shows a loop as alternating addresses until the hop limit', () => {
    const lines = out(runScenario(traceroute, 'loop'));
    expect(lines.slice(3, 9).map((l) => l.trim().split(/\s+/).at(-1))).toEqual([
      '10.0.23.2',
      '10.0.12.2',
      '10.0.23.2',
      '10.0.12.2',
      '10.0.23.2',
      '10.0.12.2',
    ]);
    expect(lines.at(-1)).toBe('Trace complete.');
  });

  it('every narration and checkpoint resolves', () => integrity(traceroute));
});

describe('syslog and SNMP traps', () => {
  it('R2 reports the failure; R1 is cut off and only buffers it', () => {
    const r = runScenario(syslogSnmp);
    const s = last(r);
    expect((s['R1'] as RouterState).log).toHaveLength(2);
    expect((s['R2'] as RouterState).log?.[0]).toMatch(
      /%LINK-3-UPDOWN: Interface GigabitEthernet0\/0, changed state to down$/,
    );
    const nms = (s['NMS1'] as HostState).nmsLog ?? [];
    expect(nms).toHaveLength(3);
    expect(nms.every((l) => l.includes('10.0.23.1'))).toBe(true);
  });

  it('encodes the syslog priority and a BER SNMP trap', () => {
    const r = runScenario(syslogSnmp);
    const rows = packetRows(r.trace);
    const sys = rows.find((p) => p.protocol === 'Syslog')!;
    const snmp = rows.find((p) => p.protocol === 'SNMP')!;
    const flat = (f: typeof sys) => JSON.stringify(dissectFrame(f.transmission.frame));
    expect(flat(sys)).toContain('<187>');
    expect(flat(snmp)).toContain('1.3.6.1.6.3.1.1.5.3');
    expect(flat(snmp)).toContain('lab-traps');
  });

  it('logging trap warnings sends only severity 0–4', () => {
    const nms = (last(runScenario(syslogSnmp, 'warnings'))['NMS1'] as HostState).nmsLog ?? [];
    expect(nms.filter((l) => l.startsWith('syslog'))).toEqual([
      'syslog 10.0.23.1 errors: %LINK-3-UPDOWN: Interface GigabitEthernet0/0, changed state to down',
    ]);
    expect(nms.filter((l) => l.startsWith('trap'))).toHaveLength(1);
  });

  it('with no logging host nothing reaches the NMS', () => {
    const r = runScenario(syslogSnmp, 'buffered');
    expect((last(r)['NMS1'] as HostState).nmsLog ?? []).toEqual([]);
    expect((last(r)['R2'] as RouterState).log).toHaveLength(2);
  });

  it('every narration and checkpoint resolves', () => integrity(syslogSnmp));
});
