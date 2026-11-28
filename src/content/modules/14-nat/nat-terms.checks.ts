import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 14-nat/nat-terms. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ntm-il',
    type: 'single',
    prompt: 'In Cisco terms, what is the inside local address?',
    options: [
      {
        id: 'a',
        label: 'The public address of an inside host',
      },
      {
        id: 'b',
        label: 'The real (usually private) address of an inside host',
      },
      {
        id: 'c',
        label: 'The outside server’s address',
      },
      {
        id: 'd',
        label: 'The router’s loopback',
      },
    ],
    answer: 'b',
    explanation: 'Inside = whose; local = as seen inside.',
    tags: ['nat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'foundation',
  },
  {
    id: 'ntm-ig',
    type: 'single',
    prompt: 'PC-A 192.168.10.10 appears on the internet as 203.0.113.17. What is 203.0.113.17?',
    options: [
      {
        id: 'a',
        label: 'Inside local',
      },
      {
        id: 'b',
        label: 'Inside global',
      },
      {
        id: 'c',
        label: 'Outside local',
      },
      {
        id: 'd',
        label: 'Outside global',
      },
    ],
    answer: 'b',
    explanation: 'How the inside host looks from outside.',
    tags: ['nat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ntm-og',
    type: 'single',
    prompt:
      'PC-A browses to 198.51.100.80. With ordinary inside NAT, what are that server’s outside local and outside global addresses?',
    options: [
      {
        id: 'a',
        label: 'Both 198.51.100.80',
      },
      {
        id: 'b',
        label: 'Outside local 192.168.10.80',
      },
      {
        id: 'c',
        label: 'Outside global 203.0.113.17',
      },
      {
        id: 'd',
        label: 'They are undefined',
      },
    ],
    answer: 'a',
    explanation: 'They differ only when outside addresses are translated too.',
    tags: ['nat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ntm-dash',
    type: 'single',
    prompt:
      'In show ip nat translations, an entry shows --- for protocol and outside columns. What kind of entry is it?',
    options: [
      {
        id: 'a',
        label: 'A PAT entry',
      },
      {
        id: 'b',
        label: 'An address-only entry: static NAT or dynamic NAT from a pool',
      },
      {
        id: 'c',
        label: 'An expired entry',
      },
      {
        id: 'd',
        label: 'An error',
      },
    ],
    answer: 'b',
    explanation: 'PAT entries show the protocol and ports.',
    tags: ['nat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ntm-in2out',
    type: 'single',
    prompt: 'For a packet going inside → outside, what does the router do first?',
    options: [
      {
        id: 'a',
        label: 'Translate, then route',
      },
      {
        id: 'b',
        label: 'Route, then translate the source',
      },
      {
        id: 'c',
        label: 'Translate both addresses',
      },
      {
        id: 'd',
        label: 'Neither',
      },
    ],
    answer: 'b',
    explanation: 'Outside → inside is the reverse: translate first, then route.',
    tags: ['nat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'stretch',
  },
  {
    id: 'ntm-out2in',
    type: 'single',
    prompt: 'A reply arrives on the outside interface. Which address does the routing table look up?',
    options: [
      {
        id: 'a',
        label: 'The inside global',
      },
      {
        id: 'b',
        label: 'The inside local, after translation',
      },
      {
        id: 'c',
        label: 'The outside local',
      },
      {
        id: 'd',
        label: 'The router’s own address',
      },
    ],
    answer: 'b',
    explanation: 'NAT runs before routing on outside → inside traffic.',
    tags: ['nat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'stretch',
  },
  {
    id: 'ntm-acl',
    type: 'single',
    prompt:
      'An ACL inbound on the outside interface must match which destination address for traffic to a NATed server?',
    options: [
      {
        id: 'a',
        label: 'Its inside local address',
      },
      {
        id: 'b',
        label: 'Its inside global address',
      },
      {
        id: 'c',
        label: 'Its MAC address',
      },
      {
        id: 'd',
        label: 'Any',
      },
    ],
    answer: 'b',
    explanation: 'The ACL sees the packet before translation.',
    tags: ['nat', 'acl'],
    objectives: ['ccna2:4.3'],
    difficulty: 'stretch',
  },
  {
    id: 'ntm-pat',
    type: 'single',
    prompt:
      'A PAT entry reads tcp 203.0.113.2:1024 192.168.10.20:50000 198.51.100.80:80. Which port did the inside host use?',
    options: [
      {
        id: 'a',
        label: '1024',
      },
      {
        id: 'b',
        label: '50000',
      },
      {
        id: 'c',
        label: '80',
      },
      {
        id: 'd',
        label: 'None',
      },
    ],
    answer: 'b',
    explanation: 'Inside local 192.168.10.20:50000; PAT changed it to 1024 because 50000 was taken.',
    tags: ['nat', 'pat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
];
