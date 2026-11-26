import type { Topology } from '@/engine';

/**
 * A LAN with two gateway routers sharing virtual IP 192.168.10.1 with HSRP group 1, both uplinked
 * to R3 with OSPF. PC-A uses the virtual IP as its default gateway. R1 has priority 110 and
 * preempt; R2 the default 100. Private addresses (RFC 1918); MAC addresses are fictional except
 * the HSRP virtual MAC, which is defined by the protocol (0000.0c07.ac01 for group 1).
 */
export const hsrpLan: Topology = {
  id: 'hsrp-lan',
  name: 'Two gateways with HSRP',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop',
      position: { x: 60, y: 230 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch',
      position: { x: 210, y: 230 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02' },
        { id: 'Gi1/0/3', mac: '00:1e:7a:51:00:03' },
      ],
    },
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Gateway router (priority 110)',
      position: { x: 380, y: 120 },
      ospf: { routerId: '10.255.0.1' },
      interfaces: [
        {
          id: 'Gi0/0',
          mac: '00:1e:7a:a1:00:00',
          ip: '192.168.10.2/24',
          ospf: { passive: true },
          hsrp: { group: 1, vip: '192.168.10.1', priority: 110, preempt: true },
        },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '10.0.13.1/30', ospf: { network: 'point-to-point' } },
      ],
    },
    {
      id: 'R2',
      kind: 'router',
      label: 'R2',
      model: 'Gateway router (priority 100)',
      position: { x: 380, y: 340 },
      ospf: { routerId: '10.255.0.2' },
      interfaces: [
        {
          id: 'Gi0/0',
          mac: '00:1e:7a:a2:00:00',
          ip: '192.168.10.3/24',
          ospf: { passive: true },
          hsrp: { group: 1, vip: '192.168.10.1' },
        },
        { id: 'Gi0/1', mac: '00:1e:7a:a2:00:01', ip: '10.0.23.1/30', ospf: { network: 'point-to-point' } },
      ],
    },
    {
      id: 'R3',
      kind: 'router',
      label: 'R3',
      model: 'Core router',
      position: { x: 560, y: 230 },
      ospf: { routerId: '10.255.0.3' },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a3:00:00', ip: '10.0.13.2/30', ospf: { network: 'point-to-point' } },
        { id: 'Gi0/1', mac: '00:1e:7a:a3:00:01', ip: '10.0.23.2/30', ospf: { network: 'point-to-point' } },
        { id: 'Gi0/2', mac: '00:1e:7a:a3:00:02', ip: '192.168.30.1/24', ospf: { passive: true } },
      ],
    },
    {
      id: 'SRV1',
      kind: 'server',
      label: 'SRV1',
      model: 'Application server',
      position: { x: 720, y: 230 },
      gateway: '192.168.30.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:30:00:10', ip: '192.168.30.10/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'R1', iface: 'Gi0/0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
    { id: 'L3', a: { device: 'R2', iface: 'Gi0/0' }, b: { device: 'SW1', iface: 'Gi1/0/3' } },
    { id: 'L4', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'R3', iface: 'Gi0/0' } },
    { id: 'L5', a: { device: 'R2', iface: 'Gi0/1' }, b: { device: 'R3', iface: 'Gi0/1' } },
    { id: 'L6', a: { device: 'R3', iface: 'Gi0/2' }, b: { device: 'SRV1', iface: 'eth0' } },
  ],
};
