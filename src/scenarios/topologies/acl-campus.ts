import type { Topology } from '@/engine';

/**
 * One router joining three LANs: staff users, guests and servers. Each PC is cabled straight to
 * its router interface to keep traces short (in reality each LAN would have a switch).
 * Private addresses (RFC 1918); MAC addresses are fictional.
 */
export const aclCampus: Topology = {
  id: 'acl-campus',
  name: 'Users, guests and servers on one router',
  devices: [
    {
      id: 'PC-U',
      kind: 'host',
      label: 'PC-U',
      model: 'Staff laptop',
      position: { x: 80, y: 90 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'PC-G',
      kind: 'host',
      label: 'PC-G',
      model: 'Guest laptop',
      position: { x: 80, y: 330 },
      gateway: '192.168.20.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:20:00:0a', ip: '192.168.20.10/24' }],
    },
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Branch router',
      position: { x: 330, y: 210 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00', ip: '192.168.10.1/24' },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '192.168.20.1/24' },
        { id: 'Gi0/2', mac: '00:1e:7a:a1:00:02', ip: '192.168.30.1/24' },
      ],
    },
    {
      id: 'SRV1',
      kind: 'server',
      label: 'SRV1',
      model: 'File and web server',
      position: { x: 590, y: 210 },
      gateway: '192.168.30.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:30:00:0a', ip: '192.168.30.10/24' }],
      services: [{ type: 'http', port: 80, site: 'intranet.corp.example' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-U', iface: 'eth0' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L2', a: { device: 'PC-G', iface: 'eth0' }, b: { device: 'R1', iface: 'Gi0/1' } },
    { id: 'L3', a: { device: 'R1', iface: 'Gi0/2' }, b: { device: 'SRV1', iface: 'eth0' } },
  ],
};
