import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 01-fundamentals/cast-types. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ct-arp',
    type: 'single',
    prompt: 'An ARP request is sent to ff:ff:ff:ff:ff:ff. Which delivery type is that?',
    options: [
      {
        id: 'a',
        label: 'Unicast',
      },
      {
        id: 'b',
        label: 'Broadcast',
      },
      {
        id: 'c',
        label: 'Multicast',
      },
      {
        id: 'd',
        label: 'Anycast',
      },
    ],
    answer: 'b',
    explanation: 'The all-ones MAC address is the Ethernet broadcast address.',
    tags: ['cast'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'ct-router',
    type: 'single',
    prompt: 'Does a router forward a broadcast from one of its LANs to another?',
    options: [
      {
        id: 'a',
        label: 'Yes, always',
      },
      {
        id: 'b',
        label: 'No — routers are the edge of the broadcast domain',
      },
      {
        id: 'c',
        label: 'Only if it is an ARP request',
      },
      {
        id: 'd',
        label: 'Only on Wi-Fi',
      },
    ],
    answer: 'b',
    explanation: 'Routers do not forward broadcasts; that’s what keeps broadcast domains small.',
    tags: ['cast'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'ct-mcast-range',
    type: 'single',
    prompt: 'Which IPv4 range is reserved for multicast?',
    options: [
      {
        id: 'a',
        label: '10.0.0.0/8',
      },
      {
        id: 'b',
        label: '169.254.0.0/16',
      },
      {
        id: 'c',
        label: '224.0.0.0/4',
      },
      {
        id: 'd',
        label: '240.0.0.0/4',
      },
    ],
    answer: 'c',
    explanation: 'Multicast uses 224.0.0.0 to 239.255.255.255 (224.0.0.0/4, the old class D).',
    tags: ['cast'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ct-anycast',
    type: 'single',
    prompt:
      'Several DNS servers around the world share one IP address, and each user reaches the nearest one. Which delivery type is that?',
    options: [
      {
        id: 'a',
        label: 'Broadcast',
      },
      {
        id: 'b',
        label: 'Multicast',
      },
      {
        id: 'c',
        label: 'Anycast',
      },
      {
        id: 'd',
        label: 'Unicast to all of them',
      },
    ],
    answer: 'c',
    explanation: 'Anycast advertises the same address from many places; routing chooses the nearest.',
    tags: ['cast'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ct-igmp',
    type: 'single',
    prompt: 'How does a host join a multicast group on an IPv4 network?',
    options: [
      {
        id: 'a',
        label: 'With ARP',
      },
      {
        id: 'b',
        label: 'With IGMP',
      },
      {
        id: 'c',
        label: 'With DHCP',
      },
      {
        id: 'd',
        label: 'By changing its MAC address to ff:ff:ff:ff:ff:ff',
      },
    ],
    answer: 'b',
    explanation: 'IGMP tells routers (and snooping switches) which groups a host wants.',
    tags: ['cast', 'multicast'],
    difficulty: 'core',
  },
  {
    id: 'ct-ipv6',
    type: 'single',
    prompt: 'Which delivery type does IPv6 NOT have?',
    options: [
      {
        id: 'a',
        label: 'Unicast',
      },
      {
        id: 'b',
        label: 'Multicast',
      },
      {
        id: 'c',
        label: 'Anycast',
      },
      {
        id: 'd',
        label: 'Broadcast',
      },
    ],
    answer: 'd',
    explanation: 'IPv6 replaces broadcast with multicast, for example in neighbour discovery.',
    tags: ['cast', 'ipv6'],
    difficulty: 'core',
  },
  {
    id: 'ct-subnet-bcast',
    type: 'input',
    prompt: 'What is the directed broadcast address for 192.168.5.0/24?',
    accept: ['192.168.5.255'],
    format: 'ipv4',
    explanation: 'All host bits set to 1: 192.168.5.255.',
    tags: ['cast', 'addressing'],
    objectives: ['np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'ct-responder',
    type: 'single',
    prompt:
      'Why do penetration testers like broadcast and multicast name-resolution protocols such as LLMNR and NetBIOS-NS?',
    options: [
      {
        id: 'a',
        label: 'They are encrypted',
      },
      {
        id: 'b',
        label:
          'Any host on the network can answer them, so an attacker can impersonate the requested name and capture credentials',
      },
      {
        id: 'c',
        label: 'They only work on routers',
      },
      {
        id: 'd',
        label: 'They make the network faster',
      },
    ],
    answer: 'b',
    explanation:
      'Tools such as Responder answer these broadcasts and multicasts. Disabling the legacy protocols closes the hole.',
    tags: ['cast', 'security'],
    difficulty: 'core',
  },
];
