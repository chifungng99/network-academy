import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 08-stp-lag/rstp. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'rs-std',
    type: 'single',
    prompt: 'Which IEEE standard introduced Rapid Spanning Tree?',
    options: [
      {
        id: 'a',
        label: '802.1D-1998',
      },
      {
        id: 'b',
        label: '802.1w',
      },
      {
        id: 'c',
        label: '802.1Q',
      },
      {
        id: 'd',
        label: '802.3ad',
      },
    ],
    answer: 'b',
    explanation: '802.1w, later folded into 802.1D-2004.',
    tags: ['rstp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'foundation',
  },
  {
    id: 'rs-states',
    type: 'single',
    prompt: 'Which port states does RSTP use?',
    options: [
      {
        id: 'a',
        label: 'Blocking, listening, learning, forwarding',
      },
      {
        id: 'b',
        label: 'Discarding, learning, forwarding',
      },
      {
        id: 'c',
        label: 'Up, down',
      },
      {
        id: 'd',
        label: 'Active, standby',
      },
    ],
    answer: 'b',
    explanation: 'Blocking and listening merge into discarding.',
    tags: ['rstp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'rs-alt',
    type: 'single',
    prompt: 'What is an RSTP alternate port?',
    options: [
      {
        id: 'a',
        label: 'A second port on a shared segment',
      },
      {
        id: 'b',
        label: 'A blocked port that is a ready-made replacement root port',
      },
      {
        id: 'c',
        label: 'A port to an end device',
      },
      {
        id: 'd',
        label: 'The root bridge’s port',
      },
    ],
    answer: 'b',
    explanation: 'If the root port fails, the alternate becomes the root port immediately.',
    tags: ['rstp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'rs-handshake',
    type: 'single',
    prompt: 'How does RSTP move a point-to-point designated port to forwarding quickly?',
    options: [
      {
        id: 'a',
        label: 'It halves the timers',
      },
      {
        id: 'b',
        label: 'Proposal/agreement handshake with the neighbour',
      },
      {
        id: 'c',
        label: 'It skips root election',
      },
      {
        id: 'd',
        label: 'It uses LACP',
      },
    ],
    answer: 'b',
    explanation: 'The neighbour syncs (blocks non-edge ports), agrees, and both ends forward.',
    tags: ['rstp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'rs-host',
    type: 'single',
    prompt: 'Rapid PVST+ is running, but a PC port without PortFast still takes 30 s. Why?',
    options: [
      {
        id: 'a',
        label: 'Rapid PVST+ is broken',
      },
      {
        id: 'b',
        label: 'A PC can’t answer the proposal, so the port falls back to the timers',
      },
      {
        id: 'c',
        label: 'PCs need LACP',
      },
      {
        id: 'd',
        label: 'The PC port is a trunk',
      },
    ],
    answer: 'b',
    explanation: 'The handshake needs an RSTP neighbour; edge ports need PortFast.',
    tags: ['rstp', 'portfast'],
    objectives: ['ccna2:2.5', 'ccna2:2.2'],
    difficulty: 'core',
  },
  {
    id: 'rs-detect',
    type: 'single',
    prompt: 'How quickly does RSTP notice a lost neighbour when the link stays up?',
    options: [
      {
        id: 'a',
        label: '20 s (max age)',
      },
      {
        id: 'b',
        label: 'About 6 s: three missed hellos',
      },
      {
        id: 'c',
        label: '50 s',
      },
      {
        id: 'd',
        label: 'It never does',
      },
    ],
    answer: 'b',
    explanation: 'Every RSTP switch sends BPDUs every 2 s; three missed means the neighbour is gone.',
    tags: ['rstp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'stretch',
  },
  {
    id: 'rs-pervlan',
    type: 'single',
    prompt: 'What does Rapid PVST+ run per VLAN?',
    options: [
      {
        id: 'a',
        label: 'A separate RSTP instance',
      },
      {
        id: 'b',
        label: 'A separate routing table',
      },
      {
        id: 'c',
        label: 'A separate MAC address',
      },
      {
        id: 'd',
        label: 'Nothing — one tree for all VLANs',
      },
    ],
    answer: 'a',
    explanation: 'One instance per VLAN, so each VLAN can have its own root and blocked ports.',
    tags: ['rstp'],
    objectives: ['ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'rs-cmd',
    type: 'single',
    prompt: 'Which command turns on Rapid PVST+ on a Cisco switch?',
    options: [
      {
        id: 'a',
        label: 'spanning-tree mode rapid-pvst',
      },
      {
        id: 'b',
        label: 'spanning-tree rapid enable',
      },
      {
        id: 'c',
        label: 'spanning-tree vlan 1 rapid',
      },
      {
        id: 'd',
        label: 'rstp enable',
      },
    ],
    answer: 'a',
    explanation: 'spanning-tree mode rapid-pvst (global configuration).',
    tags: ['rstp', 'config'],
    objectives: ['ccna2:2.5'],
    difficulty: 'core',
  },
];
