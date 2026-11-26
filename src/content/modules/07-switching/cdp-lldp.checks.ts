import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 07-switching/cdp-lldp. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'cl-std',
    type: 'single',
    prompt: 'Which neighbour-discovery protocol is the vendor-neutral IEEE standard?',
    options: [
      {
        id: 'a',
        label: 'CDP',
      },
      {
        id: 'b',
        label: 'LLDP',
      },
      {
        id: 'c',
        label: 'DTP',
      },
      {
        id: 'd',
        label: 'VTP',
      },
    ],
    answer: 'b',
    explanation: 'LLDP is IEEE 802.1AB; CDP is Cisco proprietary.',
    tags: ['cdp-lldp'],
    objectives: ['ccna2:2.3'],
    difficulty: 'foundation',
  },
  {
    id: 'cl-cdp-timer',
    type: 'input',
    prompt: 'How often does CDP send advertisements by default, in seconds?',
    accept: ['60'],
    format: 'number',
    explanation: 'Every 60 seconds, with a 180-second holdtime.',
    tags: ['cdp-lldp'],
    objectives: ['ccna2:2.3'],
    difficulty: 'core',
  },
  {
    id: 'cl-lldp-timer',
    type: 'input',
    prompt: 'How often does LLDP send advertisements by default, in seconds?',
    accept: ['30'],
    format: 'number',
    explanation: 'Every 30 seconds, with a 120-second TTL (4 × 30).',
    tags: ['cdp-lldp'],
    objectives: ['ccna2:2.3'],
    difficulty: 'core',
  },
  {
    id: 'cl-enable',
    type: 'single',
    prompt: 'On a Cisco switch, which is true by default?',
    options: [
      {
        id: 'a',
        label: 'CDP and LLDP are both on',
      },
      {
        id: 'b',
        label: 'CDP is on, LLDP is off',
      },
      {
        id: 'c',
        label: 'LLDP is on, CDP is off',
      },
      {
        id: 'd',
        label: 'Both are off',
      },
    ],
    answer: 'b',
    explanation: 'CDP runs by default; LLDP needs lldp run.',
    tags: ['cdp-lldp'],
    objectives: ['ccna2:2.3'],
    difficulty: 'core',
  },
  {
    id: 'cl-scope',
    type: 'single',
    prompt: 'How far do CDP/LLDP messages travel?',
    options: [
      {
        id: 'a',
        label: 'Across the whole network',
      },
      {
        id: 'b',
        label: 'Only to the directly connected neighbour',
      },
      {
        id: 'c',
        label: 'Within the VLAN',
      },
      {
        id: 'd',
        label: 'To the default gateway',
      },
    ],
    answer: 'b',
    explanation: 'They are link-local Layer 2 messages and switches don’t forward them.',
    tags: ['cdp-lldp'],
    objectives: ['ccna2:2.3'],
    difficulty: 'core',
  },
  {
    id: 'cl-doc',
    type: 'single',
    prompt: 'How do CDP/LLDP help validate network documentation?',
    options: [
      {
        id: 'a',
        label: 'They encrypt configs',
      },
      {
        id: 'b',
        label: 'They show which device and port is really on the other end of each link',
      },
      {
        id: 'c',
        label: 'They back up the switch',
      },
      {
        id: 'd',
        label: 'They map IP routes',
      },
    ],
    answer: 'b',
    explanation:
      'Comparing neighbour tables with the diagram finds wrong labels, missing links and unknown devices.',
    tags: ['cdp-lldp'],
    objectives: ['ccna2:2.3'],
    difficulty: 'core',
  },
  {
    id: 'cl-reveal',
    type: 'multi',
    prompt: 'What can an attacker on a user port learn from CDP? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'Switch model and software version',
      },
      {
        id: 'b',
        label: 'Management IP address',
      },
      {
        id: 'c',
        label: 'Native and voice VLAN',
      },
      {
        id: 'd',
        label: 'Users’ passwords',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation:
      'CDP announces device, platform, version, addresses and VLANs in clear text — but not passwords.',
    tags: ['cdp-lldp', 'security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'cl-harden',
    type: 'single',
    prompt: 'What is the recommended practice for CDP/LLDP on user-facing ports?',
    options: [
      {
        id: 'a',
        label: 'Leave them on everywhere',
      },
      {
        id: 'b',
        label: 'Turn them off, except where phones rely on them',
      },
      {
        id: 'c',
        label: 'Turn them off on trunks only',
      },
      {
        id: 'd',
        label: 'Change the timers',
      },
    ],
    answer: 'b',
    explanation: 'Keep them on infrastructure links, off on user ports (unless needed for IP phones).',
    tags: ['cdp-lldp', 'security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
];
