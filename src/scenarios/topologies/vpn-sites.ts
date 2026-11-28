import type { IpsecProposal, Topology } from '@/engine';

/**
 * Head office and a branch, each with a private LAN, joined across an ISP that only knows the two
 * gateways' public link addresses. The VPN carries the private traffic between them.
 * Documentation and private addresses only (RFC 5737, RFC 1918); MACs are fictional; the
 * pre-shared key is an illustrative label, never a real secret.
 */
export const SUITE_B: IpsecProposal = { encryption: 'aes-gcm-256', prf: 'sha384', dh: 19 };

export const vpnSites: Topology = {
  id: 'vpn-sites',
  name: 'Head office and branch joined by a site-to-site VPN',
  devices: [
    {
      id: 'PC-BR',
      kind: 'host',
      label: 'PC-BR',
      model: 'Branch laptop',
      position: { x: 60, y: 220 },
      gateway: '10.2.0.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:02:00:0a', ip: '10.2.0.10/24' }],
    },
    {
      id: 'R-BR',
      kind: 'router',
      label: 'R-BR',
      model: 'Branch gateway (VPN)',
      position: { x: 230, y: 220 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:b2:00:00', ip: '10.2.0.1/24' },
        { id: 'Gi0/1', mac: '00:1e:7a:b2:00:01', ip: '198.51.100.2/30' },
      ],
      routes: [{ to: '0.0.0.0/0', via: '198.51.100.1' }],
      ipsec: {
        peer: '203.0.113.2',
        iface: 'Gi0/1',
        local: '10.2.0.0/24',
        remote: '10.1.0.0/24',
        proposals: [SUITE_B],
        pskId: 'site-key-A',
      },
    },
    {
      id: 'ISP',
      kind: 'router',
      label: 'ISP',
      model: 'The internet (one provider router)',
      position: { x: 400, y: 120 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:e1:00:00', ip: '198.51.100.1/30' },
        { id: 'Gi0/1', mac: '00:1e:7a:e1:00:01', ip: '203.0.113.1/30' },
      ],
    },
    {
      id: 'R-HQ',
      kind: 'router',
      label: 'R-HQ',
      model: 'Head-office gateway (VPN)',
      position: { x: 570, y: 220 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:b1:00:00', ip: '10.1.0.1/24' },
        { id: 'Gi0/1', mac: '00:1e:7a:b1:00:01', ip: '203.0.113.2/30' },
      ],
      routes: [{ to: '0.0.0.0/0', via: '203.0.113.1' }],
      ipsec: {
        peer: '198.51.100.2',
        iface: 'Gi0/1',
        local: '10.1.0.0/24',
        remote: '10.2.0.0/24',
        proposals: [SUITE_B],
        pskId: 'site-key-A',
      },
    },
    {
      id: 'SRV-HQ',
      kind: 'server',
      label: 'SRV-HQ',
      model: 'Head-office intranet server',
      position: { x: 740, y: 220 },
      gateway: '10.1.0.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:01:00:0a', ip: '10.1.0.10/24' }],
      services: [{ type: 'http', port: 80, site: 'intranet.corp.example' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-BR', iface: 'eth0' }, b: { device: 'R-BR', iface: 'Gi0/0' } },
    { id: 'L2', a: { device: 'R-BR', iface: 'Gi0/1' }, b: { device: 'ISP', iface: 'Gi0/0' } },
    { id: 'L3', a: { device: 'ISP', iface: 'Gi0/1' }, b: { device: 'R-HQ', iface: 'Gi0/1' } },
    { id: 'L4', a: { device: 'R-HQ', iface: 'Gi0/0' }, b: { device: 'SRV-HQ', iface: 'eth0' } },
  ],
};
