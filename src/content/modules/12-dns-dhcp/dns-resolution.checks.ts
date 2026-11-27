import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 12-dns-dhcp/dns-resolution. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dr-stub',
    type: 'single',
    prompt: 'What does the stub resolver in a PC do?',
    options: [
      {
        id: 'a',
        label: 'Walks the tree from the root',
      },
      {
        id: 'b',
        label: 'Sends a recursive query to its configured DNS server and waits for the final answer',
      },
      {
        id: 'c',
        label: 'Hosts zones',
      },
      {
        id: 'd',
        label: 'Signs records',
      },
    ],
    answer: 'b',
    explanation: 'The stub knows only its DNS server (from DHCP).',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'foundation',
  },
  {
    id: 'dr-iter',
    type: 'single',
    prompt: 'How does a recursive resolver query the root and TLD servers?',
    options: [
      {
        id: 'a',
        label: 'Recursively',
      },
      {
        id: 'b',
        label: 'Iteratively — it follows referrals itself',
      },
      {
        id: 'c',
        label: 'By broadcast',
      },
      {
        id: 'd',
        label: 'Through the stub',
      },
    ],
    answer: 'b',
    explanation: 'Root and TLD servers don’t do recursion for others.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'dr-rd',
    type: 'single',
    prompt: 'Which flag in a query asks the server to do the whole lookup?',
    options: [
      {
        id: 'a',
        label: 'AA',
      },
      {
        id: 'b',
        label: 'RD (recursion desired)',
      },
      {
        id: 'c',
        label: 'TC',
      },
      {
        id: 'd',
        label: 'QR',
      },
    ],
    answer: 'b',
    explanation: 'RA in the reply says recursion is available; AA marks authoritative answers.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'dr-port',
    type: 'single',
    prompt: 'Which transport does a normal DNS query use?',
    options: [
      {
        id: 'a',
        label: 'TCP 53',
      },
      {
        id: 'b',
        label: 'UDP 53',
      },
      {
        id: 'c',
        label: 'UDP 853',
      },
      {
        id: 'd',
        label: 'TCP 443',
      },
    ],
    answer: 'b',
    explanation: 'TCP 53 for large answers and zone transfers.',
    tags: ['dns', 'port'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'dr-aa',
    type: 'single',
    prompt: 'The stub receives an answer from its resolver without the AA flag. Why?',
    options: [
      {
        id: 'a',
        label: 'The answer is wrong',
      },
      {
        id: 'b',
        label: 'The resolver isn’t authoritative for the zone; it’s passing on a (possibly cached) answer',
      },
      {
        id: 'c',
        label: 'DNSSEC failed',
      },
      {
        id: 'd',
        label: 'The query was iterative',
      },
    ],
    answer: 'b',
    explanation: 'Only the zone’s own servers set AA.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'stretch',
  },
  {
    id: 'dr-trace',
    type: 'single',
    prompt: 'Which command shows every referral from the root down?',
    options: [
      {
        id: 'a',
        label: 'nslookup -debug',
      },
      {
        id: 'b',
        label: 'dig +trace',
      },
      {
        id: 'c',
        label: 'ipconfig /displaydns',
      },
      {
        id: 'd',
        label: 'tracert',
      },
    ],
    answer: 'b',
    explanation: 'dig +trace performs the iteration itself.',
    tags: ['dns', 'tools'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'dr-tcp',
    type: 'single',
    prompt: 'When does DNS use TCP?',
    options: [
      {
        id: 'a',
        label: 'Never',
      },
      {
        id: 'b',
        label: 'For answers too big for one UDP datagram and for zone transfers',
      },
      {
        id: 'c',
        label: 'Always',
      },
      {
        id: 'd',
        label: 'Only for PTR queries',
      },
    ],
    answer: 'b',
    explanation: 'Large answers set TC (truncated), and the client retries over TCP.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'dr-first',
    type: 'single',
    prompt: 'With an empty cache, which server does a recursive resolver ask first for www.example.com?',
    options: [
      {
        id: 'a',
        label: 'The example.com server',
      },
      {
        id: 'b',
        label: 'A root server',
      },
      {
        id: 'c',
        label: 'A .com server',
      },
      {
        id: 'd',
        label: 'The client',
      },
    ],
    answer: 'b',
    explanation: 'Root, then TLD, then authoritative.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
];
