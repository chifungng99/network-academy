import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 01-fundamentals/what-is-a-network. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'wn-def',
    type: 'single',
    prompt: 'What is the minimum that makes a computer network?',
    options: [
      {
        id: 'a',
        label: 'Two or more devices connected so they can exchange data',
      },
      {
        id: 'b',
        label: 'A router and an internet connection',
      },
      {
        id: 'c',
        label: 'At least one server',
      },
      {
        id: 'd',
        label: 'A switch with ten or more ports',
      },
    ],
    answer: 'a',
    explanation:
      'Two laptops on one cable are a network. Routers, servers and switches are common but not required.',
    tags: ['basics'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'wn-intermediary',
    type: 'multi',
    prompt: 'Which of these are intermediary devices? Select all that apply.',
    options: [
      {
        id: 'sw',
        label: 'Switch',
      },
      {
        id: 'rt',
        label: 'Router',
      },
      {
        id: 'lap',
        label: 'Laptop',
      },
      {
        id: 'ap',
        label: 'Wireless access point',
      },
      {
        id: 'prn',
        label: 'Printer',
      },
    ],
    answer: ['sw', 'rt', 'ap'],
    explanation:
      'Intermediary devices move data between end devices. Laptops and printers are end devices (hosts).',
    tags: ['basics', 'devices'],
    objectives: ['np009:1.2'],
    difficulty: 'foundation',
  },
  {
    id: 'wn-protocol',
    type: 'single',
    prompt: 'What is a protocol?',
    options: [
      {
        id: 'a',
        label: 'A cable standard only',
      },
      {
        id: 'b',
        label: 'An agreed set of rules for message formats and behaviour that both sides follow',
      },
      {
        id: 'c',
        label: 'A brand of router',
      },
      {
        id: 'd',
        label: 'A type of address',
      },
    ],
    answer: 'b',
    explanation:
      'Protocols let equipment from different vendors interoperate, because each side knows exactly what to send and expect.',
    tags: ['basics'],
    difficulty: 'foundation',
  },
  {
    id: 'wn-rfc',
    type: 'single',
    prompt: 'Most internet protocols, such as IP and TCP, are defined in which kind of document?',
    options: [
      {
        id: 'a',
        label: 'IEEE 802 standards',
      },
      {
        id: 'b',
        label: 'RFCs published by the IETF',
      },
      {
        id: 'c',
        label: 'Vendor manuals',
      },
      {
        id: 'd',
        label: 'ISO certificates',
      },
    ],
    answer: 'b',
    explanation:
      'Internet protocols are specified in RFCs. Ethernet and Wi-Fi come from the IEEE 802 committees.',
    tags: ['basics'],
    difficulty: 'core',
  },
  {
    id: 'wn-mac-vs-ip',
    type: 'single',
    prompt: 'Which address identifies a host across different networks?',
    options: [
      {
        id: 'a',
        label: 'MAC address',
      },
      {
        id: 'b',
        label: 'IP address',
      },
      {
        id: 'c',
        label: 'Port number',
      },
      {
        id: 'd',
        label: 'Serial number',
      },
    ],
    answer: 'b',
    explanation:
      'IP addresses identify hosts end to end across networks; MAC addresses only matter on the local link.',
    tags: ['basics', 'addressing'],
    difficulty: 'foundation',
  },
  {
    id: 'wn-nic',
    type: 'single',
    prompt: 'What connects a device to a network link?',
    options: [
      {
        id: 'a',
        label: 'A network interface (NIC)',
      },
      {
        id: 'b',
        label: 'A DNS server',
      },
      {
        id: 'c',
        label: 'A routing table',
      },
      {
        id: 'd',
        label: 'A firewall rule',
      },
    ],
    answer: 'a',
    explanation:
      'Each device attaches to a link through a network interface — wired or wireless — which has its own MAC address.',
    tags: ['basics', 'devices'],
    difficulty: 'foundation',
  },
  {
    id: 'wn-internet',
    type: 'single',
    prompt: 'What is the internet?',
    options: [
      {
        id: 'a',
        label: 'A single network owned by one company',
      },
      {
        id: 'b',
        label: 'A network of independently run networks that exchange traffic using IP',
      },
      {
        id: 'c',
        label: 'The same thing as the World Wide Web',
      },
      {
        id: 'd',
        label: 'A type of LAN',
      },
    ],
    answer: 'b',
    explanation:
      'The internet joins tens of thousands of separately owned networks. The web is one application that runs over it.',
    tags: ['basics'],
    difficulty: 'core',
  },
  {
    id: 'wn-inventory',
    type: 'single',
    prompt: 'Why is an accurate inventory of connected devices the first step in securing a network?',
    options: [
      {
        id: 'a',
        label: 'Licences require it',
      },
      {
        id: 'b',
        label: 'You cannot protect, patch or monitor devices you don’t know exist',
      },
      {
        id: 'c',
        label: 'It makes the network faster',
      },
      {
        id: 'd',
        label: 'It replaces the need for firewalls',
      },
    ],
    answer: 'b',
    explanation: 'Unknown devices — a forgotten printer or an unmanaged switch — sit outside every control.',
    tags: ['basics', 'security'],
    difficulty: 'core',
  },
];
