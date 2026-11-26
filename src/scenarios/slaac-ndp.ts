import { defineScenario, type Topology, type TraceStep } from '@/engine';
import { ipv6Office } from './topologies/ipv6-office';

const ipv6Of = (step: TraceStep) => {
  const p = step.frame?.payload;
  return p && p.kind === 'ipv6' ? p : undefined;
};

const PC_A_EUI64 = '2001:db8:10:0:21a:a0ff:fe10:a';

const patchIface = (
  t: Topology,
  device: string,
  patch: (
    i: Topology['devices'][number]['interfaces'][number],
  ) => Topology['devices'][number]['interfaces'][number],
): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === device ? { ...d, interfaces: d.interfaces.map(patch) } : d)),
});

const withRogue = (t: Topology): Topology => ({
  ...t,
  devices: [
    ...t.devices,
    {
      id: 'EVIL',
      kind: 'host',
      label: 'EVIL',
      model: 'An attacker’s laptop on the same switch',
      position: { x: 300, y: 60 },
      interfaces: [{ id: 'eth0', mac: '02:00:5e:66:66:66', ipv6: { addresses: ['2001:db8:bad::66/64'] } }],
    },
  ],
  links: [
    ...t.links,
    { id: 'L6', a: { device: 'EVIL', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/3' } },
  ],
});

const BASE_ACTIONS = [{ at: 0, device: 'PC-A', action: { type: 'ipv6-up' as const } }];

export const slaacNdp = defineScenario({
  id: 'slaac-ndp',
  title: 'SLAAC and Neighbor Discovery',
  summary:
    'PC-A joins an IPv6 network. With no DHCP server and no ARP, it builds its own addresses, checks they’re unique, finds the router, then pings a neighbour and a server on another subnet.',
  defaultLabel: 'Default: PC-A joins and pings',
  topology: ipv6Office,
  actions: [
    ...BASE_ACTIONS,
    { at: 3000, device: 'PC-A', action: { type: 'ping6', to: '2001:db8:10::20' } },
    { at: 6000, device: 'PC-A', action: { type: 'ping6', to: '2001:db8:20::10' } },
  ],
  assumptions: [
    'IPv6 only — no IPv4 on any device — so you can see that nothing here uses ARP or broadcasts.',
    'Addresses come from the documentation prefix 2001:db8::/32 (RFC 3849). R1 uses fe80::1 as its link-local address, a common practice.',
    'PC-A uses modified EUI-64 interface IDs (Linux and Cisco can; Windows, macOS and phones use random IDs by default — try the what-if). PC-B and SRV1 are configured statically.',
    'R1 only sends RAs when asked (in reality routers also send them every few minutes). MLD membership reports, random start-up delays and RA retransmissions are not modelled; DAD sends one probe and waits 1 second.',
    'Routing is between R1’s two connected /64s only.',
  ],
  narration: [
    {
      match: { kind: 'ndp', device: 'PC-A', rule: 'v6-link-local' },
      title: 'An address before anything else',
      body: 'The moment its interface comes up, PC-A builds a **link-local address**: **fe80::/64** plus a 64-bit **interface ID**. Here the ID is **modified EUI-64** from its MAC `00:1a:a0:10:00:0a`: split it, insert `ff:fe`, flip the 7th bit → `021a:a0ff:fe10:000a`. No router, no DHCP server needed.',
    },
    {
      match: { kind: 'transmit', device: 'PC-A', nth: 1 },
      title: 'Duplicate Address Detection',
      body: 'Before using the address, PC-A asks whether anyone already has it: a **Neighbor Solicitation** for its own address, sent **from ::** (the unspecified address — it isn’t allowed to use the new one yet). If someone answers, the address is taken.',
    },
    {
      match: { kind: 'nic-drop', device: 'PC-B', rule: 'nic-mcast-filter', nth: 1 },
      title: 'Multicast, not broadcast',
      body: 'The switch floods the frame, but it’s addressed to the **solicited-node multicast group** `ff02::1:ff10:a` (MAC `33:33:ff:10:00:0a`) — built from the **last 24 bits** of the address being checked. PC-B’s NIC hasn’t joined that group, so it drops the frame in hardware. Compare ARP, where every host processes every request.',
    },
    {
      match: { kind: 'ndp', device: 'PC-A', rule: 'rs-sent' },
      title: 'Is there a router?',
      body: 'Nobody objected, so the link-local address is now **preferred**. To get a global address, PC-A needs the network’s prefix — so it asks the routers: a **Router Solicitation** to **ff02::2** (all-routers).',
    },
    {
      match: { kind: 'ndp', device: 'R1', rule: 'rs-received' },
      title: 'The Router Advertisement',
      body: 'R1 answers with a **Router Advertisement** to **ff02::1** (all-nodes). Open it in the inspector: R1’s link-local address as the gateway, the prefix **2001:db8:10::/64** with the **A** (autonomous) and **L** (on-link) flags, the **M** and **O** flags (both 0: no DHCPv6), the MTU and a hop limit.',
    },
    {
      match: { kind: 'ndp', device: 'PC-A', rule: 'ra-received' },
      title: 'A gateway that is link-local',
      body: 'PC-A’s default gateway is **fe80::1** — a link-local address. That’s normal in IPv6: the gateway only needs to be reachable on this link, and link-local addresses never change even if the network is renumbered.',
    },
    {
      match: { kind: 'ndp', device: 'PC-A', rule: 'slaac-address' },
      title: 'SLAAC: the host builds its own address',
      body: '**Stateless Address Autoconfiguration**: prefix **2001:db8:10::/64** + the same interface ID = **2001:db8:10:0:21a:a0ff:fe10:a**. Nobody assigned it, and R1 keeps no record of it — that’s what “stateless” means. One more DAD check, then it’s usable.',
    },
    {
      match: { kind: 'ndp', device: 'PC-A', rule: 'nd-miss', nth: 1 },
      title: 'No ARP in IPv6',
      body: 'PC-B is on-link, so PC-A needs its MAC address. IPv6 has no ARP: **Neighbor Discovery** does the job with ICMPv6. PC-A sends a **Neighbor Solicitation** to PC-B’s **solicited-node group** (ff02::1:ff00:20), including its own MAC as an option.',
    },
    {
      match: { kind: 'ndp', device: 'PC-B', rule: 'ns-for-me' },
      title: 'The Neighbor Advertisement',
      body: 'PC-B answers with a unicast **Neighbor Advertisement** carrying its MAC — the S (solicited) and O (override) flags set — and caches PC-A’s MAC from the solicitation. Same idea as an ARP request and reply, but inside IPv6.',
    },
    {
      match: { kind: 'complete', device: 'PC-A', nth: 1 },
      title: 'Ping on the local link',
      body: 'ICMPv6 Echo, and a reply. On Windows, `ping -6` shows exactly this. `netsh interface ipv6 show neighbors` (or `ip -6 neigh` on Linux) would now list PC-B.',
    },
    {
      match: { kind: 'route-decision', device: 'PC-A', rule: 'v6-via-router' },
      exceptVariants: ['rogue-ra'],
      title: 'Off-link: via the router',
      body: '2001:db8:20::10 isn’t in any on-link prefix, so PC-A sends it to its default router, **fe80::1**. It already knows R1’s MAC — from the RA’s source link-layer address option — so no solicitation is needed.',
    },
    {
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      title: 'Routing IPv6',
      body: 'Longest-prefix match, just like IPv4: **2001:db8:20::/64** is connected on Gi0/1. The **hop limit** drops by one. There’s no header checksum to recompute — IPv6 removed it. Then R1 resolves SRV1’s MAC with its own Neighbor Solicitation.',
    },
    {
      match: { kind: 'complete', device: 'PC-A', nth: 2 },
      title: 'IPv6, end to end',
      body: 'Everything worked without a DHCP server, without ARP and without a single broadcast frame: link-local addresses, DAD, RS/RA, SLAAC and Neighbor Discovery — all ICMPv6.\n\nTry the what-ifs: privacy addresses, a duplicate address, and a **rogue Router Advertisement**.',
    },
    // ── What-ifs ──
    {
      variants: ['random-iid'],
      match: { kind: 'ndp', device: 'PC-A', rule: 'v6-link-local' },
      title: 'A random interface ID',
      body: 'This time PC-A’s interface ID is **random** — no `ff:fe` in the middle, nothing derived from the MAC. That’s the default on Windows, macOS, iOS and Android, so that a device can’t be tracked by the end of its address as it moves between networks (RFC 7217 stable IDs, RFC 8981 temporary addresses).',
    },
    {
      variants: ['duplicate'],
      match: { kind: 'ndp', device: 'PC-B', rule: 'dad-defend' },
      title: 'Somebody already has it',
      body: 'PC-B has been configured — by mistake — with exactly the address PC-A wants to form. It hears PC-A’s DAD probe and **defends** the address with a Neighbor Advertisement to all-nodes.',
    },
    {
      variants: ['duplicate'],
      match: { kind: 'ndp', device: 'PC-A', rule: 'dad-duplicate' },
      title: 'Duplicate address detected',
      body: 'PC-A marks the address **duplicate** and never uses it — the conflict is caught before it causes any harm (in IPv4, both hosts would fight over the address). PC-A keeps its link-local address but has no global one.',
    },
    {
      variants: ['duplicate'],
      match: { kind: 'no-route', device: 'R1' },
      title: 'Link-local can’t leave the link',
      body: 'With no global address, PC-A had to use its **link-local** address as the source. Routers never forward link-local traffic, so the ping to SRV1 dies here.',
    },
    {
      variants: ['rogue-ra'],
      match: { kind: 'app', device: 'EVIL' },
      title: 'A rogue Router Advertisement',
      body: 'EVIL is an ordinary laptop on the same switch. It sends a Router Advertisement offering **itself** as a default router and a prefix of its own. Neighbor Discovery has no authentication: nothing stops it.',
    },
    {
      variants: ['rogue-ra'],
      match: { kind: 'ndp', device: 'PC-A', rule: 'ra-received', nth: 2 },
      title: 'Hosts believe it',
      body: 'PC-A accepts EVIL as a second default router and forms an extra address in the rogue prefix. PC-B does the same. Real hosts choose between routers using RA preference flags and reachability — an attacker simply advertises **high** preference.',
    },
    {
      variants: ['rogue-ra'],
      match: { kind: 'nic-drop', device: 'EVIL', rule: 'v6-not-mine' },
      title: 'Traffic goes to the attacker',
      body: 'PC-A’s ping to SRV1 is sent to EVIL instead of R1. Here EVIL just drops it — a denial of service. A real attacker would forward it on and read or change everything: a man-in-the-middle.\n\nThe fix is on the switch: **RA Guard** (only trusted ports may send RAs), together with DHCPv6 Guard and ND inspection.',
    },
  ],
  checkpoints: [
    {
      id: 'dad-source',
      match: { kind: 'transmit', device: 'PC-A', nth: 1 },
      prompt:
        'PC-A checks that its new link-local address is unique. Which source address does that first packet use?',
      options: [
        { id: 'll', label: 'Its new link-local address, fe80::21a:a0ff:fe10:a' },
        { id: 'unspec', label: 'The unspecified address, ::' },
        { id: 'allnodes', label: 'ff02::1' },
        { id: 'mac', label: 'No IP source — only its MAC address' },
      ],
      answer: (step) => (ipv6Of(step)?.src === '::' ? 'unspec' : 'll'),
      explanation:
        'A tentative address must not be used as a source until DAD passes, so the probe comes from :: — “I have no address yet”.',
    },
    {
      id: 'who-assigns',
      match: { kind: 'ndp', device: 'PC-A', rule: 'slaac-address' },
      prompt: 'Where does PC-A’s global address come from?',
      options: [
        { id: 'dhcp', label: 'R1 assigns it, like a DHCP server' },
        { id: 'slaac', label: 'PC-A builds it: the advertised /64 prefix plus its own interface ID' },
        { id: 'random', label: 'It is chosen at random from the whole 2001:db8::/32' },
      ],
      answer: (step) => (step.decision?.rule === 'slaac-address' ? 'slaac' : 'dhcp'),
      explanation:
        'With SLAAC the router only advertises the prefix; each host builds and checks its own address, and nobody keeps a list.',
    },
    {
      id: 'ns-destination',
      match: { kind: 'transmit', device: 'PC-A', pdu: 'ndp-ns', nth: 3 },
      exceptVariants: ['duplicate', 'rogue-ra'],
      prompt:
        'PC-A needs PC-B’s MAC address for 2001:db8:10::20. Where does it send the Neighbor Solicitation?',
      options: [
        { id: 'bcast', label: 'To the Ethernet broadcast address, like ARP' },
        { id: 'allnodes', label: 'To all-nodes, ff02::1' },
        { id: 'solicited', label: 'To the solicited-node group ff02::1:ff00:20' },
        { id: 'unicast', label: 'Straight to PC-B’s MAC address' },
      ],
      answer: (step) => {
        const d = ipv6Of(step)?.dst;
        return d === 'ff02::1:ff00:20'
          ? 'solicited'
          : d === 'ff02::1'
            ? 'allnodes'
            : step.frame?.dst === 'ff:ff:ff:ff:ff:ff'
              ? 'bcast'
              : 'unicast';
      },
      explanation:
        'IPv6 has no broadcast. The solicitation goes to a multicast group derived from the last 24 bits of the target address, so in practice only the target listens.',
    },
    {
      id: 'gateway',
      match: { kind: 'route-decision', device: 'PC-A', rule: 'v6-via-router' },
      exceptVariants: ['rogue-ra'],
      prompt: 'To reach SRV1 on another subnet, what next-hop address does PC-A use?',
      options: [
        { id: 'global', label: 'R1’s global address, 2001:db8:10::1' },
        { id: 'll', label: 'R1’s link-local address, fe80::1' },
        { id: 'server', label: 'SRV1’s address, 2001:db8:20::10' },
        { id: 'allrouters', label: 'ff02::2, all routers' },
      ],
      answer: (step) => (/Next hop fe80::1/.test(step.decision?.detail ?? '') ? 'll' : 'global'),
      explanation:
        'Default routers learned from RAs are identified by their link-local addresses — the address the RA came from.',
    },
  ],
  variants: [
    {
      id: 'random-iid',
      label: 'Privacy: random interface IDs',
      description: 'PC-A forms random interface IDs, like Windows, macOS and phones do.',
      patchTopology: (t) => patchIface(t, 'PC-A', (i) => ({ ...i, ipv6: { ...i.ipv6, iid: 'random' } })),
      actions: [
        ...BASE_ACTIONS,
        { at: 3000, device: 'PC-A', action: { type: 'ping6', to: '2001:db8:10::20' } },
        { at: 6000, device: 'PC-A', action: { type: 'ping6', to: '2001:db8:20::10' } },
      ],
    },
    {
      id: 'duplicate',
      label: 'Duplicate address',
      description: 'PC-B has been statically configured with the address PC-A’s SLAAC will form.',
      patchTopology: (t) =>
        patchIface(t, 'PC-B', (i) => ({
          ...i,
          ipv6: { addresses: [`${PC_A_EUI64}/64`], defaultRouter: 'fe80::1' },
        })),
      actions: [
        ...BASE_ACTIONS,
        { at: 6000, device: 'PC-A', action: { type: 'ping6', to: '2001:db8:20::10' } },
      ],
      assumptions: [
        `PC-B is misconfigured with ${PC_A_EUI64} — the address PC-A’s modified EUI-64 SLAAC produces.`,
      ],
    },
    {
      id: 'rogue-ra',
      label: 'Rogue Router Advertisement',
      description: 'An attacker on the same switch advertises itself as a router.',
      patchTopology: withRogue,
      actions: [
        ...BASE_ACTIONS,
        { at: 2500, device: 'EVIL', action: { type: 'send-ra' } },
        { at: 6000, device: 'PC-A', action: { type: 'ping6', to: '2001:db8:20::10' } },
      ],
      assumptions: [
        'EVIL is a laptop with a static address in its own prefix, 2001:db8:bad::/64. Hosts here use the most recently learned router; real hosts weigh RA preference and reachability, which an attacker controls.',
      ],
    },
  ],
});
