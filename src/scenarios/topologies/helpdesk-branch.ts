import type { DnsRecord, Topology } from '@/engine';

const CORP_ZONE: DnsRecord[] = [
  { name: 'corp.example', type: 'NS', ttl: 86400, data: 'dns1.corp.example' },
  { name: 'dns1.corp.example', type: 'A', ttl: 86400, data: '192.168.30.53' },
  { name: 'intranet.corp.example', type: 'A', ttl: 3600, data: '192.168.30.80' },
];

/**
 * A branch office: a user LAN and a server LAN joined by one router. DNS1 is authoritative for
 * corp.example and is the PCs' DNS server; WEB1 hosts the intranet. Private addresses (RFC 1918);
 * MAC addresses are fictional.
 */
export const helpdeskBranch: Topology = {
  id: 'helpdesk-branch',
  name: 'Branch office: users, servers and one router',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop',
      position: { x: 90, y: 300 },
      gateway: '192.168.10.1',
      dns: '192.168.30.53',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'User access switch',
      position: { x: 230, y: 150 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:51:00:18' },
      ],
    },
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Branch router',
      position: { x: 400, y: 300 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00', ip: '192.168.10.1/24' },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '192.168.30.1/24' },
      ],
    },
    {
      id: 'SW2',
      kind: 'switch',
      label: 'SW2',
      model: 'Server switch',
      position: { x: 570, y: 150 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:52:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:52:00:02' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:52:00:18' },
      ],
    },
    {
      id: 'DNS1',
      kind: 'server',
      label: 'DNS1',
      model: 'DNS server (corp.example)',
      position: { x: 720, y: 90 },
      gateway: '192.168.30.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:30:00:35', ip: '192.168.30.53/24' }],
      services: [{ type: 'dns-authoritative', zone: 'corp.example', records: CORP_ZONE }],
    },
    {
      id: 'WEB1',
      kind: 'server',
      label: 'WEB1',
      model: 'Intranet web server (Linux, nginx)',
      position: { x: 720, y: 330 },
      gateway: '192.168.30.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:30:00:50', ip: '192.168.30.80/24' }],
      services: [{ type: 'http', port: 80, site: 'intranet.corp.example' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L3', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'SW2', iface: 'Gi1/0/24' } },
    { id: 'L4', a: { device: 'SW2', iface: 'Gi1/0/1' }, b: { device: 'DNS1', iface: 'eth0' } },
    { id: 'L5', a: { device: 'SW2', iface: 'Gi1/0/2' }, b: { device: 'WEB1', iface: 'eth0' } },
  ],
};

export { CORP_ZONE };
