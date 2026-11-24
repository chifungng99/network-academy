import type { DnsRecord, Topology } from '@/engine';

/**
 * An office behind a NAT router, connected through an ISP to a simplified "internet" segment.
 * All public addresses come from documentation ranges (RFC 5737): 203.0.113.0/24 for the office's
 * ISP link and 198.51.100.0/24 for internet servers. Real root and TLD servers have other
 * addresses (a.root-servers.net is 198.41.0.4) and are spread across the world, behind many routers.
 */

const ROOT_ZONE: DnsRecord[] = [
  { name: 'com', type: 'NS', ttl: 172800, data: 'a.gtld-servers.net' },
  { name: 'a.gtld-servers.net', type: 'A', ttl: 172800, data: '198.51.100.20' },
];

const COM_ZONE: DnsRecord[] = [
  { name: 'example.com', type: 'NS', ttl: 172800, data: 'ns1.example.com' },
  { name: 'ns1.example.com', type: 'A', ttl: 172800, data: '198.51.100.30' },
];

const EXAMPLE_ZONE: DnsRecord[] = [
  { name: 'example.com', type: 'NS', ttl: 86400, data: 'ns1.example.com' },
  { name: 'ns1.example.com', type: 'A', ttl: 86400, data: '198.51.100.30' },
  { name: 'www.example.com', type: 'A', ttl: 3600, data: '198.51.100.80' },
];

const r1 = {
  id: 'R1',
  kind: 'router' as const,
  label: 'R1',
  model: 'Office edge router (NAT/PAT)',
  position: { x: 285, y: 95 },
  interfaces: [
    { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00', ip: '192.168.10.1/24' },
    { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '203.0.113.2/30' },
  ],
  routes: [{ to: '0.0.0.0/0', via: '203.0.113.1' }],
  nat: { inside: ['Gi0/0'], outside: 'Gi0/1' },
};

const isp = {
  id: 'ISP1',
  kind: 'router' as const,
  label: 'ISP1',
  model: 'ISP router',
  position: { x: 515, y: 95 },
  interfaces: [
    { id: 'Gi0/0', mac: '00:1e:7a:b1:00:00', ip: '203.0.113.1/30' },
    { id: 'Gi0/1', mac: '00:1e:7a:b1:00:01', ip: '198.51.100.1/24' },
  ],
};

const swNet = (ports: string[]) => ({
  id: 'NET',
  kind: 'switch' as const,
  label: 'Internet',
  model: 'Stand-in for the internet: many networks and routers in reality',
  position: { x: 640, y: 195 },
  interfaces: ports.map((p, i) => ({ id: p, mac: `00:1e:7a:c1:00:${String(i + 1).padStart(2, '0')}` })),
});

/** Office with a recursive DNS resolver, plus root, .com and example.com name servers. */
export const officeDns: Topology = {
  id: 'office-dns',
  name: 'Office DNS and the DNS hierarchy',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop',
      position: { x: 75, y: 350 },
      gateway: '192.168.10.1',
      dns: '192.168.10.53',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'RES1',
      kind: 'server',
      label: 'RES1',
      model: 'Office DNS resolver (recursive)',
      position: { x: 235, y: 350 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:35', ip: '192.168.10.53/24' }],
      services: [{ type: 'dns-recursive', rootHints: ['198.51.100.10'] }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Office access switch',
      position: { x: 155, y: 195 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:51:00:18' },
      ],
    },
    r1,
    isp,
    swNet(['Gi0/1', 'Gi0/2', 'Gi0/3', 'Gi0/24']),
    {
      id: 'ROOT',
      kind: 'server',
      label: 'ROOT',
      model: 'Root name server (illustrative address)',
      position: { x: 535, y: 360 },
      gateway: '198.51.100.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:64:00:0a', ip: '198.51.100.10/24' }],
      services: [{ type: 'dns-authoritative', zone: '', records: ROOT_ZONE }],
    },
    {
      id: 'TLD',
      kind: 'server',
      label: '.COM',
      model: '.com TLD name server (illustrative address)',
      position: { x: 640, y: 385 },
      gateway: '198.51.100.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:64:00:14', ip: '198.51.100.20/24' }],
      services: [{ type: 'dns-authoritative', zone: 'com', records: COM_ZONE }],
    },
    {
      id: 'AUTH',
      kind: 'server',
      label: 'NS1',
      model: 'Authoritative server for example.com',
      position: { x: 735, y: 360 },
      gateway: '198.51.100.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:64:00:1e', ip: '198.51.100.30/24' }],
      services: [{ type: 'dns-authoritative', zone: 'example.com', records: EXAMPLE_ZONE }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'RES1', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
    { id: 'L3', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L4', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'ISP1', iface: 'Gi0/0' } },
    { id: 'L5', a: { device: 'ISP1', iface: 'Gi0/1' }, b: { device: 'NET', iface: 'Gi0/24' } },
    { id: 'L6', a: { device: 'ROOT', iface: 'eth0' }, b: { device: 'NET', iface: 'Gi0/1' } },
    { id: 'L7', a: { device: 'TLD', iface: 'eth0' }, b: { device: 'NET', iface: 'Gi0/2' } },
    { id: 'L8', a: { device: 'AUTH', iface: 'eth0' }, b: { device: 'NET', iface: 'Gi0/3' } },
  ],
};

/** Two office PCs behind PAT, a public web server, and an outside host. */
export const officeNat: Topology = {
  id: 'office-nat',
  name: 'Office behind NAT/PAT',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop',
      position: { x: 75, y: 350 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'PC-B',
      kind: 'host',
      label: 'PC-B',
      model: 'Windows 11 desktop',
      position: { x: 235, y: 350 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:14', ip: '192.168.10.20/24' }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Office access switch',
      position: { x: 155, y: 195 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:51:00:18' },
      ],
    },
    r1,
    isp,
    swNet(['Gi0/1', 'Gi0/2', 'Gi0/24']),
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
      model: 'Someone else on the internet',
      position: { x: 730, y: 360 },
      gateway: '198.51.100.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:64:00:42', ip: '198.51.100.66/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'PC-B', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
    { id: 'L3', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L4', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'ISP1', iface: 'Gi0/0' } },
    { id: 'L5', a: { device: 'ISP1', iface: 'Gi0/1' }, b: { device: 'NET', iface: 'Gi0/24' } },
    { id: 'L6', a: { device: 'WEB1', iface: 'eth0' }, b: { device: 'NET', iface: 'Gi0/1' } },
    { id: 'L7', a: { device: 'EXT1', iface: 'eth0' }, b: { device: 'NET', iface: 'Gi0/2' } },
  ],
};
