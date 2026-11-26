import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 11-transport/ports-sockets. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ps-why',
    type: 'single',
    prompt: 'What do port numbers identify?',
    options: [
      {
        id: 'a',
        label: 'The host',
      },
      {
        id: 'b',
        label: 'The application (process) on a host',
      },
      {
        id: 'c',
        label: 'The network',
      },
      {
        id: 'd',
        label: 'The MAC address',
      },
    ],
    answer: 'b',
    explanation: 'IP finds the host; ports find the application.',
    tags: ['port'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'ps-range',
    type: 'single',
    prompt: 'Which range are ephemeral (dynamic) ports in, per IANA?',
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
        label: 'Any port above 100',
      },
    ],
    answer: 'c',
    explanation: 'Clients pick their side of a connection from the dynamic range.',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ps-ssh',
    type: 'input',
    prompt: 'Which TCP port does SSH use by default?',
    accept: ['22'],
    format: 'number',
    explanation: 'SSH (and SFTP, SCP) use TCP 22.',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'ps-rdp',
    type: 'input',
    prompt: 'Which TCP port does RDP use?',
    accept: ['3389'],
    format: 'number',
    explanation: 'Remote Desktop Protocol: TCP (and UDP) 3389.',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ps-udp',
    type: 'multi',
    prompt: 'Which of these normally use UDP? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'DHCP (67/68)',
      },
      {
        id: 'b',
        label: 'SNMP (161)',
      },
      {
        id: 'c',
        label: 'SSH (22)',
      },
      {
        id: 'd',
        label: 'NTP (123)',
      },
    ],
    answer: ['a', 'b', 'd'],
    explanation: 'SSH runs over TCP.',
    tags: ['port', 'udp'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ps-5tuple',
    type: 'single',
    prompt: 'How does a web server tell apart many clients all connected to its port 443?',
    options: [
      {
        id: 'a',
        label: 'By MAC address',
      },
      {
        id: 'b',
        label: 'By the 5-tuple: protocol, source IP, source port, destination IP, destination port',
      },
      {
        id: 'c',
        label: 'By the order they connected',
      },
      {
        id: 'd',
        label: 'It can’t',
      },
    ],
    answer: 'b',
    explanation: 'Every connection differs in at least one of the five values.',
    tags: ['port', 'tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'ps-listen',
    type: 'single',
    prompt: 'In netstat output, what does LISTENING mean?',
    options: [
      {
        id: 'a',
        label: 'A connection in progress',
      },
      {
        id: 'b',
        label: 'A server socket waiting for incoming connections',
      },
      {
        id: 'c',
        label: 'A closed port',
      },
      {
        id: 'd',
        label: 'A UDP stream',
      },
    ],
    answer: 'b',
    explanation: 'ESTABLISHED is a live connection; LISTENING waits for one.',
    tags: ['tools'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ps-smb',
    type: 'single',
    prompt: 'Which port is SMB file sharing on?',
    options: [
      {
        id: 'a',
        label: '139 UDP',
      },
      {
        id: 'b',
        label: '445 TCP',
      },
      {
        id: 'c',
        label: '21 TCP',
      },
      {
        id: 'd',
        label: '389 TCP',
      },
    ],
    answer: 'b',
    explanation: 'SMB directly over TCP 445 (139 was NetBIOS session service).',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
];
