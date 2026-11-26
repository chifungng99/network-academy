import { describe, expect, it } from 'vitest';
import {
  dissectFrame,
  findStep,
  packetRows,
  runScenario,
  type HostState,
  type SwitchState,
} from './test-helpers';
import { trunkTagging } from './trunk-tagging';

const run = (v?: string) => runScenario(trunkTagging, v ?? null);
const final = <T>(r: ReturnType<typeof run>, id: string) => r.trace.steps.at(-1)!.state[id] as T;
const TRUNK_LINKS = new Set(['SW1:Gi1/0/23', 'SW2:Gi1/0/23', 'SW1:Gi1/0/24', 'R1:Gi0/0']);

describe('VLANs, trunks and router-on-a-stick', () => {
  const r = run();
  const rows = packetRows(r.trace);

  it('pings within VLAN 10 and across to VLAN 20 through the router both succeed', () => {
    expect(final<HostState>(r, 'PC-A').console).toEqual([
      'Reply from 192.168.10.12: bytes=32 time<1ms TTL=128',
      'Reply from 192.168.20.12: bytes=32 time<1ms TTL=127',
    ]);
  });

  it('tags frames only on trunk links, adding 4 bytes', () => {
    for (const row of rows) {
      const t = row.transmission;
      const onTrunk = TRUNK_LINKS.has(`${t.from.device}:${t.from.iface}`);
      if (!onTrunk) expect(t.frame.dot1q, `${t.from.device} ${t.from.iface}`).toBeUndefined();
      if (t.frame.dot1q) {
        expect(onTrunk).toBe(true);
        expect(dissectFrame(t.frame).layers.some((l) => l.name.startsWith('802.1Q'))).toBe(true);
      }
    }
    expect(rows.some((x) => x.transmission.frame.dot1q?.vid === 10)).toBe(true);
    expect(rows.some((x) => x.transmission.frame.dot1q?.vid === 20)).toBe(true);
  });

  it('keeps VLAN 10 broadcasts away from VLAN 20 hosts', () => {
    for (const host of ['PC-B', 'PC-D'])
      expect(
        rows.some(
          (x) =>
            x.transmission.to.device === host &&
            x.transmission.frame.dst === 'ff:ff:ff:ff:ff:ff' &&
            x.transmission.frame.payload.kind === 'arp' &&
            x.transmission.frame.payload.senderIp.startsWith('192.168.10.'),
        ),
      ).toBe(false);
  });

  it('learns MACs per VLAN', () => {
    const sw1 = final<SwitchState>(r, 'SW1');
    const r1 = sw1.macTable.filter((e) => e.mac === '00:1e:7a:a1:00:00').map((e) => e.vlan);
    expect(new Set(r1)).toEqual(new Set([10, 20]));
  });
});

describe('what-ifs', () => {
  it('a VLAN missing from the allowed list is dropped at the trunk', () => {
    const r = run('not-allowed');
    expect(findStep(r.trace, { kind: 'filter', device: 'SW2', rule: 'vlan-not-allowed' })).toBeDefined();
    expect(final<HostState>(r, 'PC-A').console.at(-1)).toBe('Request timed out.');
  });

  it('a native VLAN mismatch breaks ARP between the VLANs', () => {
    const r = run('native-mismatch');
    expect(findStep(r.trace, { kind: 'arp-failed', device: 'PC-A' })).toBeDefined();
  });

  it('double tagging delivers a frame into VLAN 20, but the reply never returns', () => {
    const r = run('vlan-hopping');
    const rows = packetRows(r.trace);
    const first = rows.find((x) => x.transmission.from.device === 'EVIL')!;
    expect(first.transmission.frame.dot1q?.vid).toBe(1);
    expect(first.transmission.frame.dot1qInner?.vid).toBe(20);
    const trunk = rows.find(
      (x) => x.transmission.from.device === 'SW1' && x.transmission.from.iface === 'Gi1/0/23',
    )!;
    expect(trunk.transmission.frame.dot1q?.vid).toBe(20);
    expect(trunk.transmission.frame.dot1qInner).toBeUndefined();
    expect(rows.some((x) => x.transmission.to.device === 'PC-D')).toBe(true);
    expect(
      rows.some((x) => x.transmission.to.device === 'EVIL' && x.transmission.from.device === 'SW1'),
    ).toBe(false);
  });
});

describe('scenario integrity', () => {
  it('every narration entry matches a step in each run it applies to', () => {
    for (const v of [undefined, ...(trunkTagging.variants ?? []).map((x) => x.id)]) {
      const r = run(v);
      const id = v ?? null;
      for (const n of trunkTagging.narration) {
        if (n.variants ? !n.variants.includes(id as string) : id !== null) continue;
        if (n.exceptVariants?.includes(id as string)) continue;
        expect(findStep(r.trace, n.match), `${v}: ${n.title}`).toBeDefined();
      }
    }
  });

  it('checkpoints resolve to valid options', () => {
    for (const v of [undefined, ...(trunkTagging.variants ?? []).map((x) => x.id)]) {
      for (const c of run(v).checkpoints) expect(c.checkpoint.options.map((o) => o.id)).toContain(c.correct);
    }
    expect(Object.fromEntries(run().checkpoints.map((c) => [c.checkpoint.id, c.correct]))).toEqual({
      'pc-b-sees': 'vlan',
      'trunk-tag': 'tag10',
      'needs-router': 'no',
    });
  });
});
