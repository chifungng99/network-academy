import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 06-ipv6/why-ipv6. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'w6-bits',
    type: 'input',
    prompt: 'How many bits long is an IPv6 address?',
    accept: ['128'],
    format: 'number',
    explanation: '128 bits, versus 32 for IPv4.',
    tags: ['ipv6'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'w6-why',
    type: 'single',
    prompt: 'What was the main reason for IPv6?',
    options: [
      {
        id: 'a',
        label: 'IPv4 was too slow',
      },
      {
        id: 'b',
        label: 'IPv4 ran out of addresses',
      },
      {
        id: 'c',
        label: 'IPv4 had no routing',
      },
      {
        id: 'd',
        label: 'IPv4 could not carry TCP',
      },
    ],
    answer: 'b',
    explanation: 'The 32-bit IPv4 space was exhausted; NAT only delayed the problem.',
    tags: ['ipv6'],
    objectives: ['np009:1.8'],
    difficulty: 'foundation',
  },
  {
    id: 'w6-header',
    type: 'single',
    prompt: 'Which is true of the IPv6 header compared with IPv4?',
    options: [
      {
        id: 'a',
        label: 'It has a checksum that routers recompute',
      },
      {
        id: 'b',
        label: 'It is a fixed 40 bytes with no header checksum',
      },
      {
        id: 'c',
        label: 'It is variable, 20–60 bytes',
      },
      {
        id: 'd',
        label: 'It has no source address',
      },
    ],
    answer: 'b',
    explanation:
      'IPv6 uses a fixed 40-byte header and drops the header checksum; options go into extension headers.',
    tags: ['ipv6'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'w6-frag',
    type: 'single',
    prompt: 'Who may fragment an IPv6 packet?',
    options: [
      {
        id: 'a',
        label: 'Any router on the path',
      },
      {
        id: 'b',
        label: 'Only the sending host',
      },
      {
        id: 'c',
        label: 'Only the destination',
      },
      {
        id: 'd',
        label: 'Nobody — IPv6 packets cannot be fragmented',
      },
    ],
    answer: 'b',
    explanation: 'Routers never fragment IPv6; they send ICMPv6 Packet Too Big and the source adapts.',
    tags: ['ipv6', 'mtu'],
    difficulty: 'core',
  },
  {
    id: 'w6-broadcast',
    type: 'single',
    prompt: 'How does IPv6 replace broadcast?',
    options: [
      {
        id: 'a',
        label: 'It uses unicast only',
      },
      {
        id: 'b',
        label: 'It uses multicast',
      },
      {
        id: 'c',
        label: 'It keeps broadcast but limits it',
      },
      {
        id: 'd',
        label: 'It uses anycast for everything',
      },
    ],
    answer: 'b',
    explanation: 'IPv6 has no broadcast; jobs like address resolution use multicast groups.',
    tags: ['ipv6'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'w6-dual',
    type: 'single',
    prompt: 'A network runs IPv4 and IPv6 side by side on every device. What is this called?',
    options: [
      {
        id: 'a',
        label: 'Tunnelling',
      },
      {
        id: 'b',
        label: 'Dual stack',
      },
      {
        id: 'c',
        label: 'NAT64',
      },
      {
        id: 'd',
        label: '6to4',
      },
    ],
    answer: 'b',
    explanation: 'Dual stack is the most common transition method.',
    tags: ['ipv6', 'transition'],
    objectives: ['np009:1.8'],
    difficulty: 'foundation',
  },
  {
    id: 'w6-nat64',
    type: 'single',
    prompt: 'An IPv6-only phone reaches an IPv4-only website. Which technology does that?',
    options: [
      {
        id: 'a',
        label: 'Dual stack',
      },
      {
        id: 'b',
        label: 'NAT64 with DNS64',
      },
      {
        id: 'c',
        label: 'ARP',
      },
      {
        id: 'd',
        label: 'SLAAC',
      },
    ],
    answer: 'b',
    explanation: 'DNS64 synthesises IPv6 addresses for IPv4-only names; NAT64 translates the packets.',
    tags: ['ipv6', 'transition'],
    objectives: ['np009:1.8'],
    difficulty: 'core',
  },
  {
    id: 'w6-aaaa',
    type: 'single',
    prompt: 'Which DNS record type holds an IPv6 address?',
    options: [
      {
        id: 'a',
        label: 'A',
      },
      {
        id: 'b',
        label: 'AAAA',
      },
      {
        id: 'c',
        label: 'PTR',
      },
      {
        id: 'd',
        label: 'MX',
      },
    ],
    answer: 'b',
    explanation: 'AAAA (“quad-A”) records hold IPv6 addresses; A records hold IPv4.',
    tags: ['ipv6', 'dns'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
];
