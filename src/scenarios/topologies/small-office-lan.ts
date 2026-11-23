import type { Topology } from '@/engine';

/**
 * Three PCs on one access switch, all in subnet 192.168.10.0/24 (switch ports in the
 * default VLAN 1 — the VLAN number is not important until Module 07).
 *
 * Teaching aid: each PC's MAC address ends in the hex form of its IP's last octet
 * (.10 → 0a, .20 → 14, .30 → 1e). MAC addresses are fictional.
 */
export const smallOfficeLan: Topology = {
  id: 'small-office-lan',
  name: 'Small office LAN',
  devices: [
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch (Layer 2)',
      position: { x: 400, y: 110 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02' },
        { id: 'Gi1/0/3', mac: '00:1e:7a:51:00:03' },
        { id: 'Gi1/0/4', mac: '00:1e:7a:51:00:04' },
      ],
    },
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop',
      position: { x: 140, y: 330 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'PC-B',
      kind: 'host',
      label: 'PC-B',
      model: 'Windows 11 desktop',
      position: { x: 400, y: 360 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:14', ip: '192.168.10.20/24' }],
    },
    {
      id: 'PC-C',
      kind: 'host',
      label: 'PC-C',
      model: 'Windows 11 desktop',
      position: { x: 660, y: 330 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:1e', ip: '192.168.10.30/24' }],
    },
  ],
  links: [
    {
      id: 'L1',
      a: { device: 'PC-A', iface: 'eth0' },
      b: { device: 'SW1', iface: 'Gi1/0/1' },
      medium: 'copper',
    },
    {
      id: 'L2',
      a: { device: 'PC-B', iface: 'eth0' },
      b: { device: 'SW1', iface: 'Gi1/0/2' },
      medium: 'copper',
    },
    {
      id: 'L3',
      a: { device: 'PC-C', iface: 'eth0' },
      b: { device: 'SW1', iface: 'Gi1/0/3' },
      medium: 'copper',
    },
  ],
};
