import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 20-operations/config-management. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'cm-drift',
    type: 'single',
    prompt: 'What is configuration drift?',
    options: [
      {
        id: 'a',
        label: 'Clock skew',
      },
      {
        id: 'b',
        label: 'Devices gradually diverging from their standard configuration',
      },
      {
        id: 'c',
        label: 'Routing loops',
      },
      {
        id: 'd',
        label: 'A firmware bug',
      },
    ],
    answer: 'b',
    explanation: 'Quick fixes and forgotten changes add up.',
    tags: ['config-management'],
    objectives: ['ccna2:5.5'],
    difficulty: 'foundation',
  },
  {
    id: 'cm-golden',
    type: 'single',
    prompt: 'What is a golden configuration?',
    options: [
      {
        id: 'a',
        label: 'A backup',
      },
      {
        id: 'b',
        label: 'The approved standard configuration for a device role',
      },
      {
        id: 'c',
        label: 'The vendor default',
      },
      {
        id: 'd',
        label: 'The newest configuration',
      },
    ],
    answer: 'b',
    explanation: 'Compliance is measured against it.',
    tags: ['config-management'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
  {
    id: 'cm-idem',
    type: 'single',
    prompt: 'What does it mean that an automation run is idempotent?',
    options: [
      {
        id: 'a',
        label: 'It runs faster each time',
      },
      {
        id: 'b',
        label: 'Running it again changes nothing once devices match the desired state',
      },
      {
        id: 'c',
        label: 'It never fails',
      },
      {
        id: 'd',
        label: 'It changes every device each time',
      },
    ],
    answer: 'b',
    explanation: 'So it is safe to run on a schedule.',
    tags: ['config-management', 'automation'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
  {
    id: 'cm-check',
    type: 'single',
    prompt: 'What does ansible-playbook --check do?',
    options: [
      {
        id: 'a',
        label: 'Applies changes faster',
      },
      {
        id: 'b',
        label: 'Reports what would change without changing anything',
      },
      {
        id: 'c',
        label: 'Checks the syntax only',
      },
      {
        id: 'd',
        label: 'Backs up devices',
      },
    ],
    answer: 'b',
    explanation: 'Add --diff to see the exact lines.',
    tags: ['automation', 'ansible'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
  {
    id: 'cm-vcs',
    type: 'single',
    prompt: 'Why keep configurations in version control?',
    options: [
      {
        id: 'a',
        label: 'To compress them',
      },
      {
        id: 'b',
        label: 'To see exactly what changed, when and by whom, and to roll back',
      },
      {
        id: 'c',
        label: 'Vendors require it',
      },
      {
        id: 'd',
        label: 'To encrypt them',
      },
    ],
    answer: 'b',
    explanation: 'Git is the usual tool.',
    tags: ['config-management'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
  {
    id: 'cm-backup',
    type: 'single',
    prompt: 'Why must configuration backups be protected?',
    options: [
      {
        id: 'a',
        label: 'They are large',
      },
      {
        id: 'b',
        label: 'They contain credentials, keys and the full network design',
      },
      {
        id: 'c',
        label: 'They are illegal to share',
      },
      {
        id: 'd',
        label: 'They aren’t sensitive',
      },
    ],
    answer: 'b',
    explanation: 'Treat backup storage as part of the management plane.',
    tags: ['config-management', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'cm-sim',
    type: 'single',
    prompt: 'In the simulation, why did R1’s first link failure never reach the SIEM?',
    options: [
      {
        id: 'a',
        label: 'The SIEM was down',
      },
      {
        id: 'b',
        label: 'R1 had drifted: its logging host was missing',
      },
      {
        id: 'c',
        label: 'The link carried the logs',
      },
      {
        id: 'd',
        label: 'Syslog is encrypted',
      },
    ],
    answer: 'b',
    explanation: 'Drift had a real operational cost.',
    tags: ['config-management', 'syslog'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
  {
    id: 'cm-rollout',
    type: 'single',
    prompt: 'What is a safe way to roll out a configuration change to 300 switches?',
    options: [
      {
        id: 'a',
        label: 'All at once at midday',
      },
      {
        id: 'b',
        label:
          'Check-mode diff, then a few devices in a maintenance window, verify, then the rest — with a rollback ready',
      },
      {
        id: 'c',
        label: 'Type it into each switch',
      },
      {
        id: 'd',
        label: 'Wait for drift to fix it',
      },
    ],
    answer: 'b',
    explanation: 'Small steps, verified.',
    tags: ['config-management', 'change-management'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
];
