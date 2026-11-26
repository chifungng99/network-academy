import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 10-dynamic-routing/ospf-neighbours. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'on-hello-dst',
    type: 'single',
    prompt: 'Where are OSPF Hellos sent on a broadcast network?',
    options: [
      {
        id: 'a',
        label: '255.255.255.255',
      },
      {
        id: 'b',
        label: '224.0.0.5',
      },
      {
        id: 'c',
        label: '224.0.0.6',
      },
      {
        id: 'd',
        label: 'The neighbour’s unicast address',
      },
    ],
    answer: 'b',
    explanation: '224.0.0.5 = all OSPF routers. 224.0.0.6 = DR and BDR.',
    tags: ['ospf'],
    objectives: ['ccna2:3.3'],
    difficulty: 'foundation',
  },
  {
    id: 'on-dead',
    type: 'input',
    prompt: 'What is the default OSPF dead interval on Ethernet, in seconds?',
    accept: ['40'],
    format: 'number',
    explanation: 'Four times the 10-second hello interval.',
    tags: ['ospf'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'on-rid',
    type: 'single',
    prompt:
      'A router has no router-id command, loopbacks 10.255.0.1 and 10.255.0.9, and interfaces 192.168.1.1 and 10.0.0.1. What is its router ID?',
    options: [
      {
        id: 'a',
        label: '192.168.1.1',
      },
      {
        id: 'b',
        label: '10.255.0.9',
      },
      {
        id: 'c',
        label: '10.255.0.1',
      },
      {
        id: 'd',
        label: '10.0.0.1',
      },
    ],
    answer: 'b',
    explanation: 'Highest loopback address wins over physical interfaces.',
    tags: ['router-id'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'on-states',
    type: 'order',
    prompt: 'Put the OSPF neighbour states in order.',
    items: [
      {
        id: 'a',
        label: 'Init',
      },
      {
        id: 'b',
        label: '2-Way',
      },
      {
        id: 'c',
        label: 'ExStart',
      },
      {
        id: 'd',
        label: 'Exchange',
      },
      {
        id: 'e',
        label: 'Loading',
      },
      {
        id: 'f',
        label: 'Full',
      },
    ],
    answer: ['a', 'b', 'c', 'd', 'e', 'f'],
    explanation: 'Down → Init → 2-Way → ExStart → Exchange → Loading → Full.',
    tags: ['ospf'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'on-init',
    type: 'single',
    prompt: 'A neighbour stays in Init. What does that tell you?',
    options: [
      {
        id: 'a',
        label: 'The databases differ',
      },
      {
        id: 'b',
        label:
          'Our Hellos aren’t being received (or accepted) by the neighbour — it never lists our router ID',
      },
      {
        id: 'c',
        label: 'The DR election failed',
      },
      {
        id: 'd',
        label: 'The MTU differs',
      },
    ],
    answer: 'b',
    explanation: 'Init = one-way: we hear it, it doesn’t (yet) hear us.',
    tags: ['ospf', 'troubleshooting'],
    objectives: ['ccna2:3.3', 'ccna2:2.4'],
    difficulty: 'stretch',
  },
  {
    id: 'on-match',
    type: 'multi',
    prompt: 'Which must match for two routers to become OSPF neighbours? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'Area ID',
      },
      {
        id: 'b',
        label: 'Hello and dead intervals',
      },
      {
        id: 'c',
        label: 'Subnet and mask on the link',
      },
      {
        id: 'd',
        label: 'OSPF process ID',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'The process ID is local to each router and need not match.',
    tags: ['ospf'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
  {
    id: 'on-mtu',
    type: 'single',
    prompt: 'Two neighbours are stuck in ExStart/Exchange. What is a classic cause?',
    options: [
      {
        id: 'a',
        label: 'Mismatched process IDs',
      },
      {
        id: 'b',
        label: 'Mismatched interface MTU',
      },
      {
        id: 'c',
        label: 'Different router IDs',
      },
      {
        id: 'd',
        label: 'A passive interface',
      },
    ],
    answer: 'b',
    explanation: 'The MTU is checked in Database Description packets.',
    tags: ['ospf', 'troubleshooting'],
    objectives: ['ccna2:3.3'],
    difficulty: 'stretch',
  },
  {
    id: 'on-cmd',
    type: 'single',
    prompt: 'Which interface command enables OSPF process 1 in area 0?',
    options: [
      {
        id: 'a',
        label: 'router ospf 1 area 0',
      },
      {
        id: 'b',
        label: 'ip ospf 1 area 0',
      },
      {
        id: 'c',
        label: 'ospf enable area 0',
      },
      {
        id: 'd',
        label: 'network ospf 1 area 0',
      },
    ],
    answer: 'b',
    explanation: 'Interface-level configuration; the network statement is the alternative under router ospf.',
    tags: ['ospf', 'config'],
    objectives: ['ccna2:3.3'],
    difficulty: 'core',
  },
];
