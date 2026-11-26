import { describe, expect, it } from 'vitest';
import { runScenario, type HostState } from '@/engine';
import {
  connectProblem,
  defaultModel,
  parseVlanList,
  pingScenario,
  toTopology,
  validate,
  type SandboxModel,
} from './sandbox-model';

const console = (r: ReturnType<typeof runScenario>, id: string) =>
  (r.trace.steps.at(-1)!.state[id] as HostState).console;

describe('sandbox model', () => {
  it('the default network is valid and the ping succeeds', () => {
    const m = defaultModel();
    expect(validate(m)).toEqual([]);
    const r = runScenario(pingScenario(m, 'h1', '192.168.50.12', 1));
    expect(console(r, 'PC-1').join('\n')).toMatch(/Reply from 192\.168\.50\.12/);
  });

  it('assigns switch ports in cabling order and fits positions to the diagram', () => {
    const t = toTopology(defaultModel());
    expect(t.links.map((l) => `${l.a.device}:${l.a.iface}↔${l.b.device}:${l.b.iface}`)).toEqual([
      'PC-1:eth0↔SW1:Gi1/0/1',
      'PC-2:eth0↔SW1:Gi1/0/2',
    ]);
    for (const d of t.devices) {
      expect(d.position.x).toBeGreaterThanOrEqual(0);
      expect(d.position.x).toBeLessThanOrEqual(800);
      expect(d.position.y).toBeLessThanOrEqual(460);
    }
    expect(new Set(t.devices.flatMap((d) => d.interfaces.map((i) => i.mac))).size).toBe(4);
  });

  it('refuses impossible cabling', () => {
    const m = defaultModel();
    expect(connectProblem(m, 'h1', 'h1')).toMatch(/itself/);
    expect(connectProblem(m, 'h1', 'sw1')).toMatch(/already connected/);
    expect(connectProblem(m, 'h1', 'h2')).toMatch(/only one network port/);
    const full: SandboxModel = {
      devices: [
        { id: 's', kind: 'switch', label: 'S', x: 0, y: 0 },
        ...Array.from({ length: 9 }, (_, i) => ({
          id: `h${i}`,
          kind: 'host' as const,
          label: `H${i}`,
          x: i,
          y: 1,
        })),
      ],
      links: Array.from({ length: 8 }, (_, i) => ({ id: `l${i}`, a: `h${i}`, b: 's' })),
    };
    expect(connectProblem(full, 'h8', 's')).toMatch(/no free ports/);
  });

  it('reports configuration problems', () => {
    const m = defaultModel();
    m.devices[2] = { ...m.devices[2]!, ip: '192.168.50.11' };
    m.devices.push({ id: 'h3', kind: 'host', label: 'PC-3', x: 0, y: 0, ip: '300.1.1.1', prefix: 24 });
    const msgs = validate(m).map((p) => p.message);
    expect(msgs).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/IP address conflict/),
        expect.stringMatching(/PC-3 needs a valid IPv4 address/),
        expect.stringMatching(/PC-3 isn’t cabled/),
      ]),
    );
  });

  it('a wrong mask breaks the ping, just like lab L03', () => {
    const m = defaultModel();
    m.devices[2] = { ...m.devices[2]!, prefix: 28 }; // PC-2 at .12/28 → .0–.15, so .11 is still local!
    expect(console(runScenario(pingScenario(m, 'h1', '192.168.50.12', 1)), 'PC-1').join()).toMatch(/Reply/);
    m.devices[2] = { ...m.devices[2]!, ip: '192.168.50.20', prefix: 28 }; // .16–.31: .11 is now remote
    const r = runScenario(pingScenario(m, 'h1', '192.168.50.20', 1));
    expect(console(r, 'PC-1').join()).not.toMatch(/Reply from/);
  });

  it('VLANs and trunks: same VLAN across a trunk works; a different VLAN is isolated', () => {
    const m: SandboxModel = {
      devices: [
        {
          id: 's1',
          kind: 'switch',
          label: 'SW1',
          x: 0,
          y: 0,
          ports: { t: { mode: 'trunk' }, a: { mode: 'access', vlan: 10 }, b: { mode: 'access', vlan: 20 } },
        },
        {
          id: 's2',
          kind: 'switch',
          label: 'SW2',
          x: 300,
          y: 0,
          ports: { t: { mode: 'trunk' }, c: { mode: 'access', vlan: 10 } },
        },
        { id: 'a', kind: 'host', label: 'A', x: 0, y: 200, ip: '192.168.50.1', prefix: 24 },
        { id: 'b', kind: 'host', label: 'B', x: 100, y: 200, ip: '192.168.50.2', prefix: 24 },
        { id: 'c', kind: 'host', label: 'C', x: 300, y: 200, ip: '192.168.50.3', prefix: 24 },
      ],
      links: [
        { id: 't', a: 's1', b: 's2' },
        { id: 'a', a: 'a', b: 's1' },
        { id: 'b', a: 'b', b: 's1' },
        { id: 'c', a: 'c', b: 's2' },
      ],
    };
    expect(validate(m)).toEqual([]);
    const ok = runScenario(pingScenario(m, 'a', '192.168.50.3', 1));
    expect(console(ok, 'A').join()).toMatch(/Reply from 192\.168\.50\.3/);
    expect(ok.trace.steps.some((s) => s.transmissions?.some((t) => t.frame.dot1q?.vid === 10))).toBe(true);
    // B is in the same subnet but VLAN 20: its ARP never reaches A.
    const iso = runScenario(pingScenario(m, 'b', '192.168.50.1', 1));
    expect(console(iso, 'B').join()).toMatch(/Destination host unreachable/);
  });

  it('flags trunk/access and native VLAN mismatches', () => {
    const base: SandboxModel = {
      devices: [
        { id: 's1', kind: 'switch', label: 'SW1', x: 0, y: 0, ports: { t: { mode: 'trunk', native: 1 } } },
        { id: 's2', kind: 'switch', label: 'SW2', x: 1, y: 0, ports: { t: { mode: 'trunk', native: 99 } } },
      ],
      links: [{ id: 't', a: 's1', b: 's2' }],
    };
    expect(validate(base).map((p) => p.message)).toEqual([expect.stringMatching(/Native VLAN mismatch/)]);
    base.devices[1]!.ports = { t: { mode: 'access', vlan: 1 } };
    expect(validate(base).map((p) => p.message)).toEqual([
      expect.stringMatching(/trunk on one end and an access port/),
    ]);
  });

  it('a cabled loop storms without throwing: the run stops at its step limit', () => {
    const m: SandboxModel = {
      ...defaultModel(),
      devices: [
        ...defaultModel().devices,
        { id: 'sw2', kind: 'switch', label: 'SW2', x: 500, y: 60 },
        { id: 'sw3', kind: 'switch', label: 'SW3', x: 380, y: 160 },
      ],
      links: [
        ...defaultModel().links,
        { id: 'l3', a: 'sw1', b: 'sw2' },
        { id: 'l4', a: 'sw2', b: 'sw3' },
        { id: 'l5', a: 'sw3', b: 'sw1' },
      ],
    };
    expect(validate(m)).toEqual([]);
    const r = runScenario(pingScenario(m, 'h1', '192.168.50.12', 1));
    expect(r.trace.steps.at(-1)!.kind).toBe('sim-limit');
    expect(r.trace.steps.some((s) => s.decision?.rule === 'learn-move')).toBe(true);
  });

  it('parses VLAN lists', () => {
    expect(parseVlanList('1,10,20-22')).toEqual([1, 10, 20, 21, 22]);
    expect(parseVlanList('')).toBeUndefined();
    expect(parseVlanList('5000')).toBeNull();
    expect(parseVlanList('a')).toBeNull();
  });
});
