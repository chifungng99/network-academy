import { describe, expect, it } from 'vitest';
import {
  dissectFrame,
  findStep,
  packetRows,
  runScenario,
  type BpduPacket,
  type HostState,
  type SwitchState,
} from './test-helpers';
import { rootElection } from './root-election';
import { compareVectors, costForSpeed } from '@/engine/devices/stp';

const run = (v?: string) => runScenario(rootElection, v ?? null);
const final = <T>(r: ReturnType<typeof run>, id: string) => r.trace.steps.at(-1)!.state[id] as T;
const roles = (r: ReturnType<typeof run>, id: string) =>
  Object.fromEntries(
    Object.entries(final<SwitchState>(r, id).stp!.ports).map(([k, p]) => [k, `${p.role} ${p.state}`]),
  );

describe('spanning tree: root election and port roles', () => {
  const r = run();

  it('elects the switch with the lowest bridge ID and blocks one port', () => {
    for (const id of ['SW1', 'SW2', 'SW3'])
      expect(final<SwitchState>(r, id).stp!.rootId).toEqual({ priority: 32769, mac: '00:0a:41:33:00:01' });
    expect(roles(r, 'SW3')).toEqual({ 'Gi0/1': 'designated forwarding', 'Gi0/2': 'designated forwarding' });
    expect(roles(r, 'SW1')).toEqual({
      'Gi1/0/1': 'designated forwarding',
      'Gi1/0/23': 'designated forwarding',
      'Gi1/0/24': 'root forwarding',
    });
    expect(roles(r, 'SW2')).toEqual({
      'Gi1/0/1': 'designated forwarding',
      'Gi1/0/23': 'alternate blocking',
      'Gi1/0/24': 'root forwarding',
    });
  });

  it('802.1D ports take two forward delays (30 s) to reach forwarding', () => {
    const fwd = r.trace.steps.filter((s) => s.decision?.rule === 'stp-forwarding');
    expect(fwd.length).toBeGreaterThan(0);
    for (const s of fwd) expect(s.time).toBeCloseTo(30_000, 0);
  });

  it('traffic follows the tree through the root, and the alternate port discards', () => {
    expect(final<HostState>(r, 'PC-A').console).toEqual([
      'Reply from 192.168.50.11: bytes=32 time<1ms TTL=128',
    ]);
    expect(findStep(r.trace, { kind: 'filter', device: 'SW2', rule: 'stp-discard' })).toBeDefined();
    const echo = packetRows(r.trace).filter(
      (x) => x.protocol === 'ICMP' && x.info.startsWith('Echo (ping) request'),
    );
    expect(echo.map((x) => x.transmission.to.device)).toEqual(['SW1', 'SW3', 'SW2', 'PC-B']);
  });

  it('BPDUs are 802.3/LLC frames to the bridge group address and dissect fully', () => {
    const bpdus = packetRows(r.trace).filter((x) => x.protocol === 'STP');
    expect(bpdus.length).toBeGreaterThan(0);
    const f = bpdus[0]!.transmission.frame;
    expect(f.dst).toBe('01:80:c2:00:00:00');
    expect(f.etherType).toBe(38);
    const d = dissectFrame(f);
    expect(d.layers.map((l) => l.id)).toEqual(['eth', 'llc', 'stp', 'pad', 'fcs']);
    expect(d.bytes.slice(14, 17)).toEqual([0x42, 0x42, 0x03]);
    expect(d.captureLength).toBe(60);
    expect((f.payload as BpduPacket).version).toBe(0);
  });

  it('hosts ignore BPDUs without recording a step', () => {
    expect(
      r.trace.steps.some(
        (s) => (s.device === 'PC-A' || s.device === 'PC-B') && s.frame?.payload.kind === 'bpdu',
      ),
    ).toBe(false);
  });
});

