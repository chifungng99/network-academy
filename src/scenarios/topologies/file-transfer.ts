import type { Topology } from '@/engine';

/**
 * A laptop uploading a file to a server on the same LAN. The server runs a simple file receiver
 * (tcp-sink) on TCP 9000. Private addresses (RFC 1918); MAC addresses are fictional.
 */
export const fileTransfer: Topology = {
  id: 'file-transfer',
  name: 'A file upload over TCP',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop',
      position: { x: 120, y: 230 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch',
      position: { x: 400, y: 230 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02' },
      ],
    },
    {
      id: 'SRV1',
      kind: 'server',
      label: 'SRV1',
      model: 'File server',
      position: { x: 680, y: 230 },
      gateway: '192.168.10.1',
      services: [{ type: 'tcp-sink', port: 9000 }],
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:64', ip: '192.168.10.100/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'SW1', iface: 'Gi1/0/2' }, b: { device: 'SRV1', iface: 'eth0' } },
  ],
};
