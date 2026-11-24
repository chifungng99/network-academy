import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 01-fundamentals/addresses-intro. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ai-mac-len',
    type: 'single',
    prompt: 'How long is a MAC address?',
    options: [
      {
        id: 'a',
        label: '32 bits',
      },
      {
        id: 'b',
        label: '48 bits',
      },
      {
        id: 'c',
        label: '64 bits',
      },
      {
        id: 'd',
        label: '128 bits',
      },
    ],
    answer: 'b',
    explanation: 'Six bytes, written as six pairs of hex digits.',
    tags: ['addressing'],
    difficulty: 'foundation',
  },
  {
    id: 'ai-ip-len',
    type: 'single',
    prompt: 'How long is an IPv4 address?',
    options: [
      {
        id: 'a',
        label: '32 bits',
      },
      {
        id: 'b',
        label: '48 bits',
      },
      {
        id: 'c',
        label: '64 bits',
      },
      {
        id: 'd',
        label: '128 bits',
      },
    ],
    answer: 'a',
    explanation: 'Four octets of 8 bits each.',
    tags: ['addressing'],
    objectives: ['np009:1.7'],
    difficulty: 'foundation',
  },
  {
    id: 'ai-oui',
    type: 'single',
    prompt: 'What does the first half (24 bits) of a manufacturer-assigned MAC address identify?',
    options: [
      {
        id: 'a',
        label: 'The network',
      },
      {
        id: 'b',
        label: 'The manufacturer (OUI)',
      },
      {
        id: 'c',
        label: 'The VLAN',
      },
      {
        id: 'd',
        label: 'The country',
      },
    ],
    answer: 'b',
    explanation: 'The Organizationally Unique Identifier is assigned to the vendor by the IEEE.',
    tags: ['addressing'],
    difficulty: 'core',
  },
  {
    id: 'ai-hierarchical',
    type: 'single',
    prompt: 'Why are IP addresses hierarchical while MAC addresses are flat?',
    options: [
      {
        id: 'a',
        label: 'So that routers only need to know where networks are, not every individual host',
      },
      {
        id: 'b',
        label: 'Because MAC addresses are older',
      },
      {
        id: 'c',
        label: 'Because switches can’t read IP addresses',
      },
      {
        id: 'd',
        label: 'There is no difference',
      },
    ],
    answer: 'a',
    explanation: 'The network part lets routers summarise millions of hosts into a few routes.',
    tags: ['addressing'],
    objectives: ['ccna2:1.3'],
    difficulty: 'core',
  },
  {
    id: 'ai-remote-frame',
    type: 'single',
    prompt:
      'PC-A sends a packet to a server on another subnet. What is the destination MAC address on the frame leaving PC-A?',
    options: [
      {
        id: 'a',
        label: 'The server’s MAC',
      },
      {
        id: 'b',
        label: 'The default gateway’s MAC',
      },
      {
        id: 'c',
        label: 'ff:ff:ff:ff:ff:ff',
      },
      {
        id: 'd',
        label: 'PC-A’s own MAC',
      },
    ],
    answer: 'b',
    explanation: 'The IP destination is the server; the frame goes to the next hop, the gateway.',
    tags: ['addressing', 'routing'],
    objectives: ['ccna2:1.3'],
    difficulty: 'core',
  },
  {
    id: 'ai-changes',
    type: 'single',
    prompt: 'A packet crosses two routers. Which address stays the same from start to finish (no NAT)?',
    options: [
      {
        id: 'a',
        label: 'The source MAC',
      },
      {
        id: 'b',
        label: 'The destination MAC',
      },
      {
        id: 'c',
        label: 'The destination IP',
      },
      {
        id: 'd',
        label: 'None of them',
      },
    ],
    answer: 'c',
    explanation: 'IP addresses are end to end; MAC addresses are rewritten at each router.',
    tags: ['addressing'],
    objectives: ['ccna2:1.3'],
    difficulty: 'core',
  },
  {
    id: 'ai-random',
    type: 'single',
    prompt: 'Your phone shows a different Wi-Fi MAC address on each network. Why?',
    options: [
      {
        id: 'a',
        label: 'It has a fault',
      },
      {
        id: 'b',
        label: 'It uses randomised, locally administered MAC addresses for privacy',
      },
      {
        id: 'c',
        label: 'The access point assigns it',
      },
      {
        id: 'd',
        label: 'DHCP changes it',
      },
    ],
    answer: 'b',
    explanation: 'Modern phones and laptops randomise their Wi-Fi MAC to prevent tracking across locations.',
    tags: ['addressing', 'privacy'],
    difficulty: 'core',
  },
  {
    id: 'ai-mac-filter',
    type: 'single',
    prompt: 'Why is MAC filtering a weak security control?',
    options: [
      {
        id: 'a',
        label: 'MAC addresses can be changed in software to copy an allowed device',
      },
      {
        id: 'b',
        label: 'MAC addresses are encrypted',
      },
      {
        id: 'c',
        label: 'Switches ignore MAC addresses',
      },
      {
        id: 'd',
        label: 'It only works on IPv6',
      },
    ],
    answer: 'a',
    explanation: 'A device can spoof an allowed MAC. Use authentication such as 802.1X instead.',
    tags: ['addressing', 'security'],
    difficulty: 'core',
  },
];
