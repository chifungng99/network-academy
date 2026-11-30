import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 23-capstone/journey-full. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'jf-order',
    type: 'order',
    prompt: 'Put the stages of opening https://www.example.com in order, for a laptop with an empty cache.',
    items: [
      {
        id: 'a',
        label: 'Resolve the name with DNS',
      },
      {
        id: 'b',
        label: 'Decide the server is remote and ARP for the gateway',
      },
      {
        id: 'c',
        label: 'The edge router translates the source with PAT',
      },
      {
        id: 'd',
        label: 'TCP three-way handshake',
      },
      {
        id: 'e',
        label: 'TLS handshake and certificate check',
      },
      {
        id: 'f',
        label: 'HTTP GET and 200 OK',
      },
    ],
    answer: ['a', 'b', 'c', 'd', 'e', 'f'],
    explanation:
      'DNS first (the DNS query itself needs ARP and the gateway too); then TCP, TLS and HTTP to the web server.',
    tags: ['capstone'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'jf-before',
    type: 'single',
    prompt: 'Which of these must already have happened before the laptop sends its first DNS query?',
    options: [
      {
        id: 'a',
        label: 'DHCP gave it an address, mask, gateway and DNS server',
      },
      {
        id: 'b',
        label: 'A TLS handshake',
      },
      {
        id: 'c',
        label: 'An HTTP request',
      },
      {
        id: 'd',
        label: 'A BGP session from the laptop',
      },
    ],
    answer: 'a',
    explanation: 'Without an address and a DNS server, the laptop has nothing to send from or to.',
    tags: ['capstone', 'dhcp'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'jf-rewrite',
    type: 'single',
    prompt: 'As a packet crosses three routers to a web server, which fields change at every hop?',
    options: [
      {
        id: 'a',
        label: 'The source and destination MAC addresses and the TTL',
      },
      {
        id: 'b',
        label: 'The source and destination IP addresses',
      },
      {
        id: 'c',
        label: 'The TCP ports',
      },
      {
        id: 'd',
        label: 'The HTTP Host header',
      },
    ],
    answer: 'a',
    explanation: 'Frames are rebuilt per link; IP addresses change only at NAT.',
    tags: ['capstone', 'encapsulation'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'jf-ntp',
    type: 'single',
    prompt: 'A laptop’s clock is a year wrong. At which stage is the web request most likely to fail?',
    options: [
      {
        id: 'a',
        label: 'TLS — the certificate appears not yet valid or expired',
      },
      {
        id: 'b',
        label: 'ARP',
      },
      {
        id: 'c',
        label: 'DNS',
      },
      {
        id: 'd',
        label: 'TCP',
      },
    ],
    answer: 'a',
    explanation: 'Certificate validity is checked against the local clock.',
    tags: ['capstone', 'tls', 'ntp'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'jf-visible',
    type: 'single',
    prompt: 'With HTTPS in use, what can a network monitoring system still see about the request?',
    options: [
      {
        id: 'a',
        label: 'Who talked to whom, when, how much — and usually the server name (DNS, SNI)',
      },
      {
        id: 'b',
        label: 'The page contents',
      },
      {
        id: 'c',
        label: 'The user’s password',
      },
      {
        id: 'd',
        label: 'Nothing at all',
      },
    ],
    answer: 'a',
    explanation: 'Encryption hides content, not the conversation’s metadata.',
    tags: ['capstone', 'security'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'jf-fail-dns',
    type: 'single',
    prompt:
      'The page fails, and `nslookup www.example.com` returns “Non-existent domain”. Which stage failed?',
    options: [
      {
        id: 'a',
        label: 'Name resolution',
      },
      {
        id: 'b',
        label: 'The local gateway',
      },
      {
        id: 'c',
        label: 'TLS',
      },
      {
        id: 'd',
        label: 'HTTP',
      },
    ],
    answer: 'a',
    explanation: 'NXDOMAIN means the name isn’t there; no connection was ever attempted.',
    tags: ['capstone', 'dns'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'jf-502',
    type: 'single',
    prompt: 'The browser gets a 502 Bad Gateway. Which device produced it?',
    options: [
      {
        id: 'a',
        label: 'A reverse proxy or load balancer in front of the server',
      },
      {
        id: 'b',
        label: 'The laptop',
      },
      {
        id: 'c',
        label: 'The home router',
      },
      {
        id: 'd',
        label: 'The DNS resolver',
      },
    ],
    answer: 'a',
    explanation: 'The proxy couldn’t get a valid response from the server behind it.',
    tags: ['capstone', 'http'],
    objectives: ['np009:5.5'],
    difficulty: 'stretch',
  },
  {
    id: 'jf-layers',
    type: 'multi',
    prompt: 'Which pairings of protocol and layer are correct? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'ARP — between Layers 2 and 3',
      },
      {
        id: 'b',
        label: 'TCP — Layer 4',
      },
      {
        id: 'c',
        label: 'HTTP — Layer 7',
      },
      {
        id: 'd',
        label: 'DNS — Layer 2',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'DNS is an application-layer protocol.',
    tags: ['capstone'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
];
