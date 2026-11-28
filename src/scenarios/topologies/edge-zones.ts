import type { Topology } from '@/engine';

/**
 * An edge router with three zones: the inside LAN (private, PAT to the outside address), a DMZ
 * with a public web server, and the outside — a stand-in "internet" segment with a public web
 * server and an outside user. Documentation and private addresses only (RFC 5737, RFC 1918);
 * MAC addresses are fictional.
 */
export const edgeZones: Topology = {
  id: 'edge-zones',
  name: 'Edge firewall: inside, DMZ and outside',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Staff laptop (inside)',
      position: { x: 80, y: 120 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'DMZ-WEB',
      kind: 'server',
      label: 'DMZ-WEB',
      model: 'Public web server (DMZ)',
      position: { x: 80, y: 330 },
      gateway: '203.0.113.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:cb:00:0a', ip: '203.0.113.10/24' }],
      services: [{ type: 'http', port: 80, site: 'www.corp.example' }],
    },
    {
      id: 'FW1',
      kind: 'router',
      label: 'FW1',
      model: 'Edge router with zone-based firewall',
      position: { x: 330, y: 220 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:f1:00:00', ip: '192.168.10.1/24' },
        { id: 'Gi0/1', mac: '00:1e:7a:f1:00:01', ip: '203.0.113.1/24' },
        { id: 'Gi0/2', mac: '00:1e:7a:f1:00:02', ip: '198.51.100.1/24' },
      ],
      nat: { inside: ['Gi0/0'], outside: 'Gi0/2' },
      firewall: {
        zones: { 'Gi0/0': 'INSIDE', 'Gi0/1': 'DMZ', 'Gi0/2': 'OUTSIDE' },
        rules: [
          { from: 'INSIDE', to: 'OUTSIDE', action: 'inspect', name: 'ANY' },
          { from: 'INSIDE', to: 'DMZ', action: 'inspect', name: 'ANY' },
          {
            from: 'OUTSIDE',
            to: 'DMZ',
            action: 'inspect',
            name: 'WEB',
            match: { protocol: 'tcp', dst: 'host 203.0.113.10', dstPort: { op: 'eq', port: 80 } },
          },
        ],
      },
    },
    {
      id: 'NET',
      kind: 'switch',
      label: 'Internet',
      model: 'Stand-in for the internet',
      position: { x: 560, y: 220 },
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
      model: 'A public web site',
      position: { x: 720, y: 110 },
      gateway: '198.51.100.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:64:00:50', ip: '198.51.100.80/24' }],
      services: [{ type: 'http', port: 80, site: 'www.example.com' }],
    },
    {
      id: 'EXT1',
      kind: 'host',
      label: 'EXT1',
      model: 'Someone on the internet',
      position: { x: 720, y: 330 },
      gateway: '198.51.100.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:64:00:42', ip: '198.51.100.66/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'FW1', iface: 'Gi0/0' } },
    { id: 'L2', a: { device: 'DMZ-WEB', iface: 'eth0' }, b: { device: 'FW1', iface: 'Gi0/1' } },
    { id: 'L3', a: { device: 'FW1', iface: 'Gi0/2' }, b: { device: 'NET', iface: 'Gi0/24' } },
    { id: 'L4', a: { device: 'WEB1', iface: 'eth0' }, b: { device: 'NET', iface: 'Gi0/1' } },
    { id: 'L5', a: { device: 'EXT1', iface: 'eth0' }, b: { device: 'NET', iface: 'Gi0/2' } },
  ],
};
