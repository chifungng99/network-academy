import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 12-dns-dhcp/dhcp-dora. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dd-order',
    type: 'order',
    prompt: 'Put the DHCP messages in order.',
    items: [
      {
        id: 'a',
        label: 'Discover',
      },
      {
        id: 'b',
        label: 'Offer',
      },
      {
        id: 'c',
        label: 'Request',
      },
      {
        id: 'd',
        label: 'Ack',
      },
    ],
    answer: ['a', 'b', 'c', 'd'],
    explanation: 'DORA.',
    tags: ['dhcp'],
    objectives: ['ccna2:1.7', 'np009:3.4'],
    difficulty: 'foundation',
  },
  {
    id: 'dd-src',
    type: 'single',
    prompt: 'What source IP does a client use in its DHCP Discover?',
    options: [
      {
        id: 'a',
        label: 'Its last address',
      },
      {
        id: 'b',
        label: '0.0.0.0',
      },
      {
        id: 'c',
        label: '169.254.0.1',
      },
      {
        id: 'd',
        label: '255.255.255.255',
      },
    ],
    answer: 'b',
    explanation: 'It has no address yet; the destination is 255.255.255.255.',
    tags: ['dhcp'],
    objectives: ['ccna2:1.7'],
    difficulty: 'core',
  },
  {
    id: 'dd-ports',
    type: 'single',
    prompt: 'Which UDP ports does DHCP use?',
    options: [
      {
        id: 'a',
        label: 'Client 67, server 68',
      },
      {
        id: 'b',
        label: 'Client 68, server 67',
      },
      {
        id: 'c',
        label: 'Both 53',
      },
      {
        id: 'd',
        label: 'Client 546, server 547',
      },
    ],
    answer: 'b',
    explanation: '546/547 are DHCPv6.',
    tags: ['dhcp', 'port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'dd-reqbcast',
    type: 'single',
    prompt: 'Why is the DHCP Request broadcast?',
    options: [
      {
        id: 'a',
        label: 'The client has an address but forgets it',
      },
      {
        id: 'b',
        label: 'The client still has no address, and broadcasting tells every server which offer was chosen',
      },
      {
        id: 'c',
        label: 'Requests are always broadcast in IP',
      },
      {
        id: 'd',
        label: 'To reach the gateway',
      },
    ],
    answer: 'b',
    explanation: 'Servers whose offers weren’t chosen withdraw them.',
    tags: ['dhcp'],
    objectives: ['ccna2:1.7'],
    difficulty: 'core',
  },
  {
    id: 'dd-options',
    type: 'multi',
    prompt: 'Which settings does a DHCP server typically provide? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'IP address and subnet mask',
      },
      {
        id: 'b',
        label: 'Default gateway',
      },
      {
        id: 'c',
        label: 'DNS servers',
      },
      {
        id: 'd',
        label: 'The client’s MAC address',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'The MAC is the client’s own; options 1, 3 and 6 carry mask, router and DNS.',
    tags: ['dhcp'],
    objectives: ['ccna2:1.7', 'np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'dd-apipa',
    type: 'single',
    prompt: 'A Windows PC shows 169.254.37.12. What does that tell you?',
    options: [
      {
        id: 'a',
        label: 'DHCP worked',
      },
      {
        id: 'b',
        label: 'No DHCP server answered, so it self-assigned a link-local address',
      },
      {
        id: 'c',
        label: 'It has a static address',
      },
      {
        id: 'd',
        label: 'It is using IPv6',
      },
    ],
    answer: 'b',
    explanation: 'APIPA = DHCP failure: check server, relay, VLAN, snooping.',
    tags: ['dhcp', 'apipa', 'troubleshooting'],
    objectives: ['ccna2:1.7'],
    difficulty: 'core',
  },
  {
    id: 'dd-wrongsub',
    type: 'single',
    prompt: 'A PC gets an address from the wrong subnet. Two likely causes?',
    options: [
      {
        id: 'a',
        label: 'Wrong VLAN on the port, or a rogue DHCP server',
      },
      {
        id: 'b',
        label: 'A DNS problem',
      },
      {
        id: 'c',
        label: 'The lease is too long',
      },
      {
        id: 'd',
        label: 'IPv6',
      },
    ],
    answer: 'a',
    explanation: 'The PC is in the wrong broadcast domain, or someone else answered first.',
    tags: ['dhcp', 'troubleshooting'],
    objectives: ['ccna2:1.7'],
    difficulty: 'core',
  },
  {
    id: 'dd-cmd',
    type: 'single',
    prompt: 'Which IOS command lists leases handed out by a router acting as DHCP server?',
    options: [
      {
        id: 'a',
        label: 'show ip dhcp binding',
      },
      {
        id: 'b',
        label: 'show dhcp lease',
      },
      {
        id: 'c',
        label: 'show ip dhcp snooping',
      },
      {
        id: 'd',
        label: 'show arp',
      },
    ],
    answer: 'a',
    explanation: 'show ip dhcp pool shows pool usage.',
    tags: ['dhcp', 'config'],
    objectives: ['ccna2:1.7'],
    difficulty: 'core',
  },
];
