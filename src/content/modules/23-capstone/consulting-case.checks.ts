import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 23-capstone/consulting-case. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'cc-auth',
    type: 'single',
    prompt: 'Before scanning a client’s network, what must you have?',
    options: [
      {
        id: 'a',
        label: 'Written authorisation from someone entitled to give it, with scope and dates',
      },
      {
        id: 'b',
        label: 'A verbal OK from any employee',
      },
      {
        id: 'c',
        label: 'Nothing, if the tools are free',
      },
      {
        id: 'd',
        label: 'The CEO’s password',
      },
    ],
    answer: 'a',
    explanation: 'Unauthorised scanning is a breach of trust and may be unlawful.',
    tags: ['capstone', 'ethics'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
  {
    id: 'cc-risk',
    type: 'single',
    prompt: 'How is risk commonly rated?',
    options: [
      {
        id: 'a',
        label: 'Likelihood combined with impact',
      },
      {
        id: 'b',
        label: 'Number of devices affected',
      },
      {
        id: 'c',
        label: 'Cost of the fix',
      },
      {
        id: 'd',
        label: 'How old the equipment is',
      },
    ],
    answer: 'a',
    explanation: 'NIST SP 800-30 builds on likelihood and impact.',
    tags: ['capstone', 'risk'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'cc-guest',
    type: 'single',
    prompt: 'Guest Wi-Fi visitors receive addresses in the staff VLAN. Why is that high risk?',
    options: [
      {
        id: 'a',
        label: 'Any visitor can reach internal systems and data',
      },
      {
        id: 'b',
        label: 'It slows the Wi-Fi',
      },
      {
        id: 'c',
        label: 'It wastes addresses',
      },
      {
        id: 'd',
        label: 'It breaks DHCP',
      },
    ],
    answer: 'a',
    explanation: 'It removes the segmentation between untrusted and trusted users.',
    tags: ['capstone', 'segmentation'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'cc-telnet',
    type: 'single',
    prompt: 'Network devices are managed over Telnet with a shared password. Which recommendation fits?',
    options: [
      {
        id: 'a',
        label: 'SSH only, per-person accounts with AAA, and a management ACL',
      },
      {
        id: 'b',
        label: 'Change the shared password yearly',
      },
      {
        id: 'c',
        label: 'Move Telnet to another port',
      },
      {
        id: 'd',
        label: 'Disable logging',
      },
    ],
    answer: 'a',
    explanation: 'Encrypted management, accountability and restricted access.',
    tags: ['capstone', 'management'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'cc-quickwin',
    type: 'single',
    prompt: 'Which is a quick win?',
    options: [
      {
        id: 'a',
        label: 'A high-risk finding fixed by a small configuration change',
      },
      {
        id: 'b',
        label: 'A low-risk finding needing new hardware',
      },
      {
        id: 'c',
        label: 'Any finding with a long report',
      },
      {
        id: 'd',
        label: 'A finding the client disagrees with',
      },
    ],
    answer: 'a',
    explanation: 'High risk, low effort: do it first.',
    tags: ['capstone', 'risk'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
  {
    id: 'cc-finding',
    type: 'multi',
    prompt: 'What should a well-written finding include? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'The observation and the evidence',
      },
      {
        id: 'b',
        label: 'The risk, in business terms',
      },
      {
        id: 'c',
        label: 'A specific recommendation',
      },
      {
        id: 'd',
        label: 'The names of staff who caused it',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'Findings are about systems and risk, not blame.',
    tags: ['capstone'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
  {
    id: 'cc-exec',
    type: 'single',
    prompt: 'Who is the executive summary for, and what should it avoid?',
    options: [
      {
        id: 'a',
        label: 'Non-technical decision-makers; avoid jargon and lead with risk and actions',
      },
      {
        id: 'b',
        label: 'Engineers; include every command',
      },
      {
        id: 'c',
        label: 'Auditors only; list every rule',
      },
      {
        id: 'd',
        label: 'Nobody; it is optional',
      },
    ],
    answer: 'a',
    explanation: 'It answers the client’s question in their language.',
    tags: ['capstone'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
  {
    id: 'cc-retest',
    type: 'single',
    prompt: 'How do you confirm a finding has really been fixed?',
    options: [
      {
        id: 'a',
        label: 'Retest it with the same method that found it',
      },
      {
        id: 'b',
        label: 'Ask the client',
      },
      {
        id: 'c',
        label: 'Close it after the report is delivered',
      },
      {
        id: 'd',
        label: 'Check the invoice',
      },
    ],
    answer: 'a',
    explanation: 'Only evidence closes a finding.',
    tags: ['capstone'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
];
