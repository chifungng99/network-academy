import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 06-ipv6/address-types. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'at-fe80',
    type: 'single',
    prompt: 'What type of address is fe80::21a:a0ff:fe10:a?',
    options: [
      {
        id: 'a',
        label: 'Global unicast',
      },
      {
        id: 'b',
        label: 'Link-local',
      },
      {
        id: 'c',
        label: 'Unique local',
      },
      {
        id: 'd',
        label: 'Multicast',
      },
    ],
    answer: 'b',
    explanation: 'fe80::/10 is link-local: valid only on one link.',
    tags: ['address-types'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'at-fd',
    type: 'single',
    prompt: 'What type of address starts with fd?',
    options: [
      {
        id: 'a',
        label: 'Global unicast',
      },
      {
        id: 'b',
        label: 'Unique local',
      },
      {
        id: 'c',
        label: 'Link-local',
      },
      {
        id: 'd',
        label: 'Multicast',
      },
    ],
    answer: 'b',
    explanation: 'fd00::/8 (part of fc00::/7) is unique local — the IPv6 counterpart of private addresses.',
    tags: ['address-types'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'at-gua',
    type: 'single',
    prompt: 'Which range is global unicast?',
    options: [
      {
        id: 'a',
        label: '2000::/3',
      },
      {
        id: 'b',
        label: 'fc00::/7',
      },
      {
        id: 'c',
        label: 'fe80::/10',
      },
      {
        id: 'd',
        label: 'ff00::/8',
      },
    ],
    answer: 'a',
    explanation: 'Global unicast addresses start with 2 or 3 in binary 001.',
    tags: ['address-types'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'at-allnodes',
    type: 'single',
    prompt: 'Which multicast address reaches all IPv6 nodes on the link?',
    options: [
      {
        id: 'a',
        label: 'ff02::1',
      },
      {
        id: 'b',
        label: 'ff02::2',
      },
      {
        id: 'c',
        label: 'ff05::1',
      },
      {
        id: 'd',
        label: '::1',
      },
    ],
    answer: 'a',
    explanation: 'ff02::1 is all-nodes; ff02::2 is all-routers.',
    tags: ['address-types', 'multicast'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'at-loopback',
    type: 'single',
    prompt: 'What is the IPv6 loopback address?',
    options: [
      {
        id: 'a',
        label: '::',
      },
      {
        id: 'b',
        label: '::1',
      },
      {
        id: 'c',
        label: 'fe80::1',
      },
      {
        id: 'd',
        label: 'ff02::1',
      },
    ],
    answer: 'b',
    explanation: '::1 is loopback; :: is the unspecified address.',
    tags: ['address-types'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'at-nobcast',
    type: 'single',
    prompt: 'Which address type does IPv6 NOT have?',
    options: [
      {
        id: 'a',
        label: 'Unicast',
      },
      {
        id: 'b',
        label: 'Anycast',
      },
      {
        id: 'c',
        label: 'Multicast',
      },
      {
        id: 'd',
        label: 'Broadcast',
      },
    ],
    answer: 'd',
    explanation: 'IPv6 has no broadcast.',
    tags: ['address-types'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'at-solicited',
    type: 'input',
    prompt: 'What is the solicited-node multicast address for 2001:db8:10::20?',
    accept: ['ff02::1:ff00:20'],
    format: 'text',
    explanation: 'ff02::1:ff followed by the last 24 bits (00:0020): ff02::1:ff00:20.',
    tags: ['address-types', 'ndp'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'at-scope',
    type: 'single',
    prompt:
      'How many link-local addresses does a typical IPv6 interface have, and how many global ones can it have?',
    options: [
      {
        id: 'a',
        label: 'One link-local; one or more global',
      },
      {
        id: 'b',
        label: 'None; exactly one',
      },
      {
        id: 'c',
        label: 'Exactly one of each',
      },
      {
        id: 'd',
        label: 'Several link-local; no global',
      },
    ],
    answer: 'a',
    explanation:
      'Every interface makes one link-local address and may have several global ones (stable, temporary, manual).',
    tags: ['address-types'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
];
