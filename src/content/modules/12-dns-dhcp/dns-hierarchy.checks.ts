import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 12-dns-dhcp/dns-hierarchy. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dh-order',
    type: 'single',
    prompt: 'Reading www.example.com, which is the top-level domain?',
    options: [
      {
        id: 'a',
        label: 'www',
      },
      {
        id: 'b',
        label: 'example',
      },
      {
        id: 'c',
        label: 'com',
      },
      {
        id: 'd',
        label: 'The root',
      },
    ],
    answer: 'c',
    explanation: 'Names are read right to left: root, TLD, second-level domain, then names inside the zone.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'foundation',
  },
  {
    id: 'dh-roots',
    type: 'input',
    prompt: 'How many named root servers are there (a to m)?',
    accept: ['13'],
    format: 'number',
    explanation: '13 names, each served by many anycast instances worldwide.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'dh-delegation',
    type: 'single',
    prompt: 'What does the .com TLD server return when asked for www.example.com?',
    options: [
      {
        id: 'a',
        label: 'The A record',
      },
      {
        id: 'b',
        label: 'A referral: the NS records of example.com’s authoritative servers',
      },
      {
        id: 'c',
        label: 'NXDOMAIN',
      },
      {
        id: 'd',
        label: 'The root servers',
      },
    ],
    answer: 'b',
    explanation: 'Each level delegates to the next with NS records.',
    tags: ['dns'],
    objectives: ['np009:3.4', 'ccna2:4.4'],
    difficulty: 'core',
  },
  {
    id: 'dh-auth',
    type: 'single',
    prompt: 'What is an authoritative DNS server?',
    options: [
      {
        id: 'a',
        label: 'Any server that has the answer cached',
      },
      {
        id: 'b',
        label: 'A server that holds the actual records for a zone',
      },
      {
        id: 'c',
        label: 'The root server only',
      },
      {
        id: 'd',
        label: 'The client’s resolver',
      },
    ],
    answer: 'b',
    explanation: 'Authoritative answers carry the AA flag; cached copies don’t.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'dh-zone',
    type: 'single',
    prompt: 'What is a DNS zone?',
    options: [
      {
        id: 'a',
        label: 'A geographic region',
      },
      {
        id: 'b',
        label: 'The part of the namespace one set of servers is responsible for',
      },
      {
        id: 'c',
        label: 'A VLAN for DNS',
      },
      {
        id: 'd',
        label: 'A cache',
      },
    ],
    answer: 'b',
    explanation: 'Zones are cut where delegations happen.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'dh-split',
    type: 'single',
    prompt:
      'The same name resolves to a private address inside the company and a public one outside. This is…',
    options: [
      {
        id: 'a',
        label: 'Cache poisoning',
      },
      {
        id: 'b',
        label: 'Split-horizon DNS',
      },
      {
        id: 'c',
        label: 'Round-robin DNS',
      },
      {
        id: 'd',
        label: 'DNSSEC',
      },
    ],
    answer: 'b',
    explanation: 'Different views for internal and external clients.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'dh-glue',
    type: 'single',
    prompt: 'Why do referrals sometimes include A records for the name servers (glue)?',
    options: [
      {
        id: 'a',
        label: 'To save bandwidth',
      },
      {
        id: 'b',
        label: 'Because a name server inside the zone it serves couldn’t otherwise be found',
      },
      {
        id: 'c',
        label: 'For DNSSEC',
      },
      {
        id: 'd',
        label: 'They never do',
      },
    ],
    answer: 'b',
    explanation: 'ns1.example.com can’t be looked up without first reaching example.com’s servers.',
    tags: ['dns'],
    objectives: ['np009:3.4'],
    difficulty: 'stretch',
  },
  {
    id: 'dh-takeover',
    type: 'single',
    prompt: 'A CNAME points at a deleted cloud resource that anyone can recreate. What is the risk?',
    options: [
      {
        id: 'a',
        label: 'None',
      },
      {
        id: 'b',
        label: 'Subdomain takeover',
      },
      {
        id: 'c',
        label: 'DNS amplification',
      },
      {
        id: 'd',
        label: 'Cache flushing',
      },
    ],
    answer: 'b',
    explanation: 'Whoever recreates the resource controls content on the client’s subdomain.',
    tags: ['dns', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'stretch',
  },
];
