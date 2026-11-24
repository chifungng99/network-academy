import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 05-ethernet-arp/ethernet-frame. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ef-order',
    type: 'order',
    prompt:
      'Put the fields of an Ethernet II frame in order, as they appear on the wire after the preamble and SFD.',
    items: [
      {
        id: 'type',
        label: 'EtherType',
      },
      {
        id: 'fcs',
        label: 'FCS',
      },
      {
        id: 'src',
        label: 'Source MAC',
      },
      {
        id: 'payload',
        label: 'Payload',
      },
      {
        id: 'dst',
        label: 'Destination MAC',
      },
    ],
    answer: ['dst', 'src', 'type', 'payload', 'fcs'],
    explanation: 'Destination, source, EtherType, payload, FCS.',
    tags: ['ethernet'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'ef-fcs',
    type: 'single',
    prompt: 'What does a receiver do with a frame whose FCS doesn’t match?',
    options: [
      {
        id: 'a',
        label: 'Forwards it anyway',
      },
      {
        id: 'b',
        label: 'Asks the sender to resend it',
      },
      {
        id: 'c',
        label: 'Drops it and counts a CRC error',
      },
      {
        id: 'd',
        label: 'Repairs it',
      },
    ],
    answer: 'c',
    explanation:
      'Ethernet only detects damage; it doesn’t correct or resend. Higher layers (e.g. TCP) recover.',
    tags: ['ethernet'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'ef-min',
    type: 'input',
    prompt: 'What is the minimum size of an Ethernet frame in bytes, from destination MAC to FCS?',
    accept: ['64'],
    format: 'number',
    explanation: '64 bytes: 14-byte header + 46-byte minimum payload + 4-byte FCS.',
    tags: ['ethernet'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'ef-ethertype-ipv6',
    type: 'single',
    prompt: 'Which EtherType identifies IPv6?',
    options: [
      {
        id: 'a',
        label: '0x0800',
      },
      {
        id: 'b',
        label: '0x0806',
      },
      {
        id: 'c',
        label: '0x86DD',
      },
      {
        id: 'd',
        label: '0x8100',
      },
    ],
    answer: 'c',
    explanation: '0x86DD is IPv6. 0x0800 is IPv4, 0x0806 ARP, 0x8100 an 802.1Q tag.',
    tags: ['ethernet'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'ef-length',
    type: 'single',
    prompt: 'The two bytes after the source MAC contain 0x0026 (38). What does that mean?',
    options: [
      {
        id: 'a',
        label: 'It is an EtherType',
      },
      {
        id: 'b',
        label: 'It is an IEEE 802.3 length field, followed by an LLC header',
      },
      {
        id: 'c',
        label: 'The frame is corrupt',
      },
      {
        id: 'd',
        label: 'It is a VLAN ID',
      },
    ],
    answer: 'b',
    explanation: 'Values up to 1500 are lengths (802.3); values from 0x0600 (1536) up are EtherTypes.',
    tags: ['ethernet'],
    objectives: ['np009:1.1'],
    difficulty: 'stretch',
  },
  {
    id: 'ef-dot1q',
    type: 'single',
    prompt: 'Where is the 802.1Q tag inserted in a frame?',
    options: [
      {
        id: 'a',
        label: 'Before the destination MAC',
      },
      {
        id: 'b',
        label: 'After the source MAC, before the EtherType',
      },
      {
        id: 'c',
        label: 'After the payload',
      },
      {
        id: 'd',
        label: 'Inside the IP header',
      },
    ],
    answer: 'b',
    explanation:
      'The 4-byte tag (TPID 0x8100 + tag control) sits between the source MAC and the original EtherType.',
    tags: ['ethernet', 'vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'ef-vlan-bits',
    type: 'input',
    prompt: 'How many bits does the 802.1Q VLAN ID field have?',
    accept: ['12'],
    format: 'number',
    explanation: '12 bits: VLAN IDs 1–4094 (0 and 4095 are reserved).',
    tags: ['ethernet', 'vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'ef-dst-first',
    type: 'single',
    prompt: 'Why does the destination MAC come first in the frame?',
    options: [
      {
        id: 'a',
        label: 'It is the largest field',
      },
      {
        id: 'b',
        label: 'So a switch can begin its forwarding decision as soon as it arrives',
      },
      {
        id: 'c',
        label: 'For encryption',
      },
      {
        id: 'd',
        label: 'Because the FCS needs it last',
      },
    ],
    answer: 'b',
    explanation: 'Cut-through switches can start forwarding after the first six bytes.',
    tags: ['ethernet', 'switching'],
    difficulty: 'core',
  },
];
