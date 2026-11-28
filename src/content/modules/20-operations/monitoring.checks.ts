import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 20-operations/monitoring. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'mo-kinds',
    type: 'single',
    prompt: 'Which data answers “who is talking to whom, and how much”?',
    options: [
      {
        id: 'a',
        label: 'SNMP counters',
      },
      {
        id: 'b',
        label: 'Flow records (NetFlow/IPFIX)',
      },
      {
        id: 'c',
        label: 'Syslog',
      },
      {
        id: 'd',
        label: 'SNMP traps',
      },
    ],
    answer: 'b',
    explanation: 'Metrics, events and flows answer different questions.',
    tags: ['monitoring', 'netflow'],
    objectives: ['np009:3.2'],
    difficulty: 'foundation',
  },
  {
    id: 'mo-poll',
    type: 'single',
    prompt: 'What is a weakness of five-minute SNMP polling?',
    options: [
      {
        id: 'a',
        label: 'It is encrypted',
      },
      {
        id: 'b',
        label: 'It can miss short spikes, and polling thousands of devices is heavy',
      },
      {
        id: 'c',
        label: 'It only works on Cisco',
      },
      {
        id: 'd',
        label: 'It uses TCP',
      },
    ],
    answer: 'b',
    explanation: 'Streaming telemetry addresses both.',
    tags: ['monitoring', 'snmp'],
    objectives: ['ccna2:5.3'],
    difficulty: 'core',
  },
  {
    id: 'mo-telemetry',
    type: 'single',
    prompt: 'How does model-driven streaming telemetry differ from SNMP polling?',
    options: [
      {
        id: 'a',
        label: 'It is slower',
      },
      {
        id: 'b',
        label: 'The device pushes chosen data at short intervals or on change',
      },
      {
        id: 'c',
        label: 'It needs no network',
      },
      {
        id: 'd',
        label: 'It replaces syslog only',
      },
    ],
    answer: 'b',
    explanation: 'Often over gRPC/gNMI, using YANG models.',
    tags: ['monitoring', 'telemetry'],
    objectives: ['ccna2:5.3'],
    difficulty: 'core',
  },
  {
    id: 'mo-event',
    type: 'single',
    prompt: 'Which delivers events the moment they happen?',
    options: [
      {
        id: 'a',
        label: 'SNMP GET polling',
      },
      {
        id: 'b',
        label: 'Syslog and SNMP traps',
      },
      {
        id: 'c',
        label: 'NetFlow',
      },
      {
        id: 'd',
        label: 'IPAM',
      },
    ],
    answer: 'b',
    explanation: 'Push, not poll.',
    tags: ['monitoring'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'mo-threshold',
    type: 'single',
    prompt: 'Why set alert thresholds relative to a baseline?',
    options: [
      {
        id: 'a',
        label: 'It’s required by SNMP',
      },
      {
        id: 'b',
        label: 'To catch real problems without constant false alarms',
      },
      {
        id: 'c',
        label: 'To save storage',
      },
      {
        id: 'd',
        label: 'To speed up polling',
      },
    ],
    answer: 'b',
    explanation: 'Too many alerts and people stop reading them.',
    tags: ['monitoring'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'mo-crc',
    type: 'single',
    prompt: 'Rising CRC errors on an interface usually point to…',
    options: [
      {
        id: 'a',
        label: 'A routing problem',
      },
      {
        id: 'b',
        label: 'A physical-layer problem: cabling, optics or duplex',
      },
      {
        id: 'c',
        label: 'DNS',
      },
      {
        id: 'd',
        label: 'A firewall rule',
      },
    ],
    answer: 'b',
    explanation: 'Module 04.',
    tags: ['monitoring', 'troubleshooting'],
    objectives: ['np009:5.2'],
    difficulty: 'core',
  },
  {
    id: 'mo-ipsla',
    type: 'single',
    prompt: 'What does a synthetic probe such as IP SLA measure?',
    options: [
      {
        id: 'a',
        label: 'CPU',
      },
      {
        id: 'b',
        label: 'Latency, jitter and loss to a target, continuously',
      },
      {
        id: 'c',
        label: 'Configuration drift',
      },
      {
        id: 'd',
        label: 'MAC tables',
      },
    ],
    answer: 'b',
    explanation: 'Catches degradation before users report it.',
    tags: ['monitoring'],
    objectives: ['np009:3.2'],
    difficulty: 'stretch',
  },
  {
    id: 'mo-sec',
    type: 'single',
    prompt: 'Which events matter to both operations and security?',
    options: [
      {
        id: 'a',
        label: 'Interface counters only',
      },
      {
        id: 'b',
        label: 'Configuration changes and logins',
      },
      {
        id: 'c',
        label: 'Temperature',
      },
      {
        id: 'd',
        label: 'Fan speed',
      },
    ],
    answer: 'b',
    explanation: 'Who changed what, and who logged in.',
    tags: ['monitoring', 'security'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
];
