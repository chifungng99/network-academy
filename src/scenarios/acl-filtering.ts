import { defineScenario, type AclSpec, type Topology } from '@/engine';
import { aclCampus } from './topologies/acl-campus';

const GUESTS = '192.168.20.0 0.0.0.255';
const SERVERS = '192.168.30.0 0.0.0.255';

/** R1 with these ACLs, applied as given (interface → direction → ACL name). */
const withAcls = (
  t: Topology,
  acls: AclSpec[],
  applied: Record<string, { in?: string; out?: string }>,
): Topology => ({
  ...t,
  devices: t.devices.map((d) =>
    d.id === 'R1'
      ? {
          ...d,
          acls,
          interfaces: d.interfaces.map((i) => (applied[i.id] ? { ...i, accessGroup: applied[i.id] } : i)),
        }
      : d,
  ),
});

const guestIn = (entries: AclSpec['entries']): AclSpec => ({ name: 'GUEST-IN', type: 'extended', entries });

const DEFAULT_ACL = guestIn([
  { action: 'deny', protocol: 'ip', src: GUESTS, dst: SERVERS },
  { action: 'permit', protocol: 'ip', src: 'any', dst: 'any' },
]);
const STANDARD_20: AclSpec = {
  name: '20',
  type: 'standard',
  entries: [
    { action: 'deny', src: GUESTS },
    { action: 'permit', src: 'any' },
  ],
};

