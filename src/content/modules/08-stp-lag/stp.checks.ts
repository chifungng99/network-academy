import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 08-stp-lag/stp. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'st-root',
    type: 'single',
    prompt: 'How is the root bridge chosen?',
    options: [
      {
        id: 'a',
        label: 'Highest bridge ID',
      },
      {
        id: 'b',
        label: 'Lowest bridge ID: priority, then MAC address',
      },
      {
        id: 'c',
        label: 'Most connected ports',
      },
      {
        id: 'd',
        label: 'Configured on every switch by name',
      },
    ],
    answer: 'b',
    explanation: 'The lowest bridge ID wins; priority is compared first, then the MAC address.',
    tags: ['stp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'foundation',
  },
  {
    id: 'st-prio',
    type: 'input',
    prompt: 'What is the default bridge priority (before the VLAN is added)?',
    accept: ['32768'],
    format: 'number',
    explanation: '32768, in steps of 4096. Cisco adds the VLAN number, so VLAN 1 shows 32769.',
    tags: ['stp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'foundation',
  },
  {
    id: 'st-vlan10',
    type: 'input',
    prompt: 'A Cisco switch has default priority. What bridge priority does it show for VLAN 10?',
    accept: ['32778'],
    format: 'number',
    explanation: '32768 + 10 (the extended system ID).',
    tags: ['stp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'st-tiebreak',
    type: 'order',
    prompt: 'Put the root port tie-breakers in order, first to last.',
    items: [
      {
        id: 'a',
        label: 'Lowest root path cost',
      },
      {
        id: 'b',
        label: 'Lowest sender (neighbour) bridge ID',
      },
      {
        id: 'c',
        label: 'Lowest sender port ID',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'Cost first; if equal, the neighbour with the lower bridge ID; then the lower port ID.',
    tags: ['stp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'st-root-ports',
    type: 'single',
    prompt: 'On the root bridge, what role do all ports have?',
    options: [
      {
        id: 'a',
        label: 'Root',
      },
      {
        id: 'b',
        label: 'Designated',
      },
      {
        id: 'c',
        label: 'Alternate',
      },
      {
        id: 'd',
        label: 'Blocking',
      },
    ],
    answer: 'b',
    explanation: 'The root has no root port; all its ports are designated.',
    tags: ['stp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'st-cost1g',
    type: 'input',
    prompt: 'What is the short (802.1D-1998) port cost for a 1 Gb/s link?',
    accept: ['4'],
    format: 'number',
    explanation: '10 Mb/s 100, 100 Mb/s 19, 1 Gb/s 4, 10 Gb/s 2.',
    tags: ['stp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'st-converge',
    type: 'input',
    prompt:
      'With default 802.1D timers, how many seconds does a newly connected port take to reach forwarding?',
    accept: ['30'],
    format: 'number',
    explanation: '15 s listening plus 15 s learning.',
    tags: ['stp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'st-choose',
    type: 'single',
    prompt: 'Why should you set the bridge priority on your core switches?',
    options: [
      {
        id: 'a',
        label:
          'Otherwise the switch with the lowest MAC — often the oldest — becomes root, and traffic follows the tree to it',
      },
      {
        id: 'b',
        label: 'Otherwise STP is disabled',
      },
      {
        id: 'c',
        label: 'To make BPDUs smaller',
      },
      {
        id: 'd',
        label: 'To enable PortFast',
      },
    ],
    answer: 'a',
    explanation: 'Root placement decides traffic paths; leaving it to MAC addresses is a gamble.',
    tags: ['stp', 'design'],
    objectives: ['ccna2:2.5', 'np009:2.2'],
    difficulty: 'core',
  },
];
