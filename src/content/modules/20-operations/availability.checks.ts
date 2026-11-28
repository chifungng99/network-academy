import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 20-operations/availability. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'av-nines',
    type: 'single',
    prompt: 'About how much downtime per year does 99.9 % availability allow?',
    options: [
      {
        id: 'a',
        label: '5 minutes',
      },
      {
        id: 'b',
        label: '52 minutes',
      },
      {
        id: 'c',
        label: '8.8 hours',
      },
      {
        id: 'd',
        label: '3.7 days',
      },
    ],
    answer: 'c',
    explanation: '99.99 % ≈ 52.6 min; 99.999 % ≈ 5.3 min.',
    tags: ['availability'],
    objectives: ['np009:3.3'],
    difficulty: 'foundation',
  },
  {
    id: 'av-mttr',
    type: 'single',
    prompt: 'What does MTTR measure?',
    options: [
      {
        id: 'a',
        label: 'Time between failures',
      },
      {
        id: 'b',
        label: 'The average time to repair or recover',
      },
      {
        id: 'c',
        label: 'Backup frequency',
      },
      {
        id: 'd',
        label: 'Link latency',
      },
    ],
    answer: 'b',
    explanation: 'MTBF measures time between failures.',
    tags: ['availability'],
    objectives: ['np009:3.3'],
    difficulty: 'core',
  },
  {
    id: 'av-formula',
    type: 'single',
    prompt: 'How is availability related to MTBF and MTTR?',
    options: [
      {
        id: 'a',
        label: 'MTBF × MTTR',
      },
      {
        id: 'b',
        label: 'MTBF ÷ (MTBF + MTTR)',
      },
      {
        id: 'c',
        label: 'MTTR ÷ MTBF',
      },
      {
        id: 'd',
        label: 'MTBF − MTTR',
      },
    ],
    answer: 'b',
    explanation: 'Fail less often, or recover faster.',
    tags: ['availability'],
    objectives: ['np009:3.3'],
    difficulty: 'stretch',
  },
  {
    id: 'av-series',
    type: 'single',
    prompt: 'Two 99.9 % devices are in series. What is the availability of the chain?',
    options: [
      {
        id: 'a',
        label: '99.9 %',
      },
      {
        id: 'b',
        label: 'About 99.8 %',
      },
      {
        id: 'c',
        label: '99.99 %',
      },
      {
        id: 'd',
        label: '100 %',
      },
    ],
    answer: 'b',
    explanation: '0.999 × 0.999 ≈ 0.998. Redundancy (parallel) improves it.',
    tags: ['availability'],
    objectives: ['np009:3.3'],
    difficulty: 'stretch',
  },
  {
    id: 'av-rpo',
    type: 'single',
    prompt: 'What does an RPO of 4 hours require?',
    options: [
      {
        id: 'a',
        label: 'Recovery within 4 hours',
      },
      {
        id: 'b',
        label: 'Backups or replication at least every 4 hours',
      },
      {
        id: 'c',
        label: 'A hot site',
      },
      {
        id: 'd',
        label: '4 hours of downtime per year',
      },
    ],
    answer: 'b',
    explanation: 'RPO is data loss; RTO is downtime.',
    tags: ['availability', 'dr'],
    objectives: ['np009:3.3'],
    difficulty: 'core',
  },
  {
    id: 'av-rto',
    type: 'single',
    prompt: 'What does RTO define?',
    options: [
      {
        id: 'a',
        label: 'How much data can be lost',
      },
      {
        id: 'b',
        label: 'How long the service may be down before it must be back',
      },
      {
        id: 'c',
        label: 'How often to test',
      },
      {
        id: 'd',
        label: 'Backup size',
      },
    ],
    answer: 'b',
    explanation: 'Recovery time objective.',
    tags: ['availability', 'dr'],
    objectives: ['np009:3.3'],
    difficulty: 'core',
  },
  {
    id: 'av-sites',
    type: 'single',
    prompt: 'Which recovery site has hardware and connectivity ready but restores data from backups?',
    options: [
      {
        id: 'a',
        label: 'Hot',
      },
      {
        id: 'b',
        label: 'Warm',
      },
      {
        id: 'c',
        label: 'Cold',
      },
      {
        id: 'd',
        label: 'Mobile',
      },
    ],
    answer: 'b',
    explanation: 'Hot is running with current data; cold is space and power only.',
    tags: ['availability', 'dr'],
    objectives: ['np009:3.3'],
    difficulty: 'core',
  },
  {
    id: 'av-test',
    type: 'single',
    prompt: 'Why test disaster recovery plans?',
    options: [
      {
        id: 'a',
        label: 'It is required by SNMP',
      },
      {
        id: 'b',
        label: 'An untested plan, or backups never restored, may not work when needed',
      },
      {
        id: 'c',
        label: 'To use the budget',
      },
      {
        id: 'd',
        label: 'It isn’t necessary',
      },
    ],
    answer: 'b',
    explanation: 'Include restoring device configurations.',
    tags: ['availability', 'dr'],
    objectives: ['np009:3.3'],
    difficulty: 'core',
  },
];