/** Module 15 flagship: one policy — guests must not reach the servers — written well and badly. */
export const aclFiltering = defineScenario({
  id: 'acl-filtering',
  title: 'Access lists: first match, implicit deny and placement',
  summary:
    'The policy: guests must not reach the server network, and everything else should work. PC-G tries the server and a staff PC; PC-U tries the server. Then see what a wrong line order, a missing permit, a standard ACL in the wrong place or the wrong direction does to the same policy.',
  defaultLabel: 'Default: extended ACL GUEST-IN, inbound on the guest interface',
  topology: withAcls(aclCampus, [DEFAULT_ACL], { 'Gi0/1': { in: 'GUEST-IN' } }),
  actions: [
    { at: 0, device: 'PC-G', action: { type: 'ping', to: '192.168.30.10', count: 1 } },
    { at: 1000, device: 'PC-G', action: { type: 'http-get', url: 'http://192.168.30.10/' } },
    { at: 2000, device: 'PC-G', action: { type: 'ping', to: '192.168.10.10', count: 1 } },
    { at: 3000, device: 'PC-U', action: { type: 'ping', to: '192.168.30.10', count: 1 } },
  ],
  assumptions: [
    'Default: ip access-list extended GUEST-IN · 10 deny ip 192.168.20.0 0.0.0.255 192.168.30.0 0.0.0.255 · 20 permit ip any any · interface Gi0/1 · ip access-group GUEST-IN in.',
    'R1 sends ICMP unreachables for denied packets (ip unreachables is on by default on IOS, rate-limited). Many firewalls drop silently instead.',
    'Each PC is cabled straight to its R1 interface; in reality each LAN would have a switch.',
    'ACLs here filter only traffic passing through R1; none is applied to R1’s own management access (that’s access-class on the VTY lines).',
  ],
  narration: [
    {
      variants: ['default'],
      match: { kind: 'acl', device: 'R1', nth: 1 },
      title: 'Checked on the way in',
      body: 'GUEST-IN is applied **inbound** on Gi0/1, the guest interface, so R1 checks PC-G’s ping the moment it arrives, before routing. Line 10 matches — guest source, server destination — so it is **denied**. R1 drops it and sends back ICMP “administratively prohibited”, which is why PC-G sees a reply from 192.168.20.1 rather than a timeout.',
    },
    {
      variants: ['default'],
      match: { kind: 'acl', device: 'R1', nth: 2 },
      title: '`ip` means every protocol',
      body: 'The web request is TCP to port 80, but line 10 says `deny ip`: IP covers TCP, UDP, ICMP and everything else. Denied too.',
    },
    {
      variants: ['default'],
      match: { kind: 'acl', device: 'R1', rule: 'acl-permit', nth: 1 },
      title: 'Line 10 doesn’t match, line 20 does',
      body: 'PC-G pinging the staff PC isn’t going to the server network, so line 10 doesn’t match. Line 20, `permit ip any any`, does. Without it, the invisible **implicit deny** at the end would drop this too — see the _No permit line_ what-if.',
    },
    {
      variants: ['default'],
      match: { kind: 'complete', device: 'PC-U', rule: 'echo-reply' },
      title: 'Staff traffic is never checked',
      body: 'PC-U’s ping arrives on Gi0/0, which has no ACL, so R1 just routes it. An ACL only affects traffic passing through the interface and direction it is applied to. Open R1’s device tables: `show access-lists` shows 2 matches on line 10 and 1 on line 20.',
    },
    {
      variants: ['web-allowed'],
      match: { kind: 'acl', device: 'R1', rule: 'acl-permit', nth: 1 },
      title: 'A more specific permit goes first',
      body: '`10 permit tcp 192.168.20.0 0.0.0.255 host 192.168.30.10 eq www` matches PC-G’s web request before the deny on line 20 is ever reached. **Order is everything:** the specific exception above the general rule. Every segment of the connection is checked, including PC-G’s ACKs — an ACL is stateless and remembers nothing between packets.',
    },
    {
      variants: ['wrong-order'],
      match: { kind: 'acl', device: 'R1', nth: 1 },
      title: 'The first line matches everything',
      body: '`permit ip any any` is now line 10, and it matches every packet, so the deny on line 20 is never reached — it is **shadowed**. PC-G gets everywhere. `show access-lists` gives it away: line 20 has no matches at all.',
    },
    {
      variants: ['missing-permit'],
      match: { kind: 'acl', device: 'R1', rule: 'acl-implicit-deny' },
      title: 'The implicit deny',
      body: 'PC-G’s ping to the staff PC doesn’t match line 10, and there is no line 20. Every ACL ends with an invisible `deny any` (it isn’t shown and doesn’t count matches), so the packet is dropped. An ACL with only deny lines denies **everything**.',
    },
    {
      variants: ['standard-near-source'],
      match: { kind: 'acl', device: 'R1', nth: 3 },
      title: 'Standard ACLs only see the source',
      body: '`access-list 20 deny 192.168.20.0 0.0.0.255` can’t say “to the servers” — a standard ACL matches only the **source** address. Placed inbound on the guest interface, it blocks guests from **everything**, including the staff PC. Standard ACLs belong as close to the **destination** as possible.',
    },
    {
      variants: ['standard-near-destination'],
      match: { kind: 'acl', device: 'R1', rule: 'acl-permit', nth: 1 },
      title: 'Near the destination, it works',
      body: 'Applied **outbound** on Gi0/2, the server interface, the same standard ACL only sees traffic heading to the servers. Guests are blocked there, PC-G can still reach the staff PC, and PC-U’s ping is permitted by line 20. The cost: the guest’s packets cross the router before being dropped. Extended ACLs can go near the source and drop unwanted traffic early.',
    },
    {
      variants: ['wrong-direction'],
      match: { kind: 'acl', device: 'R1', nth: 1 },
      title: 'Outbound on the guest interface',
      body: 'GUEST-IN is applied **out** on Gi0/1, so it checks traffic **leaving towards** the guests — the replies, from the server (192.168.30.10) and the staff PC. None of them has a guest source address, so line 10 never matches and line 20 permits them all. The guests’ own packets arrive inbound, where there is no ACL. In from the guests’ point of view is **in** on the router’s interface.',
    },
  ],
  checkpoints: [
    {
      id: 'first-ping',
      variants: ['default'],
      match: { kind: 'acl', device: 'R1', nth: 1 },
      prompt: 'PC-G (192.168.20.10) pings SRV1 (192.168.30.10). What does R1 do with it?',
      options: [
        { id: 'deny10', label: 'Line 10 matches: denied' },
        { id: 'permit20', label: 'Line 20 matches: permitted' },
        { id: 'both', label: 'Both lines match, so the permit wins' },
        { id: 'implicit', label: 'Nothing matches: implicit deny' },
      ],
      answer: (s) => (s.decision?.data?.line === 10 ? 'deny10' : 'permit20'),
      explanation:
        'The first matching line decides, and nothing after it is checked. Line 10 matches source and destination.',
    },
    {
      id: 'guest-to-staff',
      variants: ['default'],
      match: { kind: 'app', device: 'PC-G', nth: 3 },
      prompt: 'Now PC-G pings the staff PC, 192.168.10.10. Will GUEST-IN let it through?',
      options: [
        { id: 'yes', label: 'Yes — line 20 permits it' },
        { id: 'no', label: 'No — guests are denied' },
      ],
      answer: () => 'yes',
      explanation:
        'Line 10 only denies guest traffic to 192.168.30.0/24. This ping is going to 192.168.10.0/24, so it falls through to line 20, permit ip any any.',
    },
    {
      id: 'guest-to-staff-blocked',
      variants: ['missing-permit', 'standard-near-source'],
      match: { kind: 'app', device: 'PC-G', nth: 3 },
      prompt:
        'Now PC-G pings the staff PC, 192.168.10.10. The policy only forbids the servers. Will the ping get through?',
      options: [
        { id: 'yes', label: 'Yes — it isn’t going to the servers' },
        { id: 'no', label: 'No — this ACL blocks it too' },
      ],
      answer: () => 'no',
      explanation:
        'With no permit line, the implicit deny drops anything the deny line doesn’t catch; and a standard ACL near the source blocks the guests’ traffic to every destination. Either way, the ACL is stricter than the policy.',
    },
    {
      id: 'shadowed',
      variants: ['wrong-order'],
      match: { kind: 'complete', device: 'PC-U', rule: 'echo-reply' },
      prompt:
        'After this run, how many matches will show next to the deny line (line 20) in show access-lists?',
      options: [
        { id: '0', label: 'None' },
        { id: '2', label: '2 — the guest’s ping and web request' },
        { id: 'all', label: 'One for every guest packet' },
      ],
      answer: () => '0',
      explanation:
        'Every packet matches permit ip any any on line 10 first, so line 20 is never checked. Zero matches on a line is a classic sign of a shadowed rule.',
    },
    {
      id: 'direction',
      variants: ['wrong-direction'],
      match: { kind: 'acl', device: 'R1', nth: 1 },
      prompt: 'GUEST-IN is applied outbound on Gi0/1, the guest interface. Which packets does it check?',
      options: [
        { id: 'from', label: 'Packets from the guests' },
        { id: 'to', label: 'Packets going to the guests' },
        { id: 'all', label: 'Every packet R1 routes' },
      ],
      answer: () => 'to',
      explanation:
        'Outbound on an interface means leaving through it — here, towards the guests. The guests’ own traffic enters Gi0/1 inbound, where nothing is applied.',
    },
  ],
  variants: [
    {
      id: 'web-allowed',
      label: 'Allow guests to the intranet web site only',
      description: 'A permit for TCP port 80 to SRV1 goes above the deny.',
      patchTopology: (t) =>
        withAcls(
          t,
          [
            guestIn([
              {
                action: 'permit',
                protocol: 'tcp',
                src: GUESTS,
                dst: 'host 192.168.30.10',
                dstPort: { op: 'eq', port: 80 },
              },
              ...DEFAULT_ACL.entries,
            ]),
          ],
          { 'Gi0/1': { in: 'GUEST-IN' } },
        ),
    },
    {
      id: 'wrong-order',
      label: 'Lines in the wrong order',
      description: 'permit ip any any comes first, deny second.',
      patchTopology: (t) =>
        withAcls(t, [guestIn([DEFAULT_ACL.entries[1]!, DEFAULT_ACL.entries[0]!])], {
          'Gi0/1': { in: 'GUEST-IN' },
        }),
    },
    {
      id: 'missing-permit',
      label: 'No permit line at the end',
      description: 'GUEST-IN has only the deny line.',
      patchTopology: (t) =>
        withAcls(t, [guestIn([DEFAULT_ACL.entries[0]!])], { 'Gi0/1': { in: 'GUEST-IN' } }),
    },
    {
      id: 'standard-near-source',
      label: 'Standard ACL near the source',
      description: 'access-list 20 deny 192.168.20.0 0.0.0.255 / permit any, inbound on Gi0/1 (guests).',
      patchTopology: (t) => withAcls(t, [STANDARD_20], { 'Gi0/1': { in: '20' } }),
    },
    {
      id: 'standard-near-destination',
      label: 'Standard ACL near the destination',
      description: 'The same access-list 20, outbound on Gi0/2 (servers).',
      patchTopology: (t) => withAcls(t, [STANDARD_20], { 'Gi0/2': { out: '20' } }),
    },
    {
      id: 'wrong-direction',
      label: 'Right ACL, wrong direction',
      description: 'GUEST-IN applied outbound on Gi0/1 instead of inbound.',
      patchTopology: (t) => withAcls(t, [DEFAULT_ACL], { 'Gi0/1': { out: 'GUEST-IN' } }),
    },
  ],
});
