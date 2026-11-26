import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 06-ipv6/notation. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'nt-compress1',
    type: 'input',
    prompt: 'Write 2001:0db8:0000:0000:0000:0000:0000:0001 in its shortest standard form.',
    accept: ['2001:db8::1'],
    format: 'text',
    explanation: 'Drop leading zeros and replace the run of zero groups with ::.',
    tags: ['notation'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'nt-compress2',
    type: 'input',
    prompt: 'Write 2001:0db8:0000:0000:00ab:0000:0000:0001 in standard form.',
    accept: ['2001:db8::ab:0:0:1'],
    format: 'text',
    explanation: 'Two runs of two zero groups tie; RFC 5952 compresses the first.',
    tags: ['notation'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'nt-double',
    type: 'single',
    prompt: 'Why can “::” appear only once in an address?',
    options: [
      {
        id: 'a',
        label: 'It would be too short',
      },
      {
        id: 'b',
        label: 'Otherwise you couldn’t tell how many zero groups each “::” stands for',
      },
      {
        id: 'c',
        label: 'It is reserved for multicast',
      },
      {
        id: 'd',
        label: 'Routers can’t parse it',
      },
    ],
    answer: 'b',
    explanation: 'With two “::”, the number of zeros in each would be ambiguous.',
    tags: ['notation'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'nt-leading',
    type: 'single',
    prompt: 'Which is a correct shortening of the group 0050?',
    options: [
      {
        id: 'a',
        label: '5',
      },
      {
        id: 'b',
        label: '50',
      },
      {
        id: 'c',
        label: '05',
      },
      {
        id: 'd',
        label: '500',
      },
    ],
    answer: 'b',
    explanation: 'Only leading zeros are removed: 0050 → 50.',
    tags: ['notation'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'nt-expand',
    type: 'single',
    prompt: 'How many zero groups does “::” stand for in 2001:db8:10::20?',
    options: [
      {
        id: 'a',
        label: '2',
      },
      {
        id: 'b',
        label: '3',
      },
      {
        id: 'c',
        label: '4',
      },
      {
        id: 'd',
        label: '5',
      },
    ],
    answer: 'c',
    explanation: 'Four groups are written (2001, db8, 10, 20); 8 − 4 = 4 groups of zeros.',
    tags: ['notation'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'nt-subnet',
    type: 'single',
    prompt: 'What prefix length does an ordinary IPv6 subnet (one VLAN) use?',
    options: [
      {
        id: 'a',
        label: '/24',
      },
      {
        id: 'b',
        label: '/48',
      },
      {
        id: 'c',
        label: '/64',
      },
      {
        id: 'd',
        label: '/128',
      },
    ],
    answer: 'c',
    explanation: '/64 — SLAAC and many other features assume a 64-bit interface ID.',
    tags: ['notation', 'prefixes'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'nt-48',
    type: 'input',
    prompt: 'A site is given a /48. How many /64 subnets does it contain?',
    accept: ['65536'],
    format: 'number',
    explanation: '64 − 48 = 16 bits of subnet ID: 2¹⁶ = 65,536 subnets.',
    tags: ['notation', 'prefixes'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'nt-single',
    type: 'single',
    prompt: 'Which of these is NOT a valid standard-form address?',
    options: [
      {
        id: 'a',
        label: '2001:db8::1',
      },
      {
        id: 'b',
        label: '2001:db8:0:1:1:1:1:1',
      },
      {
        id: 'c',
        label: '2001:db8::1:0:0:1',
      },
      {
        id: 'd',
        label: '2001:db8::1::2',
      },
    ],
    answer: 'd',
    explanation: '“::” may appear only once.',
    tags: ['notation'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
];
