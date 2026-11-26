import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 12-dns-dhcp/ntp. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'nt-port',
    type: 'input',
    prompt: 'Which UDP port does NTP use?',
    accept: ['123'],
    format: 'number',
    explanation: 'NTP: UDP 123.',
    tags: ['ntp', 'port'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'nt-why',
    type: 'single',
    prompt: 'Why does accurate time matter on a network?',
    options: [
      {
        id: 'a',
        label: 'It doesn’t',
      },
      {
        id: 'b',
        label: 'Log correlation, Kerberos authentication and certificate validity all depend on it',
      },
      {
        id: 'c',
        label: 'Only for clocks on walls',
      },
      {
        id: 'd',
        label: 'For DHCP leases only',
      },
    ],
    answer: 'b',
    explanation: 'Kerberos allows only 5 minutes of skew by default.',
    tags: ['ntp'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'nt-stratum',
    type: 'single',
    prompt: 'A server synchronised directly to a GPS receiver is stratum…',
    options: [
      {
        id: 'a',
        label: '0',
      },
      {
        id: 'b',
        label: '1',
      },
      {
        id: 'c',
        label: '2',
      },
      {
        id: 'd',
        label: '16',
      },
    ],
    answer: 'b',
    explanation: 'The GPS clock is stratum 0; servers attached to it are stratum 1.',
    tags: ['ntp'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'nt-16',
    type: 'single',
    prompt: 'What does stratum 16 mean?',
    options: [
      {
        id: 'a',
        label: 'The most accurate',
      },
      {
        id: 'b',
        label: 'Unsynchronised',
      },
      {
        id: 'c',
        label: '16 hops from GPS, very accurate',
      },
      {
        id: 'd',
        label: 'Broadcast mode',
      },
    ],
    answer: 'b',
    explanation: '16 marks an unsynchronised clock.',
    tags: ['ntp'],
    objectives: ['np009:3.4'],
    difficulty: 'stretch',
  },
  {
    id: 'nt-cmd',
    type: 'single',
    prompt: 'Which IOS command makes a router synchronise with 10.0.50.123?',
    options: [
      {
        id: 'a',
        label: 'ntp master 10.0.50.123',
      },
      {
        id: 'b',
        label: 'ntp server 10.0.50.123',
      },
      {
        id: 'c',
        label: 'clock set 10.0.50.123',
      },
      {
        id: 'd',
        label: 'ip ntp 10.0.50.123',
      },
    ],
    answer: 'b',
    explanation: 'ntp master makes the router an authoritative source instead.',
    tags: ['ntp', 'config'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'nt-star',
    type: 'single',
    prompt: 'In show ntp associations, what does * before an address mean?',
    options: [
      {
        id: 'a',
        label: 'The server is unreachable',
      },
      {
        id: 'b',
        label: 'The router is synchronised to this server',
      },
      {
        id: 'c',
        label: 'It is a broadcast server',
      },
      {
        id: 'd',
        label: 'It is stratum 1',
      },
    ],
    answer: 'b',
    explanation: 'The system peer.',
    tags: ['ntp'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'nt-amp',
    type: 'single',
    prompt: 'Why were open NTP servers abused for DDoS?',
    options: [
      {
        id: 'a',
        label: 'NTP uses TCP',
      },
      {
        id: 'b',
        label: 'The monlist command returned large replies to small spoofed requests (amplification)',
      },
      {
        id: 'c',
        label: 'They had wrong time',
      },
      {
        id: 'd',
        label: 'They weren’t',
      },
    ],
    answer: 'b',
    explanation: 'Restrict queries; disable monlist; patch.',
    tags: ['ntp', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'nt-utc',
    type: 'single',
    prompt: 'Why log in UTC on every device?',
    options: [
      {
        id: 'a',
        label: 'It’s required by NTP',
      },
      {
        id: 'b',
        label: 'So timelines from devices in different time zones line up during an investigation',
      },
      {
        id: 'c',
        label: 'UTC is more accurate',
      },
      {
        id: 'd',
        label: 'To save space',
      },
    ],
    answer: 'b',
    explanation: 'One time zone everywhere removes conversion errors.',
    tags: ['ntp', 'security'],
    objectives: ['np009:3.1'],
    difficulty: 'stretch',
  },
];
