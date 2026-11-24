import { defineScenario, type TraceStep } from '@/engine';
import { COM_CACHED, webJourney } from './topologies/web-journey';

type Frameish = { frame?: { payload: unknown } };

const ipOf = (step: Frameish) => {
  const ip = step.frame?.payload as
    | {
        kind?: string;
        src?: string;
        dst?: string;
        targetIp?: string;
        payload?: { kind?: string; app?: { kind: string; records?: { encrypted: boolean; sni?: string }[] } };
      }
    | undefined;
  return ip;
};

const URL = 'https://www.example.com/';

export const webRequestJourney = defineScenario({
  id: 'web-request-journey',
  title: 'What happens when you open a website',
  summary:
    'You type https://www.example.com into a browser at home. Follow every step: the DNS lookup, ARP, the switch, NAT at your home router, routers across three networks, the TCP handshake, TLS 1.3, the HTTP request and the page coming back.',
  defaultLabel: 'Default: the resolver knows .com',
  topology: webJourney,
  initial: { dns: { RES: COM_CACHED } },
  actions: [{ at: 0, device: 'LAPTOP', action: { type: 'http-get', url: URL } }],
  assumptions: [
    'The laptop has just joined the home network: its ARP and DNS caches are empty, and it already has an IP address, gateway and DNS server (from DHCP, which is not shown).',
    'The laptop uses the ISP’s DNS resolver (198.51.100.53). That resolver has the .com name servers cached, as busy resolvers almost always do. Try the what-ifs for cold and warm caches.',
    'The internet is reduced to three routers — your ISP, one transit provider and the hosting provider — with static routes. The real internet uses BGP between thousands of networks, and a path usually crosses 10–20 routers.',
    'All public addresses come from documentation ranges (RFC 5737). The DNS servers share one segment for clarity; real root and TLD servers are anycast and spread worldwide.',
    'TLS 1.3 and HTTP/2 are modelled structurally: the real message types, order and approximate sizes, but no real cryptography. Encrypted content is shown “decrypted” in the inspector for learning only.',
    'The browser closes the connection after one page so you can see TCP’s teardown. Real browsers fetch dozens of resources (images, scripts, styles) and keep connections open. No IPv6, no HTTP caching, no proxy.',
  ],
  narration: [
    {
      match: { kind: 'app', device: 'LAPTOP' },
      title: 'You press Enter',
      body: 'The browser parses the URL: **https** (so HTTP inside TLS, on TCP port 443), the host name **www.example.com**, and the path **/**.\n\nWhat follows takes a fraction of a second in reality. Here it is slowed down into every decision each device makes.',
    },
    {
      match: { kind: 'dns-cache', device: 'LAPTOP' },
      title: '1. A name needs an address',
      body: 'Packets are addressed with IP addresses, not names. The laptop has never looked up www.example.com, so its first job is a **DNS** query to its configured DNS server, 198.51.100.53 — before any connection to the website can start.',
    },
    {
      match: { kind: 'arp-request-sent', device: 'LAPTOP', nth: 1 },
      title: '2. Local delivery: ARP for the gateway',
      body: 'The DNS server is not on the home subnet (192.168.1.0/24), so the packet goes to the **default gateway** — the home router. To put it in an Ethernet frame the laptop needs the router’s **MAC address**, so it broadcasts an **ARP** request for 192.168.1.1. (It never ARPs for anything beyond its own subnet.)',
    },
    {
      match: { kind: 'flood', device: 'HSW' },
      title: 'The switch floods the broadcast',
      body: 'The home switch learns which port the laptop is on, and floods the broadcast. The router answers with a unicast ARP reply, and the switch learns the router’s port too. From now on frames between the two are forwarded only where they need to go.',
    },
    {
      match: { kind: 'transmit', device: 'LAPTOP', pdu: 'dns-query' },
      title: '3. The DNS query leaves',
      body: 'One small **UDP** datagram to port 53. Look at the layers in the inspector: the **IP** destination is the DNS server, but the **Ethernet** destination is the home router’s MAC. That split — IP for the end-to-end journey, MAC for the next hop — is what happens at every hop from here on.',
    },
    {
      match: { kind: 'nat-translate', device: 'HOME', nth: 1 },
      title: '4. NAT at the home router',
      body: 'The laptop’s address, 192.168.1.10, is private (RFC 1918) and not routable on the internet. The home router rewrites the source to its own public address, **203.0.113.2**, and records the mapping so the reply can find its way back. Every device in the home shares that one public address.',
    },
    {
      match: { kind: 'route-lookup', device: 'ISP', nth: 1 },
      title: 'The ISP routes it',
      body: 'The ISP’s router looks up the destination in its **routing table** — longest prefix match — and finds the resolver directly connected. Each router makes its own independent decision; none of them sees the whole path.',
    },
    {
      match: { kind: 'dns-cache', device: 'RES', rule: 'resolver-cache-miss' },
      title: '5. The resolver does the legwork',
      body: 'The ISP’s **recursive resolver** has no answer for www.example.com, but it already knows the **.com** name servers, so it skips the root and asks .com directly. It will follow referrals down the DNS tree on the laptop’s behalf.',
    },
    {
      match: { kind: 'app-data', device: 'TLD' },
      title: 'The .com servers refer onwards',
      body: 'The .com servers don’t know www.example.com, but they know who does: the **authoritative** name servers for example.com. They answer with a **referral** (NS records plus their addresses).',
    },
    {
      match: { kind: 'app-data', device: 'AUTH' },
      title: 'The authoritative answer',
      body: 'example.com’s own name server answers: **www.example.com A 192.0.2.80**, valid for 300 seconds (its **TTL**). The resolver caches it, so the next customer to ask gets an instant answer.',
    },
    {
      match: { kind: 'app-data', device: 'LAPTOP', rule: 'dns-answer' },
      title: '6. Now the browser knows where to go',
      body: 'The answer comes back through the home router (NAT translates the destination back to 192.168.1.10) and the laptop caches it too. Five DNS messages and the browser hasn’t contacted the website yet.',
    },
    {
      match: { kind: 'tcp', device: 'LAPTOP', rule: 'tcp-active-open' },
      exceptVariants: ['warm-caches'],
      title: '7. TCP: open a reliable connection',
      body: 'HTTP/1.1 and HTTP/2 need a **reliable, ordered** byte stream, so the laptop opens a **TCP** connection to 192.0.2.80 port **443** (HTTPS) from a random **ephemeral port**. Step 1 of the three-way handshake: **SYN**. The router’s MAC is already in the ARP cache, so no ARP this time.',
    },
    {
      match: { kind: 'route-lookup', device: 'HOSTING', nth: 1 },
      title: 'Hop by hop across the internet',
      body: 'Home router → ISP → transit provider → hosting provider: the hosting router finds the web server’s subnet directly connected. At each router the **TTL** drops by one and a new Ethernet header is written for the next link; the IP addresses don’t change (apart from the NAT at home). Open the packet list: the same packet appears once per link.',
    },
    {
      match: { kind: 'tcp', device: 'WEB', rule: 'tcp-passive-open' },
      title: 'The server answers SYN-ACK',
      body: 'The web server is listening on 443. It replies **SYN-ACK** to **203.0.113.2** — the public address, because that is all it can see. The laptop completes the handshake with an **ACK**: one full round trip before any data can be sent.',
    },
    {
      match: { kind: 'app-data', device: 'LAPTOP', rule: 'tls-client-hello' },
      title: '8. TLS: ClientHello',
      body: 'Now **TLS 1.3** sets up encryption. The **ClientHello** offers cipher suites and a key share, and names the site (**SNI**) so the server knows which certificate to use. It is sent in **clear text**: anyone on the path can see which site you are visiting, though not what you do there.',
    },
    {
      match: { kind: 'app-data', device: 'WEB', rule: 'tls-server-hello' },
      title: 'ServerHello and the certificate',
      body: 'The server picks the cipher suite and sends its own key share. Both sides can now compute the same keys — the keys never cross the network. Everything after the ServerHello is **encrypted**, including the server’s **certificate**.',
    },
    {
      match: { kind: 'app-data', device: 'LAPTOP', rule: 'tls-established-client' },
      title: '9. Check the certificate, then ask for the page',
      body: 'The browser checks the certificate: is it for **www.example.com**, is it in date, and does it chain to a **root CA** the browser trusts? If any check failed you would see a full-page warning. All good, so it sends **Finished** and the **HTTP/2 GET** in the same flight — TLS 1.3 needs just one round trip.',
    },
    {
      match: { kind: 'app-data', device: 'WEB', rule: 'http-response' },
      title: '10. The server sends the page',
      body: 'The server decrypts the request, finds the page and sends **200 OK** — encrypted. On the wire it is just a TLS “Application Data” record. Click it in the packet list: the inspector shows the ciphertext, plus a decrypted view that only the endpoints could really see.',
    },
    {
      match: { kind: 'complete', device: 'LAPTOP' },
      title: '11. The page renders',
      body: 'The browser decrypts the response, verifies it wasn’t tampered with, and renders it. Count the round trips across the internet before the first byte of the page arrived: **DNS** (from the resolver), **TCP** (1), **TLS** (1), **HTTP** (1). Every one of them is why sites put servers close to users (CDNs).',
    },
    {
      match: { kind: 'tcp', device: 'WEB', rule: 'tcp-closed' },
      title: 'Connection closed',
      body: 'FIN, FIN, ACK: both sides close their half of the connection, and the laptop waits in **TIME-WAIT** in case the last ACK was lost.\n\nThat is the whole journey: every layer of the model did its job. **Application** (HTTP, DNS) · **Presentation/Session** (TLS) · **Transport** (TCP, UDP, ports) · **Network** (IP, routing, NAT) · **Data link** (Ethernet, MAC, ARP, switching) · **Physical** (the links).',
    },
    // ── What-ifs ──
    {
      variants: ['cold-caches'],
      match: { kind: 'dns-cache', device: 'RES', rule: 'resolver-cache-miss' },
      title: '5. A cold resolver starts at the root',
      body: 'This resolver has just restarted: its cache is empty, so it starts from its built-in **root hints** and walks the whole tree — root, then .com, then example.com. Three round trips across the internet before the laptop gets its answer.',
    },
    {
      variants: ['cold-caches'],
      match: { kind: 'app-data', device: 'ROOT' },
      title: 'The root refers to .com',
      body: 'The root servers know only who runs each top-level domain. They answer with a referral to the **.com** servers. The resolver will cache that for two days, which is why most lookups never touch the root.',
    },
    {
      variants: ['warm-caches'],
      match: { kind: 'dns-cache', device: 'LAPTOP' },
      title: '1. Answered from the laptop’s own cache',
      body: 'You visited this site a minute ago, and the answer’s TTL hasn’t expired, so the laptop already knows 192.0.2.80. **No DNS traffic at all.** Most page loads look like this. (On Windows, `ipconfig /displaydns` shows your cache.)',
    },
    {
      variants: ['warm-caches'],
      match: { kind: 'arp-request-sent', device: 'LAPTOP', nth: 1 },
      title: '2. ARP for the gateway — for the TCP SYN',
      body: 'The ARP cache is empty (entries expire after a few minutes), so the laptop still needs the router’s MAC address before the first packet — this time the TCP SYN — can leave.',
    },
    {
      variants: ['http3'],
      match: { kind: 'app-data', device: 'LAPTOP', rule: 'quic-initial' },
      title: '7. HTTP/3: QUIC instead of TCP',
      body: 'The browser knows this site supports **HTTP/3** (servers advertise it, for example in an `Alt-Svc` header or a DNS HTTPS record). HTTP/3 runs over **QUIC**, on **UDP** port 443. No TCP handshake: the first datagram already carries the TLS ClientHello, padded to 1200 bytes.',
    },
    {
      variants: ['http3'],
      match: { kind: 'app-data', device: 'WEB', rule: 'quic-server-hello' },
      title: 'Handshake in one reply',
      body: 'The server answers with its ServerHello and encrypted certificate, coalesced into one UDP datagram. QUIC builds TLS 1.3 in: transport and encryption are agreed together.',
    },
    {
      variants: ['http3'],
      match: { kind: 'app-data', device: 'LAPTOP', rule: 'quic-established' },
      title: '9. One round trip, then the request',
      body: 'Over TCP the browser needed two round trips (TCP, then TLS) before sending the GET. QUIC needs **one**. The request goes in a **1-RTT** packet, where even most of the header is encrypted.',
    },
    {
      variants: ['http3'],
      match: { kind: 'complete', device: 'LAPTOP' },
      title: '11. The page renders — over UDP',
      body: 'The page arrived over QUIC. Compare the packet list with the default run: fewer packets, no SYN or FIN, and almost nothing readable in the clear except the Initial packets.\n\nSecurity teams take note: QUIC traffic is UDP 443, which some firewalls and inspection tools handle differently from TCP 443. Some organisations block it to force browsers back to TCP + TLS, where they can inspect it.',
    },
    {
      variants: ['http3'],
      match: { kind: 'app-data', device: 'WEB', rule: 'http-response' },
      title: '10. The server sends the page',
      body: 'The response travels in a QUIC **STREAM** frame inside a 1-RTT packet. Each request gets its own stream, so a lost packet delays only that stream — over TCP, one loss holds up everything behind it (**head-of-line blocking**).',
    },
    {
      variants: ['plain-http'],
      match: { kind: 'app', device: 'LAPTOP' },
      title: 'You press Enter — on an http:// URL',
      body: 'This time the URL starts with **http://**: plain HTTP on TCP port 80, with no encryption. Watch what that means for everything that follows.',
    },
    {
      variants: ['plain-http'],
      match: { kind: 'app-data', device: 'WEB', rule: 'http-response' },
      title: '10. The server sends the page — in clear text',
      body: 'The request arrived as readable text, and **HTTP/1.1 200 OK** goes back the same way. Click it in the packet list: the whole page is visible in the hex dump.',
    },
    {
      variants: ['plain-http'],
      match: { kind: 'tcp', device: 'LAPTOP', rule: 'tcp-active-open' },
      title: '7. Plain HTTP: port 80',
      body: 'With an **http://** URL there is no TLS. The browser connects to port **80** and, right after the TCP handshake, sends its request in clear text.',
    },
    {
      variants: ['plain-http'],
      match: { kind: 'complete', device: 'LAPTOP' },
      title: '11. Everything was readable',
      body: 'The page arrived, but open any HTTP frame in the packet list: the path, headers, cookies and the page itself crossed four networks in plain text. Anyone on the path — the café Wi-Fi, an ISP, a compromised router — could read or **change** it. That is why browsers now mark HTTP sites “Not secure” and HSTS forces HTTPS.',
    },
  ],
  checkpoints: [
    {
      id: 'first-step',
      match: { kind: 'dns-cache', device: 'LAPTOP', rule: 'dns-cache-miss' },
      prompt: 'Before the browser can contact www.example.com at all, what must happen first?',
      options: [
        { id: 'tcp', label: 'Open a TCP connection to www.example.com' },
        { id: 'dns', label: 'Look up its IP address with DNS' },
        { id: 'arp', label: 'ARP for the web server’s MAC address' },
        { id: 'tls', label: 'Send a TLS ClientHello' },
      ],
      answer: (step: TraceStep) => (step.decision?.rule === 'dns-cache-miss' ? 'dns' : 'tcp'),
      explanation:
        'Every packet needs a destination IP address, and the browser only has a name. DNS comes first. ARP is used later, and only for the next hop on the local subnet — never for a server on the internet.',
    },
    {
      id: 'arp-target',
      match: { kind: 'arp-request-sent', device: 'LAPTOP', nth: 1 },
      prompt: 'The laptop needs a MAC address to send its first packet. Whose MAC does it ask for?',
      options: [
        { id: 'gateway', label: 'The home router’s (192.168.1.1)' },
        { id: 'dns', label: 'The DNS server’s (198.51.100.53)' },
        { id: 'web', label: 'The web server’s (192.0.2.80)' },
        { id: 'isp', label: 'The ISP router’s (203.0.113.1)' },
      ],
      answer: (step) => {
        const t = ipOf(step)?.targetIp;
        return t === '192.168.1.1'
          ? 'gateway'
          : t === '198.51.100.53'
            ? 'dns'
            : t === '192.0.2.80'
              ? 'web'
              : 'isp';
      },
      explanation:
        'The destination is off the local subnet, so the frame goes to the default gateway. MAC addresses only matter on the local link; the router will write a new Ethernet header for the next hop.',
    },
    {
      id: 'resolver-first',
      match: { kind: 'transmit', device: 'RES', pdu: 'dns-query', nth: 1 },
      prompt: 'The ISP’s resolver has no answer for www.example.com. Which server does it query first?',
      options: [
        { id: 'root', label: 'A root server' },
        { id: 'tld', label: 'A .com TLD server' },
        { id: 'auth', label: 'example.com’s authoritative server' },
        { id: 'web', label: 'The web server itself' },
      ],
      answer: (step) => {
        const d = ipOf(step)?.dst;
        return d === '198.51.100.130'
          ? 'root'
          : d === '198.51.100.140'
            ? 'tld'
            : d === '198.51.100.150'
              ? 'auth'
              : 'web';
      },
      explanation:
        'A resolver starts from the closest servers it already knows. With the .com servers cached it skips the root; with an empty cache it must start at the root. Web servers don’t answer DNS questions.',
    },
    {
      id: 'server-sees',
      match: { kind: 'tcp', device: 'WEB', rule: 'tcp-passive-open' },
      prompt: 'The SYN arrives at the web server. Which source IP address does the server see?',
      options: [
        { id: 'private', label: '192.168.1.10 — the laptop' },
        { id: 'public', label: '203.0.113.2 — the home router’s public address' },
        { id: 'isp', label: '203.0.113.1 — the ISP router' },
        { id: 'hosting', label: '192.0.2.1 — its own gateway' },
      ],
      answer: (step) => {
        const s = ipOf(step)?.src;
        return s === '192.168.1.10'
          ? 'private'
          : s === '203.0.113.2'
            ? 'public'
            : s === '203.0.113.1'
              ? 'isp'
              : 'hosting';
      },
      explanation:
        'NAT at the home router replaced the private source address. Routers along the way don’t change IP addresses, so the server sees the home’s public address — the same one for every device in the house.',
    },
    {
      id: 'sni-visible',
      match: { kind: 'transmit', device: 'LAPTOP', pdu: 'tls-client-hello' },
      exceptVariants: ['http3'],
      prompt: 'Someone on the ISP’s network captures this ClientHello. What can they read?',
      options: [
        { id: 'nothing', label: 'Nothing — TLS encrypts everything' },
        { id: 'sni', label: 'The site name (SNI), but not the page or the request' },
        { id: 'all', label: 'Everything, including the URL path and cookies' },
      ],
      answer: (step) => {
        const rec = ipOf(step)?.payload?.app?.records?.[0];
        return !rec || rec.encrypted ? 'nothing' : rec.sni ? 'sni' : 'all';
      },
      explanation:
        'The ClientHello is sent before any keys exist, so it is in clear text — including the SNI, www.example.com. The path, headers, cookies and content all travel later, encrypted. Encrypted Client Hello (ECH) hides the SNI too, but is not yet universal.',
    },
    {
      id: 'quic-transport',
      variants: ['http3'],
      match: { kind: 'transmit', device: 'LAPTOP', pdu: 'quic' },
      prompt: 'Which transport protocol carries this first HTTP/3 packet?',
      options: [
        { id: 'tcp', label: 'TCP, port 443' },
        { id: 'udp', label: 'UDP, port 443' },
        { id: 'ip', label: 'Directly inside IP, with no transport header' },
      ],
      answer: (step) => (ipOf(step)?.payload?.kind === 'udp' ? 'udp' : 'tcp'),
      explanation:
        'QUIC runs over UDP and implements reliability, ordering and congestion control itself. Using UDP lets it work through existing NATs and firewalls, which only understand TCP and UDP.',
    },
  ],
  variants: [
    {
      id: 'cold-caches',
      label: 'Cold caches: the resolver just restarted',
      description: 'Nobody has looked anything up yet: the resolver must start at the root.',
      initial: {},
      assumptions: [
        'The ISP resolver’s cache is empty; it starts from its root hints (198.51.100.130 here).',
      ],
    },
    {
      id: 'warm-caches',
      label: 'Warm caches: you visited a minute ago',
      description: 'The laptop still has www.example.com cached.',
      initial: {
        dns: {
          RES: COM_CACHED,
          LAPTOP: [{ name: 'www.example.com', type: 'A', ttl: 300, data: '192.0.2.80' }],
        },
      },
      assumptions: [
        'The laptop’s DNS cache already holds www.example.com A 192.0.2.80. Its ARP cache has expired.',
      ],
    },
    {
      id: 'http3',
      label: 'HTTP/3 over QUIC',
      description: 'The browser already knows the site supports HTTP/3, so it uses QUIC on UDP 443.',
      actions: [{ at: 0, device: 'LAPTOP', action: { type: 'http-get', url: URL, http3: true } }],
      assumptions: [
        'The browser learned earlier (Alt-Svc or a DNS HTTPS record) that the site supports HTTP/3. QUIC is modelled structurally: packet types, coalescing and sizes, without real cryptography or loss recovery.',
      ],
    },
    {
      id: 'plain-http',
      label: 'Plain HTTP (no TLS)',
      description: 'The URL is http://www.example.com/ — no encryption.',
      actions: [{ at: 0, device: 'LAPTOP', action: { type: 'http-get', url: 'http://www.example.com/' } }],
    },
  ],
});
