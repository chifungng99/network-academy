import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 20-operations/management-approaches. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ma-planes',
    type: 'single',
    prompt: 'Which plane builds the routing and MAC tables?',
    options: [
      {
        id: 'a',
        label: 'Data plane',
      },
      {
        id: 'b',
        label: 'Control plane',
      },
      {
        id: 'c',
        label: 'Management plane',
      },
      {
        id: 'd',
        label: 'User plane',
      },
    ],
    answer: 'b',
    explanation: 'The data plane forwards using them; the management plane configures the device.',
    tags: ['sdn'],
    objectives: ['ccna2:5.3'],
    difficulty: 'foundation',
  },
  {
    id: 'ma-ctrl',
    type: 'single',
    prompt: 'In controller-based networking, what does the controller do?',
    options: [
      {
        id: 'a',
        label: 'Forwards every packet',
      },
      {
        id: 'b',
        label: 'Holds the desired state and programs devices through APIs',
      },
      {
        id: 'c',
        label: 'Replaces switches',
      },
      {
        id: 'd',
        label: 'Only collects logs',
      },
    ],
    answer: 'b',
    explanation: 'Consistency at scale.',
    tags: ['sdn'],
    objectives: ['ccna2:5.3'],
    difficulty: 'core',
  },
  {
    id: 'ma-south',
    type: 'single',
    prompt: 'What are southbound APIs used for?',
    options: [
      {
        id: 'a',
        label: 'Applications talking to the controller',
      },
      {
        id: 'b',
        label: 'The controller talking to network devices (e.g. NETCONF, RESTCONF)',
      },
      {
        id: 'c',
        label: 'Users logging in',
      },
      {
        id: 'd',
        label: 'Syslog',
      },
    ],
    answer: 'b',
    explanation: 'Northbound APIs face applications and scripts.',
    tags: ['sdn'],
    objectives: ['ccna2:5.3'],
    difficulty: 'core',
  },
  {
    id: 'ma-north',
    type: 'single',
    prompt: 'What is a northbound API?',
    options: [
      {
        id: 'a',
        label: 'An API between switches',
      },
      {
        id: 'b',
        label: 'The interface a controller offers to applications and automation, usually REST',
      },
      {
        id: 'c',
        label: 'A routing protocol',
      },
      {
        id: 'd',
        label: 'SNMP traps',
      },
    ],
    answer: 'b',
    explanation: 'Scripts and orchestration tools use it.',
    tags: ['sdn'],
    objectives: ['ccna2:5.3'],
    difficulty: 'core',
  },
  {
    id: 'ma-yang',
    type: 'single',
    prompt: 'What is YANG?',
    options: [
      {
        id: 'a',
        label: 'A routing protocol',
      },
      {
        id: 'b',
        label: 'A data modelling language describing what can be configured and read on a device',
      },
      {
        id: 'c',
        label: 'A file transfer protocol',
      },
      {
        id: 'd',
        label: 'A vendor CLI',
      },
    ],
    answer: 'b',
    explanation: 'NETCONF and RESTCONF carry YANG-modelled data.',
    tags: ['sdn', 'yang'],
    objectives: ['ccna2:5.3'],
    difficulty: 'core',
  },
  {
    id: 'ma-netconf',
    type: 'single',
    prompt: 'Which transport and port does NETCONF use?',
    options: [
      {
        id: 'a',
        label: 'HTTPS 443',
      },
      {
        id: 'b',
        label: 'SSH, TCP 830',
      },
      {
        id: 'c',
        label: 'UDP 161',
      },
      {
        id: 'd',
        label: 'Telnet 23',
      },
    ],
    answer: 'b',
    explanation: 'RESTCONF uses HTTPS.',
    tags: ['sdn', 'port'],
    objectives: ['ccna2:5.3'],
    difficulty: 'core',
  },
  {
    id: 'ma-cloud',
    type: 'single',
    prompt: 'What is a typical trade-off of cloud-managed networking?',
    options: [
      {
        id: 'a',
        label: 'No trade-offs',
      },
      {
        id: 'b',
        label: 'Very easy to operate, but less control and dependence on the vendor',
      },
      {
        id: 'c',
        label: 'Needs more engineers',
      },
      {
        id: 'd',
        label: 'No monitoring',
      },
    ],
    answer: 'b',
    explanation: 'Simplicity versus control.',
    tags: ['sdn'],
    objectives: ['ccna2:5.3'],
    difficulty: 'core',
  },
  {
    id: 'ma-iac',
    type: 'single',
    prompt: 'In infrastructure as code, what is the source of truth?',
    options: [
      {
        id: 'a',
        label: 'Each device’s running config',
      },
      {
        id: 'b',
        label: 'The version-controlled repository of templates and variables',
      },
      {
        id: 'c',
        label: 'The vendor',
      },
      {
        id: 'd',
        label: 'The engineer’s memory',
      },
    ],
    answer: 'b',
    explanation: 'Devices are brought to match it; drift is measured against it.',
    tags: ['iac'],
    objectives: ['ccna2:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ma-oob',
    type: 'single',
    prompt:
      'A core switch’s uplinks fail during a change, cutting off SSH. How can engineers still reach its CLI?',
    options: [
      {
        id: 'a',
        label: 'Through the out-of-band management network or console server',
      },
      {
        id: 'b',
        label: 'Through its in-band SVI',
      },
      {
        id: 'c',
        label: 'Over SNMP traps',
      },
      {
        id: 'd',
        label: 'They can’t',
      },
    ],
    answer: 'a',
    explanation: 'Out-of-band management uses a separate path that doesn’t depend on the production network.',
    tags: ['management'],
    objectives: ['np009:3.5'],
    difficulty: 'core',
  },
  {
    id: 'ma-jump',
    type: 'single',
    prompt: 'Why do admins connect to devices through a jump box rather than directly from their laptops?',
    options: [
      {
        id: 'a',
        label:
          'One hardened, logged, MFA-protected host is the only one allowed to reach management interfaces',
      },
      {
        id: 'b',
        label: 'It is faster',
      },
      {
        id: 'c',
        label: 'Devices can’t accept SSH from laptops',
      },
      {
        id: 'd',
        label: 'It removes the need for AAA',
      },
    ],
    answer: 'a',
    explanation: 'It narrows access to the management plane to one controlled, audited path.',
    tags: ['management', 'security'],
    objectives: ['np009:3.5'],
    difficulty: 'core',
  },
];
