import type { Topology } from '@/engine';

/**
 * PC-A, R1, R2, R3, SRV1 in a line: three routed hops, dual-stack, with static routes in both
 * directions. IPv6 static routes use the neighbouring router's link-local address as next hop.
 * Private and documentation addresses (RFC 1918, RFC 3849); MAC addresses are fictional.
 */
export const routerChain: Topology = {
  id: 'router-chain',
  name: 'Three routers in a chain',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop',
      position: { x: 60, y: 230 },
      gateway: '192.168.1.1',
      interfaces: [
        {
          id: 'eth0',
          mac: '00:1a:a0:10:00:0a',
          ip: '192.168.1.10/24',
          ipv6: { addresses: ['2001:db8:1::10/64'], defaultRouter: 'fe80::1' },
        },
      ],
    },
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Branch router',
      position: { x: 230, y: 230 },
      interfaces: [
        {
          id: 'Gi0/0',
          mac: '00:1e:7a:a1:00:00',
          ip: '192.168.1.1/24',
          ipv6: { addresses: ['2001:db8:1::1/64'], linkLocal: 'fe80::1' },
        },
        {
          id: 'Gi0/1',
          mac: '00:1e:7a:a1:00:01',
          ip: '10.0.12.1/30',
          ipv6: { addresses: ['2001:db8:12::1/64'], linkLocal: 'fe80::1' },
        },
      ],
      routes: [{ to: '0.0.0.0/0', via: '10.0.12.2' }],
      routes6: [{ to: '::/0', via: 'fe80::2', iface: 'Gi0/1' }],
    },
    {
      id: 'R2',
      kind: 'router',
      label: 'R2',
      model: 'Core router',
      position: { x: 400, y: 230 },
      interfaces: [
        {
          id: 'Gi0/0',
          mac: '00:1e:7a:a2:00:00',
          ip: '10.0.12.2/30',
          ipv6: { addresses: ['2001:db8:12::2/64'], linkLocal: 'fe80::2' },
        },
        {
          id: 'Gi0/1',
          mac: '00:1e:7a:a2:00:01',
          ip: '10.0.23.1/30',
          ipv6: { addresses: ['2001:db8:23::2/64'], linkLocal: 'fe80::2' },
        },
      ],
      routes: [
        { to: '192.168.1.0/24', via: '10.0.12.1' },
        { to: '192.168.30.0/24', via: '10.0.23.2' },
      ],
      routes6: [
        { to: '2001:db8:1::/64', via: 'fe80::1', iface: 'Gi0/0' },
        { to: '2001:db8:30::/64', via: 'fe80::3', iface: 'Gi0/1' },
      ],
    },
    {
      id: 'R3',
      kind: 'router',
      label: 'R3',
      model: 'Data-centre router',
      position: { x: 570, y: 230 },
      interfaces: [
        {
          id: 'Gi0/0',
          mac: '00:1e:7a:a3:00:00',
          ip: '10.0.23.2/30',
          ipv6: { addresses: ['2001:db8:23::3/64'], linkLocal: 'fe80::3' },
        },
        {
          id: 'Gi0/1',
          mac: '00:1e:7a:a3:00:01',
          ip: '192.168.30.1/24',
          ipv6: { addresses: ['2001:db8:30::1/64'], linkLocal: 'fe80::1' },
        },
      ],
      routes: [{ to: '192.168.1.0/24', via: '10.0.23.1' }],
      routes6: [{ to: '::/0', via: 'fe80::2', iface: 'Gi0/0' }],
    },
    {
      id: 'SRV1',
      kind: 'server',
      label: 'SRV1',
      model: 'Application server',
      position: { x: 740, y: 230 },
      gateway: '192.168.30.1',
      interfaces: [
        {
          id: 'eth0',
          mac: '00:1a:a0:30:00:10',
          ip: '192.168.30.10/24',
          ipv6: { addresses: ['2001:db8:30::10/64'], defaultRouter: 'fe80::1' },
        },
      ],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L2', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'R2', iface: 'Gi0/0' } },
    { id: 'L3', a: { device: 'R2', iface: 'Gi0/1' }, b: { device: 'R3', iface: 'Gi0/0' } },
    { id: 'L4', a: { device: 'R3', iface: 'Gi0/1' }, b: { device: 'SRV1', iface: 'eth0' } },
  ],
};
