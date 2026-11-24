import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 01-fundamentals/network-types. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'nt-lan',
    type: 'single',
    prompt: 'An office’s network covering three floors of one building is best described as a…',
    options: [
      {
        id: 'a',
        label: 'PAN',
      },
      {
        id: 'b',
        label: 'LAN',
      },
      {
        id: 'c',
        label: 'MAN',
      },
      {
        id: 'd',
        label: 'WAN',
      },
    ],
    answer: 'b',
    explanation: 'A building or campus network run by the organisation itself is a LAN.',
    tags: ['types'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'nt-wan',
    type: 'single',
    prompt:
      'A company connects its head office in Manchester to branches in Leeds and Glasgow using links leased from a provider. What is that?',
    options: [
      {
        id: 'a',
        label: 'A LAN',
      },
      {
        id: 'b',
        label: 'A PAN',
      },
      {
        id: 'c',
        label: 'A WAN',
      },
      {
        id: 'd',
        label: 'A WLAN',
      },
    ],
    answer: 'c',
    explanation: 'Links between distant sites, usually leased from carriers, form a WAN.',
    tags: ['types'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'nt-pan',
    type: 'single',
    prompt: 'Wireless earbuds connected to a phone over Bluetooth form a…',
    options: [
      {
        id: 'a',
        label: 'PAN',
      },
      {
        id: 'b',
        label: 'LAN',
      },
      {
        id: 'c',
        label: 'MAN',
      },
      {
        id: 'd',
        label: 'SAN',
      },
    ],
    answer: 'a',
    explanation: 'A personal area network covers a few metres around one person.',
    tags: ['types'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'nt-san',
    type: 'single',
    prompt: 'What is a SAN?',
    options: [
      {
        id: 'a',
        label: 'A small office LAN',
      },
      {
        id: 'b',
        label: 'A dedicated network for storage traffic, such as Fibre Channel or iSCSI',
      },
      {
        id: 'c',
        label: 'A secure Wi-Fi network',
      },
      {
        id: 'd',
        label: 'A satellite WAN',
      },
    ],
    answer: 'b',
    explanation: 'Storage area networks connect servers to shared storage, usually in data centres.',
    tags: ['types'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'nt-wlan',
    type: 'single',
    prompt: 'What connects a WLAN’s wireless clients to the wired network?',
    options: [
      {
        id: 'a',
        label: 'A router',
      },
      {
        id: 'b',
        label: 'An access point',
      },
      {
        id: 'c',
        label: 'A modem',
      },
      {
        id: 'd',
        label: 'A hub',
      },
    ],
    answer: 'b',
    explanation: 'Access points bridge 802.11 wireless frames onto the wired Ethernet LAN.',
    tags: ['types', 'wireless'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'nt-wan-cost',
    type: 'single',
    prompt: 'Why is WAN bandwidth usually more expensive than LAN bandwidth?',
    options: [
      {
        id: 'a',
        label: 'WAN cables are made of gold',
      },
      {
        id: 'b',
        label: 'Organisations rarely own long-distance links, so they rent capacity from providers',
      },
      {
        id: 'c',
        label: 'WANs use older protocols',
      },
      {
        id: 'd',
        label: 'WANs have no switches',
      },
    ],
    answer: 'b',
    explanation: 'On a LAN you own the cables; across cities and countries you pay a carrier for capacity.',
    tags: ['types'],
    difficulty: 'core',
  },
  {
    id: 'nt-sdwan',
    type: 'single',
    prompt: 'What does SD-WAN add to a traditional WAN?',
    options: [
      {
        id: 'a',
        label: 'Faster cables',
      },
      {
        id: 'b',
        label:
          'Central, policy-based steering of traffic across several links such as broadband, 5G and MPLS',
      },
      {
        id: 'c',
        label: 'A replacement for IP',
      },
      {
        id: 'd',
        label: 'Wireless access for branch users',
      },
    ],
    answer: 'b',
    explanation:
      'SD-WAN uses software policies to choose the best path per application across multiple transport links.',
    tags: ['types', 'wan'],
    objectives: ['np009:1.8'],
    difficulty: 'core',
  },
  {
    id: 'nt-wlan-risk',
    type: 'single',
    prompt: 'Why does a WLAN change the security picture compared with a wired LAN?',
    options: [
      {
        id: 'a',
        label: 'Wireless signals extend beyond the building, so the medium is reachable from outside',
      },
      {
        id: 'b',
        label: 'Wi-Fi has no addresses',
      },
      {
        id: 'c',
        label: 'Wi-Fi cannot be encrypted',
      },
      {
        id: 'd',
        label: 'Wireless networks cannot use firewalls',
      },
    ],
    answer: 'a',
    explanation:
      'Anyone within radio range is on the medium, so strong authentication and encryption matter.',
    tags: ['types', 'security'],
    difficulty: 'core',
  },
];
