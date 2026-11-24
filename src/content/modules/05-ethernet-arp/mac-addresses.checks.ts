import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 05-ethernet-arp/mac-addresses. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'mac-oui',
    type: 'single',
    prompt: 'What do the first 24 bits of a burned-in MAC address identify?',
    options: [
      {
        id: 'a',
        label: 'The VLAN',
      },
      {
        id: 'b',
        label: 'The manufacturer (OUI)',
      },
      {
        id: 'c',
        label: 'The network',
      },
      {
        id: 'd',
        label: 'The port number',
      },
    ],
    answer: 'b',
    explanation: 'The Organizationally Unique Identifier is assigned to vendors by the IEEE.',
    tags: ['mac'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'mac-bcast',
    type: 'single',
    prompt: 'What is the Ethernet broadcast address?',
    options: [
      {
        id: 'a',
        label: '00:00:00:00:00:00',
      },
      {
        id: 'b',
        label: 'ff:ff:ff:ff:ff:ff',
      },
      {
        id: 'c',
        label: '01:00:5e:00:00:01',
      },
      {
        id: 'd',
        label: '33:33:00:00:00:01',
      },
    ],
    answer: 'b',
    explanation: 'All ones: every device on the LAN accepts it.',
    tags: ['mac'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'mac-ig',
    type: 'single',
    prompt: 'Which bit makes a MAC address a group (multicast) address?',
    options: [
      {
        id: 'a',
        label: 'The most significant bit of the last byte',
      },
      {
        id: 'b',
        label: 'The least significant bit of the first byte',
      },
      {
        id: 'c',
        label: 'The second bit of the OUI',
      },
      {
        id: 'd',
        label: 'There is no such bit',
      },
    ],
    answer: 'b',
    explanation: 'The I/G bit is the least significant bit of the first byte; first byte 01 means multicast.',
    tags: ['mac'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'mac-local',
    type: 'single',
    prompt: 'Which of these MAC addresses is locally administered (for example, a randomised address)?',
    options: [
      {
        id: 'a',
        label: '00:1a:a0:10:00:0a',
      },
      {
        id: 'b',
        label: 'a4:83:e7:12:34:56',
      },
      {
        id: 'c',
        label: 'da:11:22:33:44:55',
      },
      {
        id: 'd',
        label: '3c:22:fb:9a:bc:de',
      },
    ],
    answer: 'c',
    explanation:
      'First byte da = 1101 1010: the second-least-significant bit (U/L) is 1. Equivalently, the second hex digit is 2, 6, A or E.',
    tags: ['mac'],
    difficulty: 'stretch',
  },
  {
    id: 'mac-v4mcast',
    type: 'single',
    prompt: 'Which MAC prefix carries IPv4 multicast?',
    options: [
      {
        id: 'a',
        label: '01:00:5e',
      },
      {
        id: 'b',
        label: '33:33',
      },
      {
        id: 'c',
        label: 'ff:ff',
      },
      {
        id: 'd',
        label: '00:00:0c',
      },
    ],
    answer: 'a',
    explanation: 'IPv4 multicast maps to 01:00:5e plus the low 23 bits of the group address.',
    tags: ['mac', 'multicast'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'mac-v6mcast',
    type: 'single',
    prompt: 'Which MAC prefix carries IPv6 multicast?',
    options: [
      {
        id: 'a',
        label: '01:00:5e',
      },
      {
        id: 'b',
        label: '33:33',
      },
      {
        id: 'c',
        label: '01:80:c2',
      },
      {
        id: 'd',
        label: 'ff:ff',
      },
    ],
    answer: 'b',
    explanation: 'IPv6 multicast maps to 33:33 plus the low 32 bits of the group address.',
    tags: ['mac', 'multicast', 'ipv6'],
    difficulty: 'core',
  },
  {
    id: 'mac-cisco',
    type: 'single',
    prompt: 'How does Cisco IOS write the MAC address 00:1a:a0:10:00:0a?',
    options: [
      {
        id: 'a',
        label: '00-1A-A0-10-00-0A',
      },
      {
        id: 'b',
        label: '001a.a010.000a',
      },
      {
        id: 'c',
        label: '001aa010000a/48',
      },
      {
        id: 'd',
        label: '0:1a:a0:10:0:a',
      },
    ],
    answer: 'b',
    explanation: 'IOS uses three groups of four hex digits separated by dots.',
    tags: ['mac'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'mac-auth',
    type: 'single',
    prompt: 'Why is a MAC address a poor way to authenticate a device?',
    options: [
      {
        id: 'a',
        label: 'It is too long',
      },
      {
        id: 'b',
        label: 'It can easily be changed in software to copy an allowed device',
      },
      {
        id: 'c',
        label: 'Switches can’t read it',
      },
      {
        id: 'd',
        label: 'It changes every second',
      },
    ],
    answer: 'b',
    explanation: 'MAC addresses are identifiers, not credentials. Use 802.1X for real port authentication.',
    tags: ['mac', 'security'],
    difficulty: 'core',
  },
];
