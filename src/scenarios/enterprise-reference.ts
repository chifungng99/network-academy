import { defineScenario, type Topology } from '@/engine';
import { enterpriseReference as topology, GUEST_IN } from './topologies/enterprise-reference';

const patchDevice = (
  t: Topology,
  id: string,
  patch: (d: Topology['devices'][number]) => Topology['devices'][number],
): Topology => ({ ...t, devices: t.devices.map((d) => (d.id === id ? patch(d) : d)) });

const patchIface = (t: Topology, device: string, iface: string, patch: object): Topology =>
  patchDevice(t, device, (d) => ({
    ...d,
    interfaces: d.interfaces.map((i) => (i.id === iface ? { ...i, ...patch } : i)),
  }));

/** Module 23 flagship: one small enterprise, built to a policy, verified end to end. */
export const enterpriseReferenceScenario = defineScenario({
  id: 'enterprise-reference',
  title: 'Enterprise reference: segmentation, policy and the internet',
  summary:
    'One building, three VLANs — staff, guests and servers — on one access switch, routed by R1, which also enforces the guest policy and translates everything to one public address. Four tests check the design: staff open the intranet, a guest tries to reach a server, then a guest and a staff member browse the internet. Then see what four common design mistakes do.',
  defaultLabel: 'Default: the design as specified',
  topology,
  actions: [
    { at: 0, device: 'PC-S', action: { type: 'http-get', url: 'http://intranet.corp.example/' } },
    { at: 2000, device: 'PC-G', action: { type: 'ping', to: '192.168.30.80', count: 1 } },
    { at: 4000, device: 'PC-G', action: { type: 'http-get', url: 'http://198.51.100.80/' } },
    { at: 6000, device: 'PC-S', action: { type: 'http-get', url: 'http://198.51.100.80/' } },
  ],
  maxSteps: 1200,
  untilMs: 12_000,
  assumptions: [
    'VLAN 10 staff 192.168.10.0/24, VLAN 20 guests 192.168.20.0/24, VLAN 30 servers 192.168.30.0/24. R1’s subinterfaces Gi0/0.10, .20 and .30 (.1 in each) are the gateways; SW1’s Gi1/0/24 is an 802.1Q trunk carrying VLANs 10, 20 and 30.',
    'Policy: staff may reach the servers and the internet; guests may reach the internet only. ip access-list extended GUEST-IN · 10 deny ip 192.168.20.0 0.0.0.255 192.168.0.0 0.0.255.255 · 20 permit ip any any · applied inbound on Gi0/0.20.',
    'R1 translates all three inside VLANs to its outside address 203.0.113.2 (PAT, overload) and has a default route to ISP1 (203.0.113.1). The ISP has no routes to private addresses.',
    'DNS1 is authoritative for corp.example and is the staff PCs’ DNS server. Internet sites are opened by address to keep the trace short.',
    'In a real building the access layer would have several switches, the servers would sit in a data-centre or cloud network, and R1 would be a firewall pair. One device per role keeps the trace readable.',
    'MAC addresses are fictional; outside addresses are documentation ranges (RFC 5737).',
  ],
  narration: [
    {
      variants: ['default'],
      match: { kind: 'app', device: 'PC-S', nth: 1 },
      title: 'Test 1: staff open the intranet',
      body: 'Everything in this course comes together here. PC-S (VLAN 10) opens http://intranet.corp.example/. That needs DNS from DNS1 and HTTP from WEB1 — both in VLAN 30, a different subnet — so every packet goes up the trunk to R1 and back down.',
    },
    {
      variants: ['default'],
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      title: 'Inter-VLAN routing on a stick',
      body: 'The DNS query arrived on Gi0/0.10 (tagged VLAN 10). 192.168.30.53 is in a connected network on Gi0/0.30, so R1 sends it straight back down the **same physical link**, now tagged VLAN 30. No NAT: both ends are inside. And no ACL: GUEST-IN is only on the guest subinterface.',
    },
    {
      variants: ['default', 'no-acl', 'acl-too-broad'],
      match: { kind: 'complete', device: 'PC-S', nth: 1 },
      title: 'Test 1 passes',
      body: 'DNS answered, TCP connected, 200 OK. Staff can reach the servers.',
    },
    {
      variants: ['default', 'no-acl', 'acl-too-broad'],
      match: { kind: 'app', device: 'PC-G', nth: 1 },
      title: 'Test 2: a guest tries an internal server',
      body: 'PC-G, on the guest VLAN, pings WEB1 (192.168.30.80). The policy says this must fail. Testing what should *not* work matters as much as testing what should.',
    },
    {
      variants: ['default'],
      match: { kind: 'complete', device: 'PC-G', nth: 1 },
      title: 'Test 2 passes: denied',
      body: 'GUEST-IN line 10 matched — guest source, any 192.168.x.x destination — so R1 dropped the ping and said so: “administratively prohibited”, from 192.168.20.1. Line 10 uses 192.168.0.0/16 rather than listing VLANs 10 and 30, so a VLAN added next year is protected too.',
    },
    {
      variants: ['default', 'no-acl'],
      match: { kind: 'nat-translate', device: 'R1', nth: 1 },
      title: 'Test 3: a guest on the internet — PAT',
      body: 'The guest’s web request is permitted by line 20 and routed by the default route to ISP1. On the way out, R1 rewrites the source 192.168.20.21 to its public address **203.0.113.2**, keeping the port so it can tell the conversations apart. Open R1’s device tables to see the translation.',
    },
    {
      variants: ['default'],
      match: { kind: 'complete', device: 'PC-S', nth: 2 },
      title: 'All four tests pass',
      body: 'Staff reach the servers and the internet; guests reach the internet and nothing else; every inside host shares one public address.\n\nA design isn’t finished until it’s **verified against the policy** — including the things that must fail — and documented. Now try the what-ifs: four mistakes that are easy to make and easy to miss without tests like these.',
    },
    // ── No ACL ──
    {
      variants: ['no-acl'],
      match: { kind: 'complete', device: 'PC-G', nth: 1 },
      title: 'Test 2 fails — by succeeding',
      body: 'Without GUEST-IN, R1 routes the guest’s ping to WEB1 like any other packet, and WEB1 answers. Connectivity is perfect; the **policy** is broken. Nobody would raise a ticket — which is why security requirements need their own tests.',
    },
    // ── ACL too broad ──
    {
      variants: ['acl-too-broad'],
      match: { kind: 'acl', device: 'R1', rule: 'acl-deny', nth: 2 },
      title: 'Guests lose the internet too',
      body: 'Line 10 is now `deny ip 192.168.20.0 0.0.0.255 any` — it matches every destination, not just internal ones. The guest’s web request to 198.51.100.80 is denied before it is ever routed. Test 2 still “passes”, which is why one test per requirement isn’t enough: test 3 catches it.',
    },
    // ── VLAN missing from the trunk ──
    {
      variants: ['trunk-missing-vlan'],
      match: { kind: 'arp-failed', device: 'PC-G', nth: 1 },
      title: 'The guest VLAN never reaches R1',
      body: 'The trunk on SW1 Gi1/0/24 allows only VLANs 10 and 30. PC-G’s ARP for its gateway, 192.168.20.1, is flooded in VLAN 20 — but VLAN 20 isn’t allowed on the trunk, so it never reaches R1. Guests have no gateway at all: not just no servers, no internet.\n\n`show interfaces trunk` on SW1 shows it at once (Module 07).',
    },
    // ── NAT not covering guests ──
    {
      variants: ['nat-missing-guests'],
      match: { kind: 'no-route', device: 'ISP1' },
      title: 'A private address on the internet',
      body: 'Gi0/0.20 isn’t marked as a NAT inside interface, so R1 forwarded the guest’s packet with its private source, 192.168.20.21. It reached the web server, and the reply went to ISP1 — which has no route to a private address. The reply is dropped and the guest’s page never loads.\n\nPrivate addresses (RFC 1918) are never routed on the internet; NAT must cover every inside network that needs the internet (Module 14).',
    },
  ],
  checkpoints: [
    {
      id: 'stick-exit',
      variants: ['default'],
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      prompt:
        'R1 receives PC-S’s DNS query on Gi0/0.10 (VLAN 10). DNS1 is 192.168.30.53. Out of which interface does R1 forward it?',
      options: [
        { id: 'sub30', label: 'Gi0/0.30 — back down the same trunk, tagged VLAN 30' },
        { id: 'sub10', label: 'Gi0/0.10 — back the way it came' },
        { id: 'out', label: 'Gi0/1 — towards the ISP' },
        { id: 'none', label: 'None — SW1 already delivered it inside VLAN 10' },
      ],
      answer: (step) =>
        /out of Gi0\/0\.30/.test(step.summary)
          ? 'sub30'
          : /out of Gi0\/0\.10/.test(step.summary)
            ? 'sub10'
            : /Gi0\/1/.test(step.summary)
              ? 'out'
              : 'none',
      explanation:
        'Each subinterface is a separate routed interface in its own VLAN, sharing one cable. Traffic between VLANs goes up the trunk and comes back down it with a different tag.',
    },
    {
      id: 'guest-to-server',
      variants: ['default', 'acl-too-broad'],
      match: { kind: 'acl', device: 'R1', nth: 1 },
      prompt: 'PC-G (guest VLAN) pings WEB1 at 192.168.30.80. What does R1 do with it?',
      options: [
        { id: 'deny', label: 'GUEST-IN denies it, and R1 sends back “administratively prohibited”' },
        { id: 'permit', label: 'GUEST-IN permits it and R1 routes it to VLAN 30' },
        { id: 'silent', label: 'It is dropped silently with no reply' },
      ],
      answer: (step) => (step.decision?.rule === 'acl-deny' ? 'deny' : 'permit'),
      explanation:
        'The ACL is checked as the packet enters Gi0/0.20, before routing. Line 10 matches any guest source going to 192.168.0.0/16. IOS sends an ICMP unreachable for denied packets by default; many firewalls drop silently.',
    },
    {
      id: 'guest-source',
      variants: ['default', 'no-acl'],
      match: { kind: 'nat-translate', device: 'R1', nth: 1 },
      prompt:
        'PC-G’s web request leaves R1 towards the internet. What source address will the web server see?',
      options: [
        { id: 'public', label: '203.0.113.2 — R1’s outside address' },
        { id: 'private', label: '192.168.20.21 — PC-G’s own address' },
        { id: 'gateway', label: '192.168.20.1 — the guest gateway' },
      ],
      answer: (step) =>
        /→ 203\.0\.113\.2:/.test(step.summary)
          ? 'public'
          : /→ 192\.168\.20\.1:/.test(step.summary)
            ? 'gateway'
            : 'private',
      explanation:
        'PAT rewrites the private source to the one public address, keeping (or changing) the port so replies can be matched back to the right inside host.',
    },
  ],
  variants: [
    {
      id: 'no-acl',
      label: 'Forgot to apply GUEST-IN',
      description: 'The ACL was written but never applied to the guest subinterface.',
      patchTopology: (t) => patchIface(t, 'R1', 'Gi0/0.20', { accessGroup: undefined }),
      assumptions: ['GUEST-IN exists on R1 but no interface has ip access-group GUEST-IN.'],
    },
    {
      id: 'acl-too-broad',
      label: 'GUEST-IN denies too much',
      description: 'Line 10 was written with “any” as the destination instead of the internal range.',
      patchTopology: (t) =>
        patchDevice(t, 'R1', (d) => ({
          ...d,
          acls: [
            {
              ...GUEST_IN,
              entries: [
                { action: 'deny', protocol: 'ip', src: '192.168.20.0 0.0.0.255', dst: 'any' },
                ...GUEST_IN.entries.slice(1),
              ],
            },
          ],
        })),
      assumptions: ['GUEST-IN line 10 is deny ip 192.168.20.0 0.0.0.255 any.'],
    },
    {
      id: 'trunk-missing-vlan',
      label: 'VLAN 20 left off the trunk',
      description: 'SW1’s trunk to R1 was configured with switchport trunk allowed vlan 10,30.',
      patchTopology: (t) => patchIface(t, 'SW1', 'Gi1/0/24', { allowedVlans: [10, 30] }),
      assumptions: ['SW1 Gi1/0/24 allows VLANs 10 and 30 only.'],
    },
    {
      id: 'nat-missing-guests',
      label: 'NAT doesn’t cover the guest VLAN',
      description: 'ip nat inside was configured on Gi0/0.10 and Gi0/0.30, but not on Gi0/0.20.',
      patchTopology: (t) =>
        patchDevice(t, 'R1', (d) => ({
          ...d,
          nat: { inside: ['Gi0/0.10', 'Gi0/0.30'], outside: 'Gi0/1' },
        })),
      assumptions: ['Gi0/0.20 is not a NAT inside interface.'],
    },
  ],
});
