import type { AclSpec, DnsRecord, Topology } from '@/engine';

const CORP_ZONE: DnsRecord[] = [
  { name: 'corp.example', type: 'NS', ttl: 86400, data: 'dns1.corp.example' },
  { name: 'dns1.corp.example', type: 'A', ttl: 86400, data: '192.168.30.53' },
  { name: 'intranet.corp.example', type: 'A', ttl: 3600, data: '192.168.30.80' },
];

/** Guests may use the internet but nothing internal: the policy, as an extended ACL inbound on VLAN 20. */
export const GUEST_IN: AclSpec = {
  name: 'GUEST-IN',
  type: 'extended',
  entries: [
    { action: 'deny', protocol: 'ip', src: '192.168.20.0 0.0.0.255', dst: '192.168.0.0 0.0.255.255' },
    { action: 'permit', protocol: 'ip', src: 'any', dst: 'any' },
  ],
};

/**
 * A small segmented enterprise: staff, guest and server VLANs on one access switch, routed by R1
 * (router-on-a-stick), which also enforces the guest policy and translates everything to its one
 * public address (PAT) towards the ISP. Private (RFC 1918) inside, documentation (RFC 5737)
 * outside; MAC addresses are fictional.
 */
export const enterpriseReference: Topology = {
  id: 'enterprise-reference',
  name: 'Segmented enterprise: staff, guests, servers and the internet',
  devices: [
    {
      id: 'PC-S',
      kind: 'host',
      label: 'PC-S',
      model: 'Staff laptop (VLAN 10)',
      position: { x: 90, y: 390 },
      gateway: '192.168.10.1',
      dns: '192.168.30.53',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:15', ip: '192.168.10.21/24' }],
    },
    {
      id: 'PC-G',
      kind: 'host',
      label: 'PC-G',
      model: 'Guest laptop (VLAN 20)',
      position: { x: 250, y: 390 },
      gateway: '192.168.20.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:20:00:15', ip: '192.168.20.21/24' }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch',
      position: { x: 300, y: 240 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01', vlan: 10 },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02', vlan: 20 },
        { id: 'Gi1/0/11', mac: '00:1e:7a:51:00:0b', vlan: 30 },
        { id: 'Gi1/0/12', mac: '00:1e:7a:51:00:0c', vlan: 30 },
        { id: 'Gi1/0/24', mac: '00:1e:7a:51:00:18', mode: 'trunk', allowedVlans: [10, 20, 30] },
      ],
    },
    {
      id: 'DNS1',
      kind: 'server',
      label: 'DNS1',
      model: 'DNS server (VLAN 30)',
      position: { x: 430, y: 390 },
      gateway: '192.168.30.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:30:00:35', ip: '192.168.30.53/24' }],
      services: [{ type: 'dns-authoritative', zone: 'corp.example', records: CORP_ZONE }],
    },
    {
      id: 'WEB1',
      kind: 'server',
      label: 'WEB1',
      model: 'Intranet web server (VLAN 30)',
      position: { x: 570, y: 390 },
      gateway: '192.168.30.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:30:00:50', ip: '192.168.30.80/24' }],
      services: [{ type: 'http', port: 80, site: 'intranet.corp.example' }],
    },
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Branch router: inter-VLAN routing, ACL, PAT',
      position: { x: 300, y: 90 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00' },
        { id: 'Gi0/0.10', mac: '00:1e:7a:a1:00:00', parent: 'Gi0/0', vlan: 10, ip: '192.168.10.1/24' },
        {
          id: 'Gi0/0.20',
          mac: '00:1e:7a:a1:00:00',
          parent: 'Gi0/0',
          vlan: 20,
          ip: '192.168.20.1/24',
          accessGroup: { in: 'GUEST-IN' },
        },
        { id: 'Gi0/0.30', mac: '00:1e:7a:a1:00:00', parent: 'Gi0/0', vlan: 30, ip: '192.168.30.1/24' },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '203.0.113.2/30' },
      ],
      routes: [{ to: '0.0.0.0/0', via: '203.0.113.1' }],
      acls: [GUEST_IN],
      nat: { inside: ['Gi0/0.10', 'Gi0/0.20', 'Gi0/0.30'], outside: 'Gi0/1' },
    },
    {
      id: 'ISP1',
      kind: 'router',
      label: 'ISP1',
      model: 'ISP router',
      position: { x: 560, y: 90 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:b1:00:00', ip: '203.0.113.1/30' },
        { id: 'Gi0/1', mac: '00:1e:7a:b1:00:01', ip: '198.51.100.1/24' },
      ],
    },
    {
      id: 'EXT',
      kind: 'server',
      label: 'EXT',
      model: 'Public web server (internet)',
      position: { x: 760, y: 240 },
      gateway: '198.51.100.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:64:00:50', ip: '198.51.100.80/24' }],
      services: [{ type: 'http', port: 80, site: 'www.example.com' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-S', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'PC-G', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
    { id: 'L3', a: { device: 'DNS1', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/11' } },
    { id: 'L4', a: { device: 'WEB1', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/12' } },
    { id: 'L5', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L6', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'ISP1', iface: 'Gi0/0' } },
    { id: 'L7', a: { device: 'ISP1', iface: 'Gi0/1' }, b: { device: 'EXT', iface: 'eth0' } },
  ],
};
