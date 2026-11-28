import type { Topology } from '@/engine';

/**
 * A user LAN and a server LAN joined by R1, instrumented for detection: SW1 mirrors the user ports
 * to an IDS sensor (SPAN), R1 exports NetFlow, and both feed a SIEM on the server LAN.
 * Private addresses (RFC 1918); MAC addresses are fictional.
 */
const R1_LAN_MAC = '00:1e:7a:a1:00:00';

export const socLab: Topology = {
  id: 'soc-lab',
  name: 'A monitored network: SPAN, IDS, NetFlow and a SIEM',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Staff laptop',
      position: { x: 60, y: 90 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'MALLORY',
      kind: 'host',
      label: 'MALLORY',
      model: 'A compromised laptop, now scanning',
      position: { x: 60, y: 230 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:66:00:0e', ip: '192.168.10.66/24' }],
    },
    {
      id: 'IDS1',
      kind: 'server',
      label: 'IDS1',
      model: 'Network IDS sensor (on the SPAN port)',
      position: { x: 60, y: 370 },
      gateway: '192.168.10.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:1d:00:05', ip: '192.168.10.250/24' }],
      services: [{ type: 'ids', siem: '10.0.60.50', watch: { '192.168.10.1': R1_LAN_MAC } }],
    },
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Access switch (SPAN to the IDS)',
      position: { x: 240, y: 230 },
      span: { sources: ['Gi1/0/1', 'Gi1/0/2'], destination: 'Gi1/0/3' },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02' },
        { id: 'Gi1/0/3', mac: '00:1e:7a:51:00:03' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:51:00:18' },
      ],
    },
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Router (NetFlow exporter)',
      position: { x: 420, y: 230 },
      interfaces: [
        { id: 'Gi0/0', mac: R1_LAN_MAC, ip: '192.168.10.1/24' },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '10.0.60.1/24' },
      ],
      netflow: { collector: '10.0.60.50', exportIntervalMs: 5000 },
    },
    {
      id: 'SW2',
      kind: 'switch',
      label: 'SW2',
      model: 'Server switch',
      position: { x: 580, y: 230 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:52:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:52:00:02' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:52:00:18' },
      ],
    },
    {
      id: 'SRV1',
      kind: 'server',
      label: 'SRV1',
      model: 'Intranet web server (SSH for admins)',
      position: { x: 740, y: 130 },
      gateway: '10.0.60.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:60:00:0a', ip: '10.0.60.10/24' }],
      services: [
        { type: 'http', port: 80, site: 'intranet.corp.example' },
        { type: 'tcp-listener', port: 22, name: 'SSH' },
      ],
    },
    {
      id: 'SIEM1',
      kind: 'server',
      label: 'SIEM1',
      model: 'SIEM and NetFlow collector',
      position: { x: 740, y: 330 },
      gateway: '10.0.60.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:60:00:32', ip: '10.0.60.50/24' }],
      services: [{ type: 'nms' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'MALLORY', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
    { id: 'L3', a: { device: 'IDS1', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/3' } },
    { id: 'L4', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L5', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'SW2', iface: 'Gi1/0/24' } },
    { id: 'L6', a: { device: 'SRV1', iface: 'eth0' }, b: { device: 'SW2', iface: 'Gi1/0/1' } },
    { id: 'L7', a: { device: 'SIEM1', iface: 'eth0' }, b: { device: 'SW2', iface: 'Gi1/0/2' } },
  ],
};
