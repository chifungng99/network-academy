import type { Topology } from '@/engine';

/**
 * A user LAN (192.168.10.0/24) whose PCs get their addresses from a central DHCP server on a
 * server subnet (10.0.50.0/24). R1 relays DHCP between them (ip helper-address).
 * Private addresses (RFC 1918); MAC addresses are fictional.
 */
export const dhcpCampus: Topology = {
  id: 'dhcp-campus',
  name: 'A LAN with a central DHCP server',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop (DHCP client)',
      position: { x: 70, y: 230 },
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', dhcp: true }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch',
      position: { x: 230, y: 230 },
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
      model: 'Router (DHCP relay)',
      position: { x: 420, y: 230 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00', ip: '192.168.10.1/24', helperAddress: '10.0.50.10' },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '10.0.50.1/24' },
      ],
    },
    {
      id: 'DHCP1',
      kind: 'server',
      label: 'DHCP1',
      model: 'DHCP and DNS server',
      position: { x: 620, y: 230 },
      gateway: '10.0.50.1',
      services: [
        {
          type: 'dhcp-server',
          scopes: [
            {
              network: '192.168.10.0/24',
              start: '192.168.10.100',
              end: '192.168.10.199',
              gateway: '192.168.10.1',
              dns: '10.0.50.10',
              leaseSeconds: 86400,
            },
          ],
        },
      ],
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:50:00:10', ip: '10.0.50.10/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L3', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'DHCP1', iface: 'eth0' } },
  ],
};
