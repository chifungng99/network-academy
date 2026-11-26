import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 06-ipv6/ndp. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'nd-replaces',
    type: 'single',
    prompt: 'Which protocol does IPv6 Neighbor Discovery replace?',
    options: [
      {
        id: 'a',
        label: 'DNS',
      },
      {
        id: 'b',
        label: 'ARP',
      },
      {
        id: 'c',
        label: 'TCP',
      },
      {
        id: 'd',
        label: 'STP',
      },
    ],
    answer: 'b',
    explanation: 'NS/NA do the job ARP does in IPv4.',
    tags: ['ndp'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'nd-carrier',
    type: 'single',
    prompt: 'What carries Neighbor Discovery messages?',
    options: [
      {
        id: 'a',
        label: 'Ethernet directly, like ARP',
      },
      {
        id: 'b',
        label: 'ICMPv6 inside IPv6',
      },
      {
        id: 'c',
        label: 'UDP',
      },
      {
        id: 'd',
        label: 'TCP',
      },
    ],
    answer: 'b',
    explanation: 'NDP messages are ICMPv6 types 133–137.',
    tags: ['ndp'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'nd-ns-dst',
    type: 'single',
    prompt: 'Where is a Neighbor Solicitation for address resolution normally sent?',
    options: [
      {
        id: 'a',
        label: 'To the Ethernet broadcast address',
      },
      {
        id: 'b',
        label: 'To the target’s solicited-node multicast group',
      },
      {
        id: 'c',
        label: 'To ff02::2',
      },
      {
        id: 'd',
        label: 'To the router',
      },
    ],
    answer: 'b',
    explanation: 'The solicited-node group means only the target (normally) processes it.',
    tags: ['ndp'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'nd-types',
    type: 'single',
    prompt: 'Match the message: a host asks “are there any routers?”. Which type is it?',
    options: [
      {
        id: 'a',
        label: 'Router Solicitation (133)',
      },
      {
        id: 'b',
        label: 'Router Advertisement (134)',
      },
      {
        id: 'c',
        label: 'Neighbor Solicitation (135)',
      },
      {
        id: 'd',
        label: 'Redirect (137)',
      },
    ],
    answer: 'a',
    explanation: 'RS is sent to ff02::2 by hosts.',
    tags: ['ndp'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'nd-hoplimit',
    type: 'input',
    prompt: 'What hop limit do Neighbor Discovery messages always use?',
    accept: ['255'],
    format: 'number',
    explanation:
      '255; receivers reject ND messages with any other value, which proves the sender is on the same link.',
    tags: ['ndp'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'nd-mac',
    type: 'single',
    prompt: 'What multicast MAC address carries the solicited-node group ff02::1:ff00:20?',
    options: [
      {
        id: 'a',
        label: '01:00:5e:00:00:20',
      },
      {
        id: 'b',
        label: '33:33:ff:00:00:20',
      },
      {
        id: 'c',
        label: 'ff:ff:ff:ff:ff:ff',
      },
      {
        id: 'd',
        label: '33:33:00:00:00:01',
      },
    ],
    answer: 'b',
    explanation: '33:33 plus the last 32 bits of the group address.',
    tags: ['ndp', 'multicast'],
    objectives: ['ccna2:1.4'],
    difficulty: 'stretch',
  },
  {
    id: 'nd-cache',
    type: 'single',
    prompt: 'Which command shows the IPv6 neighbor cache on a Cisco router?',
    options: [
      {
        id: 'a',
        label: 'show ip arp',
      },
      {
        id: 'b',
        label: 'show ipv6 neighbors',
      },
      {
        id: 'c',
        label: 'show mac address-table',
      },
      {
        id: 'd',
        label: 'show ipv6 route',
      },
    ],
    answer: 'b',
    explanation: 'show ipv6 neighbors is the IPv6 counterpart of show ip arp.',
    tags: ['ndp', 'cisco'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'nd-efficiency',
    type: 'single',
    prompt: 'Why does Neighbor Discovery disturb fewer hosts than ARP?',
    options: [
      {
        id: 'a',
        label: 'It is encrypted',
      },
      {
        id: 'b',
        label: 'It uses solicited-node multicast, so NICs of non-target hosts filter the frames out',
      },
      {
        id: 'c',
        label: 'It only runs on routers',
      },
      {
        id: 'd',
        label: 'It sends fewer bytes',
      },
    ],
    answer: 'b',
    explanation:
      'ARP requests are broadcast to every host; NS go to a multicast group only the target has joined.',
    tags: ['ndp'],
    difficulty: 'core',
  },
];
