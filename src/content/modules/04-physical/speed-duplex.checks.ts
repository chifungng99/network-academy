import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 04-physical/speed-duplex. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sd-both-auto',
    type: 'single',
    prompt: 'Both ends of a gigabit copper link are set to auto. What do they normally negotiate?',
    options: [
      {
        id: 'a',
        label: '100 Mb/s half duplex',
      },
      {
        id: 'b',
        label: '1000 Mb/s full duplex',
      },
      {
        id: 'c',
        label: '10 Mb/s full duplex',
      },
      {
        id: 'd',
        label: 'They can’t negotiate',
      },
    ],
    answer: 'b',
    explanation: 'Auto-negotiation selects the best common mode: 1000 Mb/s full duplex.',
    tags: ['duplex'],
    objectives: ['ccna2:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'sd-forced-auto',
    type: 'single',
    prompt:
      'A switch port is forced to 100 Mb/s full duplex; the server NIC is on auto. What does the server choose?',
    options: [
      {
        id: 'a',
        label: '100 Mb/s full',
      },
      {
        id: 'b',
        label: '100 Mb/s half',
      },
      {
        id: 'c',
        label: '1000 Mb/s full',
      },
      {
        id: 'd',
        label: 'The link stays down',
      },
    ],
    answer: 'b',
    explanation:
      'The auto side detects the speed (parallel detection) but cannot learn the duplex, so it must assume half duplex.',
    tags: ['duplex'],
    objectives: ['ccna2:1.1', 'ccna2:2.2'],
    difficulty: 'core',
  },
  {
    id: 'sd-symptoms',
    type: 'multi',
    prompt: 'Which symptoms indicate a duplex mismatch? Select all that apply.',
    options: [
      {
        id: 'late',
        label: 'Late collisions on the half-duplex side',
      },
      {
        id: 'crc',
        label: 'CRC errors and runts on the full-duplex side',
      },
      {
        id: 'down',
        label: 'The link light is off',
      },
      {
        id: 'slow',
        label: 'Throughput collapses as traffic increases',
      },
    ],
    answer: ['late', 'crc', 'slow'],
    explanation:
      'The link stays up; errors appear in characteristic places, and performance falls with load.',
    tags: ['duplex', 'troubleshooting'],
    objectives: ['ccna2:1.1', 'np009:5.2'],
    difficulty: 'core',
  },
  {
    id: 'sd-fix',
    type: 'single',
    prompt: 'What is the best fix for a duplex mismatch on a modern link?',
    options: [
      {
        id: 'a',
        label: 'Force both ends to half duplex',
      },
      {
        id: 'b',
        label: 'Set both ends to auto (or force both to identical values)',
      },
      {
        id: 'c',
        label: 'Replace the cable',
      },
      {
        id: 'd',
        label: 'Disable the port',
      },
    ],
    answer: 'b',
    explanation: 'Both ends must use the same method; auto on both is the normal choice.',
    tags: ['duplex'],
    objectives: ['ccna2:2.2'],
    difficulty: 'foundation',
  },
  {
    id: 'sd-show',
    type: 'single',
    prompt: 'In `show interfaces status`, what does `a-full` mean?',
    options: [
      {
        id: 'a',
        label: 'The port is administratively full',
      },
      {
        id: 'b',
        label: 'Full duplex, auto-negotiated',
      },
      {
        id: 'c',
        label: 'The port is always full duplex',
      },
      {
        id: 'd',
        label: 'An alarm on the port',
      },
    ],
    answer: 'b',
    explanation: 'The a- prefix shows the value was auto-negotiated.',
    tags: ['duplex'],
    objectives: ['ccna2:2.2'],
    difficulty: 'core',
  },
  {
    id: 'sd-half-collisions',
    type: 'single',
    prompt: 'Why can collisions happen in half duplex but never in full duplex?',
    options: [
      {
        id: 'a',
        label: 'Full duplex uses fibre',
      },
      {
        id: 'b',
        label:
          'In full duplex each direction has its own path, so both ends may send at once; half duplex shares one path and must take turns',
      },
      {
        id: 'c',
        label: 'Half duplex uses broadcasts',
      },
      {
        id: 'd',
        label: 'Full duplex has no FCS',
      },
    ],
    answer: 'b',
    explanation: 'Collisions only exist where two senders share one medium.',
    tags: ['duplex'],
    objectives: ['np009:1.5'],
    difficulty: 'core',
  },
  {
    id: 'sd-speed-mismatch',
    type: 'single',
    prompt: 'One end is forced to 10 Mb/s and the other to 100 Mb/s. What happens?',
    options: [
      {
        id: 'a',
        label: 'The link comes up at 10 Mb/s',
      },
      {
        id: 'b',
        label: 'The link comes up at 100 Mb/s',
      },
      {
        id: 'c',
        label: 'The link does not come up',
      },
      {
        id: 'd',
        label: 'A duplex mismatch',
      },
    ],
    answer: 'c',
    explanation: 'Different speeds use different signalling, so no link forms.',
    tags: ['duplex'],
    objectives: ['ccna2:1.1'],
    difficulty: 'core',
  },
  {
    id: 'sd-gig-auto',
    type: 'single',
    prompt: 'Why should you not disable auto-negotiation on 1000BASE-T ports?',
    options: [
      {
        id: 'a',
        label:
          'Gigabit over copper requires auto-negotiation, which also decides which end provides the clock',
      },
      {
        id: 'b',
        label: 'It is slower',
      },
      {
        id: 'c',
        label: 'It disables PoE',
      },
      {
        id: 'd',
        label: 'It disables VLANs',
      },
    ],
    answer: 'a',
    explanation:
      '1000BASE-T depends on negotiation; forcing it causes links that won’t come up or behave unpredictably.',
    tags: ['duplex'],
    objectives: ['ccna2:1.1'],
    difficulty: 'stretch',
  },
];
