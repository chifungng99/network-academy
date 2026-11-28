import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 20-operations/ansible. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'an-get',
    type: 'single',
    prompt: 'Which HTTP method reads a resource in a REST API?',
    options: [
      {
        id: 'a',
        label: 'POST',
      },
      {
        id: 'b',
        label: 'GET',
      },
      {
        id: 'c',
        label: 'PUT',
      },
      {
        id: 'd',
        label: 'DELETE',
      },
    ],
    answer: 'b',
    explanation: 'POST creates, PUT/PATCH update, DELETE removes.',
    tags: ['api'],
    objectives: ['ccna2:5.3'],
    difficulty: 'foundation',
  },
  {
    id: 'an-201',
    type: 'single',
    prompt: 'An API call returns 201. What happened?',
    options: [
      {
        id: 'a',
        label: 'The resource was created',
      },
      {
        id: 'b',
        label: 'Authentication failed',
      },
      {
        id: 'c',
        label: 'Not found',
      },
      {
        id: 'd',
        label: 'Server error',
      },
    ],
    answer: 'a',
    explanation: '401 unauthorised, 404 not found, 5xx server error.',
    tags: ['api'],
    objectives: ['ccna2:5.3'],
    difficulty: 'core',
  },
  {
    id: 'an-json',
    type: 'single',
    prompt: 'Which is valid JSON?',
    options: [
      {
        id: 'a',
        label: "{name: 'Gi0/1'}",
      },
      {
        id: 'b',
        label: '{"name": "Gi0/1", "enabled": true}',
      },
      {
        id: 'c',
        label: '{"name": "Gi0/1",}',
      },
      {
        id: 'd',
        label: 'name = Gi0/1',
      },
    ],
    answer: 'b',
    explanation: 'Keys are double-quoted strings; no trailing commas.',
    tags: ['json'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
  {
    id: 'an-agentless',
    type: 'single',
    prompt: 'Why is Ansible called agentless?',
    options: [
      {
        id: 'a',
        label: 'It has no control node',
      },
      {
        id: 'b',
        label: 'Nothing needs installing on managed devices — it connects over SSH or their APIs',
      },
      {
        id: 'c',
        label: 'It uses SNMP only',
      },
      {
        id: 'd',
        label: 'It needs no credentials',
      },
    ],
    answer: 'b',
    explanation: 'Ideal for network devices.',
    tags: ['ansible'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
  {
    id: 'an-inventory',
    type: 'single',
    prompt: 'What does an Ansible inventory hold?',
    options: [
      {
        id: 'a',
        label: 'Tasks',
      },
      {
        id: 'b',
        label: 'The managed devices, in groups, with variables',
      },
      {
        id: 'c',
        label: 'Configuration backups',
      },
      {
        id: 'd',
        label: 'Logs',
      },
    ],
    answer: 'b',
    explanation: 'Playbooks target inventory groups.',
    tags: ['ansible'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
  {
    id: 'an-playbook',
    type: 'single',
    prompt: 'What is a playbook?',
    options: [
      {
        id: 'a',
        label: 'A log file',
      },
      {
        id: 'b',
        label: 'YAML describing which hosts to target and the tasks to run',
      },
      {
        id: 'c',
        label: 'A Cisco OS',
      },
      {
        id: 'd',
        label: 'A JSON API',
      },
    ],
    answer: 'b',
    explanation: 'Tasks call modules.',
    tags: ['ansible'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
  {
    id: 'an-ios',
    type: 'single',
    prompt: 'What does the cisco.ios.ios_config module do with the lines you give it?',
    options: [
      {
        id: 'a',
        label: 'Replaces the whole configuration',
      },
      {
        id: 'b',
        label: 'Compares them with the running configuration and sends only those that are missing',
      },
      {
        id: 'c',
        label: 'Deletes them',
      },
      {
        id: 'd',
        label: 'Only reads them',
      },
    ],
    answer: 'b',
    explanation: 'That makes it idempotent.',
    tags: ['ansible'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
  {
    id: 'an-ok',
    type: 'single',
    prompt: 'On a device that already matches the playbook, what does Ansible report?',
    options: [
      {
        id: 'a',
        label: 'changed',
      },
      {
        id: 'b',
        label: 'ok',
      },
      {
        id: 'c',
        label: 'failed',
      },
      {
        id: 'd',
        label: 'unreachable',
      },
    ],
    answer: 'b',
    explanation: 'changed only where something had to be done.',
    tags: ['ansible', 'automation'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
];
