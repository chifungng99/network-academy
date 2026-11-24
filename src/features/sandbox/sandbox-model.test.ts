import { describe, expect, it } from 'vitest';
import { runScenario, type HostState } from '@/engine';
import {
  connectProblem,
  defaultModel,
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
});
