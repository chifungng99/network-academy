import type { Topology } from '@/engine';

/** A PC and a web server on the same LAN — the simplest setting for watching TCP. MACs are fictional. */
export const officeWeb: Topology = {
  id: 'office-web',
  name: 'Office LAN with a web server',
  devices: [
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
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch (Layer 2)',
      position: { x: 400, y: 120 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02' },
      ],
    },
    {
      id: 'WEB1',
      kind: 'server',
      label: 'WEB1',
      model: 'Intranet web server (Linux, nginx)',
      position: { x: 660, y: 330 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:50', ip: '192.168.10.80/24' }],
      services: [{ type: 'http', port: 80, site: 'intranet.corp.example' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'WEB1', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
  ],
};
