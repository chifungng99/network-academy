import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 09-routing/lpm. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'lp-rule',
    type: 'single',
    prompt:
      'Two routes contain 10.1.1.5: OSPF 10.1.1.0/24 (AD 110) and static 10.1.0.0/16 (AD 1). Which is used?',
    options: [
      {
        id: 'a',
        label: 'The static /16 — lower AD',
      },
      {
        id: 'b',
        label: 'The OSPF /24 — longest prefix match',
      },
      {
        id: 'c',
        label: 'Both',
      },
      {
        id: 'd',
        label: 'Neither',
      },
    ],
    answer: 'b',
    explanation: 'Longest prefix match comes first; AD only compares routes to the same prefix.',
    tags: ['lpm'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'lp-ad',
    type: 'single',
    prompt: 'Static (AD 1) and OSPF (AD 110) both offer 172.16.1.0/24. What does the routing table contain?',
    options: [
      {
        id: 'a',
        label: 'Both, used alternately',
      },
      {
        id: 'b',
        label: 'Only the static route',
      },
      {
        id: 'c',
        label: 'Only the OSPF route',
      },
      {
        id: 'd',
        label: 'Whichever was learned first',
      },
    ],
    answer: 'b',
    explanation: 'For the same prefix, only the lowest AD is installed.',
    tags: ['administrative-distance'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'lp-metric',
    type: 'single',
    prompt: 'When does the metric decide between routes?',
    options: [
      {
        id: 'a',
        label: 'Always first',
      },
      {
        id: 'b',
        label: 'Between routes to the same prefix from the same protocol',
      },
      {
        id: 'c',
        label: 'Between different protocols',
      },
      {
        id: 'd',
        label: 'Only for default routes',
      },
    ],
    answer: 'b',
    explanation: 'Metrics are protocol-specific; AD compares sources.',
    tags: ['metric'],
    objectives: ['ccna2:3.1', 'np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'lp-calc1',
    type: 'single',
    prompt:
      'Destination 192.168.5.130. Which route wins? (a) 192.168.5.0/24 (b) 192.168.5.128/26 (c) 192.168.0.0/16 (d) 0.0.0.0/0',
    options: [
      {
        id: 'a',
        label: '192.168.5.0/24',
      },
      {
        id: 'b',
        label: '192.168.5.128/26',
      },
      {
        id: 'c',
        label: '192.168.0.0/16',
      },
      {
        id: 'd',
        label: '0.0.0.0/0',
      },
    ],
    answer: 'b',
    explanation: '.128/26 covers .128–.191 and is the most specific match.',
    tags: ['lpm'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'lp-calc2',
    type: 'single',
    prompt: 'Destination 192.168.5.200. Routes: 192.168.5.128/26, 192.168.5.0/24, 0.0.0.0/0. Which is used?',
    options: [
      {
        id: 'a',
        label: '192.168.5.128/26',
      },
      {
        id: 'b',
        label: '192.168.5.0/24',
      },
      {
        id: 'c',
        label: '0.0.0.0/0',
      },
      {
        id: 'd',
        label: 'None',
      },
    ],
    answer: 'b',
    explanation: '.128/26 ends at .191, so .200 falls to the /24.',
    tags: ['lpm'],
    objectives: ['ccna2:3.1'],
    difficulty: 'stretch',
  },
  {
    id: 'lp-ecmp',
    type: 'single',
    prompt: 'OSPF finds two equal-cost paths to the same prefix. What happens?',
    options: [
      {
        id: 'a',
        label: 'Only the first is used',
      },
      {
        id: 'b',
        label: 'Both are installed and traffic is load-shared',
      },
      {
        id: 'c',
        label: 'Neither is installed',
      },
      {
        id: 'd',
        label: 'The router asks the administrator',
      },
    ],
    answer: 'b',
    explanation: 'Equal-cost multipath: both installed.',
    tags: ['metric'],
    objectives: ['ccna2:3.1'],
    difficulty: 'stretch',
  },
  {
    id: 'lp-default',
    type: 'single',
    prompt: 'When is the default route used?',
    options: [
      {
        id: 'a',
        label: 'Always',
      },
      {
        id: 'b',
        label: 'Only when no more specific route contains the destination',
      },
      {
        id: 'c',
        label: 'Only for internet traffic',
      },
      {
        id: 'd',
        label: 'Only when the router starts',
      },
    ],
    answer: 'b',
    explanation: '0.0.0.0/0 is the shortest prefix, so it loses to any other match.',
    tags: ['default-route'],
    objectives: ['ccna2:3.1'],
    difficulty: 'foundation',
  },
  {
    id: 'lp-hijack',
    type: 'single',
    prompt: 'Why can a more-specific route injected by an attacker redirect traffic?',
    options: [
      {
        id: 'a',
        label: 'Routers prefer the newest route',
      },
      {
        id: 'b',
        label: 'Longest prefix match beats a legitimate less-specific route, whatever its AD',
      },
      {
        id: 'c',
        label: 'Attackers can change AD remotely',
      },
      {
        id: 'd',
        label: 'It can’t',
      },
    ],
    answer: 'b',
    explanation: 'A /25 always wins over a /24 — hence route filtering and routing-protocol authentication.',
    tags: ['lpm', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'stretch',
  },
];
