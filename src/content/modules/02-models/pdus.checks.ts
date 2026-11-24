import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 02-models/pdus. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'pdu-order',
    type: 'order',
    prompt: 'Order the PDU names from Layer 4 down to Layer 1.',
    items: [
      {
        id: 'frame',
        label: 'Frame',
      },
      {
        id: 'bits',
        label: 'Bits',
      },
      {
        id: 'segment',
        label: 'Segment',
      },
      {
        id: 'packet',
        label: 'Packet',
      },
    ],
    answer: ['segment', 'packet', 'frame', 'bits'],
    explanation: 'Segment (transport), packet (network), frame (data link), bits (physical).',
    tags: ['pdu'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'pdu-udp',
    type: 'single',
    prompt: 'What is the transport-layer PDU called when UDP is used?',
    options: [
      {
        id: 'a',
        label: 'Segment',
      },
      {
        id: 'b',
        label: 'Datagram',
      },
      {
        id: 'c',
        label: 'Frame',
      },
      {
        id: 'd',
        label: 'Cell',
      },
    ],
    answer: 'b',
    explanation: 'UDP’s unit is a datagram; TCP’s is a segment.',
    tags: ['pdu', 'udp'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'pdu-frame-drop',
    type: 'single',
    prompt: 'An engineer says “the switch is dropping frames”. Which layer does that point to?',
    options: [
      {
        id: 'a',
        label: 'Layer 2',
      },
      {
        id: 'b',
        label: 'Layer 3',
      },
      {
        id: 'c',
        label: 'Layer 4',
      },
      {
        id: 'd',
        label: 'Layer 7',
      },
    ],
    answer: 'a',
    explanation: 'Frames are the data-link PDU. The wording tells you where to look.',
    tags: ['pdu'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'pdu-mss',
    type: 'input',
    prompt:
      'Standard Ethernet MTU is 1500 bytes. With 20-byte IPv4 and 20-byte TCP headers (no options), how many bytes of data fit in one segment?',
    accept: ['1460'],
    format: 'number',
    explanation: '1500 − 20 − 20 = 1460 bytes: the TCP maximum segment size (MSS).',
    tags: ['pdu', 'mtu'],
    placeholder: 'bytes',
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'pdu-frame-size',
    type: 'input',
    prompt:
      'What is the size of a full-size Ethernet frame (1500-byte MTU, no VLAN tag), including the 14-byte header and 4-byte FCS?',
    accept: ['1518'],
    format: 'number',
    explanation:
      '1500 + 14 + 4 = 1518 bytes. Captures usually show 1514 because the FCS is removed before the capture sees the frame.',
    tags: ['pdu', 'mtu'],
    placeholder: 'bytes',
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'pdu-udp-header',
    type: 'single',
    prompt: 'How long is a UDP header?',
    options: [
      {
        id: 'a',
        label: '8 bytes',
      },
      {
        id: 'b',
        label: '14 bytes',
      },
      {
        id: 'c',
        label: '20 bytes',
      },
      {
        id: 'd',
        label: '40 bytes',
      },
    ],
    answer: 'a',
    explanation: 'UDP has just four 2-byte fields: source port, destination port, length and checksum.',
    tags: ['pdu', 'udp'],
    difficulty: 'core',
  },
  {
    id: 'pdu-ipv6-header',
    type: 'single',
    prompt: 'How long is the fixed IPv6 header?',
    options: [
      {
        id: 'a',
        label: '20 bytes',
      },
      {
        id: 'b',
        label: '32 bytes',
      },
      {
        id: 'c',
        label: '40 bytes',
      },
      {
        id: 'd',
        label: '60 bytes',
      },
    ],
    answer: 'c',
    explanation: 'IPv6 has a fixed 40-byte header (extension headers are separate). IPv4’s is 20–60 bytes.',
    tags: ['pdu', 'ipv6'],
    difficulty: 'stretch',
  },
  {
    id: 'pdu-padding',
    type: 'single',
    prompt: 'Why does a short ARP frame show a “Padding” field?',
    options: [
      {
        id: 'a',
        label: 'Ethernet frames must be at least 64 bytes, so short ones are padded',
      },
      {
        id: 'b',
        label: 'Padding hides the ARP contents',
      },
      {
        id: 'c',
        label: 'The switch adds it to mark broadcasts',
      },
      {
        id: 'd',
        label: 'It carries the VLAN number',
      },
    ],
    answer: 'a',
    explanation:
      'The minimum Ethernet frame is 64 bytes including the FCS (a legacy of collision detection). Short payloads are padded with zeros.',
    tags: ['pdu', 'ethernet'],
    difficulty: 'core',
  },
];
