import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 12-dns-dhcp/dhcp-relay. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'rl-why',
    type: 'single',
    prompt: 'Why does a DHCP server on another subnet need a relay?',
    options: [
      {
        id: 'a',
        label: 'DHCP uses TCP',
      },
      {
        id: 'b',
        label: 'Clients broadcast, and routers don’t forward broadcasts',
      },
      {
        id: 'c',
        label: 'The server has no route',
      },
      {
        id: 'd',
        label: 'It doesn’t',
      },
    ],
    answer: 'b',
    explanation: 'The relay converts the broadcast into a unicast to the server.',
    tags: ['dhcp'],
    objectives: ['ccna2:1.7'],
    difficulty: 'foundation',
  },
  {
    id: 'rl-cmd',
    type: 'single',
    prompt: 'Which interface command makes a Cisco router relay DHCP?',
    options: [
      {
        id: 'a',
        label: 'ip dhcp relay',
      },
      {
        id: 'b',
        label: 'ip helper-address <server>',
      },
      {
        id: 'c',
        label: 'ip forward-protocol dhcp',
      },
      {
        id: 'd',
        label: 'dhcp server <address>',
      },
    ],
    answer: 'b',
    explanation: 'On the interface facing the clients (or the SVI).',
    tags: ['dhcp', 'config'],
    objectives: ['ccna2:1.7'],
    difficulty: 'core',
  },
  {
    id: 'rl-giaddr',
    type: 'single',
    prompt: 'What does the relay write into the giaddr field?',
    options: [
      {
        id: 'a',
        label: 'The client’s MAC',
      },
      {
        id: 'b',
        label: 'The address of its interface on the client’s segment',
      },
      {
        id: 'c',
        label: 'The server’s address',
      },
      {
        id: 'd',
        label: '0.0.0.0',
      },
    ],
    answer: 'b',
    explanation: 'The server picks the scope containing giaddr and replies to it.',
    tags: ['dhcp'],
    objectives: ['ccna2:1.7'],
    difficulty: 'core',
  },
  {
    id: 'rl-where',
    type: 'single',
    prompt: 'On which interface do you configure ip helper-address?',
    options: [
      {
        id: 'a',
        label: 'The interface facing the DHCP server',
      },
      {
        id: 'b',
        label: 'The interface (or SVI) on the clients’ subnet',
      },
      {
        id: 'c',
        label: 'Every interface',
      },
      {
        id: 'd',
        label: 'The loopback',
      },
    ],
    answer: 'b',
    explanation: 'It must receive the clients’ broadcasts.',
    tags: ['dhcp', 'config'],
    objectives: ['ccna2:1.7'],
    difficulty: 'core',
  },
  {
    id: 'rl-rogue',
    type: 'single',
    prompt: 'Why does a rogue DHCP server on the same LAN usually win?',
    options: [
      {
        id: 'a',
        label: 'Clients prefer rogue servers',
      },
      {
        id: 'b',
        label: 'Clients take the first offer, and a local server answers faster than a relayed one',
      },
      {
        id: 'c',
        label: 'It has a higher priority',
      },
      {
        id: 'd',
        label: 'It doesn’t',
      },
    ],
    answer: 'b',
    explanation: 'The client can’t tell legitimate from rogue.',
    tags: ['dhcp', 'security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'rl-snoop',
    type: 'single',
    prompt: 'With DHCP snooping enabled, which port should be trusted?',
    options: [
      {
        id: 'a',
        label: 'Every access port',
      },
      {
        id: 'b',
        label: 'The uplink towards the legitimate DHCP server (or relay)',
      },
      {
        id: 'c',
        label: 'The port of the most important PC',
      },
      {
        id: 'd',
        label: 'None',
      },
    ],
    answer: 'b',
    explanation: 'Server messages are only accepted on trusted ports.',
    tags: ['dhcp-snooping'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'rl-binding',
    type: 'single',
    prompt: 'What does DHCP snooping’s binding table enable?',
    options: [
      {
        id: 'a',
        label: 'Faster DHCP',
      },
      {
        id: 'b',
        label: 'Dynamic ARP Inspection and IP Source Guard',
      },
      {
        id: 'c',
        label: 'VLAN trunking',
      },
      {
        id: 'd',
        label: 'NAT',
      },
    ],
    answer: 'b',
    explanation: 'They check ARP and IP traffic against known MAC–IP–port bindings.',
    tags: ['dhcp-snooping'],
    objectives: ['ccna2:4.7'],
    difficulty: 'stretch',
  },
  {
    id: 'rl-opt82',
    type: 'single',
    prompt:
      'After enabling snooping, clients behind an IOS DHCP server stop getting addresses. A likely cause?',
    options: [
      {
        id: 'a',
        label: 'STP',
      },
      {
        id: 'b',
        label: 'Snooping inserts option 82, which the server rejects without configuration',
      },
      {
        id: 'c',
        label: 'The pool is full',
      },
      {
        id: 'd',
        label: 'NTP',
      },
    ],
    answer: 'b',
    explanation: 'Disable option 82 insertion or configure the server to trust it.',
    tags: ['dhcp-snooping', 'troubleshooting'],
    objectives: ['ccna2:1.7'],
    difficulty: 'stretch',
  },
];
