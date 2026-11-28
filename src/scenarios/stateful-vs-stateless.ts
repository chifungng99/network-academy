import { defineScenario, type AclSpec, type DeviceSpec, type Topology } from '@/engine';
import { edgeZones } from './topologies/edge-zones';

const fw1 = (t: Topology, f: (d: DeviceSpec) => DeviceSpec): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === 'FW1' ? f(d) : d)),
});

const WEB_IN = {
  action: 'permit' as const,
  protocol: 'tcp' as const,
  src: 'any',
  dst: 'host 203.0.113.10',
  dstPort: { op: 'eq' as const, port: 80 },
};

/** The stateless alternative: an inbound ACL on the outside interface instead of the firewall. */
const withAcl = (entries: AclSpec['entries']) => (t: Topology) =>
  fw1(t, (d) => ({
    ...d,
    firewall: undefined,
    acls: [{ name: 'OUTSIDE-IN', type: 'extended', entries }],
    interfaces: d.interfaces.map((i) => (i.id === 'Gi0/2' ? { ...i, accessGroup: { in: 'OUTSIDE-IN' } } : i)),
  }));

/** Module 15 flagship: a stateful firewall vs a stateless ACL, enforcing the same edge policy. */
export const statefulVsStateless = defineScenario({
  id: 'stateful-vs-stateless',
  title: 'Stateful vs stateless filtering at the edge',
  summary:
    'The policy: inside users may go out; the internet may reach only the DMZ web server; the DMZ may not reach inside. A stateful zone-based firewall enforces it — then try the same policy with stateless access lists, and with no filtering at all.',
  defaultLabel: 'Default: zone-based firewall (INSIDE, DMZ, OUTSIDE)',
  topology: edgeZones,
  actions: [
    { at: 0, device: 'PC-A', action: { type: 'http-get', url: 'http://198.51.100.80/' } },
    { at: 1000, device: 'PC-A', action: { type: 'ping', to: '198.51.100.80', count: 1 } },
    { at: 2000, device: 'EXT1', action: { type: 'http-get', url: 'http://203.0.113.10/' } },
    { at: 3000, device: 'EXT1', action: { type: 'ping', to: '203.0.113.10', count: 1 } },
    { at: 4000, device: 'DMZ-WEB', action: { type: 'ping', to: '192.168.10.10', count: 1 } },
  ],
  untilMs: 12_000,
  assumptions: [
    'FW1 is an IOS router acting as a zone-based firewall: zone security INSIDE (Gi0/0), DMZ (Gi0/1) and OUTSIDE (Gi0/2); zone pairs INSIDE→OUTSIDE and INSIDE→DMZ inspect everything, OUTSIDE→DMZ inspects only TCP to 203.0.113.10 port 80. Any other zone pair: drop.',
    'Firewall drops are silent. The stateless what-ifs use an IOS ACL instead, which (by default) answers a deny with ICMP administratively prohibited.',
    'FW1 also does PAT for the inside LAN on its outside address, 198.51.100.1. The DMZ uses public addresses, so it needs no NAT.',
    'The “internet” is one segment: in reality there would be an ISP and many routers in between.',
  ],
  narration: [
    {
      variants: ['default'],
      match: { kind: 'firewall', device: 'FW1', rule: 'fw-inspect-new', nth: 1 },
      title: 'Inspected on the way out',
      body: 'PC-A’s connection goes from the INSIDE zone to OUTSIDE. The INSIDE→OUTSIDE policy says **inspect**: let it through, and record it in the **session table** — PC-A’s address and port, WEB1’s address and port, TCP. Open FW1’s device tables to watch the table fill.',
    },
    {
      variants: ['default'],
      match: { kind: 'firewall', device: 'FW1', rule: 'fw-session-return', nth: 1 },
      title: 'The reply is recognised',
      body: 'WEB1’s SYN-ACK arrives from OUTSIDE heading INSIDE. There is **no** OUTSIDE→INSIDE policy at all — but this packet is the mirror image of a session in the table, so it is let in. That is what “stateful” means: the firewall remembers who started the conversation, and only that conversation’s replies get back in.',
    },
    {
      variants: ['default'],
      match: { kind: 'firewall', device: 'FW1', rule: 'fw-inspect-new', nth: 3 },
      title: 'Published: the DMZ web server only',
      body: 'EXT1 connects to the DMZ web server on TCP 80. The OUTSIDE→DMZ policy has exactly one rule — inspect TCP to 203.0.113.10 port 80 — and this matches, so a session is created and the replies flow back.',
    },
    {
      variants: ['default'],
      match: { kind: 'firewall', device: 'FW1', rule: 'fw-default-drop' },
      title: 'Anything else: dropped, silently',
      body: 'EXT1’s ping to the same server doesn’t match the web rule, so it falls to the default: **drop**. No ICMP error goes back — EXT1 just times out, and learns nothing about what is there.',
    },
    {
      variants: ['default'],
      match: { kind: 'firewall', device: 'FW1', rule: 'fw-no-policy' },
      title: 'The DMZ can’t reach inside',
      body: 'Now the DMZ server itself pings PC-A. There is no DMZ→INSIDE policy, so it’s dropped. This is the point of a DMZ: if the public-facing server is compromised, the attacker is still on the outside of the inside network.',
    },
    {
      variants: ['acl-only'],
      match: { kind: 'acl', device: 'FW1', rule: 'acl-implicit-deny', nth: 1 },
      title: 'A stateless ACL can’t tell a reply',
      body: 'OUTSIDE-IN permits only web traffic to the DMZ server. WEB1’s reply to PC-A (from port 80 to PC-A’s translated address and port) matches neither — so the implicit deny drops it. PC-A’s **own** browsing is broken by a rule meant to protect it. The ACL judges each packet alone, with no idea that PC-A asked for this.',
    },
    {
      variants: ['acl-established'],
      match: { kind: 'acl', device: 'FW1', rule: 'acl-permit', nth: 1 },
      title: '`established` lets TCP replies in',
      body: '`permit tcp any any established` matches TCP segments with ACK or RST set — replies, normally. PC-A’s browsing works again. But it lets in **any** TCP segment with ACK set, from anyone, to anything inside: a crafted packet passes just as well. It’s a heuristic, not state.',
    },
    {
      variants: ['acl-established'],
      match: { kind: 'acl', device: 'FW1', rule: 'acl-implicit-deny', nth: 1 },
      title: '…and only TCP',
      body: 'The echo reply to PC-A’s ping isn’t TCP, so `established` can’t match it, and the implicit deny drops it. UDP replies (DNS, for one) have the same problem. To make a stateless ACL work you end up permitting broad ranges of traffic inbound — which is how stateless rule sets grow holes.',
    },
    {
      variants: ['acl-only', 'acl-established'],
      match: { kind: 'complete', device: 'DMZ-WEB', rule: 'echo-reply' },
      title: 'And the DMZ reaches inside',
      body: 'The ACL only filters what comes **in** from the outside. Nothing checks traffic from the DMZ to the inside, so the DMZ server pings PC-A freely. With zones, every pair of zones has a policy — and no policy means no traffic.',
    },
    {
      variants: ['no-filtering'],
      match: { kind: 'complete', device: 'EXT1', rule: 'echo-reply' },
      title: 'Everything works — including what shouldn’t',
      body: 'With no filtering, EXT1 can ping the DMZ server and the DMZ server can reach PC-A. Only PAT stands between the internet and PC-A — and, as Module 14 showed, NAT isn’t a firewall: it does nothing for the DMZ, or for anything inside that connects out.',
    },
  ],
  checkpoints: [
    {
      id: 'reply-in',
      variants: ['default'],
      match: { kind: 'firewall', device: 'FW1', rule: 'fw-session-return', nth: 1 },
      prompt: 'There is no OUTSIDE→INSIDE policy. Will WEB1’s reply to PC-A get through FW1?',
      options: [
        { id: 'session', label: 'Yes — it matches a session PC-A opened' },
        { id: 'no', label: 'No — there’s no policy for OUTSIDE→INSIDE' },
        { id: 'any', label: 'Yes — firewalls allow all replies from port 80' },
      ],
      answer: (s) => (s.decision?.rule === 'fw-session-return' ? 'session' : 'no'),
      explanation:
        'The inspect action recorded the connection on the way out. A packet with the addresses and ports reversed is its reply, and is let in.',
    },
    {
      id: 'acl-reply',
      variants: ['acl-only'],
      match: { kind: 'acl', device: 'FW1', rule: 'acl-implicit-deny', nth: 1 },
      prompt: 'OUTSIDE-IN permits only TCP 80 to the DMZ server. What happens to WEB1’s reply to PC-A?',
      options: [
        { id: 'denied', label: 'Denied by the implicit deny' },
        { id: 'permitted', label: 'Permitted — it’s a reply' },
        { id: 'line10', label: 'Permitted by line 10 (it’s web traffic)' },
      ],
      answer: () => 'denied',
      explanation:
        'Line 10 matches traffic TO 203.0.113.10 port 80. The reply is FROM port 80 to PC-A, so nothing matches and the implicit deny drops it.',
    },
    {
      id: 'established-ping',
      variants: ['acl-established'],
      match: { kind: 'app', device: 'PC-A', nth: 2 },
      prompt: 'With permit tcp any any established added, PC-A’s browsing works. Will its ping to WEB1 work?',
      options: [
        { id: 'no', label: 'No — the echo reply isn’t TCP' },
        { id: 'yes', label: 'Yes — it’s a reply too' },
      ],
      answer: () => 'no',
      explanation:
        'established only matches TCP segments with ACK or RST set. ICMP and UDP replies need their own rules — or a stateful firewall.',
    },
    {
      id: 'dmz-inside',
      variants: ['default'],
      match: { kind: 'app', device: 'DMZ-WEB' },
      prompt: 'The DMZ web server pings PC-A. Nothing mentions DMZ→INSIDE. What does the firewall do?',
      options: [
        { id: 'drop', label: 'Drops it: no policy for that zone pair' },
        { id: 'allow', label: 'Allows it: only OUTSIDE traffic is filtered' },
        { id: 'session', label: 'Allows it if PC-A has talked to the DMZ before' },
      ],
      answer: () => 'drop',
      explanation:
        'Between zones, the default is drop. Traffic is allowed only where a zone-pair policy says so — so a compromised DMZ server can’t reach the inside network.',
    },
  ],
  variants: [
    {
      id: 'acl-only',
      label: 'Stateless: an inbound ACL on the outside instead',
      description: 'OUTSIDE-IN: permit tcp any host 203.0.113.10 eq www (and the implicit deny).',
      patchTopology: withAcl([WEB_IN]),
    },
    {
      id: 'acl-established',
      label: 'Stateless, with established',
      description: 'OUTSIDE-IN adds permit tcp any any established.',
      patchTopology: withAcl([
        WEB_IN,
        { action: 'permit', protocol: 'tcp', src: 'any', dst: 'any', established: true },
      ]),
    },
    {
      id: 'no-filtering',
      label: 'No filtering at all',
      description: 'No firewall and no ACLs: only NAT.',
      patchTopology: (t) => fw1(t, (d) => ({ ...d, firewall: undefined })),
    },
  ],
});
