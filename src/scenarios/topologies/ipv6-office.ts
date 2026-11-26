import type { Topology } from '@/engine';

/**
 * An IPv6 office: two /64s from the documentation prefix 2001:db8::/32 (RFC 3849), joined by R1.
 * R1 uses fe80::1 as its link-local address on both interfaces (common practice: it makes the
 * default gateway easy to recognise). MAC addresses are fictional.
 */
export const ipv6Office: Topology = {
  id: 'ipv6-office',
  name: 'IPv6 office with SLAAC',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Laptop joining the network (SLAAC)',
      position: { x: 90, y: 350 },
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ipv6: { slaac: true } }],
    },
    {
      id: 'PC-B',
      kind: 'host',
      label: 'PC-B',
      model: 'Desktop, already configured',
      position: { x: 300, y: 350 },
      interfaces: [
        {
          id: 'eth0',
          mac: '00:1a:a0:10:00:14',
          ipv6: { addresses: ['2001:db8:10::20/64'], defaultRouter: 'fe80::1' },
        },
      ],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch',
      position: { x: 195, y: 180 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02' },
        { id: 'Gi1/0/3', mac: '00:1e:7a:51:00:03' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:51:00:18' },
      ],
    },
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Router (IPv6 unicast routing on)',
      position: { x: 430, y: 90 },
      interfaces: [
        {
          id: 'Gi0/0',
          mac: '00:1e:7a:a1:00:00',
          ipv6: { addresses: ['2001:db8:10::1/64'], linkLocal: 'fe80::1', advertise: true },
        },
        {
          id: 'Gi0/1',
          mac: '00:1e:7a:a1:00:01',
          ipv6: { addresses: ['2001:db8:20::1/64'], linkLocal: 'fe80::1', advertise: true },
        },
      ],
    },
    {
      id: 'SW2',
      kind: 'switch',
      label: 'SW2',
      model: 'Server switch',
      position: { x: 640, y: 180 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:52:00:01' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:52:00:18' },
      ],
    },
    {
      id: 'SRV1',
      kind: 'server',
      label: 'SRV1',
      model: 'Server, static address',
      position: { x: 640, y: 350 },
      interfaces: [
        {
          id: 'eth0',
          mac: '00:1a:a0:20:00:0a',
          ipv6: { addresses: ['2001:db8:20::10/64'], defaultRouter: 'fe80::1' },
        },
      ],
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
