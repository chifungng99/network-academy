import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 10-dynamic-routing/ospf-dr. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dr-why',
    type: 'single',
    prompt: 'Why does OSPF elect a DR on Ethernet segments?',
    options: [
      {
        id: 'a',
        label: 'To assign IP addresses',
      },
      {
        id: 'b',
        label: 'To avoid a full mesh of adjacencies and flooding between every pair of routers',
      },
      {
        id: 'c',
        label: 'To run STP',
      },
      {
        id: 'd',
        label: 'To choose the default route',
      },
    ],
    answer: 'b',
    explanation: 'Routers become adjacent with the DR/BDR only.',
    tags: ['designated-router'],
    objectives: ['ccna2:3.3'],
    difficulty: 'foundation',
  },
  {
    id: 'dr-elect',
    type: 'single',
    prompt:
      'R1 (priority 1, RID 10.0.0.9), R2 (priority 1, RID 10.0.0.20), R3 (priority 0, RID 10.0.0.99). Who becomes DR?',
    options: [
      {
        id: 'a',
        label: 'R1',
      },
      {
        id: 'b',
        label: 'R2',
      },
      {
        id: 'c',
        label: 'R3',
      },
      {
        id: 'd',
        label: 'None',
      },
    ],
    answer: 'b',
    explanation: 'R3 cannot take part (priority 0); R2 has the higher router ID.',
    tags: ['designated-router'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'dr-prio',
    type: 'single',
    prompt: 'How do you make sure a particular router can never become DR?',
    options: [
      {
        id: 'a',
        label: 'Give it the lowest router ID',
      },
      {
        id: 'b',
        label: 'Set ip ospf priority 0 on that interface',
      },
      {
        id: 'c',
        label: 'Make it passive',
      },
      {
        id: 'd',
        label: 'Use a /32 mask',
      },
    ],
    answer: 'b',
    explanation: 'Priority 0 = ineligible.',
    tags: ['designated-router', 'config'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'dr-preempt',
    type: 'single',
    prompt: 'A router with priority 255 joins a segment that already has a DR. What happens?',
    options: [
      {
        id: 'a',
        label: 'It becomes DR immediately',
      },
      {
        id: 'b',
        label: 'Nothing until the current DR fails — the election is not pre-emptive',
      },
      {
        id: 'c',
        label: 'It becomes BDR immediately',
      },
      {
        id: 'd',
        label: 'The segment re-elects at once',
      },
    ],
    answer: 'b',
    explanation: 'Existing DR/BDR keep their roles.',
    tags: ['designated-router'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'dr-2way',
    type: 'single',
    prompt: 'Two DROthers on the same segment are neighbours. What state do they stay in?',
    options: [
      {
        id: 'a',
        label: 'Full',
      },
      {
        id: 'b',
        label: '2-Way',
      },
      {
        id: 'c',
        label: 'ExStart',
      },
      {
        id: 'd',
        label: 'Init',
      },
    ],
    answer: 'b',
    explanation: 'DROthers only become adjacent with the DR and BDR.',
    tags: ['designated-router'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'dr-alldr',
    type: 'single',
    prompt: 'To which address does a DROther send its LS Updates on a broadcast segment?',
    options: [
      {
        id: 'a',
        label: '224.0.0.5',
      },
      {
        id: 'b',
        label: '224.0.0.6',
      },
      {
        id: 'c',
        label: 'The DR’s unicast address only',
      },
      {
        id: 'd',
        label: '255.255.255.255',
      },
    ],
    answer: 'b',
    explanation: '224.0.0.6 reaches the DR and BDR; the DR re-floods to 224.0.0.5.',
    tags: ['designated-router'],
    objectives: ['ccna2:3.3'],
    difficulty: 'stretch',
  },
  {
    id: 'dr-p2p',
    type: 'single',
    prompt:
      'What changes when you configure ip ospf network point-to-point on an Ethernet link between two routers?',
    options: [
      {
        id: 'a',
        label: 'The link uses serial encapsulation',
      },
      {
        id: 'b',
        label: 'No DR/BDR election and no wait timer: adjacency forms faster',
      },
      {
        id: 'c',
        label: 'The cost doubles',
      },
      {
        id: 'd',
        label: 'Hellos stop',
      },
    ],
    answer: 'b',
    explanation: 'Two routers gain nothing from a DR.',
    tags: ['ospf'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'dr-wait',
    type: 'single',
    prompt: 'Why does OSPF on a new Ethernet segment take about 40 seconds before adjacencies form?',
    options: [
      {
        id: 'a',
        label: 'STP blocks the ports',
      },
      {
        id: 'b',
        label:
          'The wait timer (equal to the dead interval) lets routers learn of an existing DR before electing',
      },
      {
        id: 'c',
        label: 'ARP takes 40 s',
      },
      {
        id: 'd',
        label: 'LSAs must age',
      },
    ],
    answer: 'b',
    explanation: 'Routers wait the dead interval before running the election.',
    tags: ['designated-router'],
    objectives: ['ccna2:3.3'],
    difficulty: 'stretch',
  },
];
