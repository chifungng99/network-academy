import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 07-switching/vlans. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'vl-what',
    type: 'single',
    prompt: 'What is each VLAN?',
    options: [
      {
        id: 'a',
        label: 'A collision domain',
      },
      {
        id: 'b',
        label: 'A separate broadcast domain',
      },
      {
        id: 'c',
        label: 'A routing protocol',
      },
      {
        id: 'd',
        label: 'A physical cable',
      },
    ],
    answer: 'b',
    explanation: 'A VLAN is its own Layer 2 broadcast domain, even on shared switches.',
    tags: ['vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'vl-between',
    type: 'single',
    prompt:
      'PC-A (VLAN 10) and PC-B (VLAN 20) are on the same switch. What do they need to talk to each other?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'A Layer 3 device — router, L3 switch or firewall',
      },
      {
        id: 'c',
        label: 'A trunk between their ports',
      },
      {
        id: 'd',
        label: 'The same native VLAN',
      },
    ],
    answer: 'b',
    explanation: 'Different VLANs are different networks; traffic between them must be routed.',
    tags: ['vlan', 'inter-vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'vl-default',
    type: 'input',
    prompt: 'What is the default VLAN number on Cisco switches?',
    accept: ['1'],
    format: 'number',
    explanation: 'Every port starts in VLAN 1, which cannot be deleted.',
    tags: ['vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'vl-ext',
    type: 'single',
    prompt: 'VLAN 2000 is in which range?',
    options: [
      {
        id: 'a',
        label: 'Normal',
      },
      {
        id: 'b',
        label: 'Extended',
      },
      {
        id: 'c',
        label: 'Reserved',
      },
      {
        id: 'd',
        label: 'Invalid',
      },
    ],
    answer: 'b',
    explanation: 'Normal range is 1–1005; extended is 1006–4094.',
    tags: ['vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'vl-max',
    type: 'input',
    prompt: 'What is the highest usable VLAN ID?',
    accept: ['4094'],
    format: 'number',
    explanation: '12 bits give 0–4095; 0 and 4095 are reserved.',
    tags: ['vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'vl-assign',
    type: 'single',
    prompt: 'Which command puts an access port into VLAN 10?',
    options: [
      {
        id: 'a',
        label: 'vlan 10',
      },
      {
        id: 'b',
        label: 'switchport access vlan 10',
      },
      {
        id: 'c',
        label: 'switchport trunk native vlan 10',
      },
      {
        id: 'd',
        label: 'encapsulation dot1q 10',
      },
    ],
    answer: 'b',
    explanation: 'switchport access vlan 10, after switchport mode access.',
    tags: ['vlan', 'config'],
    objectives: ['ccna2:2.2', 'np009:2.2'],
    difficulty: 'core',
  },
  {
    id: 'vl-show',
    type: 'single',
    prompt: 'Which command lists VLANs and their access ports?',
    options: [
      {
        id: 'a',
        label: 'show vlan brief',
      },
      {
        id: 'b',
        label: 'show interfaces trunk',
      },
      {
        id: 'c',
        label: 'show ip route',
      },
      {
        id: 'd',
        label: 'show mac address-table',
      },
    ],
    answer: 'a',
    explanation: 'show vlan brief shows each VLAN, name, status and access ports (not trunks).',
    tags: ['vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'vl-segment',
    type: 'single',
    prompt:
      'A client has 20 VLANs but the core switch routes between all of them with no ACLs. What is the security effect?',
    options: [
      {
        id: 'a',
        label: 'Fully segmented',
      },
      {
        id: 'b',
        label: 'Effectively flat — any VLAN can reach any other',
      },
      {
        id: 'c',
        label: 'Broadcasts cross between VLANs',
      },
      {
        id: 'd',
        label: 'Hosts cannot reach the gateway',
      },
    ],
    answer: 'b',
    explanation:
      'VLANs separate broadcast domains; without filtering at the routing point, traffic flows freely between them.',
    tags: ['vlan', 'security'],
    objectives: ['np009:2.2'],
    difficulty: 'stretch',
  },
];
