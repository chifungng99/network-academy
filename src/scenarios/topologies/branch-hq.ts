import type { DnsRecord, Topology } from '@/engine';

const HQ_ZONE: DnsRecord[] = [
  { name: 'corp.example', type: 'NS', ttl: 86400, data: 'dc1.corp.example' },
  { name: 'dc1.corp.example', type: 'A', ttl: 86400, data: '10.0.50.10' },
  { name: 'expenses.corp.example', type: 'A', ttl: 3600, data: '10.0.60.80' },
];

/**
 * A branch office that depends on head office. Floor 2's access switch (SW1) reaches the comms
 * room switch (SW2) over an 802.1Q trunk (native VLAN 99, an unused VLAN); users are in VLAN 10.
 * The branch router R1 relays DHCP to HQ and has static routes to HQ's two server subnets over
 * the WAN link; R2 at HQ routes back to the branch. DC1 is the DHCP and DNS server; APP1 runs the
 * expenses app. Private addresses (RFC 1918); MAC addresses are fictional.
 */
export const branchHq: Topology = {
  id: 'branch-hq',
  name: 'Branch office and head office',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop (DHCP client)',
      position: { x: 60, y: 300 },
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', dhcp: true }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Floor 2 access switch',
      position: { x: 170, y: 140 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01', vlan: 10 },
        {
          id: 'Gi1/0/24',
          mac: '00:1e:7a:51:00:18',
          mode: 'trunk',
          nativeVlan: 99,
          allowedVlans: [10, 99],
        },
      ],
    },
    {
      id: 'SW2',
      kind: 'switch',
      label: 'SW2',
      model: 'Comms room switch',
      position: { x: 310, y: 300 },
      interfaces: [
        {
          id: 'Gi1/0/24',
          mac: '00:1e:7a:52:00:18',
          mode: 'trunk',
          nativeVlan: 99,
          allowedVlans: [10, 99],
        },
        { id: 'Gi1/0/1', mac: '00:1e:7a:52:00:01', vlan: 10 },
      ],
    },
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Branch router (DHCP relay)',
      position: { x: 450, y: 140 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00', ip: '192.168.10.1/24', helperAddress: '10.0.50.10' },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '10.0.0.1/30' },
      ],
      routes: [
        { to: '10.0.50.0/24', via: '10.0.0.2' },
        { to: '10.0.60.0/24', via: '10.0.0.2' },
      ],
    },
    {
      id: 'R2',
      kind: 'router',
      label: 'R2',
      model: 'Head office router',
      position: { x: 600, y: 300 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a2:00:00', ip: '10.0.0.2/30' },
        { id: 'Gi0/1', mac: '00:1e:7a:a2:00:01', ip: '10.0.50.1/24' },
        { id: 'Gi0/2', mac: '00:1e:7a:a2:00:02', ip: '10.0.60.1/24' },
      ],
      routes: [{ to: '192.168.10.0/24', via: '10.0.0.1' }],
    },
    {
      id: 'DC1',
      kind: 'server',
      label: 'DC1',
      model: 'HQ DHCP and DNS server',
      position: { x: 740, y: 140 },
      gateway: '10.0.50.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:50:00:10', ip: '10.0.50.10/24' }],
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
        { type: 'dns-authoritative', zone: 'corp.example', records: HQ_ZONE },
      ],
    },
    {
      id: 'APP1',
      kind: 'server',
      label: 'APP1',
      model: 'Expenses app (Linux)',
      position: { x: 740, y: 420 },
      gateway: '10.0.60.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:60:00:50', ip: '10.0.60.80/24' }],
      services: [
        { type: 'http', port: 80, site: 'expenses.corp.example' },
        { type: 'tcp-sink', port: 8080 },
      ],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'SW2', iface: 'Gi1/0/24' } },
    { id: 'L3', a: { device: 'SW2', iface: 'Gi1/0/1' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L4', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'R2', iface: 'Gi0/0' } },
    { id: 'L5', a: { device: 'R2', iface: 'Gi0/1' }, b: { device: 'DC1', iface: 'eth0' } },
    { id: 'L6', a: { device: 'R2', iface: 'Gi0/2' }, b: { device: 'APP1', iface: 'eth0' } },
  ],
};
