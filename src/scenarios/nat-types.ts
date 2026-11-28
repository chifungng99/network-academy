import { defineScenario, type Topology } from '@/engine';
import { officeNatPool } from './topologies/office-nat-pool';

const r1Nat = (t: Topology, f: (n: NonNullable<Topology['devices'][number]['nat']>) => object): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === 'R1' ? { ...d, nat: { ...d.nat!, ...f(d.nat!) } } : d)),
});

const GET = (device: string, at: number, url = 'http://198.51.100.80/') => ({
  at,
  device,
  action: { type: 'http-get' as const, url },
});

/** Module 14 flagship: static NAT, dynamic NAT from a pool, and PAT, side by side. */
export const natTypes = defineScenario({
  id: 'nat-types',
  title: 'Static NAT, dynamic NAT and PAT',
  summary:
    'Three PCs browse out through a pool of only two public addresses, and a customer on the internet reaches the company web server through a static mapping. Who gets an address, who doesn’t — and what overload changes.',
  defaultLabel: 'Default: dynamic NAT pool (no overload) and static NAT',
  topology: officeNatPool,
  actions: [GET('PC-A', 0), GET('PC-B', 300), GET('PC-C', 600), GET('EXT1', 900, 'http://203.0.113.20/')],
  assumptions: [
    'R1: access-list 1 permit 192.168.10.0 0.0.0.255 · ip nat pool OFFICE 203.0.113.17 203.0.113.18 prefix-length 28 · ip nat inside source list 1 pool OFFICE · ip nat inside source static 192.168.10.50 203.0.113.20 · ip nat inside on Gi0/0, ip nat outside on Gi0/1.',
    'The ISP routes the office’s public block, 203.0.113.16/28, to R1 (203.0.113.2), as well as the /30 link between them.',
    'Translations don’t time out during the scenario (IOS keeps dynamic entries for 24 hours by default, or until cleared with clear ip nat translation *).',
    'TCP doesn’t retransmit a lost SYN in this simulation; a real PC-C would retry for about 20 seconds, failing each time.',
    'Public addresses are from a documentation range (RFC 5737).',
  ],
  narration: [
    {
      exceptVariants: ['overload', 'interface-pat'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-dynamic-new', nth: 1 },
      title: 'Dynamic NAT: a whole address each',
      body: 'PC-A matches access list 1, so R1 takes the first free address from pool OFFICE — **203.0.113.17** — and gives it to PC-A alone. Only the IP address changes; ports stay as they are. Open R1’s device tables: `show ip nat translations` shows `--- 203.0.113.17 192.168.10.10 --- ---`.',
    },
    {
      exceptVariants: ['overload', 'interface-pat'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-dynamic-new', nth: 2 },
      title: 'The pool is now empty',
      body: 'PC-B gets the second and last address, **203.0.113.18**. PC-A has finished browsing, but its translation stays — dynamic entries last until they time out (24 hours by default). The pool is a one-to-one lending scheme, and both addresses are lent out.',
    },
    {
      exceptVariants: ['overload', 'interface-pat'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-pool-exhausted' },
      title: 'PC-C gets nothing',
      body: 'No free address, so R1 drops PC-C’s SYN. No error comes back — PC-C’s browser just waits and times out, which is what makes pool exhaustion confusing to troubleshoot ("the internet works for some people"). `show ip nat statistics` would show the misses. Try the _overload_ what-if.',
    },
    {
      variants: ['overload'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-new', nth: 1 },
      title: 'Overload: PAT on the pool',
      body: 'With `overload`, R1 does PAT using the pool’s first address: PC-A becomes **203.0.113.17:50010**. The entry now includes the protocol and ports, and the outside endpoint.',
    },
    {
      variants: ['overload', 'interface-pat'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-new', nth: 3 },
      title: 'Three hosts, one address',
      body: 'PC-C gets in too — same public address, told apart by source port. One address can carry tens of thousands of conversations this way, which is why PAT is what almost every network actually uses.',
    },
    {
      variants: ['interface-pat'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-new', nth: 1 },
      title: 'PAT on the interface',
      body: '`ip nat inside source list 1 interface GigabitEthernet0/1 overload` needs no pool: R1 uses its own outside address, **203.0.113.2**. This is the home and small-office configuration — and it keeps working when the ISP changes that address by DHCP.',
    },
    {
      exceptVariants: ['server-outbound'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-static-in', nth: 1 },
      title: 'Static NAT lets the customer in',
      body: 'EXT1 connects to **203.0.113.20**. The static entry maps it to SRV1 permanently, so R1 translates the destination to 192.168.10.50 and routes it inside — no inside host had to start anything. Dynamic translations could never do this: until an inside host sends something, there’s no entry to match.',
    },
    {
      exceptVariants: ['server-outbound'],
      match: { kind: 'complete', device: 'EXT1' },
      title: 'Published — and exposed',
      body: 'The web page loads. But a static one-to-one mapping translates **every port**, not just 80: anything listening on SRV1 is now reachable from the internet. Publish servers with a firewall or ACL in front, or use a static PAT entry (port forward) for just the ports needed.',
    },
    {
      variants: ['server-outbound'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-static-out', nth: 1 },
      title: 'Static NAT works both ways',
      body: 'SRV1 starts a connection out, and the static entry translates its source to **203.0.113.20** — the same address customers use to reach it. Mail servers rely on this: the address they send from must match their DNS records.',
    },
  ],
  checkpoints: [
    {
      id: 'pc-c-fate',
      exceptVariants: ['overload', 'interface-pat'],
      match: { kind: 'app', device: 'PC-C' },
      prompt:
        'Pool OFFICE has two addresses, both already given to PC-A and PC-B (no overload). What happens when PC-C opens a connection?',
      options: [
        { id: 'drop', label: 'R1 drops it: no address is free' },
        { id: 'evict', label: 'R1 takes PC-A’s address back, since PC-A has finished' },
        { id: 'share', label: 'PC-C shares 203.0.113.17 using a different port' },
        { id: 'iface', label: 'R1 falls back to its interface address' },
      ],
      answer: () => 'drop',
      explanation:
        'Without overload there is no port translation to fall back on, and entries last until they time out. The packet is dropped silently.',
    },
    {
      id: 'overload-global',
      variants: ['overload'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-new', nth: 2 },
      prompt: 'With overload, which inside global address and port does PC-B (192.168.10.20:58832) get?',
      options: [
        { id: 'p17', label: '203.0.113.17:58832' },
        { id: 'p18', label: '203.0.113.18:58832' },
        { id: 'p2', label: '203.0.113.2:58832' },
        { id: 'p1024', label: '203.0.113.17:1024' },
      ],
      answer: (s) => (s.summary.includes('203.0.113.17:58832') ? 'p17' : 'p18'),
      explanation:
        'PAT on a pool uses its first address. The original source port is kept because nobody else is using 58832 on that address.',
    },
    {
      id: 'static-ports',
      exceptVariants: ['server-outbound'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-static-in', nth: 1 },
      prompt:
        'ip nat inside source static 192.168.10.50 203.0.113.20. Which of SRV1’s ports can someone on the internet reach through it?',
      options: [
        { id: '80', label: 'Only port 80' },
        { id: 'all', label: 'Every port' },
        { id: 'none', label: 'None — NAT blocks inbound connections' },
      ],
      answer: () => 'all',
      explanation:
        'A static address mapping translates every packet for 203.0.113.20, whatever the port. Filtering is a separate job, for an ACL or firewall.',
    },
  ],
  variants: [
    {
      id: 'overload',
      label: 'Add overload to the pool (PAT)',
      description: 'ip nat inside source list 1 pool OFFICE overload',
      patchTopology: (t) => r1Nat(t, (n) => ({ pool: { ...n.pool!, overload: true } })),
    },
    {
      id: 'interface-pat',
      label: 'PAT on the outside interface',
      description: 'ip nat inside source list 1 interface GigabitEthernet0/1 overload — no pool at all.',
      patchTopology: (t) => r1Nat(t, () => ({ pool: undefined })),
    },
    {
      id: 'server-outbound',
      label: 'The server starts a connection out',
      description: 'SRV1 fetches an update from WEB1: static NAT works in both directions.',
      actions: [GET('PC-A', 0), GET('PC-B', 300), GET('PC-C', 600), GET('SRV1', 900)],
    },
  ],
});
