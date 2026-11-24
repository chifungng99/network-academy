import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 03-ipv4/vlsm. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'vlsm-size-70',
    type: 'single',
    prompt: 'A subnet must hold 70 hosts. Which prefix wastes the fewest addresses?',
    options: [
      { id: '24', label: '/24' },
      { id: '25', label: '/25' },
      { id: '26', label: '/26' },
      { id: '27', label: '/27' },
    ],
    answer: '25',
    explanation: '/26 has only 62 usable addresses; /25 has 126 ≥ 70.',
    tags: ['vlsm'],
    difficulty: 'foundation',
  },
  {
    id: 'vlsm-p2p',
    type: 'single',
    prompt:
      'Which prefix is the traditional choice for a router-to-router link, giving exactly two usable addresses?',
    options: [
      { id: '29', label: '/29' },
      { id: '30', label: '/30' },
      { id: '32', label: '/32' },
      { id: '28', label: '/28' },
    ],
    answer: '30',
    explanation:
      'A /30 has 4 addresses: network, two hosts, broadcast. (A /31 also works on point-to-point links under RFC 3021, with no waste.)',
    tags: ['vlsm'],
    objectives: ['np009:1.7'],
    difficulty: 'foundation',
  },
  {
    id: 'vlsm-order',
    type: 'single',
    prompt: 'Why are VLSM requirements allocated from largest to smallest?',
    options: [
      {
        id: 'a',
        label: 'So every subnet starts on a multiple of its own block size, without leaving unusable gaps',
      },
      { id: 'b', label: 'Because routers process larger subnets first' },
      { id: 'c', label: 'Because small subnets need the highest addresses' },
      { id: 'd', label: 'It is only a convention; the order makes no difference' },
    ],
    answer: 'a',
    explanation:
      'A /25 can only start at .0 or .128. Placing small subnets first can push large ones onto later boundaries and fragment the free space.',
    tags: ['vlsm'],
    difficulty: 'core',
  },
  {
    id: 'vlsm-second-allocation',
    type: 'input',
    prompt:
      'Using VLSM on 10.5.0.0/24, the first allocation is a /25 for 110 hosts. A second subnet needs 40 hosts. What is its network address and prefix? Answer like 10.5.0.0/26.',
    accept: ['10.5.0.128/26'],
    explanation:
      'The /25 uses 10.5.0.0–10.5.0.127. 40 hosts needs a /26 (62 usable), starting immediately after: 10.5.0.128/26.',
    tags: ['vlsm'],
    objectives: ['ccna2:1.3'],
    difficulty: 'core',
  },
  {
    id: 'vlsm-fit',
    type: 'single',
    prompt: 'Can 192.168.8.0/24 hold three subnets of 100 hosts each?',
    options: [
      { id: 'no', label: 'No — each needs a /25 (128 addresses), and a /24 holds only two /25s' },
      { id: 'yes', label: 'Yes — 3 × 100 = 300 is less than 512' },
      { id: 'yes2', label: 'Yes, using /26s' },
    ],
    answer: 'no',
    explanation:
      'Subnets come in power-of-two sizes. 100 hosts → /25; three /25s need 384 addresses, more than the 256 in a /24.',
    tags: ['vlsm', 'design'],
    difficulty: 'core',
  },
  {
    id: 'vlsm-routing',
    type: 'single',
    prompt: 'Which routing protocol could NOT correctly carry a VLSM design?',
    options: [
      { id: 'a', label: 'OSPF' },
      { id: 'b', label: 'RIPv1' },
      { id: 'c', label: 'BGP' },
      { id: 'd', label: 'EIGRP' },
    ],
    answer: 'b',
    explanation:
      'RIPv1 is classful: it does not send the subnet mask with routes, so it cannot describe variable-length subnets. The others are classless.',
    tags: ['vlsm', 'routing'],
    difficulty: 'stretch',
  },
  {
    id: 'vlsm-home-clash',
    type: 'single',
    prompt:
      'A company numbers its head-office LAN 192.168.1.0/24. Remote workers on VPN report they cannot reach head-office servers from home. What is a likely cause?',
    options: [
      {
        id: 'a',
        label:
          'Many home routers use 192.168.1.0/24 too, so the laptop treats head-office addresses as local and never sends them into the VPN',
      },
      { id: 'b', label: 'Private addresses cannot be used over VPNs' },
      { id: 'c', label: 'The VPN only supports /16 networks' },
    ],
    answer: 'a',
    explanation:
      'The local-vs-remote decision picks the directly connected home network. Corporate plans should avoid common home ranges (and overlaps generally).',
    tags: ['vlsm', 'design', 'troubleshooting'],
    difficulty: 'core',
  },
  {
    id: 'vlsm-evidence',
    type: 'multi',
    prompt:
      'During a network security assessment, which of these show that the IP addressing is well governed? Select all that apply.',
    options: [
      { id: 'a', label: 'An IPAM system reconciled with the subnets actually present in routing tables' },
      { id: 'b', label: 'Each security zone mapped to defined, contiguous address blocks' },
      { id: 'c', label: 'A spreadsheet last edited several years ago' },
      { id: 'd', label: 'New subnets allocated through change management' },
    ],
    answer: ['a', 'b', 'd'],
    explanation:
      'An authoritative, reconciled record, zone-aligned blocks and controlled allocation are signs of good governance. A stale spreadsheet is evidence of the opposite.',
    tags: ['vlsm', 'governance'],
    difficulty: 'foundation',
  },
  {
    id: 'vlsm-spare',
    type: 'input',
    prompt: 'A subnet for 20 hosts is allocated as a /27. How many usable addresses are left spare?',
    accept: ['10'],
    format: 'number',
    explanation: 'A /27 has 30 usable addresses; 30 − 20 = 10 spare for growth.',
    tags: ['vlsm'],
    difficulty: 'foundation',
  },
];
