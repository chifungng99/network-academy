import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 13-app-protocols/email. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'em-25',
    type: 'single',
    prompt: 'Which port do mail servers use to deliver to each other?',
    options: [
      {
        id: 'a',
        label: 'TCP 25',
      },
      {
        id: 'b',
        label: 'TCP 587',
      },
      {
        id: 'c',
        label: 'TCP 993',
      },
      {
        id: 'd',
        label: 'TCP 110',
      },
    ],
    answer: 'a',
    explanation: '587/465 are for client submission.',
    tags: ['email', 'port'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'em-imap',
    type: 'single',
    prompt: 'Which protocol keeps mail on the server and syncs folders across devices?',
    options: [
      {
        id: 'a',
        label: 'POP3',
      },
      {
        id: 'b',
        label: 'IMAP',
      },
      {
        id: 'c',
        label: 'SMTP',
      },
      {
        id: 'd',
        label: 'SNMP',
      },
    ],
    answer: 'b',
    explanation: 'POP3 downloads mail.',
    tags: ['email'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'em-993',
    type: 'single',
    prompt: 'Which port is IMAP over TLS?',
    options: [
      {
        id: 'a',
        label: '143',
      },
      {
        id: 'b',
        label: '993',
      },
      {
        id: 'c',
        label: '995',
      },
      {
        id: 'd',
        label: '465',
      },
    ],
    answer: 'b',
    explanation: '995 is POP3S.',
    tags: ['email', 'port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'em-submit',
    type: 'single',
    prompt: 'A mail client sends with authentication and STARTTLS. Which port is it most likely using?',
    options: [
      {
        id: 'a',
        label: '25',
      },
      {
        id: 'b',
        label: '587',
      },
      {
        id: 'c',
        label: '110',
      },
      {
        id: 'd',
        label: '143',
      },
    ],
    answer: 'b',
    explanation: 'Submission (RFC 6409); 465 is implicit TLS.',
    tags: ['email', 'port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'em-mx',
    type: 'single',
    prompt: 'How does a sending server find where to deliver mail for example.net?',
    options: [
      {
        id: 'a',
        label: 'It asks the recipient',
      },
      {
        id: 'b',
        label: 'It looks up example.net’s MX records in DNS',
      },
      {
        id: 'c',
        label: 'It broadcasts',
      },
      {
        id: 'd',
        label: 'It uses the A record of example.net only',
      },
    ],
    answer: 'b',
    explanation: 'MX records, lowest preference first.',
    tags: ['email', 'dns'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'em-dkim',
    type: 'single',
    prompt: 'What does DKIM do?',
    options: [
      {
        id: 'a',
        label: 'Encrypts mail',
      },
      {
        id: 'b',
        label: 'Adds a signature receivers verify with a public key in DNS',
      },
      {
        id: 'c',
        label: 'Lists allowed sending servers',
      },
      {
        id: 'd',
        label: 'Stores mail',
      },
    ],
    answer: 'b',
    explanation: 'SPF lists servers; DMARC ties both to the From domain.',
    tags: ['email', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'em-pnone',
    type: 'single',
    prompt: 'A domain publishes DMARC with p=none. What happens to spoofed mail?',
    options: [
      {
        id: 'a',
        label: 'It is rejected',
      },
      {
        id: 'b',
        label: 'It is still delivered; the owner only gets reports',
      },
      {
        id: 'c',
        label: 'It is quarantined',
      },
      {
        id: 'd',
        label: 'It bounces',
      },
    ],
    answer: 'b',
    explanation: 'p=none is monitoring mode.',
    tags: ['email', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'stretch',
  },
  {
    id: 'em-relay',
    type: 'single',
    prompt: 'What is an open relay?',
    options: [
      {
        id: 'a',
        label: 'A webmail server',
      },
      {
        id: 'b',
        label: 'A mail server that forwards mail for anyone, which spammers abuse',
      },
      {
        id: 'c',
        label: 'An IMAP proxy',
      },
      {
        id: 'd',
        label: 'A DNS server',
      },
    ],
    answer: 'b',
    explanation: 'Relays should accept only their own users or domains.',
    tags: ['email', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
];
