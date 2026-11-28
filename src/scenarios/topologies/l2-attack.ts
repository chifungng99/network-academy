import type { Topology } from '@/engine';

/**
 * An access LAN with a victim and an attacker, both getting their addresses from DHCP, behind a
 * router that relays DHCP to a central server (which also hosts the intranet web site). SW1 runs
 * DHCP snooping, trusting only its uplink. Private addresses (RFC 1918); MACs are fictional.
 */
export const l2Attack: Topology = {
  id: 'l2-attack',
  name: 'An access LAN with an attacker on it',
  devices: [
    {
      id: 'PC-V',
      kind: 'host',
      label: 'PC-V',
      model: 'Staff laptop (DHCP client)',
      position: { x: 70, y: 120 },
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', dhcp: true }],
    },
    {
      id: 'MALLORY',
      kind: 'host',
      label: 'MALLORY',
      model: 'Attacker’s laptop (DHCP client, IP forwarding on)',
      position: { x: 70, y: 340 },
      ipForward: true,
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:66:00:0e', dhcp: true }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch (DHCP snooping)',
      position: { x: 250, y: 230 },
      dhcpSnooping: { trusted: ['Gi1/0/24'] },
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
      model: 'Router (default gateway, DHCP relay)',
      position: { x: 440, y: 230 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00', ip: '192.168.10.1/24', helperAddress: '10.0.50.10' },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '10.0.50.1/24' },
      ],
    },
    {
      id: 'SRV1',
      kind: 'server',
      label: 'SRV1',
      model: 'DHCP server and intranet web site',
      position: { x: 640, y: 230 },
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
        { type: 'http', port: 80, site: 'intranet.corp.example' },
      ],
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:50:00:10', ip: '10.0.50.10/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-V', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'MALLORY', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
    { id: 'L3', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L4', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'SRV1', iface: 'eth0' } },
  ],
};
