import { describe, expect, it } from 'vitest';
import {
  dissectFrame,
  findStep,
  packetRows,
  runScenario,
  type HostState,
  type RouterState,
} from './test-helpers';
import { hsrpFailover } from './hsrp-failover';

const run = (v?: string) => runScenario(hsrpFailover, v ?? null);
const last = (r: ReturnType<typeof run>) => r.trace.steps.at(-1)!.state;
const hsrpState = (r: ReturnType<typeof run>, id: string) =>
  (last(r)[id] as RouterState).hsrp?.['Gi0/0']?.state;
const pcConsole = (r: ReturnType<typeof run>) => (last(r)['PC-A'] as HostState).console;

describe('HSRP failover', () => {
  const r = run();

  it('elects R1 (priority 110) Active after the 10 s Speak phase', () => {
    const active = findStep(r.trace, { kind: 'fhrp', rule: 'hsrp-active' })!;
    expect(active.device).toBe('R1');
    expect(active.time).toBe(10_000);
    expect(findStep(r.trace, { kind: 'fhrp', rule: 'hsrp-standby', device: 'R2' })).toBeDefined();
  });

  it('answers ARP for the virtual IP with the virtual MAC, and PC-A keeps it after the failover', () => {
    const arp = findStep(r.trace, { kind: 'fhrp', rule: 'hsrp-arp' })!;
    const reply = arp.transmissions![0]!.frame.payload;
    expect(reply.kind === 'arp' && reply.senderMac).toBe('00:00:0c:07:ac:01');
    const gw = (last(r)['PC-A'] as HostState).arp.find((e) => e.ip === '192.168.10.1');
    expect(gw?.mac).toBe('00:00:0c:07:ac:01');
  });

  it('R2 takes over one hold time after R1’s last Hello; one ping is lost', () => {
    const fo = findStep(r.trace, { kind: 'fhrp', rule: 'hsrp-failover' })!;
    expect(fo.device).toBe('R2');
    expect(fo.time).toBeGreaterThan(15_000);
    expect(fo.time).toBeLessThanOrEqual(25_000);
    expect(hsrpState(r, 'R2')).toBe('Active');
    expect(pcConsole(r)).toEqual([
      'Reply from 192.168.30.10: bytes=32 time<1ms TTL=126',
      'Request timed out.',
      'Reply from 192.168.30.10: bytes=32 time<1ms TTL=126',
    ]);
  });

  it('Hellos go to 224.0.0.2 on UDP 1985; the Active sends from the virtual MAC', () => {
    const rows = packetRows(r.trace).filter((x) => x.protocol === 'HSRP');
    expect(rows.length).toBeGreaterThan(5);
    const fromActive = rows.find((x) => x.info.includes('state Active'))!;
    expect(fromActive.transmission.frame.src).toBe('00:00:0c:07:ac:01');
    expect(fromActive.destination).toBe('224.0.0.2');
    const layers = dissectFrame(fromActive.transmission.frame).layers.map((l) => l.id);
    expect(layers).toContain('hsrp');
  });
});

describe('what-ifs', () => {
  it('without HSRP the gateway stays dead after R1 fails', () => {
    expect(pcConsole(run('no-fhrp'))).toEqual([
      'Reply from 192.168.30.10: bytes=32 time<1ms TTL=126',
      'Request timed out.',
      'Request timed out.',
    ]);
  });

  it('a late, higher-priority router stays Standby without preempt, and takes over with it', () => {
    const np = run('late-no-preempt');
    expect([hsrpState(np, 'R1'), hsrpState(np, 'R2')]).toEqual(['Standby', 'Active']);
    const p = run('late-preempt');
    expect([hsrpState(p, 'R1'), hsrpState(p, 'R2')]).toEqual(['Active', 'Standby']);
    expect(findStep(p.trace, { kind: 'fhrp', rule: 'hsrp-coup' })).toBeDefined();
    for (const x of [np, p]) expect(pcConsole(x).every((l) => l.startsWith('Reply from'))).toBe(true);
  });

  it('narration and checkpoints resolve in every run', () => {
    for (const v of [undefined, ...(hsrpFailover.variants ?? []).map((x) => x.id)]) {
      const x = run(v);
      const id = v ?? 'default';
      for (const n of hsrpFailover.narration) {
        if ((n.variants && !n.variants.includes(id)) || n.exceptVariants?.includes(id)) continue;
        expect([...x.narration.values()], `${id}: ${n.title}`).toContain(n);
      }
      for (const c of x.checkpoints) expect(c.checkpoint.options.map((o) => o.id)).toContain(c.correct);
    }
  });
});
