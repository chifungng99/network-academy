import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 02-models/tcpip. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'tcpip-order',
    type: 'order',
    prompt: 'Put the four layers of the TCP/IP model (RFC 1122) in order, from the bottom.',
    items: [
      {
        id: 'app',
        label: 'Application',
      },
      {
        id: 'int',
        label: 'Internet',
      },
      {
        id: 'link',
        label: 'Link',
      },
      {
        id: 'tra',
        label: 'Transport',
      },
    ],
    answer: ['link', 'int', 'tra', 'app'],
    explanation: 'Link, Internet, Transport, Application.',
    tags: ['tcpip'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'tcpip-app-map',
    type: 'single',
    prompt: 'The TCP/IP Application layer corresponds to which OSI layers?',
    options: [
      {
        id: 'a',
        label: '7 only',
      },
      {
        id: 'b',
        label: '5, 6 and 7',
      },
      {
        id: 'c',
        label: '4 to 7',
      },
      {
        id: 'd',
        label: '6 and 7',
      },
    ],
    answer: 'b',
    explanation:
      'TCP/IP merges OSI’s session, presentation and application layers into one Application layer.',
    tags: ['tcpip'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'tcpip-link-map',
    type: 'single',
    prompt: 'The TCP/IP Link layer corresponds to which OSI layers?',
    options: [
      {
        id: 'a',
        label: '1 and 2',
      },
      {
        id: 'b',
        label: '2 only',
      },
      {
        id: 'c',
        label: '2 and 3',
      },
      {
        id: 'd',
        label: '1 only',
      },
    ],
    answer: 'a',
    explanation:
      'Link covers both the physical medium and framing (OSI Layers 1 and 2). The five-layer version splits them again.',
    tags: ['tcpip'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'tcpip-internet',
    type: 'single',
    prompt: 'Which protocol sits in the TCP/IP Internet layer?',
    options: [
      {
        id: 'a',
        label: 'TCP',
      },
      {
        id: 'b',
        label: 'IPv6',
      },
      {
        id: 'c',
        label: 'Ethernet',
      },
      {
        id: 'd',
        label: 'DNS',
      },
    ],
    answer: 'b',
    explanation: 'IPv4, IPv6 and ICMP are Internet-layer protocols (OSI Layer 3).',
    tags: ['tcpip'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'tcpip-five',
    type: 'single',
    prompt: 'In the five-layer model used by many courses, which two OSI layers are dropped?',
    options: [
      {
        id: 'a',
        label: 'Physical and data link',
      },
      {
        id: 'b',
        label: 'Session and presentation',
      },
      {
        id: 'c',
        label: 'Network and transport',
      },
      {
        id: 'd',
        label: 'Transport and session',
      },
    ],
    answer: 'b',
    explanation: 'The five-layer model keeps Physical, Data link, Network, Transport and Application.',
    tags: ['tcpip'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'tcpip-waist',
    type: 'single',
    prompt: 'In the “hourglass” picture of the internet, what sits at the narrow waist?',
    options: [
      {
        id: 'a',
        label: 'TCP',
      },
      {
        id: 'b',
        label: 'IP',
      },
      {
        id: 'c',
        label: 'Ethernet',
      },
      {
        id: 'd',
        label: 'HTTP',
      },
    ],
    answer: 'b',
    explanation: 'One protocol — IP — runs over every link technology and under every application.',
    tags: ['tcpip'],
    difficulty: 'core',
  },
  {
    id: 'tcpip-arp',
    type: 'single',
    prompt: 'In the TCP/IP model, ARP is usually placed in which layer?',
    options: [
      {
        id: 'a',
        label: 'Application',
      },
      {
        id: 'b',
        label: 'Transport',
      },
      {
        id: 'c',
        label: 'Internet',
      },
      {
        id: 'd',
        label: 'Link',
      },
    ],
    answer: 'd',
    explanation:
      'ARP resolves addresses on the local link and is carried directly in Ethernet frames, so it is part of the Link layer (OSI “Layer 2”, sometimes called 2.5).',
    tags: ['tcpip', 'arp'],
    difficulty: 'core',
  },
  {
    id: 'tcpip-quic',
    type: 'single',
    prompt: 'Why is QUIC hard to place in a single layer?',
    options: [
      {
        id: 'a',
        label: 'It is a physical-layer protocol',
      },
      {
        id: 'b',
        label: 'It provides transport functions, runs over UDP, and includes TLS encryption',
      },
      {
        id: 'c',
        label: 'It replaces IP',
      },
      {
        id: 'd',
        label: 'It has no headers',
      },
    ],
    answer: 'b',
    explanation:
      'QUIC does Layer 4 work (streams, reliability) on top of UDP (also Layer 4) and builds TLS in. Describe what it does rather than forcing a number.',
    tags: ['tcpip', 'quic'],
    difficulty: 'stretch',
  },
];
