import { describe, expect, it } from 'vitest';
import { runScenario, type HostState, type ScenarioDef, type SwitchState } from './test-helpers';
import { arpSpoofing as sc } from './arp-spoofing';

type Run = ReturnType<typeof runScenario>;
const st = (r: Run) => r.trace.steps.at(-1)!.state;
const gwMac = (r: Run) => (st(r)['PC-V'] as HostState).arp.find((a) => a.ip === '192.168.10.1')?.mac;
const pageLoaded = (r: Run) =>
  (st(r)['PC-V'] as HostState).console.some((l) => l.startsWith('HTTP/1.1 200 OK'));
const rules = (r: Run, rule: string) => r.trace.steps.filter((s) => s.decision?.rule === rule).length;
const MALLORY = '00:1a:a0:66:00:0e';
const R1 = '00:1e:7a:a1:00:00';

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

describe('ARP spoofing and DAI', () => {
  it('DHCP snooping learns a binding per client from the Acks', () => {
    const b = (st(runScenario(sc))['SW1'] as SwitchState).dhcpBindings!;
    expect(b.map((x) => `${x.ip} ${x.mac} ${x.port} ${x.vlan}`)).toEqual([
      '192.168.10.100 00:1a:a0:10:00:0a Gi1/0/1 1',
      `192.168.10.101 ${MALLORY} Gi1/0/2 1`,
    ]);
  });

  it('without DAI the victim is poisoned and its traffic passes through the attacker', () => {
    const r = runScenario(sc);
    expect(gwMac(r)).toBe(MALLORY);
    expect(rules(r, 'mitm-forward')).toBeGreaterThan(0);
    expect(pageLoaded(r)).toBe(true);
  });

  it('DAI drops the forged replies and lets legitimate ARP through', () => {
    const r = runScenario(sc, 'dai');
    expect(gwMac(r)).toBe(R1);
    expect(rules(r, 'dai-drop')).toBe(2);
    expect(rules(r, 'mitm-forward')).toBe(0);
    expect(pageLoaded(r)).toBe(true);
  });

  it('an attacker without forwarding turns the poisoning into a denial of service', () => {
    const r = runScenario(sc, 'no-forwarding');
    expect(gwMac(r)).toBe(MALLORY);
    expect(pageLoaded(r)).toBe(false);
  });

  it('every narration and checkpoint resolves', () => integrity(sc));
});
