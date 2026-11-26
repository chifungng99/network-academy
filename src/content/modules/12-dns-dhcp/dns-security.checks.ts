import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 12-dns-dhcp/dns-security. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ds-dot',
    type: 'single',
    prompt: 'Which port does DNS over TLS (DoT) use?',
    options: [
      {
        id: 'a',
        label: '53',
      },
      {
        id: 'b',
        label: '853',
      },
      {
        id: 'c',
        label: '443',
      },
      {
        id: 'd',
        label: '8053',
      },
    ],
    answer: 'b',
    explanation: 'DoT: TCP 853. DoH uses 443.',
    tags: ['dns', 'port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ds-doh',
    type: 'single',
    prompt: 'Why is DoH harder for a network to monitor than classic DNS?',
    options: [
      {
        id: 'a',
        label: 'It uses UDP',
      },
      {
        id: 'b',
        label: 'It travels inside HTTPS on port 443, looking like web traffic',
      },
      {
        id: 'c',
        label: 'It is unencrypted',
      },
      {
        id: 'd',
        label: 'It uses IPv6 only',
      },
    ],
    answer: 'b',
    explanation: 'Enterprises often control which DoH resolvers are allowed.',
    tags: ['dns', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'ds-dnssec',
    type: 'single',
    prompt: 'What does DNSSEC provide?',
    options: [
      {
        id: 'a',
        label: 'Encryption of queries',
      },
      {
        id: 'b',
        label: 'Authenticity: signatures proving records came from the zone owner, unmodified',
      },
      {
        id: 'c',
        label: 'Faster lookups',
      },
      {
        id: 'd',
        label: 'Load balancing',
      },
    ],
    answer: 'b',
    explanation: 'It does not encrypt anything.',
    tags: ['dns', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'ds-poison',
    type: 'single',
    prompt: 'What is DNS cache poisoning?',
    options: [
      {
        id: 'a',
        label: 'Deleting a cache',
      },
      {
        id: 'b',
        label: 'Getting a resolver to cache a forged record, misleading all its clients',
      },
      {
        id: 'c',
        label: 'A slow resolver',
      },
      {
        id: 'd',
        label: 'Too many records',
      },
    ],
    answer: 'b',
    explanation: 'Random ports/IDs and DNSSEC validation defend against it.',
    tags: ['dns', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'ds-tunnel',
    type: 'single',
    prompt: 'How can DNS be used to exfiltrate data?',
    options: [
      {
        id: 'a',
        label: 'It can’t',
      },
      {
        id: 'b',
        label: 'By encoding data in query names sent to an attacker’s domain',
      },
      {
        id: 'c',
        label: 'By changing TTLs',
      },
      {
        id: 'd',
        label: 'Through MX records only',
      },
    ],
    answer: 'b',
    explanation: 'DNS is allowed out almost everywhere; query logs and anomaly detection help.',
    tags: ['dns', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'ds-pdns',
    type: 'single',
    prompt: 'What is protective DNS?',
    options: [
      {
        id: 'a',
        label: 'DNSSEC',
      },
      {
        id: 'b',
        label: 'Resolvers that block known-malicious domains and log queries',
      },
      {
        id: 'c',
        label: 'A backup DNS server',
      },
      {
        id: 'd',
        label: 'DNS over TLS',
      },
    ],
    answer: 'b',
    explanation: 'A strong, cheap control — if clients can’t bypass it.',
    tags: ['dns', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ds-diff',
    type: 'single',
    prompt: 'Encrypted DNS vs DNSSEC: which statement is true?',
    options: [
      {
        id: 'a',
        label: 'They do the same thing',
      },
      {
        id: 'b',
        label: 'Encrypted DNS hides queries on the path; DNSSEC proves answers are authentic',
      },
      {
        id: 'c',
        label: 'DNSSEC encrypts; DoH signs',
      },
      {
        id: 'd',
        label: 'Neither affects security',
      },
    ],
    answer: 'b',
    explanation: 'Different problems, complementary solutions.',
    tags: ['dns', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'stretch',
  },
  {
    id: 'ds-bypass',
    type: 'single',
    prompt: 'A workstation can send DNS queries directly to any internet resolver. Why is that a finding?',
    options: [
      {
        id: 'a',
        label: 'It’s slower',
      },
      {
        id: 'b',
        label: 'It bypasses internal filtering and logging, enabling DNS tunnelling and C2 to go unseen',
      },
      {
        id: 'c',
        label: 'It breaks DHCP',
      },
      {
        id: 'd',
        label: 'It isn’t',
      },
    ],
    answer: 'b',
    explanation: 'Force DNS through the organisation’s resolvers.',
    tags: ['dns', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
