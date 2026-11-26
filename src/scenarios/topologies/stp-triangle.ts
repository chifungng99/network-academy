import type { StpConfig, StpPortConfig, Topology } from '@/engine';

/**
 * Three switches in a triangle — the smallest redundant Layer 2 design, and the smallest loop.
 * PC-A on SW1 and PC-B on SW2. SW3 is an older switch with the lowest MAC address, so with
 * default priorities it wins the root election. Private addresses; MAC addresses are fictional.
 *
 * With `stp` set, every switch runs spanning tree (PVST+ unless overridden).
 */
export function stpTriangle(stp: boolean): Topology {
  const cfg = stp ? { stp: {} } : {};
  return {
    id: stp ? 'stp-triangle' : 'loop-triangle',
    name: 'Three switches in a triangle',
    devices: [
      {
        id: 'SW1',
        kind: 'switch',
        label: 'SW1',
        model: 'Access switch, floor 1',
        position: { x: 200, y: 200 },
        ...cfg,
        interfaces: [
          { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
          { id: 'Gi1/0/23', mac: '00:1e:7a:51:00:17' },
          { id: 'Gi1/0/24', mac: '00:1e:7a:51:00:18' },
        ],
      },
      {
        id: 'SW2',
        kind: 'switch',
        label: 'SW2',
        model: 'Access switch, floor 2',
        position: { x: 600, y: 200 },
        ...cfg,
        interfaces: [
          { id: 'Gi1/0/1', mac: '00:1e:7a:52:00:01' },
          { id: 'Gi1/0/2', mac: '00:1e:7a:52:00:02' },
          { id: 'Gi1/0/23', mac: '00:1e:7a:52:00:17' },
          { id: 'Gi1/0/24', mac: '00:1e:7a:52:00:18' },
        ],
      },
      {
        id: 'SW3',
        kind: 'switch',
        label: 'SW3',
        model: 'Older switch in the comms room',
        position: { x: 400, y: 360 },
        ...cfg,
        interfaces: [
          { id: 'Gi0/1', mac: '00:0a:41:33:00:01' },
          { id: 'Gi0/2', mac: '00:0a:41:33:00:02' },
        ],
      },
      {
        id: 'PC-A',
        kind: 'host',
        label: 'PC-A',
        model: 'Windows 11 laptop',
        position: { x: 200, y: 60 },
        interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.50.10/24' }],
      },
      {
        id: 'PC-B',
        kind: 'host',
        label: 'PC-B',
        model: 'Windows 11 desktop',
        position: { x: 600, y: 60 },
        interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0b', ip: '192.168.50.11/24' }],
      },
    ],
    links: [
      { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
      { id: 'L2', a: { device: 'PC-B', iface: 'eth0' }, b: { device: 'SW2', iface: 'Gi1/0/1' } },
      { id: 'L3', a: { device: 'SW1', iface: 'Gi1/0/23' }, b: { device: 'SW2', iface: 'Gi1/0/23' } },
      { id: 'L4', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'SW3', iface: 'Gi0/1' } },
      { id: 'L5', a: { device: 'SW2', iface: 'Gi1/0/24' }, b: { device: 'SW3', iface: 'Gi0/2' } },
    ],
  };
}

/** Changes the spanning-tree settings of every switch (or just `only`). */
export function patchStp(t: Topology, cfg: StpConfig, only?: string): Topology {
  return {
    ...t,
    devices: t.devices.map((d) =>
      d.kind === 'switch' && d.stp && (!only || d.id === only) ? { ...d, stp: { ...d.stp, ...cfg } } : d,
    ),
  };
}

/** spanning-tree portfast on the ports facing PC-A and PC-B. */
export function withPortfast(t: Topology): Topology {
  return {
    ...t,
    devices: t.devices.map((d) =>
      d.id === 'SW1' || d.id === 'SW2'
        ? {
            ...d,
            interfaces: d.interfaces.map((i) =>
              i.id === 'Gi1/0/1' ? { ...i, stp: { ...i.stp, portfast: true } } : i,
            ),
          }
        : d,
    ),
  };
}

/**
 * Someone plugs a switch from a lab into SW2 Gi1/0/2 at `at` ms. It is configured with priority 0,
 * so it claims — correctly, by the rules — to be the best root. `guard` sets protection on SW2 Gi1/0/2.
 */
export function withRogueSwitch(t: Topology, at: number, guard: StpPortConfig = {}): Topology {
  return {
    ...t,
    devices: [
      ...t.devices.map((d) =>
        d.id === 'SW2'
          ? {
              ...d,
              interfaces: d.interfaces.map((i) =>
                i.id === 'Gi1/0/2' ? { ...i, stp: { ...i.stp, ...guard } } : i,
              ),
            }
          : d,
      ),
      {
        id: 'ROGUE',
        kind: 'switch',
        label: 'Lab switch',
        model: 'Switch brought in from a lab, priority 0',
        position: { x: 760, y: 330 },
        stp: { mode: t.devices.find((d) => d.id === 'SW2')?.stp?.mode ?? 'pvst', priority: 0, startAtMs: at },
        interfaces: [{ id: 'Gi0/1', mac: '00:1e:7a:99:00:01' }],
      },
    ],
    links: [
      ...t.links,
      { id: 'L6', a: { device: 'ROGUE', iface: 'Gi0/1' }, b: { device: 'SW2', iface: 'Gi1/0/2' } },
    ],
  };
}
