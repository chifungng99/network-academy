import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 12-dns-dhcp/dns-caching. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dc-ttl',
    type: 'single',
    prompt: 'What does a record’s TTL control?',
    options: [
      {
        id: 'a',
        label: 'How long it may be cached',
      },
      {
        id: 'b',
        label: 'How many hops it may travel',
      },
      {
        id: 'c',
        label: 'How long the query may take',
      },
      {
        id: 'd',
        label: 'The record’s priority',
      },
    ],
    answer: 'a',
    explanation: 'Time to live, in seconds.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'foundation',
  },
  {
    id: 'dc-change',
    type: 'single',
    prompt: 'You changed an A record, but some users still reach the old server for hours. Why?',
    options: [
      {
        id: 'a',
        label: 'The change failed',
      },
      {
        id: 'b',
        label: 'Resolvers and clients cached the old answer until its TTL expires',
      },
      {
        id: 'c',
        label: 'DNSSEC',
      },
      {
        id: 'd',
        label: 'The root servers are slow',
      },
    ],
    answer: 'b',
    explanation: '"Propagation" is cache expiry.',
    tags: ['dns', 'troubleshooting'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'dc-before',
    type: 'single',
    prompt: 'What should you do a day before migrating a service to a new address?',
    options: [
      {
        id: 'a',
        label: 'Raise the TTL',
      },
      {
        id: 'b',
        label: 'Lower the TTL',
      },
      {
        id: 'c',
        label: 'Delete the record',
      },
      {
        id: 'd',
        label: 'Disable DNSSEC',
      },
    ],
    answer: 'b',
    explanation: 'Short TTLs mean the change is seen quickly; raise it again afterwards.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'dc-neg',
    type: 'single',
    prompt: 'Is "this name does not exist" (NXDOMAIN) cached?',
    options: [
      {
        id: 'a',
        label: 'No',
      },
      {
        id: 'b',
        label: 'Yes — negative caching, for a time set by the zone’s SOA',
      },
      {
        id: 'c',
        label: 'Only by browsers',
      },
      {
        id: 'd',
        label: 'Only for IPv6',
      },
    ],
    answer: 'b',
    explanation: 'RFC 2308.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'stretch',
  },
  {
    id: 'dc-flush',
    type: 'single',
    prompt: 'Which Windows command empties the local DNS cache?',
    options: [
      {
        id: 'a',
        label: 'ipconfig /release',
      },
      {
        id: 'b',
        label: 'ipconfig /flushdns',
      },
      {
        id: 'c',
        label: 'netsh dns clear',
      },
      {
        id: 'd',
        label: 'nslookup -flush',
      },
    ],
    answer: 'b',
    explanation: 'ipconfig /displaydns shows it.',
    tags: ['dns', 'tools'],
    objectives: ['np009:5.5'],
    difficulty: 'foundation',
  },
  {
    id: 'dc-resolver',
    type: 'single',
    prompt: 'You flush your PC’s cache but still get the old address. Why?',
    options: [
      {
        id: 'a',
        label: 'Flushing never works',
      },
      {
        id: 'b',
        label: 'Your recursive resolver still has it cached',
      },
      {
        id: 'c',
        label: 'The record is wrong',
      },
      {
        id: 'd',
        label: 'The router caches DNS',
      },
    ],
    answer: 'b',
    explanation: 'Each cache is independent.',
    tags: ['dns', 'troubleshooting'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'dc-where',
    type: 'single',
    prompt: 'Where can a DNS answer be cached? (Pick the best answer.)',
    options: [
      {
        id: 'a',
        label: 'Only at the resolver',
      },
      {
        id: 'b',
        label: 'At the recursive resolver, the operating system and the browser',
      },
      {
        id: 'c',
        label: 'Only in the browser',
      },
      {
        id: 'd',
        label: 'Nowhere',
      },
    ],
    answer: 'b',
    explanation: 'Caches at several layers make DNS fast.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'dc-root',
    type: 'single',
    prompt: 'Why are root servers rarely asked by a busy resolver?',
    options: [
      {
        id: 'a',
        label: 'They are blocked',
      },
      {
        id: 'b',
        label: 'TLD referrals are cached for a long time (often two days)',
      },
      {
        id: 'c',
        label: 'Resolvers skip the root',
      },
      {
        id: 'd',
        label: 'They only answer DNSSEC',
      },
    ],
    answer: 'b',
    explanation: 'Once the TLD’s NS records are cached, the root isn’t needed.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'stretch',
  },
];
