import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 00-orientation/web-request-journey. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'wrj-order',
    type: 'order',
    prompt:
      'A laptop with empty caches opens https://www.example.org/. Put these events in the order they first happen.',
    items: [
      { id: 'arp', label: 'ARP request for the default gateway' },
      { id: 'dns', label: 'DNS query for www.example.org' },
      { id: 'syn', label: 'TCP SYN to port 443' },
      { id: 'hello', label: 'TLS ClientHello' },
      { id: 'get', label: 'HTTP GET request' },
    ],
    answer: ['arp', 'dns', 'syn', 'hello', 'get'],
    explanation:
      'The DNS server is off-subnet, so the very first frame needs the gateway’s MAC (ARP). Then DNS, then TCP, then TLS, and only then the HTTP request.',
    tags: ['journey'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'wrj-arp-target',
    type: 'single',
    prompt:
      'A laptop at 10.0.5.20/24 (gateway 10.0.5.1) connects to a web server at 192.0.2.44. Whose MAC address does it ARP for?',
    options: [
      { id: 'a', label: '192.0.2.44 — the web server' },
      { id: 'b', label: '10.0.5.1 — the default gateway' },
      { id: 'c', label: 'Its DNS server' },
      { id: 'd', label: 'Nobody — ARP is only for local servers, and this one is remote' },
    ],
    answer: 'b',
    explanation:
      'The server is on another network, so the frame goes to the gateway, and the laptop needs the gateway’s MAC. Option d is half right: it never ARPs for a remote address, but it still ARPs for the next hop.',
    tags: ['journey', 'arp'],
    objectives: ['ccna2:3.1'],
    difficulty: 'foundation',
  },
  {
    id: 'wrj-what-changes',
    type: 'multi',
    prompt:
      'A packet from a home laptop crosses the home router (doing NAT) and then three more routers. Which change at some point on the way? Select all that apply.',
    options: [
      { id: 'smac', label: 'Source MAC address' },
      { id: 'sip', label: 'Source IP address' },
      { id: 'dip', label: 'Destination IP address' },
      { id: 'ttl', label: 'TTL' },
    ],
    answer: ['smac', 'sip', 'ttl'],
    explanation:
      'Every router writes a new Ethernet header and decrements the TTL. NAT at the home router changes the source IP (private → public). The destination IP stays the same all the way to the server.',
    tags: ['journey', 'nat', 'routing'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'wrj-server-sees',
    type: 'single',
    prompt:
      'Four devices in a home behind one NAT router browse the same website. What source addresses does the web server see?',
    options: [
      { id: 'a', label: 'Four different private addresses' },
      { id: 'b', label: 'One public address — the home router’s — with different source ports' },
      { id: 'c', label: 'The ISP router’s address' },
    ],
    answer: 'b',
    explanation:
      'PAT gives every inside device the same public address and keeps the conversations apart by port. The private addresses never leave the home.',
    tags: ['journey', 'nat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'foundation',
  },
  {
    id: 'wrj-resolver',
    type: 'single',
    prompt: 'What does a recursive DNS resolver do when it has nothing cached for a name?',
    options: [
      { id: 'a', label: 'Returns “not found” to the client' },
      {
        id: 'b',
        label:
          'Follows referrals itself — root, then the TLD, then the domain’s authoritative server — and returns the final answer',
      },
      { id: 'c', label: 'Asks the web server for its own address' },
      { id: 'd', label: 'Broadcasts the question on the local network' },
    ],
    answer: 'b',
    explanation:
      'The client asks one question; the resolver does the walk down the DNS tree, caches everything, and answers. Resolvers usually already know the TLD servers, so they rarely need the root.',
    tags: ['journey', 'dns'],
    objectives: ['ccna2:4.4'],
    difficulty: 'foundation',
  },
  {
    id: 'wrj-ports',
    type: 'single',
    prompt: 'Which transport and port does a browser normally use for https:// over HTTP/2?',
    options: [
      { id: 'a', label: 'TCP 443' },
      { id: 'b', label: 'TCP 80' },
      { id: 'c', label: 'UDP 53' },
      { id: 'd', label: 'UDP 443' },
    ],
    answer: 'a',
    explanation: 'HTTPS is TCP 443. TCP 80 is plain HTTP, UDP 53 is DNS, and UDP 443 is QUIC (HTTP/3).',
    tags: ['journey', 'ports'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'wrj-sni',
    type: 'single',
    prompt:
      'An attacker captures all traffic between a user and an HTTPS website (no Encrypted Client Hello). What can they learn without breaking TLS?',
    options: [
      { id: 'a', label: 'Nothing at all' },
      {
        id: 'b',
        label: 'The site name from the SNI and the IP addresses, but not the pages, headers or cookies',
      },
      { id: 'c', label: 'The full URLs, but not the page content' },
      { id: 'd', label: 'Everything, since the handshake is in clear text' },
    ],
    answer: 'b',
    explanation:
      'The ClientHello (with SNI) is sent before keys exist. Everything after the handshake — including the URL path, headers and cookies — is encrypted. The DNS lookup may also reveal the name unless it is encrypted.',
    tags: ['journey', 'tls', 'security'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'wrj-cert',
    type: 'multi',
    prompt:
      'Before trusting www.example.com, what does the browser check about its certificate? Select all that apply.',
    options: [
      { id: 'name', label: 'It is issued for www.example.com' },
      { id: 'date', label: 'It is within its validity dates' },
      { id: 'ca', label: 'It chains to a root certificate authority the browser trusts' },
      { id: 'ip', label: 'The server’s IP address is in the same country as the user' },
    ],
    answer: ['name', 'date', 'ca'],
    explanation:
      'Name, validity period and chain of trust (plus the signature proving the server holds the private key). Location plays no part.',
    tags: ['journey', 'tls'],
    difficulty: 'core',
  },
  {
    id: 'wrj-quic',
    type: 'single',
    prompt: 'Why can HTTP/3 send its first request one round trip sooner than HTTPS over TCP?',
    options: [
      { id: 'a', label: 'It skips encryption' },
      { id: 'b', label: 'QUIC combines the transport and TLS handshakes into one round trip' },
      { id: 'c', label: 'It doesn’t need DNS' },
      { id: 'd', label: 'UDP packets travel faster than TCP packets' },
    ],
    answer: 'b',
    explanation:
      'Over TCP, the TCP handshake and then the TLS handshake each take a round trip. QUIC carries the TLS handshake in its first packets, so both are done in one. It is still fully encrypted and still needs DNS.',
    tags: ['journey', 'quic'],
    difficulty: 'core',
  },
  {
    id: 'wrj-warm',
    type: 'single',
    prompt:
      'You reload a page a minute later. The DNS answer is cached but the TCP connection was closed. Which of these still has to happen?',
    options: [
      { id: 'a', label: 'A DNS query to the resolver' },
      { id: 'b', label: 'The resolver querying the root servers' },
      { id: 'c', label: 'A new TCP handshake and TLS handshake' },
      { id: 'd', label: 'Nothing — the page loads from the DNS cache' },
    ],
    answer: 'c',
    explanation:
      'The DNS cache only stores the address. A new connection still needs TCP and TLS (TLS resumption can shorten it). The page itself might come from the browser’s HTTP cache, which is a different thing.',
    tags: ['journey', 'dns', 'tcp'],
    difficulty: 'core',
  },
];
