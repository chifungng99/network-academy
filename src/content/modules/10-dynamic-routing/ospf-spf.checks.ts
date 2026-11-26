import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 10-dynamic-routing/ospf-spf. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'os-type1',
    type: 'single',
    prompt: 'Which LSA does every OSPF router originate to describe its own links?',
    options: [
      {
        id: 'a',
        label: 'Type 1 Router-LSA',
      },
      {
        id: 'b',
        label: 'Type 2 Network-LSA',
      },
      {
        id: 'c',
        label: 'Type 3 Summary-LSA',
      },
      {
        id: 'd',
        label: 'Type 5 External-LSA',
      },
    ],
    answer: 'a',
    explanation: 'Router-LSAs list each router’s links and costs.',
    tags: ['lsa'],
    objectives: ['ccna2:3.3'],
    difficulty: 'foundation',
  },
  {
    id: 'os-type2',
    type: 'single',
    prompt: 'Who originates a Type 2 Network-LSA?',
    options: [
      {
        id: 'a',
        label: 'Every router',
      },
      {
        id: 'b',
        label: 'The DR of a multi-access segment',
      },
      {
        id: 'c',
        label: 'The ABR',
      },
      {
        id: 'd',
        label: 'The BDR',
      },
    ],
    answer: 'b',
    explanation: 'The DR describes the segment and its attached routers.',
    tags: ['lsa', 'designated-router'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'os-spf',
    type: 'single',
    prompt: 'What does each router do with its link-state database?',
    options: [
      {
        id: 'a',
        label: 'Forwards it to the internet',
      },
      {
        id: 'b',
        label: 'Runs Dijkstra’s SPF algorithm with itself as root to find lowest-cost paths',
      },
      {
        id: 'c',
        label: 'Copies its neighbour’s routing table',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'b',
    explanation: 'Every router computes its own tree from the same map.',
    tags: ['spf'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'os-cost',
    type: 'input',
    prompt: 'With the default reference bandwidth (100 Mb/s), what is the OSPF cost of a 10 Mb/s interface?',
    accept: ['10'],
    format: 'number',
    explanation: '100 / 10 = 10.',
    tags: ['ospf', 'cost'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'os-gig',
    type: 'single',
    prompt: 'With default settings, what costs do Fast Ethernet and Gigabit Ethernet interfaces get?',
    options: [
      {
        id: 'a',
        label: '19 and 4',
      },
      {
        id: 'b',
        label: '1 and 1',
      },
      {
        id: 'c',
        label: '10 and 1',
      },
      {
        id: 'd',
        label: '100 and 10',
      },
    ],
    answer: 'b',
    explanation: 'Both round to the minimum of 1 — so raise auto-cost reference-bandwidth.',
    tags: ['ospf', 'cost'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'os-ecmp',
    type: 'single',
    prompt: 'Two OSPF paths to a network have the same total cost. What happens?',
    options: [
      {
        id: 'a',
        label: 'Only the first learned is used',
      },
      {
        id: 'b',
        label: 'Both are installed and traffic is shared',
      },
      {
        id: 'c',
        label: 'Neither is installed',
      },
      {
        id: 'd',
        label: 'The router uses RIP to decide',
      },
    ],
    answer: 'b',
    explanation: 'Equal-cost multipath (4 paths by default on IOS).',
    tags: ['ospf'],
    objectives: ['ccna2:3.3', 'ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'os-metric',
    type: 'single',
    prompt: '"O 192.168.40.0/24 [110/3]" — what is the 3?',
    options: [
      {
        id: 'a',
        label: 'Hop count',
      },
      {
        id: 'b',
        label: 'The total OSPF cost of the path',
      },
      {
        id: 'c',
        label: 'Administrative distance',
      },
      {
        id: 'd',
        label: 'Number of LSAs',
      },
    ],
    answer: 'b',
    explanation: '[AD/metric]; OSPF’s metric is cost.',
    tags: ['ospf', 'routing-table'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'os-reliable',
    type: 'single',
    prompt: 'How does OSPF make sure flooded LSAs arrive?',
    options: [
      {
        id: 'a',
        label: 'It doesn’t',
      },
      {
        id: 'b',
        label: 'Every LS Update is acknowledged; unacknowledged LSAs are resent',
      },
      {
        id: 'c',
        label: 'It uses TCP',
      },
      {
        id: 'd',
        label: 'It sends every LSA three times',
      },
    ],
    answer: 'b',
    explanation: 'LS Acknowledgment packets make flooding reliable. (OSPF runs directly on IP, protocol 89.)',
    tags: ['ospf', 'lsa'],
    objectives: ['ccna2:3.3'],
    difficulty: 'stretch',
  },
];
