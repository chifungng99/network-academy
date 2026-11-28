import type { Topology } from '@/engine';

/**
 * Two routers under configuration management. R1 serves two user LANs; R2 connects R1 to the
 * management network, where the automation control node and the SIEM live. R1 has drifted from the
 * standard; R2 matches it. Private addresses (RFC 1918); MAC addresses are fictional.
 */
export const automationLab: Topology = {
  id: 'automation-lab',
  name: 'Two routers, a standard, and an automation control node',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'User PC (LAN A)',
      position: { x: 60, y: 110 },
      gateway: '192.168.1.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:01:00:0a', ip: '192.168.1.10/24' }],
    },
    {
      id: 'PC-B',
      kind: 'host',
      label: 'PC-B',
      model: 'User PC (LAN B)',
      position: { x: 60, y: 330 },
      gateway: '192.168.2.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:02:00:0a', ip: '192.168.2.10/24' }],
    },
    {
      id: 'R1',
      kind: 'router',
      label: 'R1',
      model: 'Branch router (drifted)',
      position: { x: 230, y: 220 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00', ip: '192.168.1.1/24' },
        { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '10.0.12.1/30' },
        { id: 'Gi0/2', mac: '00:1e:7a:a1:00:02', ip: '192.168.2.1/24' },
      ],
      routes: [{ to: '0.0.0.0/0', via: '10.0.12.2' }],
      logging: {},
      mgmt: { ntpServer: '10.0.99.124', transportInput: 'telnet ssh' },
    },
    {
      id: 'R2',
      kind: 'router',
      label: 'R2',
      model: 'Core router',
      position: { x: 420, y: 220 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:a2:00:00', ip: '10.0.12.2/30' },
        { id: 'Gi0/1', mac: '00:1e:7a:a2:00:01', ip: '10.0.99.1/24' },
      ],
      routes: [
        { to: '192.168.1.0/24', via: '10.0.12.1' },
        { to: '192.168.2.0/24', via: '10.0.12.1' },
      ],
      logging: { host: '10.0.99.50' },
      mgmt: { ntpServer: '10.0.99.123', transportInput: 'ssh' },
    },
    {
      id: 'SW-M',
      kind: 'switch',
      label: 'SW-M',
      model: 'Management switch',
      position: { x: 590, y: 220 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:5d:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:5d:00:02' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:5d:00:18' },
      ],
    },
    {
      id: 'CTRL',
      kind: 'server',
      label: 'CTRL',
      model: 'Automation control node (Ansible)',
      position: { x: 750, y: 110 },
      gateway: '10.0.99.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:99:00:0a', ip: '10.0.99.10/24' }],
    },
    {
      id: 'SIEM1',
      kind: 'server',
      label: 'SIEM1',
      model: 'Syslog server / SIEM',
      position: { x: 750, y: 330 },
      gateway: '10.0.99.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:99:00:32', ip: '10.0.99.50/24' }],
      services: [{ type: 'nms' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L2', a: { device: 'PC-B', iface: 'eth0' }, b: { device: 'R1', iface: 'Gi0/2' } },
    { id: 'L3', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'R2', iface: 'Gi0/0' } },
    { id: 'L4', a: { device: 'R2', iface: 'Gi0/1' }, b: { device: 'SW-M', iface: 'Gi1/0/24' } },
    { id: 'L5', a: { device: 'CTRL', iface: 'eth0' }, b: { device: 'SW-M', iface: 'Gi1/0/1' } },
    { id: 'L6', a: { device: 'SIEM1', iface: 'eth0' }, b: { device: 'SW-M', iface: 'Gi1/0/2' } },
  ],
};
