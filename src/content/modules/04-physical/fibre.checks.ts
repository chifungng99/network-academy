import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 04-physical/fibre. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'fb-mm-sm',
    type: 'single',
    prompt: 'What is the main practical difference between multimode and single-mode fibre?',
    options: [
      {
        id: 'a',
        label: 'Multimode is for longer distances',
      },
      {
        id: 'b',
        label: 'Single-mode has a much narrower core and reaches far longer distances',
      },
      {
        id: 'c',
        label: 'Single-mode carries electricity',
      },
      {
        id: 'd',
        label: 'Multimode is always yellow',
      },
    ],
    answer: 'b',
    explanation:
      'Single-mode (about 9 µm core) reaches kilometres; multimode (50 µm) is limited to hundreds of metres by modal dispersion.',
    tags: ['fibre'],
    objectives: ['np009:1.5'],
    difficulty: 'foundation',
  },
  {
    id: 'fb-between',
    type: 'single',
    prompt: 'Why is fibre preferred for a link between two buildings, even when copper could reach?',
    options: [
      {
        id: 'a',
        label: 'Fibre is always cheaper',
      },
      {
        id: 'b',
        label:
          'Fibre carries no electricity, so it is immune to interference and won’t conduct surges or ground-potential differences',
      },
      {
        id: 'c',
        label: 'Copper can’t run outdoors',
      },
      {
        id: 'd',
        label: 'Fibre needs no transceivers',
      },
    ],
    answer: 'b',
    explanation: 'Electrical isolation between buildings is a key reason, as well as interference immunity.',
    tags: ['fibre'],
    objectives: ['np009:1.5', 'np009:2.4'],
    difficulty: 'core',
  },
  {
    id: 'fb-colour',
    type: 'single',
    prompt: 'A fibre patch lead has a yellow jacket. What is it, most likely?',
    options: [
      {
        id: 'a',
        label: 'OM1 multimode',
      },
      {
        id: 'b',
        label: 'OM3 multimode',
      },
      {
        id: 'c',
        label: 'Single-mode (OS1/OS2)',
      },
      {
        id: 'd',
        label: 'Plastic optical fibre',
      },
    ],
    answer: 'c',
    explanation: 'Yellow conventionally marks single-mode; aqua marks OM3/OM4, orange OM1/OM2.',
    tags: ['fibre'],
    objectives: ['np009:1.5'],
    difficulty: 'core',
  },
  {
    id: 'fb-sr-reach',
    type: 'single',
    prompt: 'Roughly how far does 10GBASE-SR reach over OM4 multimode?',
    options: [
      {
        id: 'a',
        label: '55 m',
      },
      {
        id: 'b',
        label: '400 m',
      },
      {
        id: 'c',
        label: '10 km',
      },
      {
        id: 'd',
        label: '40 km',
      },
    ],
    answer: 'b',
    explanation: 'About 400 m on OM4 (300 m on OM3). Longer distances need single-mode LR or ER optics.',
    tags: ['fibre'],
    objectives: ['np009:1.5'],
    difficulty: 'core',
  },
  {
    id: 'fb-dirty',
    type: 'single',
    prompt:
      'A fibre link shows low received power and CRC errors after someone re-patched it. What is the first thing to try?',
    options: [
      {
        id: 'a',
        label: 'Replace the switch',
      },
      {
        id: 'b',
        label: 'Inspect and clean the connectors',
      },
      {
        id: 'c',
        label: 'Change the VLAN',
      },
      {
        id: 'd',
        label: 'Force the speed',
      },
    ],
    answer: 'b',
    explanation: 'Dust on a fibre end-face is one of the most common causes of optical loss.',
    tags: ['fibre', 'troubleshooting'],
    objectives: ['np009:5.2'],
    difficulty: 'core',
  },
  {
    id: 'fb-safety',
    type: 'single',
    prompt: 'Why must you never look into the end of a fibre or a transceiver?',
    options: [
      {
        id: 'a',
        label: 'The glass can shatter',
      },
      {
        id: 'b',
        label: 'The laser light may be invisible infrared and can damage your eyes',
      },
      {
        id: 'c',
        label: 'It voids the warranty',
      },
      {
        id: 'd',
        label: 'It disconnects the link',
      },
    ],
    answer: 'b',
    explanation: 'Network optics use infrared lasers you cannot see.',
    tags: ['fibre', 'safety'],
    difficulty: 'foundation',
  },
  {
    id: 'fb-bidi',
    type: 'single',
    prompt: 'What does a BiDi transceiver do?',
    options: [
      {
        id: 'a',
        label: 'Sends and receives on one fibre strand using two different wavelengths',
      },
      {
        id: 'b',
        label: 'Converts fibre to copper',
      },
      {
        id: 'c',
        label: 'Doubles the speed of the link',
      },
      {
        id: 'd',
        label: 'Works with either multimode or single-mode automatically',
      },
    ],
    answer: 'a',
    explanation:
      'BiDi uses one strand with different transmit and receive wavelengths; the two ends must be complementary.',
    tags: ['fibre'],
    objectives: ['np009:1.5'],
    difficulty: 'stretch',
  },
  {
    id: 'fb-apc',
    type: 'single',
    prompt: 'Why must UPC and APC fibre connectors not be mated?',
    options: [
      {
        id: 'a',
        label: 'They have different colours',
      },
      {
        id: 'b',
        label:
          'APC end-faces are angled at 8°, so the cores won’t meet properly and the connectors can be damaged',
      },
      {
        id: 'c',
        label: 'UPC is only for multimode',
      },
      {
        id: 'd',
        label: 'APC is a copper connector',
      },
    ],
    answer: 'b',
    explanation: 'Mismatched polish types cause high loss and can damage the end-faces.',
    tags: ['fibre'],
    objectives: ['np009:1.5'],
    difficulty: 'stretch',
  },
];
