import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 03-ipv4/addresses-masks-cidr. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'amc-prefix-of-mask',
    type: 'input',
    prompt: 'What prefix length is the mask 255.255.240.0? Answer like /24.',
    accept: ['/20', '20'],
    explanation: '255.255 = 16 ones; 240 = 11110000 = 4 more. 16 + 4 = /20.',
    tags: ['masks'],
    objectives: ['ccna2:1.3'],
    difficulty: 'foundation',
  },
  {
    id: 'amc-mask-of-prefix',
    type: 'input',
    prompt: 'Write /28 as a dotted-decimal mask.',
    accept: ['255.255.255.240'],
    format: 'ipv4',
    explanation: '24 ones fill three octets (255.255.255); the remaining 4 ones make 11110000 = 240.',
    tags: ['masks'],
    difficulty: 'foundation',
  },
  {
    id: 'amc-network',
    type: 'input',
    prompt: 'What is the network address of 10.20.30.200/27?',
    accept: ['10.20.30.192'],
    format: 'ipv4',
    explanation:
      '/27 → block size 32 in the last octet: …160, 192, 224. 200 falls in the block starting at 192.',
    tags: ['subnetting'],
    objectives: ['ccna2:1.3', 'np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'amc-broadcast',
    type: 'input',
    prompt: 'What is the broadcast address of 172.16.5.10/23?',
    accept: ['172.16.5.255'],
    format: 'ipv4',
    explanation:
      '/23 → mask 255.255.254.0, block size 2 in the third octet. 5 is in the block 4–5, so the network is 172.16.4.0 and the broadcast is 172.16.5.255.',
    tags: ['subnetting'],
    objectives: ['ccna2:1.3'],
    difficulty: 'stretch',
  },
  {
    id: 'amc-usable',
    type: 'single',
    prompt: 'How many usable host addresses are in a /29?',
    options: [
      { id: 'a', label: '6' },
      { id: 'b', label: '8' },
      { id: 'c', label: '14' },
      { id: 'd', label: '30' },
    ],
    answer: 'a',
    explanation: '32 − 29 = 3 host bits → 2³ = 8 addresses, minus the network and broadcast addresses = 6.',
    tags: ['subnetting'],
    difficulty: 'foundation',
  },
  {
    id: 'amc-assignable',
    type: 'multi',
    prompt: 'Which of these could be assigned to a host in 192.168.50.0/26? Select all that apply.',
    options: [
      { id: '0', label: '192.168.50.0' },
      { id: '1', label: '192.168.50.1' },
      { id: '62', label: '192.168.50.62' },
      { id: '63', label: '192.168.50.63' },
      { id: '64', label: '192.168.50.64' },
    ],
    answer: ['1', '62'],
    explanation:
      'The subnet runs .0–.63: .0 is the network address, .63 the broadcast, and .64 belongs to the next subnet. .1–.62 are usable.',
    tags: ['subnetting'],
    objectives: ['np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'amc-31',
    type: 'single',
    prompt: 'A network engineer addresses a router-to-router link as 10.0.0.0/31. Is this valid?',
    options: [
      { id: 'a', label: 'Yes — on point-to-point links both addresses of a /31 are usable (RFC 3021)' },
      { id: 'b', label: 'No — a /31 has no usable hosts because of the network and broadcast addresses' },
      { id: 'c', label: 'Only for IPv6' },
    ],
    answer: 'a',
    explanation:
      'With exactly two devices on a link, a network and broadcast address are unnecessary. RFC 3021 lets both addresses of a /31 be used, which saves half the addresses compared with /30. Cisco IOS supports it.',
    tags: ['subnetting'],
    difficulty: 'stretch',
  },
  {
    id: 'amc-classful',
    type: 'single',
    prompt:
      'A colleague says “10.50.0.0 is a Class A address, so its mask is 255.0.0.0.” What is the best response?',
    options: [
      { id: 'a', label: 'Correct — the first octet determines the mask' },
      {
        id: 'b',
        label:
          'Its historical class is A, but modern networks are classless: the mask is whatever is configured (e.g. /24)',
      },
      { id: 'c', label: '10.50.0.0 is a Class B address' },
    ],
    answer: 'b',
    explanation:
      'Classful addressing was replaced by CIDR in 1993. 10.0.0.0/8 is often split into many /24s or smaller — the configured mask is what counts.',
    tags: ['cidr'],
    objectives: ['np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'amc-interface',
    type: 'single',
    prompt: 'A router has four configured interfaces. How many IPv4 addresses does it have?',
    options: [
      { id: 'a', label: 'One — IP addresses identify devices' },
      { id: 'b', label: 'At least four — one per configured interface' },
      { id: 'c', label: 'None — routers only use MAC addresses' },
    ],
    answer: 'b',
    explanation:
      'IP addresses belong to interfaces. Each routed interface has its own address in its own subnet (and loopback interfaces add more).',
    tags: ['addressing'],
    difficulty: 'foundation',
  },
];
