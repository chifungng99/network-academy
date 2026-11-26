import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 06-ipv6/eui64. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'eu-iid',
    type: 'input',
    prompt:
      'Using modified EUI-64, what interface ID does MAC 00:1a:a0:10:00:0a produce? (Answer as four groups, e.g. 021a:a0ff:fe10:000a)',
    accept: ['021a:a0ff:fe10:000a', '21a:a0ff:fe10:a'],
    format: 'text',
    explanation: 'Split, insert ff:fe, flip the seventh bit: 00 → 02.',
    tags: ['eui64'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'eu-insert',
    type: 'single',
    prompt: 'What is inserted into the middle of the MAC to make it 64 bits?',
    options: [
      {
        id: 'a',
        label: '00:00',
      },
      {
        id: 'b',
        label: 'ff:fe',
      },
      {
        id: 'c',
        label: 'fe:80',
      },
      {
        id: 'd',
        label: 'ff:ff',
      },
    ],
    answer: 'b',
    explanation: 'ff:fe goes between the two halves of the MAC.',
    tags: ['eui64'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'eu-flip',
    type: 'single',
    prompt: 'Which bit is flipped in modified EUI-64?',
    options: [
      {
        id: 'a',
        label: 'The first bit of the address',
      },
      {
        id: 'b',
        label: 'The seventh bit of the first byte (the U/L bit)',
      },
      {
        id: 'c',
        label: 'The last bit',
      },
      {
        id: 'd',
        label: 'No bit is flipped',
      },
    ],
    answer: 'b',
    explanation: 'The universal/local bit is inverted.',
    tags: ['eui64'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'eu-first',
    type: 'single',
    prompt: 'A MAC begins with 0c. What does the first byte of the EUI-64 interface ID become?',
    options: [
      {
        id: 'a',
        label: '0c',
      },
      {
        id: 'b',
        label: '0e',
      },
      {
        id: 'c',
        label: '0a',
      },
      {
        id: 'd',
        label: '1c',
      },
    ],
    answer: 'b',
    explanation: '0c = 0000 1100; flipping bit 7 (value 2) gives 0000 1110 = 0e.',
    tags: ['eui64'],
    objectives: ['ccna2:1.4'],
    difficulty: 'stretch',
  },
  {
    id: 'eu-recognise',
    type: 'single',
    prompt: 'How can you tell that an interface ID was made with EUI-64?',
    options: [
      {
        id: 'a',
        label: 'It starts with fe80',
      },
      {
        id: 'b',
        label: 'It has ff:fe in the middle',
      },
      {
        id: 'c',
        label: 'It ends in ::1',
      },
      {
        id: 'd',
        label: 'It is all zeros',
      },
    ],
    answer: 'b',
    explanation: 'The inserted ff:fe sits in the middle of the 64-bit ID.',
    tags: ['eui64'],
    objectives: ['ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'eu-privacy',
    type: 'single',
    prompt: 'Why do most client operating systems no longer use EUI-64 interface IDs by default?',
    options: [
      {
        id: 'a',
        label: 'EUI-64 is slower',
      },
      {
        id: 'b',
        label: 'The ID stays the same on every network, so it can be used to track the device',
      },
      {
        id: 'c',
        label: 'EUI-64 needs DHCPv6',
      },
      {
        id: 'd',
        label: 'EUI-64 only works on Wi-Fi',
      },
    ],
    answer: 'b',
    explanation:
      'A MAC-derived ID follows the device everywhere; random IDs (RFC 7217, RFC 8981) protect privacy.',
    tags: ['eui64', 'privacy'],
    difficulty: 'core',
  },
  {
    id: 'eu-cisco',
    type: 'single',
    prompt: 'Which Cisco IOS command gives an interface a SLAAC-style address from a prefix and its own MAC?',
    options: [
      {
        id: 'a',
        label: 'ipv6 address 2001:db8:10::/64 eui-64',
      },
      {
        id: 'b',
        label: 'ipv6 address autoconfig mac',
      },
      {
        id: 'c',
        label: 'ip address dhcp',
      },
      {
        id: 'd',
        label: 'ipv6 enable eui',
      },
    ],
    answer: 'a',
    explanation: 'The eui-64 keyword builds the interface ID from the interface MAC.',
    tags: ['eui64', 'cisco'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'eu-ll',
    type: 'input',
    prompt:
      'What link-local address does MAC 00:1e:7a:a1:00:00 produce with modified EUI-64? (standard form)',
    accept: ['fe80::21e:7aff:fea1:0'],
    format: 'text',
    explanation: '021e:7aff:fea1:0000 → fe80::21e:7aff:fea1:0.',
    tags: ['eui64'],
    objectives: ['ccna2:1.4'],
    difficulty: 'stretch',
  },
];
