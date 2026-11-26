import type { Topology } from '@/engine';

const r = (
  id: string,
  x: number,
  y: number,
  interfaces: Topology['devices'][number]['interfaces'],
  routes: Topology['devices'][number]['routes'],
) => ({
  id,
  kind: 'router' as const,
  label: id,
  model: 'Branch router',
  position: { x, y },
  interfaces,
  routes,
});

/**
 * Three routers in a triangle, used to practise route selection. R1 knows overlapping routes:
 * static routes, routes learned from OSPF (shown as already learned — OSPF itself arrives in
 * Module 10), and a default route. R2 and R3 own the destination addresses as loopbacks.
 * Private and documentation addresses (RFC 1918, RFC 5737); MAC addresses are fictional.
 */
export const routingLab: Topology = {
  id: 'routing-lab',
  name: 'Three routers: route selection',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop',
      position: { x: 90, y: 230 },
      gateway: '192.168.1.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.1.10/24' }],
    },
    r(
      'R1',
      300,
      230,
      [
        { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00', ip: '192.168.1.1/24' },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '10.0.12.1/30' },
        { id: 'Gi0/2', mac: '00:1e:7a:a1:00:02', ip: '10.0.13.1/30' },
      ],
      [
        { to: '0.0.0.0/0', via: '10.0.12.2' },
        // Fully specified (exit interface + next hop): removed at once if Gi0/2 goes down.
        { to: '172.16.0.0/16', iface: 'Gi0/2', via: '10.0.13.2' },
        { to: '172.16.1.0/24', iface: 'Gi0/2', via: '10.0.13.2' },
        { to: '172.16.1.0/24', via: '10.0.12.2', learned: { protocol: 'ospf', metric: 3 } },
        { to: '172.16.1.128/25', via: '10.0.12.2', learned: { protocol: 'ospf', metric: 2 } },
      ],
    ),
    r(
      'R2',
      560,
      110,
      [
        { id: 'Gi0/0', mac: '00:1e:7a:a2:00:00', ip: '10.0.12.2/30' },
        { id: 'Gi0/1', mac: '00:1e:7a:a2:00:01', ip: '10.0.23.1/30' },
        { id: 'Lo1', mac: '00:1e:7a:a2:00:0f', ip: '198.51.100.7/24' },
        { id: 'Lo2', mac: '00:1e:7a:a2:00:0e', ip: '172.16.1.200/25' },
      ],
      [
        { to: '0.0.0.0/0', via: '10.0.12.1' },
        { to: '172.16.1.0/24', via: '10.0.23.2' },
        { to: '172.16.9.0/24', via: '10.0.23.2' },
      ],
    ),
    r(
      'R3',
      560,
      350,
      [
        { id: 'Gi0/0', mac: '00:1e:7a:a3:00:00', ip: '10.0.13.2/30' },
        { id: 'Gi0/1', mac: '00:1e:7a:a3:00:01', ip: '10.0.23.2/30' },
        { id: 'Lo1', mac: '00:1e:7a:a3:00:0f', ip: '172.16.1.5/24' },
        { id: 'Lo2', mac: '00:1e:7a:a3:00:0e', ip: '172.16.9.9/24' },
      ],
      [
        { to: '0.0.0.0/0', via: '10.0.13.1' },
        { to: '0.0.0.0/0', via: '10.0.23.1', ad: 5 },
      ],
    ),
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L2', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'R2', iface: 'Gi0/0' } },
    { id: 'L3', a: { device: 'R1', iface: 'Gi0/2' }, b: { device: 'R3', iface: 'Gi0/0' } },
    { id: 'L4', a: { device: 'R2', iface: 'Gi0/1' }, b: { device: 'R3', iface: 'Gi0/1' } },
  ],
};
