import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 11-transport/tcp-handshake. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'th-order',
    type: 'order',
    prompt: 'Put the TCP handshake in order.',
    items: [
      {
        id: 'a',
        label: 'SYN',
      },
      {
        id: 'b',
        label: 'SYN-ACK',
      },
      {
        id: 'c',
        label: 'ACK',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'Client SYN, server SYN-ACK, client ACK.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'th-ack',
    type: 'single',
    prompt:
      'The client’s SYN has (relative) sequence number 0. What acknowledgement number is in the SYN-ACK?',
    options: [
      {
        id: 'a',
        label: '0',
      },
      {
        id: 'b',
        label: '1',
      },
      {
        id: 'c',
        label: '1460',
      },
      {
        id: 'd',
        label: 'There is none',
      },
    ],
    answer: 'b',
    explanation: 'A SYN consumes one sequence number, so the server expects byte 1 next.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'th-mss',
    type: 'single',
    prompt: 'What does the MSS option in a SYN say?',
    options: [
      {
        id: 'a',
        label: 'The maximum window',
      },
      {
        id: 'b',
        label: 'The largest TCP payload the sender of the SYN can receive in one segment',
      },
      {
        id: 'c',
        label: 'The maximum number of connections',
      },
      {
        id: 'd',
        label: 'The MTU of the link',
      },
    ],
    answer: 'b',
    explanation: 'On Ethernet usually 1460 = 1500 − 20 (IP) − 20 (TCP).',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'th-rst',
    type: 'single',
    prompt: 'A SYN arrives for a port where nothing is listening. What does the server’s OS send?',
    options: [
      {
        id: 'a',
        label: 'SYN-ACK',
      },
      {
        id: 'b',
        label: 'RST',
      },
      {
        id: 'c',
        label: 'Nothing',
      },
      {
        id: 'd',
        label: 'ICMP Port Unreachable',
      },
    ],
    answer: 'b',
    explanation: 'RST means "connection refused". (ICMP Port Unreachable is the UDP equivalent.)',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'th-filtered',
    type: 'single',
    prompt: 'A port scanner gets no reply at all to its SYN. What is the likely reason?',
    options: [
      {
        id: 'a',
        label: 'The port is open',
      },
      {
        id: 'b',
        label: 'The port is closed',
      },
      {
        id: 'c',
        label: 'A firewall is silently dropping the SYN (filtered)',
      },
      {
        id: 'd',
        label: 'The scanner’s TCP stack is broken',
      },
    ],
    answer: 'c',
    explanation: 'Closed ports answer with RST; filtered ports stay silent.',
    tags: ['tcp', 'security'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'th-isn',
    type: 'single',
    prompt: 'Why are initial sequence numbers random?',
    options: [
      {
        id: 'a',
        label: 'For load balancing',
      },
      {
        id: 'b',
        label: 'So an attacker can’t guess them and inject forged segments into a connection',
      },
      {
        id: 'c',
        label: 'To save memory',
      },
      {
        id: 'd',
        label: 'They aren’t',
      },
    ],
    answer: 'b',
    explanation: 'Predictable ISNs allowed blind spoofing attacks (RFC 6528).',
    tags: ['tcp', 'security'],
    objectives: ['np009:1.1'],
    difficulty: 'stretch',
  },
  {
    id: 'th-synflood',
    type: 'single',
    prompt: 'What does a SYN flood exhaust?',
    options: [
      {
        id: 'a',
        label: 'Bandwidth only',
      },
      {
        id: 'b',
        label: 'The server’s table of half-open connections',
      },
      {
        id: 'c',
        label: 'The ARP cache',
      },
      {
        id: 'd',
        label: 'DNS servers',
      },
    ],
    answer: 'b',
    explanation: 'SYN cookies avoid storing state until the handshake completes.',
    tags: ['tcp', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'th-rtt',
    type: 'single',
    prompt: 'How long does the handshake add before the first byte of data can be sent?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'One round trip',
      },
      {
        id: 'c',
        label: 'Two round trips',
      },
      {
        id: 'd',
        label: 'One second',
      },
    ],
    answer: 'b',
    explanation: 'SYN → SYN-ACK is one round trip; data can follow the final ACK.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
];