describe('what-ifs', () => {
  it('root primary moves the root to SW1 and the block to the SW2–SW3 link', () => {
    const r = run('root-primary');
    expect(final<SwitchState>(r, 'SW2').stp!.rootId.priority).toBe(24577);
    expect(roles(r, 'SW2')['Gi1/0/24']).toBe('alternate blocking');
    const echo = packetRows(r.trace).filter(
      (x) => x.protocol === 'ICMP' && x.info.startsWith('Echo (ping) request'),
    );
    expect(echo.map((x) => x.transmission.to.device)).toEqual(['SW1', 'SW2', 'PC-B']);
  });

  it('a ping before the ports forward fails, with classic and rapid STP alike when PortFast is off', () => {
    for (const v of ['early-ping', 'rapid']) {
      const r = run(v);
      expect(final<HostState>(r, 'PC-A').console[0], v).toMatch(/Destination host unreachable/);
      expect(findStep(r.trace, { kind: 'filter', device: 'SW1', rule: 'stp-discard' }), v).toBeDefined();
    }
  });

  it('rapid PVST+ with PortFast forwards within milliseconds', () => {
    const r = run('rapid-portfast');
    expect(final<HostState>(r, 'PC-A').console).toEqual([
      'Reply from 192.168.50.11: bytes=32 time<1ms TTL=128',
    ]);
    for (const s of r.trace.steps.filter((x) => x.decision?.rule === 'stp-forwarding'))
      expect(s.time).toBeLessThan(100);
    expect(findStep(r.trace, { rule: 'stp-learning' })).toBeUndefined();
  });

  it('a rogue switch with priority 0 becomes root and causes an outage', () => {
    const r = run('rogue-root');
    expect(final<SwitchState>(r, 'SW1').stp!.rootId.priority).toBe(1);
    expect(final<HostState>(r, 'PC-A').console[0]).toMatch(/Destination host unreachable/);
  });

  it('BPDU guard err-disables the port; root guard blocks it; the tree is unchanged', () => {
    const g = run('bpdu-guard');
    expect(final<SwitchState>(g, 'SW2').errDisabled).toEqual(['Gi1/0/2']);
    const rg = run('root-guard');
    expect(final<SwitchState>(rg, 'SW2').stp!.ports['Gi1/0/2']!.rootInconsistent).toBe(true);
    for (const r of [g, rg]) {
      expect(final<SwitchState>(r, 'SW1').stp!.rootId.mac).toBe('00:0a:41:33:00:01');
      expect(final<HostState>(r, 'PC-A').console[0]).toMatch(/^Reply from 192\.168\.50\.11/);
    }
  });
});

describe('priority vectors and costs', () => {
  const b = (priority: number, mac: string) => ({ priority, mac });
  it('compares root, then cost, then sender bridge, then sender port', () => {
    const base = {
      rootId: b(32769, '00:00:00:00:00:05'),
      rootCost: 4,
      bridgeId: b(32769, '00:00:00:00:00:07'),
      portId: 0x8002,
    };
    expect(compareVectors({ ...base, rootId: b(4097, 'ff:ff:ff:ff:ff:ff') }, base)).toBeLessThan(0);
    expect(compareVectors({ ...base, rootCost: 8 }, base)).toBeGreaterThan(0);
    expect(compareVectors({ ...base, bridgeId: b(32769, '00:00:00:00:00:06') }, base)).toBeLessThan(0);
    expect(compareVectors({ ...base, portId: 0x8001 }, base)).toBeLessThan(0);
    expect(compareVectors(base, { ...base })).toBe(0);
  });
  it('uses the short (802.1D-1998) cost values', () => {
    expect([10, 100, 1000, 10_000].map(costForSpeed)).toEqual([100, 19, 4, 2]);
  });
});

describe('scenario integrity', () => {
  it('every narration entry and checkpoint resolves in the runs it applies to', () => {
    for (const v of [undefined, ...(rootElection.variants ?? []).map((x) => x.id)]) {
      const r = run(v);
      const id = v ?? 'default';
      for (const n of rootElection.narration) {
        if ((n.variants && !n.variants.includes(id)) || n.exceptVariants?.includes(id)) continue;
        expect([...r.narration.values()], `${id}: ${n.title}`).toContain(n);
      }
      for (const c of r.checkpoints)
        expect(
          c.checkpoint.options.map((o) => o.id),
          `${id}: ${c.checkpoint.id}`,
        ).toContain(c.correct);
    }
    expect(Object.fromEntries(run().checkpoints.map((c) => [c.checkpoint.id, c.correct]))).toEqual({
      'who-wins': 'SW3',
      blocked: 'SW2 Gi1/0/23',
      'at-alternate': 'discard',
    });
  });
});
