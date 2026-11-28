import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 13-app-protocols/snmp-syslog. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sl-order',
    type: 'order',
    prompt: 'Order these syslog severities from most to least severe.',
    items: [
      {
        id: 'a',
        label: 'Errors',
      },
      {
        id: 'b',
        label: 'Emergencies',
      },
      {
        id: 'c',
        label: 'Notifications',
      },
      {
        id: 'd',
        label: 'Debugging',
      },
    ],
    answer: ['b', 'a', 'c', 'd'],
    explanation: '0 emergencies … 3 errors … 5 notifications … 7 debugging.',
    tags: ['syslog'],
    objectives: ['ccna2:5.6'],
    difficulty: 'foundation',
  },
  {
    id: 'sl-num',
    type: 'input',
    prompt: 'What severity number is “warnings”?',
    accept: ['4'],
    format: 'number',
    explanation: '0 emergencies, 1 alerts, 2 critical, 3 errors, 4 warnings.',
    tags: ['syslog'],
    objectives: ['ccna2:5.6'],
    difficulty: 'foundation',
  },
  {
    id: 'sl-read',
    type: 'single',
    prompt: 'In %OSPF-5-ADJCHG, what are OSPF and 5?',
    options: [
      {
        id: 'a',
        label: 'Process and area',
      },
      {
        id: 'b',
        label: 'The facility (the IOS subsystem) and the severity',
      },
      {
        id: 'c',
        label: 'Protocol and priority',
      },
      {
        id: 'd',
        label: 'Mnemonic and sequence',
      },
    ],
    answer: 'b',
    explanation: 'ADJCHG is the mnemonic.',
    tags: ['syslog'],
    objectives: ['ccna2:5.6'],
    difficulty: 'core',
  },
  {
    id: 'sl-trap',
    type: 'single',
    prompt: 'With logging trap warnings, which messages go to the syslog server?',
    options: [
      {
        id: 'a',
        label: 'Only severity 4',
      },
      {
        id: 'b',
        label: 'Severities 0 to 4',
      },
      {
        id: 'c',
        label: 'Severities 4 to 7',
      },
      {
        id: 'd',
        label: 'All of them',
      },
    ],
    answer: 'b',
    explanation: 'A level includes everything more severe.',
    tags: ['syslog'],
    objectives: ['ccna2:5.6'],
    difficulty: 'core',
  },
  {
    id: 'sl-port',
    type: 'single',
    prompt: 'Which ports do SNMP polling and SNMP traps use?',
    options: [
      {
        id: 'a',
        label: 'UDP 161 to the agent; UDP 162 to the manager',
      },
      {
        id: 'b',
        label: 'TCP 161 both',
      },
      {
        id: 'c',
        label: 'UDP 514 and 162',
      },
      {
        id: 'd',
        label: 'UDP 162 to the agent; 161 to the manager',
      },
    ],
    answer: 'a',
    explanation: 'Syslog is UDP 514.',
    tags: ['snmp', 'port'],
    objectives: ['ccna2:5.4'],
    difficulty: 'core',
  },
  {
    id: 'sl-v3',
    type: 'single',
    prompt: 'What does SNMPv3 add over v2c?',
    options: [
      {
        id: 'a',
        label: 'Traps',
      },
      {
        id: 'b',
        label: 'User-based authentication and encryption',
      },
      {
        id: 'c',
        label: 'GetBulk',
      },
      {
        id: 'd',
        label: 'TCP transport',
      },
    ],
    answer: 'b',
    explanation: 'v1/v2c rely on a clear-text community string.',
    tags: ['snmp', 'security'],
    objectives: ['ccna2:5.4'],
    difficulty: 'core',
  },
  {
    id: 'sl-inform',
    type: 'single',
    prompt: 'What is the difference between a trap and an inform?',
    options: [
      {
        id: 'a',
        label: 'None',
      },
      {
        id: 'b',
        label: 'An inform is acknowledged by the manager; a trap is not',
      },
      {
        id: 'c',
        label: 'Traps are encrypted',
      },
      {
        id: 'd',
        label: 'Informs go to UDP 161',
      },
    ],
    answer: 'b',
    explanation: 'Informs are retransmitted until acknowledged.',
    tags: ['snmp'],
    objectives: ['ccna2:5.4'],
    difficulty: 'stretch',
  },
  {
    id: 'sl-cutoff',
    type: 'single',
    prompt:
      'A router’s only path to the syslog server fails. What happens to the router’s log messages about it?',
    options: [
      {
        id: 'a',
        label: 'They are queued and sent later',
      },
      {
        id: 'b',
        label: 'They stay in its local buffer; the server never receives them',
      },
      {
        id: 'c',
        label: 'SNMP delivers them instead',
      },
      {
        id: 'd',
        label: 'The router reboots',
      },
    ],
    answer: 'b',
    explanation: 'UDP syslog isn’t retransmitted; polling or out-of-band management notices the outage.',
    tags: ['syslog'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
];
