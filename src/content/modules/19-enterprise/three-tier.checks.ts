import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 19-enterprise/three-tier. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'tt-core',
    type: 'single',
    prompt:
      'Which layer of a three-tier campus should do no filtering or policy at all, only fast transport?',
    options: [
      {
        id: 'a',
        label: 'Access',
      },
      {
        id: 'b',
        label: 'Distribution',
      },
      {
        id: 'c',
        label: 'Core',
      },
      {
        id: 'd',
        label: 'Edge',
      },
    ],
    answer: 'c',
    explanation: 'The core joins distribution blocks; keeping it free of policy keeps it fast and simple.',
    tags: ['enterprise', 'three-tier'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'tt-boundary',
    type: 'single',
    prompt: 'In a traditional Layer 2 access design, where are the users’ default gateways?',
    options: [
      {
        id: 'a',
        label: 'On each access switch',
      },
      {
        id: 'b',
        label: 'On the distribution switches, shared with an FHRP',
      },
      {
        id: 'c',
        label: 'On the core switches',
      },
      {
        id: 'd',
        label: 'On the internet router',
      },
    ],
    answer: 'b',
    explanation:
      'VLANs run up to the distribution pair, which routes between them and shares each gateway address with HSRP or VRRP.',
    tags: ['enterprise', 'three-tier'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'tt-access',
    type: 'multi',
    prompt: 'Which features belong at the access layer? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'PoE for phones and access points',
      },
      {
        id: 'b',
        label: 'Port security and 802.1X',
      },
      {
        id: 'c',
        label: 'Voice VLANs',
      },
      {
        id: 'd',
        label: 'High-speed links between distribution blocks',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation:
      'The access layer is where endpoints connect; joining distribution blocks is the core’s job.',
    tags: ['enterprise', 'three-tier'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'tt-collapsed',
    type: 'single',
    prompt: 'A company occupies one building with six access switches. Which design is most likely to fit?',
    options: [
      {
        id: 'a',
        label: 'Three tiers with a dedicated core',
      },
      {
        id: 'b',
        label: 'A collapsed core: one switch pair doing distribution and core',
      },
      {
        id: 'c',
        label: 'A spine-leaf fabric',
      },
      {
        id: 'd',
        label: 'A full mesh of the access switches',
      },
    ],
    answer: 'b',
    explanation: 'A separate core pays off only when there are several distribution blocks to join.',
    tags: ['enterprise', 'three-tier'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'tt-stp',
    type: 'single',
    prompt: 'In Layer 2 access, why is half of each access switch’s uplink capacity normally idle?',
    options: [
      {
        id: 'a',
        label: 'Each access switch has only one uplink',
      },
      {
        id: 'b',
        label: 'STP blocks one of the two uplinks to prevent a loop',
      },
      {
        id: 'c',
        label: 'The distribution switches are in standby',
      },
      {
        id: 'd',
        label: 'LACP disables one link',
      },
    ],
    answer: 'b',
    explanation:
      'The two uplinks and the link between distribution switches form a loop, so STP blocks one path until something fails.',
    tags: ['enterprise', 'three-tier', 'stp'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'tt-routed',
    type: 'single',
    prompt: 'What is the main limitation of routed access?',
    options: [
      {
        id: 'a',
        label: 'Both uplinks are blocked',
      },
      {
        id: 'b',
        label: 'A VLAN cannot extend beyond one access switch',
      },
      {
        id: 'c',
        label: 'OSPF can’t run on access switches',
      },
      {
        id: 'd',
        label: 'It needs STP',
      },
    ],
    answer: 'b',
    explanation:
      'Each access switch is its own Layer 3 boundary, so its VLANs end there — the price of losing STP blocking and gaining faster failover.',
    tags: ['enterprise', 'three-tier'],
    objectives: ['np009:1.6'],
    difficulty: 'stretch',
  },
  {
    id: 'tt-path',
    type: 'order',
    prompt:
      'Put the switches in the order a packet crosses them from a PC in building A to a server in building B (three-tier design).',
    items: [
      {
        id: 'a',
        label: 'Access switch in A',
      },
      {
        id: 'b',
        label: 'Distribution switch in A',
      },
      {
        id: 'c',
        label: 'Core switch',
      },
      {
        id: 'd',
        label: 'Distribution switch in B',
      },
      {
        id: 'e',
        label: 'Access switch in B',
      },
    ],
    answer: ['a', 'b', 'c', 'd', 'e'],
    explanation: 'Up the hierarchy to the core, then down the other side.',
    tags: ['enterprise', 'three-tier'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'tt-soho',
    type: 'single',
    prompt: 'How does a typical SOHO network relate to the three layers?',
    options: [
      {
        id: 'a',
        label: 'It needs all three as separate devices',
      },
      {
        id: 'b',
        label: 'One box combines routing, switching and wireless for all of them',
      },
      {
        id: 'c',
        label: 'It has only a core',
      },
      {
        id: 'd',
        label: 'It uses spine-leaf',
      },
    ],
    answer: 'b',
    explanation:
      'A small office has too few users to justify separate layers — one router-switch-AP box does it all.',
    tags: ['enterprise', 'three-tier', 'soho'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
];
