import { defineScenario, type Topology } from '@/engine';
import { officeNat } from './topologies/office-internet';

const ipSrcOf = (step: { frame?: { payload: unknown } }) => {
  const ip = step.frame?.payload as { kind?: string; src?: string } | undefined;
  return ip?.kind === 'ipv4' ? ip.src : undefined;
};

const withPortForward = (t: Topology): Topology => ({
  ...t,
  devices: t.devices.map((d) =>
    d.id === 'R1'
      ? {
          ...d,
          nat: { ...d.nat!, staticTcp: [{ globalPort: 3389, insideIp: '192.168.10.20', insidePort: 3389 }] },
        }
      : d.id === 'PC-B'
        ? { ...d, services: [{ type: 'tcp-listener' as const, port: 3389, name: 'Remote Desktop (RDP)' }] }
        : d,
  ),
});

export const natPat = defineScenario({
  id: 'nat-pat',
  title: 'NAT and PAT: many private hosts, one public address',
  summary:
    'PC-A and PC-B both browse to a public web server through R1, which translates their private addresses to the office’s single public address. Both happen to use source port 50000 — watch how R1 keeps them apart.',
  topology: officeNat,
  actions: [
    { at: 0, device: 'PC-A', action: { type: 'http-get', url: 'http://198.51.100.80/', srcPort: 50000 } },
    { at: 50, device: 'PC-B', action: { type: 'http-get', url: 'http://198.51.100.80/', srcPort: 50000 } },
  ],
  assumptions: [
    'R1 does PAT (“NAT overload”): inside interface Gi0/0 (192.168.10.0/24), outside interface Gi0/1 (203.0.113.2, the office’s one public address).',
    'Both PCs use source port 50000 — chosen deliberately to show what PAT does with a clash. Normally each OS picks its own random ephemeral port and clashes are rare (but happen constantly on busy networks).',
    'R1 follows IOS behaviour: it keeps the original port when free, otherwise allocates another (here from 1024 upwards). Translations do not time out during the scenario.',
    'Public addresses are from documentation ranges (RFC 5737). The “internet” is simplified to one ISP router and one segment.',
    'PC-B starts its download after PC-A has finished, so the two conversations are easy to follow.',
  ],
  narration: [
    {
      match: { kind: 'app', device: 'PC-A' },
      title: 'A private host wants a public server',
      body: 'PC-A is 192.168.10.10 — an RFC 1918 address the internet will not route. For its request to get a reply, something must give it a public address on the way out.',
    },
    {
      match: { kind: 'route-lookup', device: 'R1', nth: 1 },
      title: 'R1 routes first…',
      body: '198.51.100.80 matches only the default route, out of Gi0/1 — R1’s **outside** interface. Because the packet came in on an **inside** interface and is leaving on the outside one, NAT applies.',
    },
    {
      match: { kind: 'nat-translate', device: 'R1', nth: 1 },
      title: '…then translates the source',
      body: 'R1 replaces the source **192.168.10.10:50000** with **203.0.113.2:50000** and records the mapping in its NAT table (open R1’s device tables: `show ip nat translations`).\n\nThe IP and TCP checksums are recalculated because the addresses changed. This is the deliberate exception to “IP addresses travel unchanged end to end”.',
    },
    {
      match: { kind: 'tcp', device: 'WEB1', rule: 'tcp-passive-open', nth: 1 },
      title: 'The server only sees the public address',
      body: 'WEB1’s connection is from **203.0.113.2:50000**. It has no idea PC-A or 192.168.10.10 exist — every office user looks like the same address to the outside world. (That is why websites see one IP for a whole company, and why IP-based blocking can affect everyone behind a NAT.)',
    },
    {
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-return', nth: 1 },
      title: 'Replies are translated back',
      body: 'The SYN-ACK arrives addressed to 203.0.113.2:50000. R1 looks that up in its NAT table, rewrites the destination to **192.168.10.10:50000**, and only then routes it inside.',
    },
    {
      exceptVariants: ['random-ports'],
      match: { kind: 'app', device: 'PC-B' },
      title: 'PC-B uses the same source port',
      body: 'PC-B also opens a connection from source port **50000**, to the same server and port. If R1 translated it to 203.0.113.2:50000 too, replies for the two PCs would be indistinguishable.',
    },
    {
      exceptVariants: ['random-ports'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-new', nth: 2 },
      title: 'PAT changes the port',
      body: 'The public port 50000 is already taken by PC-A’s translation, so R1 maps PC-B to **203.0.113.2:1024** instead. That is the “port” in Port Address Translation: thousands of inside conversations can share one public IP, told apart by port.',
    },
    {
      match: { kind: 'complete', device: 'PC-B', rule: 'http-received' },
      title: 'Both PCs, one public address',
      body: 'Both downloads succeed. Look at R1’s NAT table: two entries with the same inside port and different public ports. On a real office router this table holds thousands of entries and each one eventually times out.',
    },
    {
      variants: ['random-ports'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-new', nth: 2 },
      title: 'Different ports: nothing to change',
      body: 'This time each PC’s operating system picked its own random ephemeral port, so there is no clash: R1 keeps PC-B’s port as it is and only swaps the address. On a busy network with thousands of users, clashes happen constantly and PAT quietly renumbers them.',
    },
    {
      variants: ['inbound'],
      match: { kind: 'tcp', device: 'R1', rule: 'router-tcp-refused' },
      title: 'Unsolicited inbound: nowhere to go',
      body: 'EXT1 tries to connect to the office’s public address on port 3389 (Remote Desktop). No inside host started this conversation, so there is **no translation** to send it through — the packet is just for R1 itself, which has no such service and answers RST.\n\nThis is why “NAT protects you” is often said — but it is a side effect, not a security control. IPv6 has no NAT, and one port-forward (next what-if) changes everything. Firewall policy, not NAT, should decide what is reachable.',
    },
    {
      variants: ['port-forward'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-static-inbound' },
      title: 'A port forward lets the internet in',
      body: 'A **static translation** maps 203.0.113.2:3389 to PC-B:3389 permanently. Now *anyone* on the internet can reach PC-B’s Remote Desktop — the exact exposure ransomware groups scan for.',
    },
    {
      variants: ['port-forward'],
      match: { kind: 'tcp', device: 'PC-B', rule: 'tcp-passive-open' },
      title: 'PC-B answers the internet',
      body: 'The handshake completes: the port is open to the world. In an assessment, external scans would list this as an exposed RDP service — usually a high-severity finding, and a direct Essential Eight concern (remote access should be via a gateway with MFA, not an exposed RDP port).',
    },
  ],
  checkpoints: [
    {
      id: 'server-sees',
      match: { kind: 'tcp', device: 'WEB1', rule: 'tcp-passive-open', nth: 1 },
      prompt: 'WEB1 receives PC-A’s SYN. What source IP address does it see?',
      options: [
        { id: 'private', label: '192.168.10.10 — PC-A’s own address' },
        { id: 'public', label: '203.0.113.2 — R1’s outside (public) address' },
        { id: 'isp', label: '203.0.113.1 — the ISP router' },
        { id: 'gw', label: '198.51.100.1 — WEB1’s own default gateway' },
      ],
      answer: (step) =>
        ipSrcOf(step) === '192.168.10.10'
          ? 'private'
          : ipSrcOf(step) === '203.0.113.2'
            ? 'public'
            : ipSrcOf(step) === '203.0.113.1'
              ? 'isp'
              : 'gw',
      explanation:
        'PAT rewrote the source to the office’s public address. Routers on the way (like ISP1) forward without changing IP addresses, so WEB1 sees 203.0.113.2.',
    },
    {
      id: 'pat-clash',
      exceptVariants: ['random-ports'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-new', nth: 2 },
      prompt:
        'PC-B’s connection also comes from source port 50000, which R1 has already mapped to 203.0.113.2:50000 for PC-A. What does R1 do?',
      options: [
        { id: 'drop', label: 'Drops PC-B’s connection until PC-A’s is finished' },
        { id: 'same', label: 'Uses 203.0.113.2:50000 again — replies go to both PCs' },
        { id: 'new-port', label: 'Translates PC-B to a different public port' },
        { id: 'new-ip', label: 'Gives PC-B a different public IP address' },
      ],
      answer: (step) => {
        const after = step.changes?.[0]?.after as { insideGlobal?: string } | undefined;
        return after?.insideGlobal?.endsWith(':50000') ? 'same' : 'new-port';
      },
      explanation:
        'With only one public address, PAT distinguishes conversations by port. A clash means the second conversation gets another free port.',
    },
    {
      id: 'return-1024',
      exceptVariants: ['random-ports'],
      match: { kind: 'nat-translate', device: 'R1', rule: 'nat-return', nth: 4 },
      prompt:
        'WEB1’s SYN-ACK arrives at R1 addressed to 203.0.113.2:1024. Which inside host does R1 send it to?',
      options: [
        { id: 'pc-a', label: 'PC-A (192.168.10.10:50000)' },
        { id: 'pc-b', label: 'PC-B (192.168.10.20:50000)' },
        { id: 'both', label: 'Both — the port is ambiguous' },
        { id: 'none', label: 'Neither — R1 drops it' },
      ],
      answer: (step) =>
        step.summary.includes('192.168.10.20')
          ? 'pc-b'
          : step.summary.includes('192.168.10.10')
            ? 'pc-a'
            : 'none',
      explanation:
        'The NAT table maps 203.0.113.2:1024 to 192.168.10.20:50000. The public port uniquely identifies the conversation, so the reply reaches PC-B.',
    },
    {
      id: 'unsolicited',
      match: { kind: 'tcp', device: 'R1', rule: 'router-tcp-refused' },
      prompt:
        'EXT1 on the internet sends a SYN to 203.0.113.2 port 3389. No inside host started this conversation and there is no port forward. What happens?',
      options: [
        { id: 'pc-a', label: 'R1 forwards it to the first inside host, PC-A' },
        { id: 'all', label: 'R1 sends a copy to every inside host' },
        {
          id: 'rst',
          label:
            'There is no translation, so it is R1’s own traffic: R1 has no such service and refuses it (RST)',
        },
      ],
      answer: (step) => (step.decision?.rule === 'router-tcp-refused' ? 'rst' : 'pc-a'),
      explanation:
        'NAT only translates inbound packets that match an existing (or static) translation. Anything else is addressed to the router itself.',
    },
  ],
  variants: [
    {
      id: 'random-ports',
      label: 'Normal ephemeral ports',
      description:
        'Each PC lets its OS choose a source port, as usually happens. Does R1 still need to change any ports?',
      actions: [
        { at: 0, device: 'PC-A', action: { type: 'http-get', url: 'http://198.51.100.80/' } },
        { at: 50, device: 'PC-B', action: { type: 'http-get', url: 'http://198.51.100.80/' } },
      ],
    },
    {
      id: 'inbound',
      label: 'Someone on the internet tries to connect in',
      description: 'EXT1 tries to open Remote Desktop (TCP 3389) on the office’s public address.',
      actions: [{ at: 0, device: 'EXT1', action: { type: 'tcp-connect', to: '203.0.113.2', port: 3389 } }],
    },
    {
      id: 'port-forward',
      label: 'With a port forward to PC-B’s Remote Desktop',
      description:
        'An administrator added a static NAT rule forwarding public TCP 3389 to PC-B so they could work from home. EXT1 tries again.',
      patchTopology: withPortForward,
      actions: [{ at: 0, device: 'EXT1', action: { type: 'tcp-connect', to: '203.0.113.2', port: 3389 } }],
      assumptions: [
        'R1 has a static translation: 203.0.113.2:3389 → 192.168.10.20:3389. PC-B has Remote Desktop listening on 3389.',
      ],
    },
  ],
});
