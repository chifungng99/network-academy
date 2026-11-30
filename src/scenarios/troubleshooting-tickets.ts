import { defineScenario, type AclSpec, type Topology, type Trace } from '@/engine';
import { CORP_ZONE, helpdeskBranch } from './topologies/helpdesk-branch';

const URL = 'http://intranet.corp.example/';

const patchDevice = (
  t: Topology,
  id: string,
  patch: (d: Topology['devices'][number]) => Topology['devices'][number],
): Topology => ({ ...t, devices: t.devices.map((d) => (d.id === id ? patch(d) : d)) });

const USERS_IN: AclSpec = {
  name: 'USERS-IN',
  type: 'extended',
  entries: [
    {
      action: 'deny',
      protocol: 'tcp',
      src: 'any',
      dst: 'host 192.168.30.80',
      dstPort: { op: 'eq', port: 80 },
    },
    { action: 'permit', protocol: 'ip', src: 'any', dst: 'any' },
  ],
};

/** Each ticket injects exactly one fault into the working branch network. Ids don't give the cause away. */
const FAULTS: Record<string, (t: Topology) => Topology> = {
  'ticket-1': (t) => patchDevice(t, 'PC-A', (d) => ({ ...d, gateway: '192.168.10.254' })),
  'ticket-2': (t) =>
    patchDevice(t, 'DNS1', (d) => ({
      ...d,
      services: [
        {
          type: 'dns-authoritative',
          zone: 'corp.example',
          records: CORP_ZONE.filter((r) => r.name !== 'intranet.corp.example'),
        },
      ],
    })),
  'ticket-3': (t) =>
    patchDevice(t, 'R1', (d) => ({
      ...d,
      acls: [USERS_IN],
      interfaces: d.interfaces.map((i) => (i.id === 'Gi0/0' ? { ...i, accessGroup: { in: 'USERS-IN' } } : i)),
    })),
  'ticket-4': (t) =>
    patchDevice(t, 'PC-A', (d) => ({
      ...d,
      interfaces: d.interfaces.map((i) => (i.id === 'eth0' ? { ...i, ip: '192.168.10.10/16' } : i)),
    })),
  'ticket-5': (t) => patchDevice(t, 'WEB1', (d) => ({ ...d, gateway: undefined })),
  'ticket-6': (t) => patchDevice(t, 'WEB1', (d) => ({ ...d, services: [] })),
};
const TICKETS = Object.keys(FAULTS);

/** The cause, read from the trace itself — never from the ticket id. */
export function diagnose(trace: Trace): string {
  const rule = (r: string) => trace.steps.some((s) => s.decision?.rule === r);
  const arpFailed = trace.steps.find((s) => s.kind === 'arp-failed' && s.device === 'PC-A');
  if (arpFailed) {
    const localGuess = trace.steps.find(
      (s) => s.kind === 'route-decision' && s.device === 'PC-A' && s.decision?.rule === 'same-subnet',
    );
    return localGuess ? 'mask' : 'gateway';
  }
  if (rule('dns-nxdomain')) return 'dns';
  if (rule('acl-deny')) return 'acl';
  if (trace.steps.some((s) => s.kind === 'no-route' && s.device === 'WEB1')) return 'return';
  if (rule('tcp-rst-received')) return 'service';
  return 'none';
}

const DIAGNOSIS = {
  prompt:
    'Diagnosis time. From the evidence so far — the trace, the packet list and the device tables — what is the cause?',
  options: [
    { id: 'gateway', label: 'PC-A’s default gateway is wrong' },
    { id: 'mask', label: 'PC-A’s subnet mask is wrong' },
    { id: 'dns', label: 'The DNS record for intranet.corp.example is missing' },
    { id: 'acl', label: 'An access list on R1 blocks the traffic' },
    { id: 'return', label: 'WEB1 can’t send replies back (no default gateway)' },
    { id: 'service', label: 'The web service on WEB1 isn’t running' },
    { id: 'none', label: 'Nothing — it works' },
  ],
  explanation:
    'Every fault leaves a different fingerprint. ARP requests nobody answers: a host-configuration problem (which address is PC-A asking for?). NXDOMAIN from the authoritative server: the name, not the network. A denied ACL line and an “administratively prohibited” ICMP from the router: policy. A SYN that arrives but no SYN-ACK that leaves: the return path. An RST from the server: reachable, but nothing listening.',
  answer: (_step: unknown, trace: Trace) => diagnose(trace),
};

/** Ask for the diagnosis just before the step that settles it. */
const diagnosisAt = (
  id: string,
  match: Parameters<typeof defineScenario>[0]['checkpoints'][number]['match'],
) => ({
  id: `diagnose-${id}`,
  variants: [id],
  match,
  ...DIAGNOSIS,
});

