import type { DnsRecord, Topology } from '@/engine';

/**
 * A home network reaching a website across several independent networks:
 * home LAN → home router (NAT) → ISP → transit provider → hosting provider → web server.
 *
 * Every public address is from a documentation range (RFC 5737):
 * - 203.0.113.0/24 is split into /30 point-to-point links between the providers;
 * - 198.51.100.0/26 is the ISP's server subnet (its DNS resolver);
 * - 198.51.100.128/25 stands in for the DNS hierarchy (root, .com, example.com);
 * - 192.0.2.0/24 is the hosting provider's server subnet.
 * Real root and TLD servers have other addresses and are spread worldwide using anycast.
 * MAC addresses are fictional.
 */

const ROOT_ZONE: DnsRecord[] = [
  { name: 'com', type: 'NS', ttl: 172800, data: 'a.gtld-servers.net' },
  { name: 'a.gtld-servers.net', type: 'A', ttl: 172800, data: '198.51.100.140' },
];

const COM_ZONE: DnsRecord[] = [
  { name: 'example.com', type: 'NS', ttl: 172800, data: 'ns1.example.com' },
  { name: 'ns1.example.com', type: 'A', ttl: 172800, data: '198.51.100.150' },
];

const EXAMPLE_ZONE: DnsRecord[] = [
  { name: 'example.com', type: 'NS', ttl: 86400, data: 'ns1.example.com' },
  { name: 'ns1.example.com', type: 'A', ttl: 86400, data: '198.51.100.150' },
  { name: 'www.example.com', type: 'A', ttl: 300, data: '192.0.2.80' },
];

