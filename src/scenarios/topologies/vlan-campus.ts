import type { Topology } from '@/engine';

/**
 * Two access switches joined by an 802.1Q trunk, with VLAN 10 (Staff) and VLAN 20 (Guest) on
 * both, and R1 routing between them over a second trunk ("router-on-a-stick", subinterfaces
 * Gi0/0.10 and Gi0/0.20). Private addresses; MAC addresses are fictional.
 */
export const vlanCampus: Topology = {
  id: 'vlan-campus',
  name: 'Two switches, two VLANs, router-on-a-stick',
  devices: [
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Router-on-a-stick (802.1Q subinterfaces)',
      position: { x: 230, y: 70 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00' },
        { id: 'Gi0/0.10', mac: '00:1e:7a:a1:00:00', parent: 'Gi0/0', vlan: 10, ip: '192.168.10.1/24' },
        { id: 'Gi0/0.20', mac: '00:1e:7a:a1:00:00', parent: 'Gi0/0', vlan: 20, ip: '192.168.20.1/24' },
      ],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch, floor 1',
      position: { x: 230, y: 210 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01', vlan: 10 },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02', vlan: 20 },
        { id: 'Gi1/0/3', mac: '00:1e:7a:51:00:03', vlan: 1 },
        { id: 'Gi1/0/23', mac: '00:1e:7a:51:00:17', mode: 'trunk', allowedVlans: [1, 10, 20] },
        { id: 'Gi1/0/24', mac: '00:1e:7a:51:00:18', mode: 'trunk', allowedVlans: [10, 20] },
      ],
    },
    {
      id: 'SW2',
      kind: 'switch',
      label: 'SW2',
      model: 'Access switch, floor 2',
      position: { x: 560, y: 210 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:52:00:01', vlan: 10 },
        { id: 'Gi1/0/2', mac: '00:1e:7a:52:00:02', vlan: 20 },
        { id: 'Gi1/0/23', mac: '00:1e:7a:52:00:17', mode: 'trunk', allowedVlans: [1, 10, 20] },
      ],
    },
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Staff laptop (VLAN 10)',
      position: { x: 110, y: 370 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0b', ip: '192.168.10.11/24' }],
    },
    {
      id: 'PC-B',
      kind: 'host',
      label: 'PC-B',
      model: 'Guest laptop (VLAN 20)',
      position: { x: 330, y: 370 },
      gateway: '192.168.20.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:20:00:0b', ip: '192.168.20.11/24' }],
    },
    {
      id: 'PC-C',
      kind: 'host',
      label: 'PC-C',
      model: 'Staff desktop (VLAN 10)',
      position: { x: 470, y: 370 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0c', ip: '192.168.10.12/24' }],
    },
    {
      id: 'PC-D',
      kind: 'host',
      label: 'PC-D',
      model: 'Guest kiosk (VLAN 20)',
      position: { x: 680, y: 370 },
      gateway: '192.168.20.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:20:00:0c', ip: '192.168.20.12/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'R1', iface: 'Gi0/0' }, b: { device: 'SW1', iface: 'Gi1/0/24' } },
    { id: 'L2', a: { device: 'SW1', iface: 'Gi1/0/23' }, b: { device: 'SW2', iface: 'Gi1/0/23' } },
    { id: 'L3', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L4', a: { device: 'PC-B', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
    { id: 'L5', a: { device: 'PC-C', iface: 'eth0' }, b: { device: 'SW2', iface: 'Gi1/0/1' } },
    { id: 'L6', a: { device: 'PC-D', iface: 'eth0' }, b: { device: 'SW2', iface: 'Gi1/0/2' } },
  ],
};
