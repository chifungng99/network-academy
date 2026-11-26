import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 10-dynamic-routing/bgp. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'bg-what',
    type: 'single',
    prompt: 'What is BGP mainly used for?',
    options: [
      {
        id: 'a',
        label: 'Routing within a small LAN',
      },
      {
        id: 'b',
        label: 'Routing between autonomous systems — the internet',
      },
      {
        id: 'c',
        label: 'Assigning addresses',
      },
      {
        id: 'd',
        label: 'Switching',
      },
    ],
    answer: 'b',
    explanation: 'BGP is the exterior gateway protocol of the internet.',
    tags: ['bgp'],
    objectives: ['np009:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'bg-port',
    type: 'single',
    prompt: 'How do BGP neighbours exchange routes?',
    options: [
      {
        id: 'a',
        label: 'Multicast Hellos on 224.0.0.5',
      },
      {
        id: 'b',
        label: 'A TCP session on port 179 between configured neighbours',
      },
      {
        id: 'c',
        label: 'UDP 520 broadcasts',
      },
      {
        id: 'd',
        label: 'ARP',
      },
    ],
    answer: 'b',
    explanation: 'Neighbours are configured explicitly; the session runs over TCP 179.',
    tags: ['bgp'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'bg-type',
    type: 'single',
    prompt: 'What kind of routing protocol is BGP?',
    options: [
      {
        id: 'a',
        label: 'Distance vector',
      },
      {
        id: 'b',
        label: 'Link state',
      },
      {
        id: 'c',
        label: 'Path vector',
      },
      {
        id: 'd',
        label: 'Static',
      },
    ],
    answer: 'c',
    explanation: 'Routes carry the list of ASes crossed (AS_PATH).',
    tags: ['bgp'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'bg-ad',
    type: 'input',
    prompt: 'What is the administrative distance of eBGP routes on Cisco routers?',
    accept: ['20'],
    format: 'number',
    explanation: 'eBGP 20, iBGP 200.',
    tags: ['bgp', 'administrative-distance'],
    objectives: ['np009:2.1', 'ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'bg-loop',
    type: 'single',
    prompt: 'How does BGP prevent routing loops between ASes?',
    options: [
      {
        id: 'a',
        label: 'TTL',
      },
      {
        id: 'b',
        label: 'A router rejects routes whose AS_PATH contains its own AS number',
      },
      {
        id: 'c',
        label: 'Split horizon only',
      },
      {
        id: 'd',
        label: 'Spanning tree',
      },
    ],
    answer: 'b',
    explanation: 'Seeing your own AS in the path means the route has looped.',
    tags: ['bgp'],
    objectives: ['np009:2.1'],
    difficulty: 'stretch',
  },
  {
    id: 'bg-private',
    type: 'single',
    prompt: 'Which AS number range is reserved for private use (16-bit)?',
    options: [
      {
        id: 'a',
        label: '1–1023',
      },
      {
        id: 'b',
        label: '64512–65534',
      },
      {
        id: 'c',
        label: '64496–64511',
      },
      {
        id: 'd',
        label: '0–255',
      },
    ],
    answer: 'b',
    explanation: '64496–64511 is reserved for documentation.',
    tags: ['autonomous-system'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'bg-hijack',
    type: 'single',
    prompt: 'What is a BGP hijack?',
    options: [
      {
        id: 'a',
        label: 'Stealing a router’s password',
      },
      {
        id: 'b',
        label:
          'An AS announcing prefixes it doesn’t own (or more-specific ones), attracting other networks’ traffic',
      },
      {
        id: 'c',
        label: 'A DDoS attack on port 179',
      },
      {
        id: 'd',
        label: 'A misconfigured OSPF area',
      },
    ],
    answer: 'b',
    explanation: 'BGP trusts announcements; RPKI and prefix filters defend against hijacks.',
    tags: ['bgp', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'bg-rpki',
    type: 'single',
    prompt: 'What does RPKI origin validation check?',
    options: [
      {
        id: 'a',
        label: 'That BGP sessions are encrypted',
      },
      {
        id: 'b',
        label: 'That the AS announcing a prefix is authorised to originate it (via signed ROAs)',
      },
      {
        id: 'c',
        label: 'The shortest AS path',
      },
      {
        id: 'd',
        label: 'The neighbour’s hold timer',
      },
    ],
    answer: 'b',
    explanation: 'Route Origin Authorisations let networks reject announcements from the wrong origin AS.',
    tags: ['bgp', 'security'],
    objectives: ['np009:2.1'],
    difficulty: 'stretch',
  },
];
