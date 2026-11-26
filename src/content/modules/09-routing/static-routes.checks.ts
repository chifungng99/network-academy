import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 09-routing/static-routes. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sr-syntax',
    type: 'single',
    prompt: 'Which command creates a default route via 203.0.113.1?',
    options: [
      {
        id: 'a',
        label: 'ip route 0.0.0.0 0.0.0.0 203.0.113.1',
      },
      {
        id: 'b',
        label: 'ip default-route 203.0.113.1',
      },
      {
        id: 'c',
        label: 'ip route default 203.0.113.1',
      },
      {
        id: 'd',
        label: 'route add 0.0.0.0 203.0.113.1',
      },
    ],
    answer: 'a',
    explanation: 'A default route is the 0.0.0.0/0 prefix.',
    tags: ['default-route', 'config'],
    objectives: ['ccna2:3.2'],
    difficulty: 'foundation',
  },
  {
    id: 'sr-floating',
    type: 'single',
    prompt: 'What makes a static route "floating"?',
    options: [
      {
        id: 'a',
        label: 'No next hop',
      },
      {
        id: 'b',
        label: 'A higher AD than the primary route to the same prefix',
      },
      {
        id: 'c',
        label: 'A /32 mask',
      },
      {
        id: 'd',
        label: 'It is learned from OSPF',
      },
    ],
    answer: 'b',
    explanation: 'It stays out of the table until the primary disappears.',
    tags: ['floating-static-route'],
    objectives: ['ccna2:3.2'],
    difficulty: 'core',
  },
  {
    id: 'sr-float-ad',
    type: 'single',
    prompt: 'OSPF provides the primary route. What AD would make a static route a backup for it?',
    options: [
      {
        id: 'a',
        label: '1',
      },
      {
        id: 'b',
        label: '90',
      },
      {
        id: 'c',
        label: '130',
      },
      {
        id: 'd',
        label: '0',
      },
    ],
    answer: 'c',
    explanation: 'It must be higher than OSPF’s 110.',
    tags: ['floating-static-route'],
    objectives: ['ccna2:3.2'],
    difficulty: 'core',
  },
  {
    id: 'sr-exit',
    type: 'single',
    prompt: 'On Ethernet, why is an exit-interface-only static route risky?',
    options: [
      {
        id: 'a',
        label: 'It is slower',
      },
      {
        id: 'b',
        label: 'The router ARPs for every destination and depends on proxy ARP',
      },
      {
        id: 'c',
        label: 'It cannot be a default route',
      },
      {
        id: 'd',
        label: 'It disables CEF',
      },
    ],
    answer: 'b',
    explanation: 'Every destination is treated as on-link.',
    tags: ['static-route'],
    objectives: ['ccna2:3.2'],
    difficulty: 'core',
  },
  {
    id: 'sr-ll',
    type: 'single',
    prompt: 'In "ipv6 route ::/0 GigabitEthernet0/1 FE80::2", why is the interface required?',
    options: [
      {
        id: 'a',
        label: 'IPv6 static routes always need one',
      },
      {
        id: 'b',
        label: 'A link-local next hop is only meaningful on a specific link',
      },
      {
        id: 'c',
        label: 'To set the AD',
      },
      {
        id: 'd',
        label: 'It isn’t',
      },
    ],
    answer: 'b',
    explanation: 'fe80:: exists on every link; the router must know which.',
    tags: ['static-route', 'ipv6'],
    objectives: ['ccna2:3.2', 'ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'sr-v6routing',
    type: 'single',
    prompt:
      'A router has IPv6 addresses and static routes but forwards no IPv6 traffic. What is likely missing?',
    options: [
      {
        id: 'a',
        label: 'ipv6 enable on each interface',
      },
      {
        id: 'b',
        label: 'ipv6 unicast-routing',
      },
      {
        id: 'c',
        label: 'ip routing',
      },
      {
        id: 'd',
        label: 'A default route',
      },
    ],
    answer: 'b',
    explanation: 'Without it the router behaves as an IPv6 host.',
    tags: ['ipv6', 'config'],
    objectives: ['ccna2:3.2'],
    difficulty: 'core',
  },
  {
    id: 'sr-notinstalled',
    type: 'single',
    prompt: 'A static route doesn’t appear in show ip route. What is a likely reason?',
    options: [
      {
        id: 'a',
        label: 'Static routes are hidden',
      },
      {
        id: 'b',
        label: 'Its next hop is unreachable or its exit interface is down',
      },
      {
        id: 'c',
        label: 'It has AD 1',
      },
      {
        id: 'd',
        label: 'The router needs a reload',
      },
    ],
    answer: 'b',
    explanation: 'IOS installs a static route only if it is usable.',
    tags: ['static-route', 'troubleshooting'],
    objectives: ['ccna2:3.2'],
    difficulty: 'core',
  },
  {
    id: 'sr-return',
    type: 'single',
    prompt:
      'A ping across three routers times out, but the request reaches the server. What should you check?',
    options: [
      {
        id: 'a',
        label: 'The server’s MAC address',
      },
      {
        id: 'b',
        label: 'Routes back to the source on each router',
      },
      {
        id: 'c',
        label: 'The switch MAC tables',
      },
      {
        id: 'd',
        label: 'DNS',
      },
    ],
    answer: 'b',
    explanation: 'Routing is two-way; a missing return route drops the reply.',
    tags: ['troubleshooting'],
    objectives: ['ccna2:3.2', 'ccna2:2.4'],
    difficulty: 'core',
  },
];
