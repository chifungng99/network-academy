import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 06-ipv6/slaac-dhcpv6. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sl-first',
    type: 'single',
    prompt: 'What is the first IPv6 address a host forms when its interface comes up?',
    options: [
      {
        id: 'a',
        label: 'A global address from DHCPv6',
      },
      {
        id: 'b',
        label: 'A link-local address',
      },
      {
        id: 'c',
        label: 'A unique local address',
      },
      {
        id: 'd',
        label: 'The loopback address',
      },
    ],
    answer: 'b',
    explanation: 'The link-local address needs no router or server and is formed immediately.',
    tags: ['slaac'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'sl-dad-src',
    type: 'single',
    prompt: 'During Duplicate Address Detection, what source address does the Neighbor Solicitation use?',
    options: [
      {
        id: 'a',
        label: 'The tentative address',
      },
      {
        id: 'b',
        label: '::',
      },
      {
        id: 'c',
        label: 'ff02::1',
      },
      {
        id: 'd',
        label: 'The router’s address',
      },
    ],
    answer: 'b',
    explanation:
      'The tentative address may not be used yet, so the probe comes from the unspecified address.',
    tags: ['slaac', 'dad'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'sl-where',
    type: 'single',
    prompt: 'With SLAAC, where does the host’s global address come from?',
    options: [
      {
        id: 'a',
        label: 'A DHCPv6 server assigns it',
      },
      {
        id: 'b',
        label: 'The router assigns it and records it',
      },
      {
        id: 'c',
        label: 'The host combines the advertised /64 prefix with its own interface ID',
      },
      {
        id: 'd',
        label: 'It is configured by hand',
      },
    ],
    answer: 'c',
    explanation: 'Stateless: the router advertises the prefix, the host builds the address.',
    tags: ['slaac'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'sl-flags',
    type: 'single',
    prompt: 'An RA has M = 0 and O = 1. How do hosts configure themselves?',
    options: [
      {
        id: 'a',
        label: 'SLAAC for addresses, DHCPv6 for other settings like DNS',
      },
      {
        id: 'b',
        label: 'DHCPv6 for everything',
      },
      {
        id: 'c',
        label: 'SLAAC only, no DNS',
      },
      {
        id: 'd',
        label: 'Manual configuration',
      },
    ],
    answer: 'a',
    explanation: 'O = 1 means stateless DHCPv6: addresses from SLAAC, other information from DHCPv6.',
    tags: ['slaac', 'dhcpv6'],
    objectives: ['ccna2:1.4', 'np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'sl-stateful',
    type: 'single',
    prompt: 'Which RA flag tells hosts to get their addresses from a DHCPv6 server?',
    options: [
      {
        id: 'a',
        label: 'A',
      },
      {
        id: 'b',
        label: 'L',
      },
      {
        id: 'c',
        label: 'M',
      },
      {
        id: 'd',
        label: 'O',
      },
    ],
    answer: 'c',
    explanation: 'M = managed (stateful DHCPv6).',
    tags: ['dhcpv6'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'sl-gw',
    type: 'single',
    prompt: 'A network uses stateful DHCPv6. Where do hosts learn their default gateway?',
    options: [
      {
        id: 'a',
        label: 'From DHCPv6',
      },
      {
        id: 'b',
        label: 'From Router Advertisements',
      },
      {
        id: 'c',
        label: 'From DNS',
      },
      {
        id: 'd',
        label: 'They have none',
      },
    ],
    answer: 'b',
    explanation: 'DHCPv6 has no default-gateway option; the gateway always comes from RAs.',
    tags: ['dhcpv6'],
    objectives: ['ccna2:1.4', 'np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'sl-gwaddr',
    type: 'single',
    prompt: 'What address does a host usually use as its IPv6 default gateway?',
    options: [
      {
        id: 'a',
        label: 'The router’s global address',
      },
      {
        id: 'b',
        label: 'The router’s link-local address',
      },
      {
        id: 'c',
        label: 'ff02::2',
      },
      {
        id: 'd',
        label: '::1',
      },
    ],
    answer: 'b',
    explanation: 'The default router is the link-local source address of the RA.',
    tags: ['slaac'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'sl-ports',
    type: 'single',
    prompt: 'Which UDP ports does DHCPv6 use?',
    options: [
      {
        id: 'a',
        label: '67 and 68',
      },
      {
        id: 'b',
        label: '546 (client) and 547 (server)',
      },
      {
        id: 'c',
        label: '53',
      },
      {
        id: 'd',
        label: '161 and 162',
      },
    ],
    answer: 'b',
    explanation: 'DHCPv6 clients use 546 and servers 547; DHCPv4 uses 68 and 67.',
    tags: ['dhcpv6'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
];
