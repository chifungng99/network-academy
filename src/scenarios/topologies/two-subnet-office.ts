import type { Topology } from '@/engine';

/**
 * Two subnets joined by a router: the user LAN 192.168.10.0/24 (PC-A, PC-B on SW1) and the
 * server LAN 192.168.20.0/24 (SRV1 on SW2). R1's interfaces are each subnet's default gateway (.1).
 *
 * Teaching aid: host MACs end in the hex of their IP's last octet (.10 → 0a); R1's MACs end in
 * a1:00:00 (Gi0/0) and a1:00:01 (Gi0/1). MAC addresses are fictional.
 */
export const twoSubnetOffice: Topology = {
  id: 'two-subnet-office',
  name: 'Two-subnet office',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop',
      position: { x: 90, y: 345 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'PC-B',
      kind: 'host',
      label: 'PC-B',
      model: 'Windows 11 desktop',
      position: { x: 280, y: 345 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:14', ip: '192.168.10.20/24' }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch (user LAN)',
      position: { x: 185, y: 165 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:51:00:18' },
      ],
    },
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Branch router (Cisco IOS XE style)',
      position: { x: 400, y: 95 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00', ip: '192.168.10.1/24' },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '192.168.20.1/24' },
      ],
    },
    {
      id: 'SW2',
      kind: 'switch',
      label: 'SW2',
      model: 'Access switch (server LAN)',
      position: { x: 615, y: 165 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:52:00:01' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:52:00:18' },
      ],
    },
    {
      id: 'SRV1',
      kind: 'server',
      label: 'SRV1',
      model: 'File server',
      position: { x: 615, y: 345 },
      gateway: '192.168.20.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:20:00:0a', ip: '192.168.20.10/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'PC-B', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
    { id: 'L3', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L4', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'SW2', iface: 'Gi1/0/24' } },
    { id: 'L5', a: { device: 'SRV1', iface: 'eth0' }, b: { device: 'SW2', iface: 'Gi1/0/1' } },
  ],
};
