import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 16-secure-access/aaa. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'aa-order',
    type: 'order',
    prompt: 'Put the AAA functions in the order they happen in a session.',
    items: [
      {
        id: 'a',
        label: 'Authentication',
      },
      {
        id: 'b',
        label: 'Authorisation',
      },
      {
        id: 'c',
        label: 'Accounting',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'Who you are, what you may do, what you did.',
    tags: ['aaa'],
    objectives: ['ccna2:4.1'],
    difficulty: 'foundation',
  },
  {
    id: 'aa-tacport',
    type: 'single',
    prompt: 'Which transport and port does TACACS+ use?',
    options: [
      {
        id: 'a',
        label: 'UDP 1812',
      },
      {
        id: 'b',
        label: 'TCP 49',
      },
      {
        id: 'c',
        label: 'UDP 49',
      },
      {
        id: 'd',
        label: 'TCP 1812',
      },
    ],
    answer: 'b',
    explanation: 'RADIUS: UDP 1812/1813.',
    tags: ['aaa', 'port'],
    objectives: ['ccna2:4.1'],
    difficulty: 'core',
  },
  {
    id: 'aa-enc',
    type: 'single',
    prompt: 'Which protocol encrypts the entire message body?',
    options: [
      {
        id: 'a',
        label: 'RADIUS',
      },
      {
        id: 'b',
        label: 'TACACS+',
      },
      {
        id: 'c',
        label: 'Both',
      },
      {
        id: 'd',
        label: 'Neither',
      },
    ],
    answer: 'b',
    explanation: 'RADIUS encrypts only the password attribute.',
    tags: ['aaa'],
    objectives: ['ccna2:4.1'],
    difficulty: 'core',
  },
  {
    id: 'aa-cmd',
    type: 'single',
    prompt: 'You need to authorise individual commands that network admins run. Which protocol fits?',
    options: [
      {
        id: 'a',
        label: 'RADIUS',
      },
      {
        id: 'b',
        label: 'TACACS+',
      },
      {
        id: 'c',
        label: 'LDAP',
      },
      {
        id: 'd',
        label: 'SNMP',
      },
    ],
    answer: 'b',
    explanation: 'It separates authorisation and can check each command.',
    tags: ['aaa'],
    objectives: ['ccna2:4.1'],
    difficulty: 'core',
  },
  {
    id: 'aa-local',
    type: 'single',
    prompt: 'What does aaa authentication login default group tacacs+ local mean?',
    options: [
      {
        id: 'a',
        label: 'Use local users first',
      },
      {
        id: 'b',
        label: 'Ask the TACACS+ server; use the local database only if no server answers',
      },
      {
        id: 'c',
        label: 'Use both and require both to agree',
      },
      {
        id: 'd',
        label: 'Use local if the password is wrong',
      },
    ],
    answer: 'b',
    explanation: 'A server’s rejection is final.',
    tags: ['aaa', 'config'],
    objectives: ['ccna2:4.1'],
    difficulty: 'core',
  },
  {
    id: 'aa-fallback',
    type: 'single',
    prompt: 'Why keep a local fallback account when using central AAA?',
    options: [
      {
        id: 'a',
        label: 'It isn’t needed',
      },
      {
        id: 'b',
        label: 'So administrators can still log in when the AAA servers are unreachable',
      },
      {
        id: 'c',
        label: 'For accounting',
      },
      {
        id: 'd',
        label: 'To bypass MFA',
      },
    ],
    answer: 'b',
    explanation: 'Store its strong password securely.',
    tags: ['aaa'],
    objectives: ['ccna2:4.1'],
    difficulty: 'core',
  },
  {
    id: 'aa-newmodel',
    type: 'single',
    prompt: 'What is the risk when typing aaa new-model on a remote router?',
    options: [
      {
        id: 'a',
        label: 'None',
      },
      {
        id: 'b',
        label:
          'It immediately changes how lines authenticate, which can lock you out if no working method is configured',
      },
      {
        id: 'c',
        label: 'It reboots the router',
      },
      {
        id: 'd',
        label: 'It deletes users',
      },
    ],
    answer: 'b',
    explanation: 'Configure a local user and test from a second session first.',
    tags: ['aaa', 'config'],
    objectives: ['ccna2:4.1'],
    difficulty: 'stretch',
  },
  {
    id: 'aa-shared',
    type: 'single',
    prompt: 'Network devices all use one shared “admin” account. Why is that a finding?',
    options: [
      {
        id: 'a',
        label: 'It isn’t',
      },
      {
        id: 'b',
        label: 'No individual accountability, and leavers keep access until the password changes everywhere',
      },
      {
        id: 'c',
        label: 'It slows logins',
      },
      {
        id: 'd',
        label: 'TACACS+ requires it',
      },
    ],
    answer: 'b',
    explanation: 'Named accounts through central AAA, with MFA.',
    tags: ['aaa', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
];
