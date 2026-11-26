import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 09-routing/routing-table. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'rt-codes',
    type: 'single',
    prompt: 'In show ip route, what does the code O mean?',
    options: [
      {
        id: 'a',
        label: 'Other',
      },
      {
        id: 'b',
        label: 'A route learned from OSPF',
      },
      {
        id: 'c',
        label: 'An offline route',
      },
      {
        id: 'd',
        label: 'An outbound route',
      },
    ],
    answer: 'b',
    explanation: 'O = OSPF; S static, C connected, L local, D EIGRP, R RIP, B BGP.',
    tags: ['routing-table'],
    objectives: ['ccna2:3.1'],
    difficulty: 'foundation',
  },
  {
    id: 'rt-brackets',
    type: 'single',
    prompt: 'In "[110/2]", what are the two numbers?',
    options: [
      {
        id: 'a',
        label: 'Metric / AD',
      },
      {
        id: 'b',
        label: 'Administrative distance / metric',
      },
      {
        id: 'c',
        label: 'Hops / seconds',
      },
      {
        id: 'd',
        label: 'Prefix length / cost',
      },
    ],
    answer: 'b',
    explanation: '[AD/metric].',
    tags: ['routing-table'],
    objectives: ['ccna2:3.1'],
    difficulty: 'foundation',
  },
  {
    id: 'rt-local',
    type: 'single',
    prompt: 'What is an L route?',
    options: [
      {
        id: 'a',
        label: 'A route learned from a neighbour',
      },
      {
        id: 'b',
        label: 'A /32 (or /128) for one of the router’s own interface addresses',
      },
      {
        id: 'c',
        label: 'A loopback interface',
      },
      {
        id: 'd',
        label: 'A low-priority route',
      },
    ],
    answer: 'b',
    explanation: 'Local routes mark the router’s own addresses.',
    tags: ['routing-table'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'rt-ad-ospf',
    type: 'input',
    prompt: 'What is OSPF’s default administrative distance?',
    accept: ['110'],
    format: 'number',
    explanation: 'OSPF 110, EIGRP 90, RIP 120, static 1, connected 0.',
    tags: ['administrative-distance'],
    objectives: ['ccna2:3.1', 'np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'rt-ad-static',
    type: 'input',
    prompt: 'What is the default administrative distance of a static route?',
    accept: ['1'],
    format: 'number',
    explanation: 'Static routes default to 1.',
    tags: ['administrative-distance'],
    objectives: ['ccna2:3.1'],
    difficulty: 'foundation',
  },
  {
    id: 'rt-glr',
    type: 'single',
    prompt: '"Gateway of last resort is 10.0.12.2 to network 0.0.0.0" means…',
    options: [
      {
        id: 'a',
        label: 'Router 10.0.12.2 is down',
      },
      {
        id: 'b',
        label: 'There is a default route with next hop 10.0.12.2',
      },
      {
        id: 'c',
        label: 'All traffic goes to 10.0.12.2',
      },
      {
        id: 'd',
        label: '10.0.12.2 is the router’s own address',
      },
    ],
    answer: 'b',
    explanation: 'Packets with no more specific match use the default route via that next hop.',
    tags: ['default-route'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'rt-down',
    type: 'single',
    prompt: 'An interface goes down. What happens to its connected and local routes?',
    options: [
      {
        id: 'a',
        label: 'They stay but are marked down',
      },
      {
        id: 'b',
        label: 'They are removed from the table',
      },
      {
        id: 'c',
        label: 'Their AD increases',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'b',
    explanation: 'Connected and local routes exist only while the interface is up/up.',
    tags: ['routing-table'],
    objectives: ['ccna2:3.1', 'ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'rt-255',
    type: 'single',
    prompt: 'A route source has AD 255. What happens to its routes?',
    options: [
      {
        id: 'a',
        label: 'They are preferred',
      },
      {
        id: 'b',
        label: 'They are never installed',
      },
      {
        id: 'c',
        label: 'They are used for backup only',
      },
      {
        id: 'd',
        label: 'They are load-shared',
      },
    ],
    answer: 'b',
    explanation: 'AD 255 means "not trusted": never used.',
    tags: ['administrative-distance'],
    objectives: ['ccna2:3.1'],
    difficulty: 'stretch',
  },
];
