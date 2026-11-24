import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 05-ethernet-arp/domains. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dm-hub',
    type: 'single',
    prompt: 'Eight PCs are connected to one hub. How many collision domains is that?',
    options: [
      {
        id: 'a',
        label: '1',
      },
      {
        id: 'b',
        label: '8',
      },
      {
        id: 'c',
        label: '9',
      },
      {
        id: 'd',
        label: '0',
      },
    ],
    answer: 'a',
    explanation: 'A hub repeats every bit to every port, so all its devices share one collision domain.',
    tags: ['domains'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'dm-switch',
    type: 'single',
    prompt: 'Eight PCs are connected to one switch (no VLANs). How many broadcast domains?',
    options: [
      {
        id: 'a',
        label: '1',
      },
      {
        id: 'b',
        label: '8',
      },
      {
        id: 'c',
        label: '2',
      },
      {
        id: 'd',
        label: '0',
      },
    ],
    answer: 'a',
    explanation: 'Switches forward broadcasts out of every port in the VLAN: one broadcast domain.',
    tags: ['domains'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'dm-router',
    type: 'single',
    prompt: 'Which device stops broadcasts from spreading?',
    options: [
      {
        id: 'a',
        label: 'Hub',
      },
      {
        id: 'b',
        label: 'Switch',
      },
      {
        id: 'c',
        label: 'Router',
      },
      {
        id: 'd',
        label: 'Repeater',
      },
    ],
    answer: 'c',
    explanation: 'Routers don’t forward broadcasts; each router interface is the edge of a broadcast domain.',
    tags: ['domains'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'dm-vlans',
    type: 'single',
    prompt: 'A switch has three VLANs. How many broadcast domains does it create?',
    options: [
      {
        id: 'a',
        label: '1',
      },
      {
        id: 'b',
        label: '3',
      },
      {
        id: 'c',
        label: 'One per port',
      },
      {
        id: 'd',
        label: 'None',
      },
    ],
    answer: 'b',
    explanation: 'Each VLAN is a separate broadcast domain.',
    tags: ['domains', 'vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'dm-count',
    type: 'input',
    prompt:
      'A router has two interfaces. One connects to a switch with 6 PCs, the other to a hub with 3 PCs. How many broadcast domains are there?',
    accept: ['2'],
    format: 'number',
    explanation: 'One per router interface: 2.',
    tags: ['domains'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'dm-count-coll',
    type: 'input',
    prompt:
      'In the same network (switch with 6 PCs plus the router link; hub with 3 PCs plus the router link), how many collision domains are there?',
    accept: ['8'],
    format: 'number',
    explanation: 'Switch side: 6 PC ports + 1 router link = 7. Hub side: 1. Total 8.',
    tags: ['domains'],
    objectives: ['np009:1.6'],
    difficulty: 'stretch',
  },
  {
    id: 'dm-full-duplex',
    type: 'single',
    prompt: 'On a full-duplex switch port, how often can collisions occur?',
    options: [
      {
        id: 'a',
        label: 'Often, under load',
      },
      {
        id: 'b',
        label: 'Never',
      },
      {
        id: 'c',
        label: 'Only with broadcasts',
      },
      {
        id: 'd',
        label: 'Only with multicast',
      },
    ],
    answer: 'b',
    explanation: 'Full duplex gives each direction its own path, so collisions are impossible.',
    tags: ['domains', 'duplex'],
    difficulty: 'core',
  },
  {
    id: 'dm-flat',
    type: 'single',
    prompt: 'Why is a very large flat network (thousands of hosts in one VLAN) a security concern?',
    options: [
      {
        id: 'a',
        label: 'It needs more IP addresses',
      },
      {
        id: 'b',
        label:
          'Any compromised host can reach, sniff broadcasts from and ARP-spoof every other host in the domain',
      },
      {
        id: 'c',
        label: 'Switches can’t handle it',
      },
      {
        id: 'd',
        label: 'It disables routing',
      },
    ],
    answer: 'b',
    explanation:
      'A broadcast domain is a practical trust boundary; segmentation limits what one compromise can reach.',
    tags: ['domains', 'security'],
    difficulty: 'core',
  },
];
