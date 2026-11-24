import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 04-physical/copper. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'cu-length',
    type: 'input',
    prompt: 'What is the maximum channel length for BASE-T Ethernet over twisted pair, in metres?',
    accept: ['100'],
    format: 'number',
    explanation: '100 m: up to 90 m of permanent link plus up to 10 m of patch leads.',
    tags: ['copper'],
    objectives: ['np009:1.5'],
    difficulty: 'foundation',
  },
  {
    id: 'cu-twist',
    type: 'single',
    prompt: 'Why are the wires in twisted-pair cable twisted?',
    options: [
      {
        id: 'a',
        label: 'To make the cable stronger',
      },
      {
        id: 'b',
        label: 'So that interference affects both wires of a pair equally and cancels out',
      },
      {
        id: 'c',
        label: 'To carry power',
      },
      {
        id: 'd',
        label: 'To reduce the cable’s weight',
      },
    ],
    answer: 'b',
    explanation:
      'Each pair carries a differential signal; twisting means external noise hits both wires alike and cancels at the receiver.',
    tags: ['copper'],
    objectives: ['np009:1.5'],
    difficulty: 'foundation',
  },
  {
    id: 'cu-10g-100m',
    type: 'single',
    prompt: 'You need 10GBASE-T over a 95 m run. Which is the lowest category that supports it?',
    options: [
      {
        id: 'a',
        label: 'Cat5e',
      },
      {
        id: 'b',
        label: 'Cat6',
      },
      {
        id: 'c',
        label: 'Cat6a',
      },
      {
        id: 'd',
        label: 'Cat8',
      },
    ],
    answer: 'c',
    explanation:
      'Cat6 supports 10GBASE-T only to about 55 m; Cat6a supports it to the full 100 m. Cat8 is limited to 30 m.',
    tags: ['copper'],
    objectives: ['np009:1.5'],
    difficulty: 'core',
  },
  {
    id: 'cu-crossover',
    type: 'single',
    prompt: 'Which cable has T568A wiring at one end and T568B at the other?',
    options: [
      {
        id: 'a',
        label: 'Straight-through',
      },
      {
        id: 'b',
        label: 'Crossover',
      },
      {
        id: 'c',
        label: 'Rollover',
      },
      {
        id: 'd',
        label: 'Shielded',
      },
    ],
    answer: 'b',
    explanation:
      'A crossover swaps the transmit and receive pairs. Auto-MDIX makes it rarely necessary today.',
    tags: ['copper'],
    objectives: ['np009:1.5'],
    difficulty: 'foundation',
  },
  {
    id: 'cu-mdix',
    type: 'single',
    prompt: 'Why can you usually connect two switches with an ordinary patch lead today?',
    options: [
      {
        id: 'a',
        label: 'Switches only use one pair',
      },
      {
        id: 'b',
        label: 'Auto-MDIX detects the wiring and swaps transmit and receive automatically',
      },
      {
        id: 'c',
        label: 'Crossovers were never needed',
      },
      {
        id: 'd',
        label: 'Patch leads are always crossovers',
      },
    ],
    answer: 'b',
    explanation: 'Auto-MDIX on modern ports removes the need for crossover cables.',
    tags: ['copper'],
    objectives: ['np009:1.5'],
    difficulty: 'core',
  },
  {
    id: 'cu-plenum',
    type: 'single',
    prompt:
      'Cable will run through the air-handling space above a suspended ceiling. Which jacket rating is required?',
    options: [
      {
        id: 'a',
        label: 'PVC (CM)',
      },
      {
        id: 'b',
        label: 'Riser (CMR)',
      },
      {
        id: 'c',
        label: 'Plenum (CMP)',
      },
      {
        id: 'd',
        label: 'Outdoor (direct burial)',
      },
    ],
    answer: 'c',
    explanation:
      'Plenum-rated cable gives off less smoke when it burns; building codes require it in air-handling spaces.',
    tags: ['copper'],
    objectives: ['np009:2.4'],
    difficulty: 'core',
  },
  {
    id: 'cu-shield',
    type: 'single',
    prompt: 'In the ISO/IEC 11801 name F/UTP, what does “F” mean?',
    options: [
      {
        id: 'a',
        label: 'Each pair is foil-shielded',
      },
      {
        id: 'b',
        label: 'There is an overall foil shield around all pairs',
      },
      {
        id: 'c',
        label: 'The cable is fibre',
      },
      {
        id: 'd',
        label: 'The cable is fire-rated',
      },
    ],
    answer: 'b',
    explanation:
      'The part before the slash is the overall shield; after it, the per-pair shield. F/UTP: overall foil, unshielded pairs.',
    tags: ['copper'],
    objectives: ['np009:1.5'],
    difficulty: 'stretch',
  },
  {
    id: 'cu-gig-pairs',
    type: 'single',
    prompt: 'How many pairs does 1000BASE-T use?',
    options: [
      {
        id: 'a',
        label: 'One',
      },
      {
        id: 'b',
        label: 'Two',
      },
      {
        id: 'c',
        label: 'Three',
      },
      {
        id: 'd',
        label: 'All four, in both directions',
      },
    ],
    answer: 'd',
    explanation: 'Gigabit over copper sends on all four pairs simultaneously in both directions.',
    tags: ['copper'],
    objectives: ['np009:1.5'],
    difficulty: 'core',
  },
];
