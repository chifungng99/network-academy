import type { Topology } from '@/engine';

/**
 * An office whose ISP has routed it a small public block, 203.0.113.16/28, as well as the
 * point-to-point link 203.0.113.0/30. R1 uses it for static NAT (the public web server) and a
 * dynamic NAT pool (everyone else). Documentation and private addresses only (RFC 5737, RFC 1918);
 * MAC addresses are fictional.
 */
const host = (id: string, n: number, x: number, model: string) => ({
  id,
  kind: 'host' as const,
  label: id,
  model,
  position: { x, y: 350 },
  gateway: '192.168.10.1',
  interfaces: [
    { id: 'eth0', mac: `00:1a:a0:10:00:${n.toString(16).padStart(2, '0')}`, ip: `192.168.10.${n}/24` },
  ],
});

export const officeNatPool: Topology = {
  id: 'office-nat-pool',
  name: 'Office with a public address block: static NAT and a pool',
  devices: [
    host('PC-A', 10, 40, 'Windows 11 laptop'),
    host('PC-B', 20, 140, 'Windows 11 desktop'),
    host('PC-C', 30, 240, 'macOS laptop'),
    {
      id: 'SRV1',
      kind: 'server',
      label: 'SRV1',
      model: 'Company web server (published to the internet)',
      position: { x: 340, y: 350 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:32', ip: '192.168.10.50/24' }],
      services: [{ type: 'http', port: 80, site: 'www.corp.example' }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Office access switch',
      position: { x: 190, y: 205 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02' },
        { id: 'Gi1/0/3', mac: '00:1e:7a:51:00:03' },
        { id: 'Gi1/0/4', mac: '00:1e:7a:51:00:04' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:51:00:18' },
      ],
    },
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Office edge router (NAT)',
      position: { x: 300, y: 95 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00', ip: '192.168.10.1/24' },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '203.0.113.2/30' },
      ],
      routes: [{ to: '0.0.0.0/0', via: '203.0.113.1' }],
      nat: {
        inside: ['Gi0/0'],
        outside: 'Gi0/1',
        staticNat: [{ insideIp: '192.168.10.50', globalIp: '203.0.113.20' }],
        pool: { name: 'OFFICE', addresses: ['203.0.113.17', '203.0.113.18'] },
      },
    },
    {
      id: 'ISP1',
      kind: 'router',
      label: 'ISP1',
      model: 'ISP router',
      position: { x: 520, y: 95 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:b1:00:00', ip: '203.0.113.1/30' },
        { id: 'Gi0/1', mac: '00:1e:7a:b1:00:01', ip: '198.51.100.1/24' },
      ],
      routes: [{ to: '203.0.113.16/28', via: '203.0.113.2' }],
    },
    {
      id: 'NET',
      kind: 'switch',
      label: 'Internet',
      model: 'Stand-in for the internet: many networks and routers in reality',
      position: { x: 640, y: 205 },
      interfaces: [
        { id: 'Gi0/1', mac: '00:1e:7a:c1:00:01' },
        { id: 'Gi0/2', mac: '00:1e:7a:c1:00:02' },
        { id: 'Gi0/24', mac: '00:1e:7a:c1:00:18' },
      ],
    },
    {
      id: 'WEB1',
      kind: 'server',
      label: 'WEB1',
      model: 'Public web server',
      position: { x: 560, y: 360 },
      gateway: '198.51.100.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:64:00:50', ip: '198.51.100.80/24' }],
      services: [{ type: 'http', port: 80, site: 'www.example.com' }],
    },
    {
      id: 'EXT1',
      kind: 'host',
      label: 'EXT1',
      model: 'A customer on the internet',
      position: { x: 730, y: 360 },
      gateway: '198.51.100.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:64:00:42', ip: '198.51.100.66/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'PC-B', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
    { id: 'L3', a: { device: 'PC-C', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/3' } },
    { id: 'L4', a: { device: 'SRV1', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/4' } },
    { id: 'L5', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L6', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'ISP1', iface: 'Gi0/0' } },
    { id: 'L7', a: { device: 'ISP1', iface: 'Gi0/1' }, b: { device: 'NET', iface: 'Gi0/24' } },
    { id: 'L8', a: { device: 'WEB1', iface: 'eth0' }, b: { device: 'NET', iface: 'Gi0/1' } },
    { id: 'L9', a: { device: 'EXT1', iface: 'eth0' }, b: { device: 'NET', iface: 'Gi0/2' } },
  ],
};
