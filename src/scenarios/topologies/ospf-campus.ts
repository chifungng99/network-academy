import type { DeviceSpec, Topology } from '@/engine';

const router = (n: number, x: number, y: number, interfaces: DeviceSpec['interfaces']): DeviceSpec => ({
  id: `R${n}`,
  kind: 'router',
  label: `R${n}`,
  model: 'Router running OSPF',
  position: { x, y },
  ospf: { routerId: `10.255.0.${n}` },
  interfaces: [{ id: 'Lo0', mac: `00:1e:7a:a${n}:00:ff`, ip: `10.255.0.${n}/32`, ospf: {} }, ...interfaces],
});

/**
 * Four routers running OSPF in area 0. R1, R2 and R3 share an Ethernet segment (through SW1), so
 * they elect a DR and BDR; R2–R4 and R3–R4 are point-to-point links. PC-A and SRV1 sit on passive
 * interfaces. Router IDs come from private loopback addresses (10.255.0.x).
 * Private addresses only (RFC 1918); MAC addresses are fictional.
 */
export const ospfCampus: Topology = {
  id: 'ospf-campus',
  name: 'Four routers in OSPF area 0',
  devices: [
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      model: 'Windows 11 laptop',
      position: { x: 60, y: 120 },
      gateway: '192.168.1.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.1.10/24' }],
    },
    router(1, 200, 120, [
      { id: 'Gi0/0', mac: '00:1e:7a:a1:00:00', ip: '192.168.1.1/24', ospf: { passive: true } },
      { id: 'Gi0/1', mac: '00:1e:7a:a1:00:01', ip: '10.0.0.1/24', ospf: {} },
    ]),
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      model: 'Core LAN switch',
      position: { x: 340, y: 230 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:51:00:02' },
        { id: 'Gi1/0/3', mac: '00:1e:7a:51:00:03' },
      ],
    },
    router(2, 480, 120, [
      { id: 'Gi0/0', mac: '00:1e:7a:a2:00:00', ip: '10.0.0.2/24', ospf: {} },
      { id: 'Gi0/1', mac: '00:1e:7a:a2:00:01', ip: '10.0.24.1/30', ospf: { network: 'point-to-point' } },
    ]),
    router(3, 480, 340, [
      { id: 'Gi0/0', mac: '00:1e:7a:a3:00:00', ip: '10.0.0.3/24', ospf: {} },
      { id: 'Gi0/1', mac: '00:1e:7a:a3:00:01', ip: '10.0.34.1/30', ospf: { network: 'point-to-point' } },
    ]),
    router(4, 660, 230, [
      { id: 'Gi0/0', mac: '00:1e:7a:a4:00:00', ip: '10.0.24.2/30', ospf: { network: 'point-to-point' } },
      { id: 'Gi0/1', mac: '00:1e:7a:a4:00:01', ip: '10.0.34.2/30', ospf: { network: 'point-to-point' } },
      { id: 'Gi0/2', mac: '00:1e:7a:a4:00:02', ip: '192.168.40.1/24', ospf: { passive: true } },
    ]),
    {
      id: 'SRV1',
      kind: 'server',
      label: 'SRV1',
      model: 'Application server',
      position: { x: 790, y: 230 },
      gateway: '192.168.40.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:40:00:10', ip: '192.168.40.10/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'R1', iface: 'Gi0/0' } },
    { id: 'L2', a: { device: 'R1', iface: 'Gi0/1' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L3', a: { device: 'R2', iface: 'Gi0/0' }, b: { device: 'SW1', iface: 'Gi1/0/2' } },
    { id: 'L4', a: { device: 'R3', iface: 'Gi0/0' }, b: { device: 'SW1', iface: 'Gi1/0/3' } },
    { id: 'L5', a: { device: 'R2', iface: 'Gi0/1' }, b: { device: 'R4', iface: 'Gi0/0' } },
    { id: 'L6', a: { device: 'R3', iface: 'Gi0/1' }, b: { device: 'R4', iface: 'Gi0/1' } },
    { id: 'L7', a: { device: 'R4', iface: 'Gi0/2' }, b: { device: 'SRV1', iface: 'eth0' } },
  ],
};
