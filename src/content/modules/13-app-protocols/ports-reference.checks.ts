import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 13-app-protocols/ports-reference. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'pr-rdp',
    type: 'input',
    prompt: 'Which TCP port does RDP use?',
    accept: ['3389'],
    format: 'number',
    explanation: 'Never expose it directly to the internet.',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'pr-smb',
    type: 'input',
    prompt: 'Which TCP port does SMB file sharing use?',
    accept: ['445'],
    format: 'number',
    explanation: 'Block it at the perimeter.',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'pr-ldaps',
    type: 'single',
    prompt: 'Which port is LDAP over TLS (LDAPS)?',
    options: [
      {
        id: 'a',
        label: '389',
      },
      {
        id: 'b',
        label: '636',
      },
      {
        id: 'c',
        label: '443',
      },
      {
        id: 'd',
        label: '88',
      },
    ],
    answer: 'b',
    explanation: '389 is plain LDAP; 88 Kerberos.',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'pr-ntp',
    type: 'single',
    prompt: 'NTP, DNS and DHCP: which ports?',
    options: [
      {
        id: 'a',
        label: '123, 53, 67/68',
      },
      {
        id: 'b',
        label: '161, 53, 69',
      },
      {
        id: 'c',
        label: '123, 853, 546',
      },
      {
        id: 'd',
        label: '23, 53, 67',
      },
    ],
    answer: 'a',
    explanation: 'All UDP (DNS also TCP).',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'pr-noport',
    type: 'single',
    prompt: 'Which of these has no port number because it isn’t carried in TCP or UDP?',
    options: [
      {
        id: 'a',
        label: 'DNS',
      },
      {
        id: 'b',
        label: 'OSPF',
      },
      {
        id: 'c',
        label: 'BGP',
      },
      {
        id: 'd',
        label: 'SNMP',
      },
    ],
    answer: 'b',
    explanation: 'OSPF is IP protocol 89; BGP uses TCP 179.',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'pr-secure',
    type: 'single',
    prompt: 'Which pair is a clear-text protocol and its secure replacement?',
    options: [
      {
        id: 'a',
        label: 'Telnet (23) → SSH (22)',
      },
      {
        id: 'b',
        label: 'HTTPS (443) → HTTP (80)',
      },
      {
        id: 'c',
        label: 'SFTP (22) → FTP (21)',
      },
      {
        id: 'd',
        label: 'SNMPv3 → SNMPv1',
      },
    ],
    answer: 'a',
    explanation: 'The other pairs are reversed.',
    tags: ['port', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'foundation',
  },
  {
    id: 'pr-ephemeral',
    type: 'single',
    prompt: 'Which range do client operating systems typically pick source ports from (IANA dynamic range)?',
    options: [
      {
        id: 'a',
        label: '0–1023',
      },
      {
        id: 'b',
        label: '1024–49151',
      },
      {
        id: 'c',
        label: '49152–65535',
      },
      {
        id: 'd',
        label: 'Any',
      },
    ],
    answer: 'c',
    explanation: '0–1023 well-known; 1024–49151 registered.',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'pr-udp',
    type: 'multi',
    prompt: 'Which of these normally use UDP? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'TFTP',
      },
      {
        id: 'b',
        label: 'Syslog',
      },
      {
        id: 'c',
        label: 'SSH',
      },
      {
        id: 'd',
        label: 'SNMP',
      },
    ],
    answer: ['a', 'b', 'd'],
    explanation: 'SSH uses TCP 22.',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
];
