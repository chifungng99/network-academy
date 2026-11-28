import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 14-nat/nat-types. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'nt-static',
    type: 'single',
    prompt: 'Which command creates a one-to-one static NAT for a server?',
    options: [
      {
        id: 'a',
        label: 'ip nat inside source static 192.168.10.50 203.0.113.20',
      },
      {
        id: 'b',
        label: 'ip nat pool SRV 203.0.113.20 203.0.113.20',
      },
      {
        id: 'c',
        label: 'ip nat outside static 192.168.10.50',
      },
      {
        id: 'd',
        label: 'access-list 1 permit 192.168.10.50',
      },
    ],
    answer: 'a',
    explanation: 'No access list is needed for a static entry.',
    tags: ['nat', 'config'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'nt-overload',
    type: 'single',
    prompt: 'What does the overload keyword do?',
    options: [
      {
        id: 'a',
        label: 'Allows more than one pool',
      },
      {
        id: 'b',
        label: 'Turns on PAT: many inside hosts share an address, told apart by port',
      },
      {
        id: 'c',
        label: 'Raises the translation timeout',
      },
      {
        id: 'd',
        label: 'Enables static NAT',
      },
    ],
    answer: 'b',
    explanation: 'overload = PAT.',
    tags: ['nat', 'config'],
    objectives: ['ccna2:4.3'],
    difficulty: 'foundation',
  },
  {
    id: 'nt-acl',
    type: 'single',
    prompt: 'What is the access list for in ip nat inside source list 1 interface Gi0/1 overload?',
    options: [
      {
        id: 'a',
        label: 'It filters traffic arriving from the internet',
      },
      {
        id: 'b',
        label: 'It selects which inside source addresses are translated',
      },
      {
        id: 'c',
        label: 'It blocks ports',
      },
      {
        id: 'd',
        label: 'It lists outside servers',
      },
    ],
    answer: 'b',
    explanation: 'It selects traffic for NAT; it doesn’t filter.',
    tags: ['nat', 'config'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'nt-exhaust',
    type: 'single',
    prompt:
      'Dynamic NAT (no overload) has a two-address pool, both in use. A third host sends a packet. What happens?',
    options: [
      {
        id: 'a',
        label: 'It shares an address',
      },
      {
        id: 'b',
        label: 'The packet is dropped, with no error to the host',
      },
      {
        id: 'c',
        label: 'The oldest entry is replaced',
      },
      {
        id: 'd',
        label: 'The router uses its interface address',
      },
    ],
    answer: 'b',
    explanation: 'The host’s connection just times out.',
    tags: ['nat', 'troubleshooting'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'nt-order',
    type: 'order',
    prompt: 'Put the steps for configuring PAT on the outside interface in a sensible order.',
    items: [
      {
        id: 'a',
        label: 'Mark the inside and outside interfaces (ip nat inside / outside)',
      },
      {
        id: 'b',
        label: 'Create an access list matching the inside addresses',
      },
      {
        id: 'c',
        label: 'ip nat inside source list … interface … overload',
      },
      {
        id: 'd',
        label: 'Verify with show ip nat translations',
      },
    ],
    answer: ['a', 'b', 'c', 'd'],
    explanation: 'Interfaces and ACL can come in either order; verification last.',
    tags: ['nat', 'config'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'nt-int',
    type: 'single',
    prompt: 'Which interface command marks the LAN-facing interface for NAT?',
    options: [
      {
        id: 'a',
        label: 'ip nat outside',
      },
      {
        id: 'b',
        label: 'ip nat inside',
      },
      {
        id: 'c',
        label: 'ip nat enable',
      },
      {
        id: 'd',
        label: 'nat inside source',
      },
    ],
    answer: 'b',
    explanation: 'The ISP-facing interface gets ip nat outside.',
    tags: ['nat', 'config'],
    objectives: ['ccna2:4.3'],
    difficulty: 'foundation',
  },
  {
    id: 'nt-clear',
    type: 'single',
    prompt: 'Which command empties dynamic translations?',
    options: [
      {
        id: 'a',
        label: 'clear ip nat translation *',
      },
      {
        id: 'b',
        label: 'no ip nat',
      },
      {
        id: 'c',
        label: 'reload',
      },
      {
        id: 'd',
        label: 'clear ip route *',
      },
    ],
    answer: 'a',
    explanation: 'Static entries remain.',
    tags: ['nat', 'config'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'nt-stats',
    type: 'single',
    prompt:
      'Some users can browse and others can’t. Which command best shows whether a NAT pool is exhausted?',
    options: [
      {
        id: 'a',
        label: 'show ip route',
      },
      {
        id: 'b',
        label: 'show ip nat statistics',
      },
      {
        id: 'c',
        label: 'show interfaces',
      },
      {
        id: 'd',
        label: 'show arp',
      },
    ],
    answer: 'b',
    explanation: 'It shows pool usage, hits and misses.',
    tags: ['nat', 'troubleshooting'],
    objectives: ['ccna2:4.3'],
    difficulty: 'stretch',
  },
];
