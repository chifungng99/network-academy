import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 14-nat/why-nat. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'wn-1918',
    type: 'multi',
    prompt: 'Which ranges are RFC 1918 private addresses? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: '10.0.0.0/8',
      },
      {
        id: 'b',
        label: '172.16.0.0/12',
      },
      {
        id: 'c',
        label: '192.168.0.0/16',
      },
      {
        id: 'd',
        label: '100.64.0.0/10',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: '100.64.0.0/10 is shared address space for CGNAT (RFC 6598).',
    tags: ['nat', 'addressing'],
    objectives: ['np009:1.7'],
    difficulty: 'foundation',
  },
  {
    id: 'wn-why',
    type: 'single',
    prompt: 'Why was NAT introduced?',
    options: [
      {
        id: 'a',
        label: 'To encrypt traffic',
      },
      {
        id: 'b',
        label: 'To let many hosts with private addresses share a few public IPv4 addresses',
      },
      {
        id: 'c',
        label: 'To speed up routing',
      },
      {
        id: 'd',
        label: 'To replace DNS',
      },
    ],
    answer: 'b',
    explanation: 'IPv4 exhaustion.',
    tags: ['nat'],
    objectives: ['np009:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'wn-route',
    type: 'single',
    prompt: 'What does an internet router do with a packet addressed to 192.168.1.10?',
    options: [
      {
        id: 'a',
        label: 'Routes it to the nearest 192.168.1.0/24',
      },
      {
        id: 'b',
        label: 'Drops it: private addresses are not routed on the internet',
      },
      {
        id: 'c',
        label: 'Broadcasts it',
      },
      {
        id: 'd',
        label: 'Sends it to the ISP’s DNS',
      },
    ],
    answer: 'b',
    explanation: 'Many private networks use the same ranges, so they can’t be routed globally.',
    tags: ['nat', 'addressing'],
    objectives: ['np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'wn-pat',
    type: 'single',
    prompt: 'How can thousands of hosts share one public address?',
    options: [
      {
        id: 'a',
        label: 'Time-sharing the address',
      },
      {
        id: 'b',
        label: 'PAT tells their conversations apart by translated source port',
      },
      {
        id: 'c',
        label: 'By using different MAC addresses',
      },
      {
        id: 'd',
        label: 'They can’t',
      },
    ],
    answer: 'b',
    explanation: 'About 64,000 ports per address and protocol.',
    tags: ['nat', 'pat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'wn-e2e',
    type: 'single',
    prompt: 'What does NAT break, in principle?',
    options: [
      {
        id: 'a',
        label: 'DNS',
      },
      {
        id: 'b',
        label: 'End-to-end addressing: outside hosts can’t start connections to inside hosts',
      },
      {
        id: 'c',
        label: 'ARP',
      },
      {
        id: 'd',
        label: 'TCP checksums',
      },
    ],
    answer: 'b',
    explanation: 'Hence NAT traversal, port forwarding and the like.',
    tags: ['nat'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'wn-alg',
    type: 'single',
    prompt: 'Why do FTP and SIP need special help from a NAT device?',
    options: [
      {
        id: 'a',
        label: 'They use UDP',
      },
      {
        id: 'b',
        label: 'They carry IP addresses and ports inside their payload, which plain NAT doesn’t rewrite',
      },
      {
        id: 'c',
        label: 'They are encrypted',
      },
      {
        id: 'd',
        label: 'They don’t',
      },
    ],
    answer: 'b',
    explanation: 'An application-level gateway (ALG) rewrites them.',
    tags: ['nat'],
    objectives: ['np009:2.1'],
    difficulty: 'stretch',
  },
  {
    id: 'wn-logs',
    type: 'single',
    prompt: 'An attack came from your office’s single public IP. What do you need to find the inside host?',
    options: [
      {
        id: 'a',
        label: 'Nothing — the IP identifies it',
      },
      {
        id: 'b',
        label: 'NAT translation logs mapping the public IP and port, at that time, to an inside address',
      },
      {
        id: 'c',
        label: 'The ISP’s DHCP logs',
      },
      {
        id: 'd',
        label: 'The MAC address',
      },
    ],
    answer: 'b',
    explanation: 'Without them, attribution stops at the edge.',
    tags: ['nat', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'wn-v6',
    type: 'single',
    prompt: 'Why is NAT not part of normal IPv6 design?',
    options: [
      {
        id: 'a',
        label: 'IPv6 forbids it',
      },
      {
        id: 'b',
        label: 'There are enough addresses for every device to have a global one',
      },
      {
        id: 'c',
        label: 'IPv6 has no ports',
      },
      {
        id: 'd',
        label: 'IPv6 uses broadcasts',
      },
    ],
    answer: 'b',
    explanation: 'Security comes from a firewall instead.',
    tags: ['nat', 'ipv6'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
];
