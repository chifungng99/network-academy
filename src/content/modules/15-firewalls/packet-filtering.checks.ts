import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 15-firewalls/packet-filtering. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'pf-std',
    type: 'single',
    prompt: 'What can a standard IPv4 ACL match?',
    options: [
      {
        id: 'a',
        label: 'Source and destination addresses',
      },
      {
        id: 'b',
        label: 'The source address only',
      },
      {
        id: 'c',
        label: 'Ports and protocols',
      },
      {
        id: 'd',
        label: 'MAC addresses',
      },
    ],
    answer: 'b',
    explanation: 'Extended ACLs add protocol, destination, ports and more.',
    tags: ['acl'],
    objectives: ['ccna2:4.6'],
    difficulty: 'foundation',
  },
  {
    id: 'pf-num',
    type: 'single',
    prompt: 'Which numbered ACL is extended?',
    options: [
      {
        id: 'a',
        label: 'access-list 10',
      },
      {
        id: 'b',
        label: 'access-list 99',
      },
      {
        id: 'c',
        label: 'access-list 110',
      },
      {
        id: 'd',
        label: 'access-list 1350',
      },
    ],
    answer: 'c',
    explanation: 'Standard: 1–99 and 1300–1999. Extended: 100–199 and 2000–2699.',
    tags: ['acl'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'pf-wild',
    type: 'input',
    prompt: 'What wildcard mask matches all of 10.20.0.0/16?',
    accept: ['0.0.255.255'],
    format: 'text',
    explanation: '255.255.255.255 − 255.255.0.0 = 0.0.255.255.',
    tags: ['acl', 'wildcard'],
    placeholder: '0.0.0.0',
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'pf-wild20',
    type: 'input',
    prompt: 'What wildcard mask matches 172.16.32.0/20?',
    accept: ['0.0.15.255'],
    format: 'text',
    explanation: '/20 = 255.255.240.0, so the wildcard is 0.0.15.255.',
    tags: ['acl', 'wildcard'],
    placeholder: '0.0.0.0',
    objectives: ['ccna2:4.6'],
    difficulty: 'stretch',
  },
  {
    id: 'pf-host',
    type: 'single',
    prompt: 'Which entry matches only the address 192.168.30.10?',
    options: [
      {
        id: 'a',
        label: '192.168.30.10 255.255.255.255',
      },
      {
        id: 'b',
        label: 'host 192.168.30.10',
      },
      {
        id: 'c',
        label: '192.168.30.0 0.0.0.255',
      },
      {
        id: 'd',
        label: 'any 192.168.30.10',
      },
    ],
    answer: 'b',
    explanation: 'host x is shorthand for x 0.0.0.0.',
    tags: ['acl', 'wildcard'],
    objectives: ['ccna2:4.6'],
    difficulty: 'foundation',
  },
  {
    id: 'pf-first',
    type: 'single',
    prompt: 'A packet matches lines 20 and 40 of an ACL. Which decides?',
    options: [
      {
        id: 'a',
        label: 'Line 40, the last match',
      },
      {
        id: 'b',
        label: 'Line 20, the first match',
      },
      {
        id: 'c',
        label: 'Whichever is a deny',
      },
      {
        id: 'd',
        label: 'Both, so it is permitted',
      },
    ],
    answer: 'b',
    explanation: 'The first match wins; nothing after it is checked.',
    tags: ['acl'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'pf-nomatch',
    type: 'single',
    prompt: 'A packet matches no line of an applied ACL. What happens?',
    options: [
      {
        id: 'a',
        label: 'It is permitted',
      },
      {
        id: 'b',
        label: 'It is dropped by the implicit deny',
      },
      {
        id: 'c',
        label: 'It is logged and permitted',
      },
      {
        id: 'd',
        label: 'The router asks the next ACL',
      },
    ],
    answer: 'b',
    explanation: 'Every ACL ends with an invisible deny any.',
    tags: ['acl'],
    objectives: ['ccna2:4.6'],
    difficulty: 'foundation',
  },
  {
    id: 'pf-stateless',
    type: 'single',
    prompt: 'Why is an ACL called stateless?',
    options: [
      {
        id: 'a',
        label: 'It runs without a CPU',
      },
      {
        id: 'b',
        label: 'It judges each packet alone, with no memory of earlier packets or connections',
      },
      {
        id: 'c',
        label: 'It can’t be saved',
      },
      {
        id: 'd',
        label: 'It ignores IP addresses',
      },
    ],
    answer: 'b',
    explanation: 'Replies must be permitted explicitly; stateful firewalls track connections.',
    tags: ['acl', 'firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
