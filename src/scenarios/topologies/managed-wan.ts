import type { Topology } from '@/engine';
import { routerChain } from './router-chain';

/**
 * The router chain with a network management station in place of the server: R1 and R2 send
 * syslog (UDP 514) and SNMPv2c traps (UDP 162) to NMS1. Private addresses (RFC 1918);
 * MAC addresses are fictional; the SNMP community is an illustrative placeholder.
 */
const NMS = '192.168.30.50';
const managed = { logging: { host: NMS }, snmp: { trapHost: NMS, community: 'lab-traps' } };

export const managedWan: Topology = {
  ...routerChain,
  id: 'managed-wan',
  name: 'Three routers reporting to a management station',
  devices: routerChain.devices.map((d) => {
    if (d.id === 'R1' || d.id === 'R2') return { ...d, ...managed };
    if (d.id !== 'SRV1') return d;
    return {
      ...d,
      id: 'NMS1',
      label: 'NMS1',
      model: 'Syslog and SNMP management server',
      services: [{ type: 'nms' as const }],
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:30:00:50', ip: `${NMS}/24` }],
    };
  }),
  links: routerChain.links.map((l) => (l.id === 'L4' ? { ...l, b: { device: 'NMS1', iface: 'eth0' } } : l)),
};
