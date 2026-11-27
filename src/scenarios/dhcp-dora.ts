import { defineScenario, type Topology, type TraceStep } from '@/engine';
import { dhcpCampus } from './topologies/dhcp-campus';

const START = { at: 0, device: 'PC-A', action: { type: 'dhcp-start' as const } };
const ping = (at: number) => ({
  at,
  device: 'PC-A',
  action: { type: 'ping' as const, to: '10.0.50.10', count: 1 },
});

const noHelper = (t: Topology): Topology => ({
  ...t,
  devices: t.devices.map((d) =>
    d.id === 'R1' ? { ...d, interfaces: d.interfaces.map(({ helperAddress: _h, ...i }) => (void _h, i)) } : d,
  ),
});

const withReservation = (t: Topology): Topology => ({
  ...t,
  devices: t.devices.map((d) =>
    d.id === 'DHCP1'
      ? {
          ...d,
          services: d.services!.map((s) =>
            s.type === 'dhcp-server'
              ? {
                  ...s,
                  scopes: s.scopes.map((x) => ({
                    ...x,
                    reservations: [{ mac: '00:1a:a0:10:00:0a', ip: '192.168.10.50' }],
                  })),
                }
              : s,
          ),
        }
      : d,
  ),
});

/** Module 12 flagship: a PC with no address gets one from a server on another subnet. */
export const dhcpDora = defineScenario({
  id: 'dhcp-dora',
  title: 'DHCP: Discover, Offer, Request, Ack — through a relay',
  summary:
    'PC-A boots with no IP address. Its DHCP server is on another subnet, behind R1. Watch the four messages of DORA, and how R1’s ip helper-address carries them across a router that never forwards broadcasts.',
  defaultLabel: 'Default: R1 relays to DHCP1',
  topology: dhcpCampus,
  actions: [START, ping(3000)],
  assumptions: [
    'PC-A is a DHCP client with no address. DHCP1 (10.0.50.10) serves scope 192.168.10.100–199 with gateway 192.168.10.1 and a 1-day lease. R1 Gi0/0 has ip helper-address 10.0.50.10.',
    'The client asks for unicast replies (broadcast flag off), as most clients do. No ARP probe of the new address is shown, and the lease isn’t renewed within the scenario.',
  ],
  narration: [
    {
      match: { kind: 'dhcp', rule: 'dhcp-discover' },
      title: 'D — Discover',
      body: 'PC-A knows nothing: no address, no subnet, no gateway, no server. So it broadcasts from **0.0.0.0** to **255.255.255.255** (UDP 68 → 67), carrying its MAC address. Every device on the LAN receives it — but no DHCP server is on this LAN.',
    },
    {
      exceptVariants: ['no-helper'],
      match: { kind: 'dhcp', rule: 'dhcp-relay', nth: 1 },
      title: 'The relay agent',
      body: 'R1 would normally drop a broadcast. But Gi0/0 has `ip helper-address 10.0.50.10`, so R1 becomes a **DHCP relay agent**: it turns the broadcast into a unicast to DHCP1 and writes its own interface address, 192.168.10.1, into **giaddr**.',
    },
    {
      match: { kind: 'dhcp', rule: 'dhcp-offer' },
      exceptVariants: ['no-helper', 'reservation'],
      title: 'O — Offer',
      body: 'DHCP1 uses giaddr to choose the right scope — 192.168.10.0/24 — and offers the first free address, with mask, gateway, DNS server and lease time. The Offer goes back to R1, which delivers it to PC-A’s MAC address.',
    },
    {
      exceptVariants: ['no-helper'],
      match: { kind: 'dhcp', rule: 'dhcp-request' },
      title: 'R — Request',
      body: 'PC-A accepts. It still has no address, so the **Request** is broadcast too: that way every server on the network learns which offer was chosen (option 54, server identifier).',
    },
    {
      exceptVariants: ['no-helper'],
      match: { kind: 'dhcp', rule: 'dhcp-bound' },
      title: 'A — Ack',
      body: 'DHCP1 commits the lease and confirms with an **Ack**. PC-A configures its address, mask, default gateway and DNS server — open its device tables. It will try to renew at half the lease time (T1).',
    },
    {
      exceptVariants: ['no-helper'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'On the network',
      body: 'The ping works: PC-A has everything it needs, and nobody typed an address.',
    },
    {
      variants: ['no-helper'],
      match: { kind: 'no-route', rule: 'broadcast-not-forwarded', nth: 1 },
      title: 'Stopped at the router',
      body: 'Without `ip helper-address`, R1 drops the Discover: routers are the edge of the broadcast domain. DHCP1 never hears it.',
    },
    {
      variants: ['no-helper'],
      match: { kind: 'dhcp', rule: 'dhcp-apipa' },
      title: 'APIPA',
      body: 'After its retries, PC-A gives up and picks a 169.254.x.x address itself. The help-desk translation of "169.254" is "DHCP didn’t work": check the server, the relay, the VLAN, and DHCP snooping.',
    },
    {
      variants: ['reservation'],
      match: { kind: 'dhcp', rule: 'dhcp-offer' },
      title: 'A reservation',
      body: 'DHCP1 has a **reservation** for PC-A’s MAC address, so it always offers 192.168.10.50. Reservations give printers, servers and network devices predictable addresses while keeping them under central management.',
    },
  ],
  checkpoints: [
    {
      id: 'discover-dst',
      match: { kind: 'dhcp', rule: 'dhcp-discover' },
      prompt: 'PC-A has no IP address at all. Where does it send its DHCP Discover?',
      options: [
        { id: 'broadcast', label: 'To 255.255.255.255, from 0.0.0.0 — a broadcast' },
        { id: 'gateway', label: 'To its default gateway' },
        { id: 'server', label: 'To the DHCP server’s address' },
        { id: 'apipa', label: 'Nowhere — it uses 169.254.x.x first' },
      ],
      answer: (s: TraceStep) => {
        const p = s.transmissions?.[0]?.frame.payload;
        return p?.kind === 'ipv4' && p.dst === '255.255.255.255' ? 'broadcast' : 'server';
      },
      explanation:
        'Without an address it can’t know its gateway or any server, so it broadcasts. That is exactly why routers need a relay to pass DHCP between subnets.',
    },
    {
      id: 'giaddr',
      match: { kind: 'dhcp', rule: 'dhcp-relay', nth: 1 },
      prompt: 'DHCP1 serves many subnets. How will it know which scope PC-A belongs to?',
      options: [
        { id: 'giaddr', label: 'The relay puts its own interface address (giaddr) in the message' },
        { id: 'mac', label: 'From PC-A’s MAC address' },
        { id: 'own', label: 'It always uses its own subnet' },
        { id: 'client', label: 'PC-A states its subnet in the Discover' },
      ],
      answer: (s) => (s.decision?.rule === 'dhcp-relay' ? 'giaddr' : 'own'),
      explanation:
        'giaddr = 192.168.10.1 tells the server the client is on 192.168.10.0/24, and where to send the reply. PC-A knows nothing about its subnet yet.',
    },
  ],
  variants: [
    {
      id: 'no-helper',
      label: 'No ip helper-address on R1',
      description: 'R1 Gi0/0 has no DHCP relay configured.',
      patchTopology: noHelper,
      actions: [START],
    },
    {
      id: 'reservation',
      label: 'A reservation for PC-A',
      description: 'DHCP1 reserves 192.168.10.50 for PC-A’s MAC address.',
      patchTopology: withReservation,
    },
  ],
});
