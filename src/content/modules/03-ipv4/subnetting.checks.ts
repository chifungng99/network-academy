import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 03-ipv4/subnetting. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sn-network-26',
    type: 'input',
    prompt: 'What is the network address of 192.168.40.150/26?',
    accept: ['192.168.40.128'],
    format: 'ipv4',
    explanation: 'Block size 64 in the 4th octet: 0, 64, 128, 192. 150 falls in the block starting at 128.',
    tags: ['subnetting'],
    objectives: ['ccna2:1.3'],
    difficulty: 'foundation',
  },
  {
    id: 'sn-broadcast-28',
    type: 'input',
    prompt: 'What is the broadcast address of 10.1.1.37/28?',
    accept: ['10.1.1.47'],
    format: 'ipv4',
    explanation: 'Block size 16: …32, 48… 37 is in 32–47, so the broadcast is 10.1.1.47.',
    tags: ['subnetting'],
    difficulty: 'foundation',
  },
  {
    id: 'sn-last-host-20',
    type: 'input',
    prompt: 'What is the last usable host address in 172.20.77.9/20?',
    accept: ['172.20.79.254'],
    format: 'ipv4',
    explanation:
      'Block size 16 in the 3rd octet: …64, 80… 77 is in 64–79. Network 172.20.64.0, broadcast 172.20.79.255, so the last host is 172.20.79.254.',
    tags: ['subnetting'],
    objectives: ['ccna2:1.3', 'np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'sn-first-host-21',
    type: 'input',
    prompt: 'What is the first usable host address in 10.99.13.200/21?',
    accept: ['10.99.8.1'],
    format: 'ipv4',
    explanation:
      '/21 → mask 255.255.248.0, block size 8 in the 3rd octet: 0, 8, 16… 13 is in 8–15, so the network is 10.99.8.0 and the first host 10.99.8.1.',
    tags: ['subnetting'],
    difficulty: 'core',
  },
  {
    id: 'sn-same-subnet',
    type: 'single',
    prompt: 'With mask 255.255.255.224, are 192.168.5.60 and 192.168.5.66 on the same subnet?',
    options: [
      { id: 'yes', label: 'Yes' },
      { id: 'no', label: 'No — .60 is in .32–.63 and .66 is in .64–.95' },
    ],
    answer: 'no',
    explanation: 'Block size 32. The boundary at .64 separates them, so traffic between them must be routed.',
    tags: ['subnetting', 'local-vs-remote'],
    difficulty: 'core',
  },
  {
    id: 'sn-subnets-needed',
    type: 'single',
    prompt:
      'You must divide 192.168.50.0/24 into at least 10 equal subnets, as large as possible. Which prefix do you use?',
    options: [
      { id: '27', label: '/27' },
      { id: '28', label: '/28' },
      { id: '29', label: '/29' },
      { id: '26', label: '/26' },
    ],
    answer: '28',
    explanation: '2³ = 8 is too few; 2⁴ = 16 ≥ 10, so borrow 4 bits: /24 + 4 = /28 (16 subnets of 14 hosts).',
    tags: ['subnetting', 'design'],
    objectives: ['np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'sn-hosts-needed',
    type: 'single',
    prompt: 'Each subnet must hold up to 120 hosts. What is the longest prefix (smallest subnet) that works?',
    options: [
      { id: '24', label: '/24' },
      { id: '25', label: '/25' },
      { id: '26', label: '/26' },
      { id: '27', label: '/27' },
    ],
    answer: '25',
    explanation: '/26 gives only 62 usable addresses. /25 gives 2⁷ − 2 = 126 ≥ 120.',
    tags: ['subnetting', 'design'],
    difficulty: 'foundation',
  },
  {
    id: 'sn-valid-host-23',
    type: 'single',
    prompt:
      'An engineer says 10.0.1.0 cannot be assigned to a host because “.0 addresses are always network addresses”. The subnet is 10.0.0.0/23. Are they right?',
    options: [
      {
        id: 'a',
        label: 'No — 10.0.0.0/23 spans 10.0.0.0–10.0.1.255, so 10.0.1.0 is an ordinary host address',
      },
      { id: 'b', label: 'Yes — any address ending in .0 is a network address' },
    ],
    answer: 'a',
    explanation:
      'Only the first address of the subnet (10.0.0.0) is the network address. With /23 the subnet spans two “/24s”, and 10.0.1.0 lies in the middle.',
    tags: ['subnetting'],
    difficulty: 'stretch',
  },
  {
    id: 'sn-borrow-count',
    type: 'input',
    prompt: 'How many /27 subnets fit inside a /22?',
    accept: ['32'],
    format: 'number',
    explanation: '27 − 22 = 5 bits borrowed → 2⁵ = 32 subnets.',
    tags: ['subnetting'],
    difficulty: 'core',
  },
  {
    id: 'sn-why',
    type: 'multi',
    prompt:
      'Which are genuine benefits of dividing a large flat network into subnets? Select all that apply.',
    options: [
      { id: 'a', label: 'Smaller broadcast domains' },
      { id: 'b', label: 'A routed boundary where traffic between groups can be filtered' },
      { id: 'c', label: 'Traffic between subnets is automatically encrypted' },
      { id: 'd', label: 'Cleaner organisation and routing (e.g. a block per site)' },
      { id: 'e', label: 'Hosts no longer need default gateways' },
    ],
    answer: ['a', 'b', 'd'],
    explanation:
      'Subnetting reduces broadcast scope, creates enforcement points and organises addressing. It encrypts nothing, and hosts need a gateway even more, to reach the other subnets.',
    tags: ['subnetting', 'segmentation'],
    difficulty: 'foundation',
  },
];
