import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 10-dynamic-routing/ospfv3. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'o3-src',
    type: 'single',
    prompt: 'Which address does OSPFv3 use as the source of its packets?',
    options: [
      {
        id: 'a',
        label: 'The global unicast address',
      },
      {
        id: 'b',
        label: 'The interface’s link-local address',
      },
      {
        id: 'c',
        label: 'The loopback address',
      },
      {
        id: 'd',
        label: 'An IPv4 address',
      },
    ],
    answer: 'b',
    explanation: 'OSPFv3 runs over link-local addresses.',
    tags: ['ospfv3'],
    objectives: ['ccna2:3.3'],
    difficulty: 'foundation',
  },
  {
    id: 'o3-mcast',
    type: 'single',
    prompt: 'Which multicast addresses does OSPFv3 use?',
    options: [
      {
        id: 'a',
        label: '224.0.0.5 and 224.0.0.6',
      },
      {
        id: 'b',
        label: 'FF02::5 and FF02::6',
      },
      {
        id: 'c',
        label: 'FF02::1 and FF02::2',
      },
      {
        id: 'd',
        label: 'FF02::A',
      },
    ],
    answer: 'b',
    explanation: 'The IPv6 equivalents of AllSPFRouters and AllDRouters.',
    tags: ['ospfv3'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'o3-rid',
    type: 'single',
    prompt: 'An IPv6-only router has no IPv4 addresses. What must you configure for OSPFv3 to start?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'A 32-bit router ID with router-id',
      },
      {
        id: 'c',
        label: 'An IPv6 router ID',
      },
      {
        id: 'd',
        label: 'A DR priority',
      },
    ],
    answer: 'b',
    explanation: 'The router ID is still 32 bits and can’t be taken from IPv6 addresses.',
    tags: ['ospfv3', 'router-id'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'o3-enable',
    type: 'single',
    prompt: 'Which interface command enables OSPFv3 process 1 in area 0?',
    options: [
      {
        id: 'a',
        label: 'ip ospf 1 area 0',
      },
      {
        id: 'b',
        label: 'ipv6 ospf 1 area 0',
      },
      {
        id: 'c',
        label: 'network ::/0 area 0',
      },
      {
        id: 'd',
        label: 'ospfv3 enable',
      },
    ],
    answer: 'b',
    explanation: 'Interface-level configuration.',
    tags: ['ospfv3', 'config'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'o3-nh',
    type: 'single',
    prompt: 'In show ipv6 route ospf, what kind of address is usually shown as the next hop?',
    options: [
      {
        id: 'a',
        label: 'The neighbour’s global address',
      },
      {
        id: 'b',
        label: 'The neighbour’s link-local address',
      },
      {
        id: 'c',
        label: 'The router ID',
      },
      {
        id: 'd',
        label: 'A multicast address',
      },
    ],
    answer: 'b',
    explanation: 'Next hops are link-local, with the exit interface.',
    tags: ['ospfv3'],
    objectives: ['ccna2:3.3', 'ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'o3-same',
    type: 'single',
    prompt: 'Which of these is the same in OSPFv3 as in OSPFv2?',
    options: [
      {
        id: 'a',
        label: 'Multicast addresses',
      },
      {
        id: 'b',
        label: 'Neighbour states, DR/BDR election and SPF',
      },
      {
        id: 'c',
        label: 'Packet source addresses',
      },
      {
        id: 'd',
        label: 'How prefixes are carried in LSAs',
      },
    ],
    answer: 'b',
    explanation: 'The protocol logic is unchanged; the plumbing differs.',
    tags: ['ospfv3'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'o3-routing',
    type: 'single',
    prompt: 'A router has IPv6 addresses and OSPFv3 configured but routes no IPv6 traffic. What is missing?',
    options: [
      {
        id: 'a',
        label: 'ipv6 unicast-routing',
      },
      {
        id: 'b',
        label: 'ip routing',
      },
      {
        id: 'c',
        label: 'ipv6 enable',
      },
      {
        id: 'd',
        label: 'router-id',
      },
    ],
    answer: 'a',
    explanation: 'IPv6 routing must be enabled globally.',
    tags: ['ospfv3', 'config'],
    objectives: ['ccna2:3.3'],
    difficulty: 'stretch',
  },
  {
    id: 'o3-lsa',
    type: 'single',
    prompt: 'Where does OSPFv3 carry IPv6 prefixes?',
    options: [
      {
        id: 'a',
        label: 'In Router-LSAs, as in OSPFv2',
      },
      {
        id: 'b',
        label:
          'In separate LSAs (e.g. Intra-Area-Prefix LSAs); Router and Network LSAs describe topology only',
      },
      {
        id: 'c',
        label: 'In Hellos',
      },
      {
        id: 'd',
        label: 'It doesn’t carry prefixes',
      },
    ],
    answer: 'b',
    explanation: 'Separating topology from addressing is one of OSPFv3’s design changes.',
    tags: ['ospfv3', 'lsa'],
    objectives: ['ccna2:3.3'],
    difficulty: 'stretch',
  },
];