export const webJourney: Topology = {
  id: 'web-journey',
  name: 'From a home laptop to a website',
  devices: [
    {
      id: 'LAPTOP',
      kind: 'host',
      label: 'Laptop',
      model: 'Your laptop (Windows 11, a web browser)',
      position: { x: 60, y: 355 },
      gateway: '192.168.1.1',
      dns: '198.51.100.53',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:01:00:0a', ip: '192.168.1.10/24' }],
    },
    {
      id: 'HSW',
      kind: 'switch',
      label: 'Home switch',
      model: 'The switch built into the home router (Layer 2)',
      position: { x: 60, y: 225 },
      interfaces: [
        { id: 'Port1', mac: '00:1e:7a:01:00:01' },
        { id: 'Port4', mac: '00:1e:7a:01:00:04' },
      ],
    },
    {
      id: 'HOME',
      kind: 'router',
      label: 'Home router',
      model: 'Home router (NAT/PAT, firewall)',
      position: { x: 150, y: 70 },
      interfaces: [
        { id: 'LAN', mac: '00:1e:7a:01:00:10', ip: '192.168.1.1/24' },
        { id: 'WAN', mac: '00:1e:7a:01:00:11', ip: '203.0.113.2/30' },
      ],
      routes: [{ to: '0.0.0.0/0', via: '203.0.113.1' }],
      nat: { inside: ['LAN'], outside: 'WAN' },
    },
    {
      id: 'ISP',
      kind: 'router',
      label: 'ISP',
      model: 'Your internet service provider’s router',
      position: { x: 330, y: 70 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:02:00:00', ip: '203.0.113.1/30' },
        { id: 'Gi0/1', mac: '00:1e:7a:02:00:01', ip: '198.51.100.1/26' },
        { id: 'Gi0/2', mac: '00:1e:7a:02:00:02', ip: '203.0.113.5/30' },
      ],
      routes: [{ to: '0.0.0.0/0', via: '203.0.113.6' }],
    },
    {
      id: 'RES',
      kind: 'server',
      label: 'ISP DNS',
      model: 'The ISP’s recursive DNS resolver',
      position: { x: 330, y: 260 },
      gateway: '198.51.100.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:02:00:35', ip: '198.51.100.53/26' }],
      services: [{ type: 'dns-recursive', rootHints: ['198.51.100.130'] }],
    },
    {
      id: 'TRANSIT',
      kind: 'router',
      label: 'Transit',
      model: 'A transit provider’s router (in reality, often several networks)',
      position: { x: 510, y: 70 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:03:00:00', ip: '203.0.113.6/30' },
        { id: 'Gi0/1', mac: '00:1e:7a:03:00:01', ip: '203.0.113.9/30' },
        { id: 'Gi0/2', mac: '00:1e:7a:03:00:02', ip: '198.51.100.129/25' },
      ],
      routes: [
        { to: '192.0.2.0/24', via: '203.0.113.10' },
        { to: '198.51.100.0/26', via: '203.0.113.5' },
        { to: '203.0.113.0/30', via: '203.0.113.5' },
      ],
    },
    {
      id: 'DNSNET',
      kind: 'switch',
      label: 'DNS servers',
      model: 'Stand-in for the networks hosting the DNS hierarchy',
      position: { x: 510, y: 235 },
      interfaces: [
        { id: 'Gi0/1', mac: '00:1e:7a:04:00:01' },
        { id: 'Gi0/2', mac: '00:1e:7a:04:00:02' },
        { id: 'Gi0/3', mac: '00:1e:7a:04:00:03' },
        { id: 'Gi0/24', mac: '00:1e:7a:04:00:18' },
      ],
    },
    {
      id: 'ROOT',
      kind: 'server',
      label: 'ROOT',
      model: 'Root name server (illustrative address)',
      position: { x: 390, y: 360 },
      gateway: '198.51.100.129',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:04:00:82', ip: '198.51.100.130/25' }],
      services: [{ type: 'dns-authoritative', zone: '', records: ROOT_ZONE }],
    },
    {
      id: 'TLD',
      kind: 'server',
      label: '.COM',
      model: '.com TLD name server (illustrative address)',
      position: { x: 510, y: 360 },
      gateway: '198.51.100.129',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:04:00:8c', ip: '198.51.100.140/25' }],
      services: [{ type: 'dns-authoritative', zone: 'com', records: COM_ZONE }],
    },
    {
      id: 'AUTH',
      kind: 'server',
      label: 'NS1',
      model: 'Authoritative name server for example.com',
      position: { x: 630, y: 360 },
      gateway: '198.51.100.129',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:04:00:96', ip: '198.51.100.150/25' }],
      services: [{ type: 'dns-authoritative', zone: 'example.com', records: EXAMPLE_ZONE }],
    },
    {
      id: 'HOSTING',
      kind: 'router',
      label: 'Hosting',
      model: 'The hosting provider’s router (data centre)',
      position: { x: 690, y: 70 },
      interfaces: [
        { id: 'Gi0/0', mac: '00:1e:7a:05:00:00', ip: '203.0.113.10/30' },
        { id: 'Gi0/1', mac: '00:1e:7a:05:00:01', ip: '192.0.2.1/24' },
      ],
      routes: [{ to: '0.0.0.0/0', via: '203.0.113.9' }],
    },
    {
      id: 'WEB',
      kind: 'server',
      label: 'WEB',
      model: 'Web server for www.example.com (nginx)',
      position: { x: 720, y: 260 },
      gateway: '192.0.2.1',
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:05:00:50', ip: '192.0.2.80/24' }],
      services: [
        { type: 'https', port: 443, site: 'www.example.com', http3: true },
        { type: 'http', port: 80, site: 'www.example.com' },
      ],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'LAPTOP', iface: 'eth0' }, b: { device: 'HSW', iface: 'Port1' } },
    { id: 'L2', a: { device: 'HSW', iface: 'Port4' }, b: { device: 'HOME', iface: 'LAN' } },
    { id: 'L3', a: { device: 'HOME', iface: 'WAN' }, b: { device: 'ISP', iface: 'Gi0/0' } },
    { id: 'L4', a: { device: 'ISP', iface: 'Gi0/1' }, b: { device: 'RES', iface: 'eth0' } },
    { id: 'L5', a: { device: 'ISP', iface: 'Gi0/2' }, b: { device: 'TRANSIT', iface: 'Gi0/0' } },
    { id: 'L6', a: { device: 'TRANSIT', iface: 'Gi0/2' }, b: { device: 'DNSNET', iface: 'Gi0/24' } },
    { id: 'L7', a: { device: 'ROOT', iface: 'eth0' }, b: { device: 'DNSNET', iface: 'Gi0/1' } },
    { id: 'L8', a: { device: 'TLD', iface: 'eth0' }, b: { device: 'DNSNET', iface: 'Gi0/2' } },
    { id: 'L9', a: { device: 'AUTH', iface: 'eth0' }, b: { device: 'DNSNET', iface: 'Gi0/3' } },
    { id: 'L10', a: { device: 'TRANSIT', iface: 'Gi0/1' }, b: { device: 'HOSTING', iface: 'Gi0/0' } },
    { id: 'L11', a: { device: 'HOSTING', iface: 'Gi0/1' }, b: { device: 'WEB', iface: 'eth0' } },
  ],
};

/** Records a resolver that serves many customers would almost always have cached. */
export const COM_CACHED = [
  { name: 'com', type: 'NS' as const, ttl: 172800, data: 'a.gtld-servers.net' },
  { name: 'a.gtld-servers.net', type: 'A' as const, ttl: 172800, data: '198.51.100.140' },
];