/** Module 22 flagship: six help-desk tickets, one injected fault each, diagnosed from the evidence. */
export const troubleshootingTickets = defineScenario({
  id: 'troubleshooting-tickets',
  title: 'Help-desk tickets: find the fault',
  summary:
    'PC-A opens the intranet: a DNS lookup, a TCP connection, an HTTP request — through one router to the server LAN. Watch the healthy baseline first, then work six tickets. Each injects one fault; the evidence is all in the trace, the packet list and the device tables. Before the step that settles it, you are asked for your diagnosis.',
  defaultLabel: 'Baseline: everything working',
  topology: helpdeskBranch,
  actions: [{ at: 0, device: 'PC-A', action: { type: 'http-get', url: URL } }],
  untilMs: 10_000,
  assumptions: [
    'Users: 192.168.10.0/24 (PC-A at .10, gateway R1 at .1). Servers: 192.168.30.0/24 — DNS1 at .53 (authoritative for corp.example, and PC-A’s DNS server) and WEB1 at .80 (the intranet, HTTP on port 80). R1 joins them with two connected routes.',
    'In the baseline there are no ACLs, every device is configured correctly, and every cache starts empty.',
    'The trace ends where a packet’s fate is decided. SYN retransmissions and the browser’s eventual timeout message are not shown.',
    'Hosts behave like Windows 11; the servers like Linux. R1 behaves like Cisco IOS and sends ICMP unreachables for denied packets.',
    'MAC addresses are fictional.',
  ],
  narration: [
    // ── Baseline ──
    {
      variants: ['default'],
      match: { kind: 'app', device: 'PC-A' },
      title: 'The baseline: learn what normal looks like',
      body: 'Before troubleshooting anything, know what success looks like. PC-A’s browser opens http://intranet.corp.example/. Three things must happen in order: **DNS** (name → address), **TCP** (a connection to port 80), **HTTP** (the request and the page).\n\nEvery ticket breaks exactly one link in this chain. Watch where each step happens and which device does it.',
    },
    {
      variants: ['default'],
      match: { kind: 'route-decision', device: 'PC-A', nth: 1 },
      title: 'The DNS server is remote',
      body: 'DNS1 (192.168.30.53) is on a different subnet, so PC-A sends the query to its default gateway. So even the DNS lookup depends on PC-A’s address, mask and gateway being right — which is why a gateway fault can look like a DNS fault to the user.',
    },
    {
      variants: ['default'],
      match: { kind: 'app-data', device: 'PC-A', nth: 1 },
      title: 'Link 1 done: DNS',
      body: 'intranet.corp.example is 192.168.30.80. The reply also proves something else: packets go from PC-A to the server LAN **and back**. Routing works in both directions.',
    },
    {
      variants: ['default'],
      match: { kind: 'tcp', device: 'WEB1', nth: 1 },
      title: 'Link 2: WEB1 accepts the connection',
      body: 'Something is listening on port 80, so WEB1 answers the SYN with a SYN-ACK. It must route that reply back through its own default gateway, 192.168.30.1.',
    },
    {
      variants: ['default'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'Link 3 done: 200 OK',
      body: 'The page loads. That is the baseline: DNS answer, SYN → SYN-ACK → ACK, GET → 200 OK.\n\nNow open the what-if menu and pick **Ticket 1**. For each ticket, read the complaint, step through, and decide the cause before the simulation reveals it.',
    },
    // ── Every ticket ──
    {
      variants: TICKETS,
      match: { kind: 'app', device: 'PC-A' },
      title: 'New ticket',
      body: 'Read the complaint (in the what-if description), then work it like an engineer: start at the user, follow the evidence, and compare every step with the baseline. Open the device tables and the packet list as you go — the cause is visible before it is named.\n\nYou will be asked for your diagnosis just before the step that settles it.',
    },
    // ── Ticket 1: wrong default gateway ──
    {
      variants: ['ticket-1'],
      match: { kind: 'arp-request-sent', device: 'PC-A' },
      title: 'Compare with the baseline',
      body: 'In the baseline, PC-A’s first ARP request asked for 192.168.10.1. Read this one carefully.',
    },
    {
      variants: ['ticket-1'],
      match: { kind: 'arp-failed', device: 'PC-A' },
      title: 'Cause: wrong default gateway',
      body: '**Evidence.** PC-A correctly decided DNS1 is remote, then ARPed three times for **192.168.10.254** — its configured gateway, which no device owns. Nothing left the subnet: not even the DNS query.\n\n**What the user sees.** The browser can’t resolve the name, so it reports a *DNS* error — even though DNS is fine. Symptoms point at the layer that noticed, not the layer that failed.\n\n**Confirm.** `ipconfig /all` shows Default Gateway 192.168.10.254; `arp -a` has no entry for it; `ping 192.168.10.1` works.\n\n**Fix.** Set the gateway to 192.168.10.1 — or better, use DHCP so typing mistakes can’t happen.',
    },
    // ── Ticket 2: missing DNS record ──
    {
      variants: ['ticket-2'],
      match: { kind: 'app-data', device: 'DNS1' },
      title: 'The DNS server answers',
      body: 'The query reached DNS1 through the router — so PC-A’s addressing and R1’s routing are fine. Read the answer.',
    },
    {
      variants: ['ticket-2'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'Cause: the DNS record is missing',
      body: '**Evidence.** DNS1 is authoritative for corp.example and says intranet.corp.example **does not exist** (NXDOMAIN). The reply came back through R1, so the network works both ways. No TCP connection was ever attempted.\n\n**Confirm.** `nslookup intranet.corp.example` → “Non-existent domain”; `ping 192.168.30.80` (by address) works; the DNS server’s zone has no A record for intranet.\n\n**Fix.** Recreate the A record (192.168.30.80). Clients may have cached the negative answer, so `ipconfig /flushdns` speeds things up. Then find out how it disappeared — a change record, or a dynamic-update scavenging job.',
    },
    // ── Ticket 3: ACL on R1 ──
    {
      variants: ['ticket-3'],
      match: { kind: 'acl', device: 'R1', nth: 1 },
      title: 'Something new on R1',
      body: 'This step wasn’t in the baseline. R1 is checking packets arriving on Gi0/0 against an access list. This one, the DNS query, is permitted. Keep going.',
    },
    {
      variants: ['ticket-3'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'Cause: an access list on R1',
      body: '**Evidence.** DNS worked (UDP 53 is permitted by line 20). PC-A’s SYN to 192.168.30.80 port 80 hit **line 10, deny tcp any host 192.168.30.80 eq www**, and R1 sent back ICMP **“administratively prohibited”** — from 192.168.10.1, the router, not the server. PC-A’s TCP stack gave up at once.\n\n**Confirm.** `show access-lists` (line 10’s hit counter rising); `show ip interface Gi0/0` (USERS-IN applied inbound); from PC-A, `ping 192.168.30.80` works but `Test-NetConnection 192.168.30.80 -Port 80` fails.\n\n**Fix.** Correct the ACL — then check the change record: the 06:00 router work introduced it.',
    },
    // ── Ticket 4: wrong subnet mask ──
    {
      variants: ['ticket-4'],
      match: { kind: 'route-decision', device: 'PC-A', nth: 1 },
      title: 'Compare with the baseline',
      body: 'In the baseline, PC-A decided DNS1 was on a *different* subnet. Read this decision.',
    },
    {
      variants: ['ticket-4'],
      match: { kind: 'arp-failed', device: 'PC-A' },
      title: 'Cause: wrong subnet mask',
      body: '**Evidence.** PC-A decided 192.168.30.53 is on its **own** subnet and ARPed for it directly. With a /16 mask (255.255.0.0), 192.168.10.10 and 192.168.30.53 are both in 192.168.0.0/16. But ARP doesn’t cross routers, so nobody answered.\n\n**Why printing still works.** The printer is in 192.168.10.0/24, which is inside the wrong /16 too, so local traffic is unaffected. Only remote destinations inside 192.168.0.0/16 break (internet destinations would still go to the gateway).\n\n**Confirm.** `ipconfig` shows Subnet Mask 255.255.0.0; `route print` shows 192.168.0.0/16 on-link.\n\n**Fix.** 255.255.255.0 — and use DHCP.',
    },
    // ── Ticket 5: WEB1 has no default gateway ──
    {
      variants: ['ticket-5'],
      match: { kind: 'tcp', device: 'WEB1', nth: 1 },
      title: 'The SYN arrived',
      body: 'DNS worked, and WEB1 received PC-A’s SYN and is replying with a SYN-ACK, just as in the baseline. Now the reply has to get back to 192.168.10.10…',
    },
    {
      variants: ['ticket-5'],
      match: { kind: 'no-route', device: 'WEB1' },
      title: 'Cause: WEB1 has no default gateway',
      body: '**Evidence.** The SYN reached WEB1, which built a SYN-ACK — but 192.168.10.10 isn’t on WEB1’s subnet and WEB1 has **no default gateway**, so the reply is discarded inside the server. PC-A waits, retransmits its SYN, and eventually times out.\n\n**Why the server team says it works.** From WEB1 itself, or from DNS1 on the same subnet, the page loads: no gateway needed. Only remote clients fail.\n\n**Confirm.** On WEB1, `ip route` has no default route; `tcpdump -i eth0 port 80` shows SYNs arriving and nothing leaving.\n\n**Fix.** `ip route add default via 192.168.30.1`, and make it persistent in the server’s network configuration.',
    },
    // ── Ticket 6: web service stopped ──
    {
      variants: ['ticket-6'],
      match: { kind: 'tcp', device: 'WEB1', nth: 1 },
      title: 'WEB1 answers — but how?',
      body: 'The SYN reached WEB1, so DNS, addressing and routing all work. In the baseline WEB1 replied with a SYN-ACK. Look at the flags in this reply.',
    },
    {
      variants: ['ticket-6'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'Cause: the web service isn’t running',
      body: '**Evidence.** WEB1 answered the SYN with **RST** (reset): “connection refused”. The server is up and reachable — its operating system replied — but no application is listening on port 80. That’s why it answers ping.\n\n**Refused versus timed out.** An RST comes back at once from the host; a firewall dropping silently, or a missing return route, gives a timeout; an ACL with ICMP gives “administratively prohibited” from a router. Three different fingerprints.\n\n**Confirm.** On WEB1, `ss -tlnp` shows nothing on :80; `systemctl status nginx` shows it failed after the reboot.\n\n**Fix.** Start the service and enable it at boot (`systemctl enable --now nginx`), then find out why it failed.',
    },
  ],
  checkpoints: [
    {
      id: 'dns-path',
      variants: ['default'],
      match: { kind: 'route-decision', device: 'PC-A', nth: 1 },
      prompt: 'PC-A must send its DNS query to DNS1 at 192.168.30.53. Where does it send the frame?',
      options: [
        { id: 'direct', label: 'Directly to DNS1 — it ARPs for 192.168.30.53' },
        { id: 'gateway', label: 'To its default gateway, R1 (192.168.10.1)' },
        { id: 'broadcast', label: 'As a broadcast, so any DNS server can answer' },
      ],
      answer: (step) => (step.decision?.rule === 'same-subnet' ? 'direct' : 'gateway'),
      explanation:
        '192.168.30.53 is outside PC-A’s 192.168.10.0/24, so the query goes via the default gateway. That makes DNS depend on PC-A’s mask and gateway — remember this when a ticket says “DNS is broken”.',
    },
    diagnosisAt('ticket-1', { kind: 'arp-failed', device: 'PC-A' }),
    diagnosisAt('ticket-2', { kind: 'complete', device: 'PC-A' }),
    diagnosisAt('ticket-3', { kind: 'complete', device: 'PC-A' }),
    diagnosisAt('ticket-4', { kind: 'arp-failed', device: 'PC-A' }),
    diagnosisAt('ticket-5', { kind: 'no-route', device: 'WEB1' }),
    diagnosisAt('ticket-6', { kind: 'complete', device: 'PC-A' }),
  ],
  variants: [
    {
      id: 'ticket-1',
      label: 'Ticket 1: “The intranet won’t load on my PC”',
      description:
        'PC-A was re-imaged this morning and given a static address by a new technician. Other users in the office are fine.',
      patchTopology: FAULTS['ticket-1'],
    },
    {
      id: 'ticket-2',
      label: 'Ticket 2: “The intranet is down for everyone”',
      description:
        'Since last night’s server maintenance nobody in the branch can open the intranet. Email and file shares still work.',
      patchTopology: FAULTS['ticket-2'],
    },
    {
      id: 'ticket-3',
      label: 'Ticket 3: “Intranet down for all of us since 06:00”',
      description:
        'The whole branch is affected. The change calendar shows a web-server patch at 05:30 and router work at 06:00.',
      patchTopology: FAULTS['ticket-3'],
    },
    {
      id: 'ticket-4',
      label: 'Ticket 4: “I can print, but nothing else works”',
      description:
        'PC-A’s user can still print to the printer on their floor (192.168.10.50). PC-A’s address was typed in by hand last week.',
      patchTopology: FAULTS['ticket-4'],
    },
    {
      id: 'ticket-5',
      label: 'Ticket 5: “The rebuilt web server doesn’t answer”',
      description:
        'WEB1 was rebuilt yesterday. The server team says the web service is running — they can open the page from the server itself.',
      patchTopology: FAULTS['ticket-5'],
    },
    {
      id: 'ticket-6',
      label: 'Ticket 6: “Intranet error after the overnight patch”',
      description: 'WEB1 was patched and rebooted overnight. The server team says it is up: it answers ping.',
      patchTopology: FAULTS['ticket-6'],
    },
  ],
});
