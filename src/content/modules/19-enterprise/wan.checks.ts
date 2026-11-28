import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 19-enterprise/wan. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'wan-mpls',
    type: 'single',
    prompt: 'What does an MPLS VPN give an enterprise?',
    options: [
      {
        id: 'a',
        label: 'A private routed network across the provider, with SLAs',
      },
      {
        id: 'b',
        label: 'Free internet access',
      },
      {
        id: 'c',
        label: 'Encryption of all traffic',
      },
      {
        id: 'd',
        label: 'Wireless links between sites',
      },
    ],
    answer: 'a',
    explanation:
      'Each site connects once to the provider, which keeps the customer’s routes separate (in VRFs) and commits to performance.',
    tags: ['enterprise', 'wan', 'mpls'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'wan-internet',
    type: 'single',
    prompt: 'Why must site-to-site traffic over broadband internet use IPsec (or similar)?',
    options: [
      {
        id: 'a',
        label: 'Internet links are slower',
      },
      {
        id: 'b',
        label: 'The traffic crosses networks nobody in the organisation controls',
      },
      {
        id: 'c',
        label: 'MPLS requires it',
      },
      {
        id: 'd',
        label: 'Broadband blocks unencrypted traffic',
      },
    ],
    answer: 'b',
    explanation: 'Without encryption and integrity checks, anyone on the path could read or alter it.',
    tags: ['enterprise', 'wan', 'vpn'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'wan-mesh',
    type: 'input',
    prompt: 'How many links does a full mesh of 6 sites need?',
    accept: ['15'],
    format: 'text',
    explanation: 'n(n−1)/2 = 6 × 5 / 2 = 15.',
    tags: ['enterprise', 'wan', 'topology'],
    placeholder: 'a number',
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'wan-hub',
    type: 'single',
    prompt: 'In a hub-and-spoke WAN, how does traffic between two branches travel?',
    options: [
      {
        id: 'a',
        label: 'Directly between them',
      },
      {
        id: 'b',
        label: 'Through the hub',
      },
      {
        id: 'c',
        label: 'Over the internet without a VPN',
      },
      {
        id: 'd',
        label: 'It cannot',
      },
    ],
    answer: 'b',
    explanation:
      'Spokes connect only to the hub, so branch-to-branch traffic goes via the hub — simple, but not the shortest path.',
    tags: ['enterprise', 'wan', 'topology'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'wan-sdwan',
    type: 'multi',
    prompt: 'Which are features of SD-WAN? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'Application-aware path selection',
      },
      {
        id: 'b',
        label: 'Central policy pushed to every edge',
      },
      {
        id: 'c',
        label: 'Zero-touch deployment of branch devices',
      },
      {
        id: 'd',
        label: 'A guaranteed SLA on every internet link',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation:
      'SD-WAN makes good use of cheap links by measuring them; it can’t make the internet itself guarantee anything.',
    tags: ['enterprise', 'sd-wan'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'wan-measure',
    type: 'single',
    prompt:
      'The broadband path at a branch starts losing 3% of packets. What does an SD-WAN edge do with a voice call using it?',
    options: [
      {
        id: 'a',
        label: 'Nothing until the link fails',
      },
      {
        id: 'b',
        label: 'Moves the call to a path meeting the voice policy',
      },
      {
        id: 'c',
        label: 'Drops the call',
      },
      {
        id: 'd',
        label: 'Sends it over every path at once, always',
      },
    ],
    answer: 'b',
    explanation:
      'The edge measures each path continuously and re-steers applications whose policy a path no longer meets.',
    tags: ['enterprise', 'sd-wan'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'wan-breakout',
    type: 'single',
    prompt: 'What is local internet breakout?',
    options: [
      {
        id: 'a',
        label: 'Sending cloud-bound traffic straight to the internet from the branch',
      },
      {
        id: 'b',
        label: 'A failed WAN link',
      },
      {
        id: 'c',
        label: 'Routing all traffic via head office',
      },
      {
        id: 'd',
        label: 'Blocking internet access at branches',
      },
    ],
    answer: 'a',
    explanation:
      'Hauling SaaS traffic to head office first adds delay; breakout sends it directly, usually with cloud security checks (SASE).',
    tags: ['enterprise', 'sd-wan', 'sase'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'wan-label',
    type: 'single',
    prompt: 'How does an MPLS provider router forward a labelled packet?',
    options: [
      {
        id: 'a',
        label: 'By the label, not by looking up the IP destination',
      },
      {
        id: 'b',
        label: 'By the source MAC address',
      },
      {
        id: 'c',
        label: 'By the DSCP value only',
      },
      {
        id: 'd',
        label: 'By flooding',
      },
    ],
    answer: 'a',
    explanation:
      'The label is added at the provider edge and switched hop by hop inside the provider network.',
    tags: ['enterprise', 'mpls'],
    objectives: ['np009:1.6'],
    difficulty: 'stretch',
  },
];
