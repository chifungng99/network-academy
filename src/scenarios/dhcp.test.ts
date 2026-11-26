import { describe, expect, it } from 'vitest';
import {
  dissectFrame,
  findStep,
  packetRows,
  runScenario,
  type HostState,
  type ScenarioDef,
} from './test-helpers';
import { dhcpDora } from './dhcp-dora';
import { rogueDhcp } from './rogue-dhcp';
import { dhcpCampus } from './topologies/dhcp-campus';

const pc = (r: ReturnType<typeof runScenario>) => r.trace.steps.at(-1)!.state['PC-A'] as HostState;

function integrity(sc: ScenarioDef) {
  for (const v of [undefined, ...(sc.variants ?? []).map((x) => x.id)]) {
    const r = runScenario(sc, v ?? null);
    const id = v ?? 'default';
    for (const n of sc.narration) {
      if ((n.variants && !n.variants.includes(id)) || n.exceptVariants?.includes(id)) continue;
      expect([...r.narration.values()], `${sc.id} ${id}: ${n.title}`).toContain(n);
    }
    for (const c of r.checkpoints)
      expect(
        c.checkpoint.options.map((o) => o.id),
        `${sc.id} ${id}: ${c.checkpoint.id}`,
      ).toContain(c.correct);
  }
}

describe('DHCP through a relay', () => {
  const r = runScenario(dhcpDora);

  it('runs Discover, Offer, Request, Ack and configures PC-A', () => {
    const rows = packetRows(r.trace).filter((x) => x.protocol === 'DHCP');
    const types = [...new Set(rows.map((x) => x.info.split(' ')[1]))];
    expect(types).toEqual(['Discover', 'Offer', 'Request', 'Ack']);
    expect(pc(r).dhcp).toMatchObject({
      state: 'BOUND',
      lease: { ip: '192.168.10.100', prefix: 24, gateway: '192.168.10.1', dns: '10.0.50.10' },
    });
    expect(pc(r).console).toEqual(['Reply from 10.0.50.10: bytes=32 time<1ms TTL=127']);
  });

  it('the client broadcasts from 0.0.0.0; the relay unicasts to the server with giaddr', () => {
    const rows = packetRows(r.trace).filter((x) => x.protocol === 'DHCP');
    const first = rows[0]!.transmission.frame;
    expect(first.dst).toBe('ff:ff:ff:ff:ff:ff');
    expect(first.payload.kind === 'ipv4' && [first.payload.src, first.payload.dst]).toEqual([
      '0.0.0.0',
      '255.255.255.255',
    ]);
    const relayed = rows.find((x) => x.source === '192.168.10.1' && x.destination === '10.0.50.10')!;
    const p = relayed.transmission.frame.payload;
    const m = p.kind === 'ipv4' && p.payload.kind === 'udp' ? p.payload.app : undefined;
    expect(m?.kind === 'dhcp' && [m.giaddr, m.hops]).toEqual(['192.168.10.1', 1]);
    const d = dissectFrame(first);
    expect(d.layers.map((l) => l.id)).toEqual(['eth', 'ipv4', 'udp', 'dhcp', 'fcs']);
    expect(d.captureLength).toBe(14 + 20 + 8 + 300);
  });

  it('leaves the scenario topology untouched (configuration learned in a run stays in that run)', () => {
    expect(dhcpCampus.devices.find((d) => d.id === 'PC-A')!.interfaces[0]!.ip).toBeUndefined();
    expect(dhcpCampus.devices.find((d) => d.id === 'PC-A')!.gateway).toBeUndefined();
  });

  it('without a helper address the router drops the broadcast and the client falls back to APIPA', () => {
    const x = runScenario(dhcpDora, 'no-helper');
    expect(findStep(x.trace, { rule: 'broadcast-not-forwarded', device: 'R1' })).toBeDefined();
    expect(pc(x).dhcp?.state).toBe('APIPA');
    expect(pc(x).dhcp?.lease?.ip).toMatch(/^169\.254\.\d+\.\d+$/);
  });

  it('a reservation gives PC-A its fixed address', () => {
    expect(pc(runScenario(dhcpDora, 'reservation')).dhcp?.lease?.ip).toBe('192.168.10.50');
  });

  it('narration and checkpoints resolve in every run', () => integrity(dhcpDora));
});

describe('rogue DHCP and snooping', () => {
  it('the rogue server answers first and becomes PC-A’s gateway', () => {
    const r = runScenario(rogueDhcp);
    expect(pc(r).dhcp?.lease).toMatchObject({
      ip: '192.168.10.200',
      gateway: '192.168.10.66',
      server: '192.168.10.66',
    });
    expect(findStep(r.trace, { rule: 'dhcp-declined', device: 'DHCP1' })).toBeDefined();
    expect(pc(r).console).toEqual(['Request timed out.']);
  });

  it('DHCP snooping drops the rogue Offer on the untrusted port; the real lease follows', () => {
    const r = runScenario(rogueDhcp, 'snooping');
    expect(findStep(r.trace, { kind: 'dhcp', rule: 'dhcp-snooping-drop', device: 'SW1' })!.ingress).toBe(
      'Gi1/0/2',
    );
    expect(pc(r).dhcp?.lease).toMatchObject({ ip: '192.168.10.100', gateway: '192.168.10.1' });
    expect(pc(r).console[0]).toMatch(/^Reply from 10\.0\.50\.10/);
  });

  it('narration and checkpoints resolve in every run', () => integrity(rogueDhcp));
});
