import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 22-troubleshooting/reachability. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 're-hostunreach',
    type: 'single',
    prompt:
      'Ping reports “Reply from 192.168.10.10: Destination host unreachable.”, where 192.168.10.10 is the PC itself. What failed?',
    options: [
      {
        id: 'a',
        label: 'The PC couldn’t ARP for its next hop',
      },
      {
        id: 'b',
        label: 'A router had no route',
      },
      {
        id: 'c',
        label: 'An ACL blocked it',
      },
      {
        id: 'd',
        label: 'The destination’s firewall dropped it',
      },
    ],
    answer: 'a',
    explanation: 'The reply’s source is the PC: the problem is on its own link.',
    tags: ['troubleshooting', 'icmp'],
    objectives: ['np009:5.5', 'ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 're-netunreach',
    type: 'single',
    prompt: '“Reply from 10.1.1.1: Destination net unreachable.” Where should you look?',
    options: [
      {
        id: 'a',
        label: 'The routing table of the router at 10.1.1.1',
      },
      {
        id: 'b',
        label: 'The PC’s DNS settings',
      },
      {
        id: 'c',
        label: 'The destination server',
      },
      {
        id: 'd',
        label: 'The switch',
      },
    ],
    answer: 'a',
    explanation: 'The router that sent the error had no route.',
    tags: ['troubleshooting', 'icmp', 'routing'],
    objectives: ['ccna2:3.2'],
    difficulty: 'core',
  },
  {
    id: 're-timeout',
    type: 'single',
    prompt: 'Ping times out, but the web page on the same server loads. Most likely explanation?',
    options: [
      {
        id: 'a',
        label: 'ICMP echo is blocked, for example by the server’s firewall',
      },
      {
        id: 'b',
        label: 'The server is down',
      },
      {
        id: 'c',
        label: 'A routing loop',
      },
      {
        id: 'd',
        label: 'The MTU is too large',
      },
    ],
    answer: 'a',
    explanation: 'A failed ping proves little; test the real service.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 're-tracert',
    type: 'single',
    prompt: 'What does Windows `tracert` send by default?',
    options: [
      {
        id: 'a',
        label: 'ICMP Echo Requests with increasing TTL',
      },
      {
        id: 'b',
        label: 'UDP to high ports',
      },
      {
        id: 'c',
        label: 'TCP SYNs to port 80',
      },
      {
        id: 'd',
        label: 'ARP requests',
      },
    ],
    answer: 'a',
    explanation: 'Linux and macOS traceroute use UDP by default.',
    tags: ['troubleshooting', 'traceroute'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 're-stars',
    type: 'single',
    prompt: 'A traceroute shows * * * at hop 3, but hops 4 to 8 answer normally. What does it mean?',
    options: [
      {
        id: 'a',
        label: 'Router 3 doesn’t send Time Exceeded (or rate-limits it) — not a fault',
      },
      {
        id: 'b',
        label: 'The path breaks at hop 3',
      },
      {
        id: 'c',
        label: 'Hop 3 is a loop',
      },
      {
        id: 'd',
        label: 'DNS failed',
      },
    ],
    answer: 'a',
    explanation: 'Later hops answering proves packets pass through hop 3.',
    tags: ['troubleshooting', 'traceroute'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 're-mtu',
    type: 'single',
    prompt: 'Small web pages load over a VPN but large downloads hang. Which test fits?',
    options: [
      {
        id: 'a',
        label: 'Pings with don’t-fragment set and increasing size',
      },
      {
        id: 'b',
        label: 'nslookup',
      },
      {
        id: 'c',
        label: 'arp -a',
      },
      {
        id: 'd',
        label: 'ipconfig /renew',
      },
    ],
    answer: 'a',
    explanation: 'It finds the largest packet the path carries.',
    tags: ['troubleshooting', 'mtu'],
    objectives: ['np009:5.5'],
    difficulty: 'stretch',
  },
  {
    id: 're-ttl',
    type: 'input',
    prompt:
      'A Linux server (initial TTL 64) answers your ping with TTL=61. How many routers are on the path?',
    accept: ['3', 'three'],
    format: 'text',
    explanation: '64 − 61 = 3.',
    tags: ['troubleshooting', 'ttl'],
    placeholder: 'a number',
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 're-mtr',
    type: 'single',
    prompt:
      'Users report intermittent slowness to a remote site. Which tool shows loss and latency at every hop over time?',
    options: [
      {
        id: 'a',
        label: 'pathping or mtr',
      },
      {
        id: 'b',
        label: 'ipconfig',
      },
      {
        id: 'c',
        label: 'nslookup',
      },
      {
        id: 'd',
        label: 'arp',
      },
    ],
    answer: 'a',
    explanation: 'They trace the path and keep measuring each hop.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.5', 'np009:5.4'],
    difficulty: 'core',
  },
];
