import { defineScenario } from '@/engine';
import { officeDns } from './topologies/office-internet';

const appOf = (step: { frame?: { payload: unknown } }) => {
  const ip = step.frame?.payload as
    | { kind?: string; payload?: { kind?: string; app?: { kind: string; rd?: boolean; aa?: boolean } } }
    | undefined;
  return ip?.kind === 'ipv4' ? ip.payload?.app : undefined;
};

export const dnsResolution = defineScenario({
  id: 'dns-resolution',
  title: 'DNS resolution, from the root down',
  summary:
    'PC-A asks the office resolver for www.example.com. The resolver has nothing cached, so it walks the DNS tree — root, .com, example.com — then answers PC-A and remembers everything it learned.',
  topology: officeDns,
  actions: [{ at: 0, device: 'PC-A', action: { type: 'dns-lookup', name: 'www.example.com' } }],
  assumptions: [
    'PC-A runs `nslookup www.example.com`; its DNS server is the office resolver RES1 (192.168.10.53). Browsers and operating systems use the same stub-resolver process.',
    'RES1’s cache is empty and it starts from its root hints. Real resolvers almost always have the root and .com servers cached already — try the what-ifs.',
    'All internet servers sit on one documentation subnet (198.51.100.0/24) behind one ISP router. Real root, TLD and authoritative servers are spread worldwide, reached through many routers, and mostly use anycast addresses. a.root-servers.net is really 198.41.0.4.',
    'The office router R1 performs NAT/PAT for the resolver’s queries (see the NAT simulation for detail).',
    'DNS uses UDP port 53 throughout. No DNSSEC, no EDNS, no name compression, no IPv6 (AAAA) query.',
  ],
  narration: [
    {
      match: { kind: 'app', device: 'PC-A' },
      title: 'A name needs an address',
      body: 'People use names; packets need IP addresses. **DNS** (the Domain Name System) translates one into the other. PC-A doesn’t do the work itself: its **stub resolver** asks one configured DNS server and waits for the final answer.',
    },
    {
      match: { kind: 'transmit', device: 'PC-A', pdu: 'dns-query' },
      title: 'One question to the office resolver',
      body: 'A DNS query is a single small **UDP** datagram to port 53 — no handshake. Open it: the **RD** (“recursion desired”) flag asks RES1 to do the whole lookup and return just the answer.',
    },
    {
      match: { kind: 'dns-cache', device: 'RES1', rule: 'resolver-cache-miss' },
      title: 'The resolver starts at the top',
      body: 'RES1 is a **recursive resolver**: it accepts “please find this for me” questions. It has nothing cached, so it starts at the root of the DNS tree, using the root server addresses built into every resolver.',
    },
    {
      match: { kind: 'transmit', device: 'RES1', pdu: 'dns-query', nth: 1 },
      title: 'Iterative queries: “who knows about this?”',
      body: 'RES1 sends the same question to a root server — but with **RD cleared**. It is not asking the root to do the work; it will follow the referrals itself. That is the difference between the *recursive* query PC-A made and the *iterative* queries RES1 makes.',
    },
    {
      match: { kind: 'nat-translate', device: 'R1', nth: 1 },
      title: 'NAT on the way out',
      body: 'RES1 has a private address, so R1 swaps it for the office’s public address and remembers the mapping. The root server will reply to 203.0.113.2.',
    },
    {
      match: { kind: 'app-data', device: 'ROOT' },
      title: 'The root doesn’t know — but knows who does',
      body: 'Root servers hold only the top of the tree. For www.example.com the root answers with a **referral**: the NS records for “com” (in the Authority section) plus their IP addresses (“glue”, in the Additional section). Open the response in the inspector.',
    },
    {
      match: { kind: 'app-data', device: 'RES1', rule: 'resolver-referral', nth: 1 },
      title: 'Follow the referral',
      body: 'RES1 caches the .com name servers — for two days (TTL 172800 s) — and asks one of them the same question.',
    },
    {
      match: { kind: 'app-data', device: 'TLD' },
      title: 'The .com servers delegate again',
      body: 'The .com TLD (top-level domain) servers don’t hold every .com record either. They know which name servers are authoritative for **example.com**, and refer RES1 there.',
    },
    {
      match: { kind: 'app-data', device: 'AUTH' },
      title: 'The authoritative answer',
      body: 'ns1.example.com holds the **example.com zone**, so it gives the real answer: an **A record**, www.example.com = 198.51.100.80, with the **AA** (authoritative answer) flag set and a TTL of 3600 s.',
    },
    {
      match: { kind: 'app-data', device: 'RES1', rule: 'resolver-answer' },
      title: 'Answer, cache, reply',
      body: 'RES1 caches every record it collected and answers PC-A using **PC-A’s** transaction ID. The next person in the office who asks for any .com name skips the root; anyone asking for www.example.com in the next hour gets an instant answer from cache.',
    },
    {
      match: { kind: 'complete', device: 'PC-A' },
      title: '“Non-authoritative answer”',
      body: 'PC-A gets its address — after three round trips across the internet that PC-A never saw. nslookup labels it **non-authoritative** because it came from RES1, not from example.com’s own server.\n\nTry `ipconfig /displaydns` (Windows) to see your own DNS cache, and `nslookup` or `dig +trace` to watch this walk yourself.',
    },
    {
      variants: ['resolver-cached'],
      match: { kind: 'dns-cache', device: 'RES1', rule: 'resolver-cache-hit' },
      title: 'Answered from cache',
      body: 'Someone else in the office looked this name up within the last hour, so RES1 answers immediately. No traffic leaves the office at all. This is what almost every DNS lookup looks like in practice — and why poisoning a resolver’s cache would affect everyone who uses it.',
    },
    {
      variants: ['com-cached'],
      match: { kind: 'dns-cache', device: 'RES1', rule: 'resolver-cache-miss' },
      title: 'Skip the root',
      body: 'RES1 has no answer, but it already knows the .com name servers from earlier lookups, so it starts there. In practice resolvers rarely need to ask the root at all.',
    },
    {
      variants: ['nxdomain'],
      match: { kind: 'app-data', device: 'AUTH' },
      title: 'NXDOMAIN: no such name',
      body: 'ns1.example.com is authoritative for example.com and has no record for nope.example.com, so it answers **NXDOMAIN** (“non-existent domain”). That is a definitive answer from the zone’s owner, not an error in the network.',
    },
    {
      variants: ['nxdomain'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'Can’t find it',
      body: 'nslookup reports a non-existent domain, and a browser would show “server not found”. Large numbers of NXDOMAIN answers from one machine are a classic sign of malware generating random domain names (DGAs) to find its control servers — a good detection for DNS logging.',
    },
  ],
  checkpoints: [
    {
      id: 'root-reply',
      match: { kind: 'app-data', device: 'ROOT' },
      prompt: 'The root server receives a query for www.example.com. What does it send back?',
      options: [
        { id: 'answer', label: 'The IP address of www.example.com' },
        { id: 'referral', label: 'A referral to the .com name servers' },
        { id: 'nxdomain', label: 'NXDOMAIN — it has no such record' },
        { id: 'forward', label: 'Nothing yet — it forwards the query to .com for you' },
      ],
      answer: (step) =>
        step.decision?.rule === 'dns-auth-referral'
          ? 'referral'
          : step.decision?.rule === 'dns-auth-answer'
            ? 'answer'
            : 'nxdomain',
      explanation:
        'Root servers delegate top-level domains. They return NS and glue records for “com” and leave the next step to the resolver; they never fetch answers on anyone’s behalf.',
    },
    {
      id: 'rd-flag',
      match: { kind: 'transmit', device: 'RES1', pdu: 'dns-query', nth: 1 },
      prompt:
        'PC-A’s query to RES1 had “recursion desired” set. Does RES1 set it when querying the root server?',
      options: [
        { id: 'yes', label: 'Yes — it passes the request on unchanged' },
        { id: 'no', label: 'No — RES1 queries iteratively and follows referrals itself' },
      ],
      answer: (step) => (appOf(step)?.rd ? 'yes' : 'no'),
      explanation:
        'Recursion is what RES1 offers its clients. Towards the DNS hierarchy it asks iterative questions, and root and TLD servers do not offer recursion anyway.',
    },
    {
      id: 'aa-flag',
      match: { kind: 'complete', device: 'PC-A' },
      prompt: 'Will the answer PC-A receives from RES1 be marked authoritative (AA flag)?',
      options: [
        { id: 'yes', label: 'Yes — it came originally from the authoritative server' },
        { id: 'no', label: 'No — RES1 is not authoritative for example.com' },
      ],
      answer: (step) => (appOf(step)?.aa ? 'yes' : 'no'),
      explanation:
        'Only the zone’s own servers give authoritative answers. A resolver relays (and caches) them, so its responses are non-authoritative — which is what nslookup prints.',
    },
  ],
  variants: [
    {
      id: 'resolver-cached',
      label: 'The resolver already has the answer',
      description: 'Someone in the office visited www.example.com a few minutes ago.',
      initial: { dns: { RES1: [{ name: 'www.example.com', type: 'A', ttl: 3600, data: '198.51.100.80' }] } },
      assumptions: ['RES1’s cache already holds www.example.com A 198.51.100.80.'],
    },
    {
      id: 'com-cached',
      label: 'The resolver knows the .com servers',
      description: 'RES1 has the .com name servers cached from earlier lookups, but not this name.',
      initial: {
        dns: {
          RES1: [
            { name: 'com', type: 'NS', ttl: 172800, data: 'a.gtld-servers.net' },
            { name: 'a.gtld-servers.net', type: 'A', ttl: 172800, data: '198.51.100.20' },
          ],
        },
      },
      assumptions: ['RES1’s cache holds the NS and glue records for “com”.'],
    },
    {
      id: 'nxdomain',
      label: 'Look up a name that doesn’t exist',
      description: 'PC-A runs nslookup nope.example.com.',
      actions: [{ at: 0, device: 'PC-A', action: { type: 'dns-lookup', name: 'nope.example.com' } }],
    },
  ],
});
