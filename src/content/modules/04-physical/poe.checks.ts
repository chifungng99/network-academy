import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 04-physical/poe. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'poe-af',
    type: 'single',
    prompt: 'How much power does an 802.3af (PoE) port supply at the switch?',
    options: [
      {
        id: 'a',
        label: '7 W',
      },
      {
        id: 'b',
        label: '15.4 W',
      },
      {
        id: 'c',
        label: '30 W',
      },
      {
        id: 'd',
        label: '90 W',
      },
    ],
    answer: 'b',
    explanation: '802.3af: 15.4 W at the PSE, 12.95 W guaranteed at the device.',
    tags: ['poe'],
    objectives: ['np009:2.4'],
    difficulty: 'foundation',
  },
  {
    id: 'poe-at',
    type: 'single',
    prompt: 'Which standard is PoE+?',
    options: [
      {
        id: 'a',
        label: '802.3af',
      },
      {
        id: 'b',
        label: '802.3at',
      },
      {
        id: 'c',
        label: '802.3bt',
      },
      {
        id: 'd',
        label: '802.11ax',
      },
    ],
    answer: 'b',
    explanation: 'PoE+ is 802.3at: 30 W at the switch port.',
    tags: ['poe'],
    objectives: ['np009:2.4'],
    difficulty: 'foundation',
  },
  {
    id: 'poe-bt',
    type: 'single',
    prompt: 'Which standard supports up to 90 W per port using all four pairs?',
    options: [
      {
        id: 'a',
        label: '802.3af',
      },
      {
        id: 'b',
        label: '802.3at',
      },
      {
        id: 'c',
        label: '802.3bt Type 4',
      },
      {
        id: 'd',
        label: '802.3az',
      },
    ],
    answer: 'c',
    explanation: '802.3bt Type 4 provides up to 90 W at the PSE (71.3 W at the device).',
    tags: ['poe'],
    objectives: ['np009:2.4'],
    difficulty: 'core',
  },
  {
    id: 'poe-loss',
    type: 'single',
    prompt: 'Why is the power guaranteed at the device lower than the power the switch supplies?',
    options: [
      {
        id: 'a',
        label: 'The device rejects part of it',
      },
      {
        id: 'b',
        label: 'Some power is lost as heat in up to 100 m of copper cable',
      },
      {
        id: 'c',
        label: 'The switch keeps a reserve',
      },
      {
        id: 'd',
        label: 'PoE converts it to light',
      },
    ],
    answer: 'b',
    explanation: 'Cable resistance turns part of the power into heat.',
    tags: ['poe'],
    difficulty: 'core',
  },
  {
    id: 'poe-laptop',
    type: 'single',
    prompt: 'A laptop is plugged into a PoE switch port. What happens?',
    options: [
      {
        id: 'a',
        label: 'The laptop is damaged by the voltage',
      },
      {
        id: 'b',
        label: 'The port detects no valid powered device, so it supplies data only',
      },
      {
        id: 'c',
        label: 'The laptop charges',
      },
      {
        id: 'd',
        label: 'The port shuts down',
      },
    ],
    answer: 'b',
    explanation: 'A PSE only applies power after detecting a valid PD signature and classifying it.',
    tags: ['poe'],
    difficulty: 'foundation',
  },
  {
    id: 'poe-budget',
    type: 'input',
    prompt:
      'A switch reserves 30 W per PoE+ access point and 15.4 W per 802.3af phone. How many watts does it need for 8 APs and 10 phones?',
    accept: ['394'],
    format: 'number',
    explanation: '8 × 30 + 10 × 15.4 = 240 + 154 = 394 W.',
    tags: ['poe'],
    placeholder: 'watts',
    objectives: ['np009:2.4'],
    difficulty: 'core',
  },
  {
    id: 'poe-fix',
    type: 'single',
    prompt: 'A 370 W switch can’t power all its devices. Which is NOT a sensible fix?',
    options: [
      {
        id: 'a',
        label: 'Allocate power using LLDP negotiation instead of full class values',
      },
      {
        id: 'b',
        label: 'Add a second power supply',
      },
      {
        id: 'c',
        label: 'Spread devices across more switches',
      },
      {
        id: 'd',
        label: 'Force all ports to 10 Mb/s',
      },
    ],
    answer: 'd',
    explanation: 'Link speed doesn’t change PoE power; the other options increase or better use the budget.',
    tags: ['poe'],
    difficulty: 'core',
  },
  {
    id: 'poe-security',
    type: 'single',
    prompt: 'Why should PoE switches be treated as security-relevant?',
    options: [
      {
        id: 'a',
        label: 'They encrypt traffic',
      },
      {
        id: 'b',
        label:
          'They power cameras, door controllers and phones, so control of the switch can switch those devices off',
      },
      {
        id: 'c',
        label: 'PoE is a wireless technology',
      },
      {
        id: 'd',
        label: 'They have no management interface',
      },
    ],
    answer: 'b',
    explanation: 'Physical-security devices depend on the switch for power.',
    tags: ['poe', 'security'],
    difficulty: 'core',
  },
];
