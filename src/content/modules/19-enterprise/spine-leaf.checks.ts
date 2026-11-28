import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 19-enterprise/spine-leaf. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sl-rule',
    type: 'single',
    prompt: 'Which statement describes the cabling of a spine-leaf fabric?',
    options: [
      {
        id: 'a',
        label: 'Every leaf connects to every spine; leaves don’t connect to each other',
      },
      {
        id: 'b',
        label: 'Every switch connects to every other switch',
      },
      {
        id: 'c',
        label: 'Leaves connect in a ring',
      },
      {
        id: 'd',
        label: 'Each leaf connects to one spine',
      },
    ],
    answer: 'a',
    explanation: 'That single rule gives every pair of leaves the same number of equal paths.',
    tags: ['enterprise', 'spine-leaf'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'sl-hops',
    type: 'input',
    prompt:
      'How many switches does traffic cross between two servers on different leaves of a spine-leaf fabric?',
    accept: ['3', 'three'],
    format: 'text',
    explanation: 'Leaf, spine, leaf — always, wherever the servers sit.',
    tags: ['enterprise', 'spine-leaf'],
    placeholder: 'a number',
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'sl-ew',
    type: 'single',
    prompt: 'Why did data centres adopt spine-leaf?',
    options: [
      {
        id: 'a',
        label: 'Most traffic is now east-west, between servers',
      },
      {
        id: 'b',
        label: 'It needs fewer cables than three tiers',
      },
      {
        id: 'c',
        label: 'It removes the need for routing',
      },
      {
        id: 'd',
        label: 'It suits user traffic to the internet best',
      },
    ],
    answer: 'a',
    explanation: 'Server-to-server traffic needs predictable, plentiful paths between any two racks.',
    tags: ['enterprise', 'spine-leaf'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'sl-ratio',
    type: 'input',
    prompt:
      'A leaf has 32 servers at 25 Gb/s and four 100 Gb/s uplinks. What is its oversubscription ratio? (Answer as x:1.)',
    accept: ['2:1', '2'],
    format: 'text',
    explanation: '32 × 25 = 800 Gb/s of server bandwidth over 400 Gb/s of uplinks.',
    tags: ['enterprise', 'spine-leaf'],
    placeholder: 'x:1',
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'sl-fail',
    type: 'single',
    prompt: 'A fabric has four spines. One fails. What happens to traffic between two leaves?',
    options: [
      {
        id: 'a',
        label: 'It stops until STP reconverges',
      },
      {
        id: 'b',
        label: 'It uses the other three paths, with a quarter less capacity',
      },
      {
        id: 'c',
        label: 'Half the leaves become unreachable',
      },
      {
        id: 'd',
        label: 'Nothing — capacity is unchanged',
      },
    ],
    answer: 'b',
    explanation: 'Losing a spine removes one equal-cost path out of four: capacity, not connectivity.',
    tags: ['enterprise', 'spine-leaf'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'sl-ecmp',
    type: 'single',
    prompt: 'How does a leaf use several equal-cost paths without reordering a flow’s packets?',
    options: [
      {
        id: 'a',
        label: 'It sends packets round robin',
      },
      {
        id: 'b',
        label: 'It hashes each flow onto one path',
      },
      {
        id: 'c',
        label: 'It uses only the first path',
      },
      {
        id: 'd',
        label: 'It duplicates every packet',
      },
    ],
    answer: 'b',
    explanation:
      'Hashing the flow’s addresses and ports keeps one flow on one path while different flows spread out.',
    tags: ['enterprise', 'spine-leaf', 'ecmp'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'sl-grow',
    type: 'single',
    prompt: 'A fabric needs more bandwidth between leaves, not more server ports. What do you add?',
    options: [
      {
        id: 'a',
        label: 'Leaves',
      },
      {
        id: 'b',
        label: 'Spines',
      },
      {
        id: 'c',
        label: 'A core layer',
      },
      {
        id: 'd',
        label: 'STP',
      },
    ],
    answer: 'b',
    explanation: 'Each spine adds another path, and another uplink, to every leaf.',
    tags: ['enterprise', 'spine-leaf'],
    objectives: ['np009:1.6'],
    difficulty: 'stretch',
  },
  {
    id: 'sl-vxlan',
    type: 'single',
    prompt:
      'VMs must keep their addresses when they move between racks of a routed fabric. What is typically used?',
    options: [
      {
        id: 'a',
        label: 'A VXLAN overlay',
      },
      {
        id: 'b',
        label: 'STP across the fabric',
      },
      {
        id: 'c',
        label: 'Static routes per VM',
      },
      {
        id: 'd',
        label: 'A larger subnet on each leaf',
      },
    ],
    answer: 'a',
    explanation:
      'VXLAN carries Ethernet frames in UDP across the routed underlay, stretching Layer 2 segments where needed.',
    tags: ['enterprise', 'spine-leaf', 'vxlan'],
    objectives: ['np009:1.8'],
    difficulty: 'core',
  },
];
