import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 21-cloud/peering-transit. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'pt-overlap',
    type: 'single',
    prompt: 'Why can’t VPC 10.0.0.0/16 be peered with another VPC using 10.0.0.0/16?',
    options: [
      {
        id: 'a',
        label: 'Routing couldn’t tell the two ranges apart',
      },
      {
        id: 'b',
        label: 'Peering only works between regions',
      },
      {
        id: 'c',
        label: 'It needs a NAT gateway',
      },
      {
        id: 'd',
        label: 'It can — overlap is fine',
      },
    ],
    answer: 'a',
    explanation: 'Peered ranges must not overlap.',
    tags: ['cloud', 'vpc-peering'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pt-transitive',
    type: 'single',
    prompt: 'VPC A peers with B, and B with C. Can A reach C?',
    options: [
      {
        id: 'a',
        label: 'Yes, through B',
      },
      {
        id: 'b',
        label: 'No — peering is not transitive',
      },
      {
        id: 'c',
        label: 'Only for ICMP',
      },
      {
        id: 'd',
        label: 'Yes, if B has a NAT gateway',
      },
    ],
    answer: 'b',
    explanation: 'Every pair that needs to talk needs its own peering (or a transit hub).',
    tags: ['cloud', 'vpc-peering'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pt-return',
    type: 'single',
    prompt:
      'After peering two AWS VPCs and adding a route in VPC A only, requests from B to A arrive but no replies return. Why?',
    options: [
      {
        id: 'a',
        label: 'VPC A has no route back to VPC B',
      },
      {
        id: 'b',
        label: 'Peering is encrypted',
      },
      {
        id: 'c',
        label: 'NACLs are stateful',
      },
      {
        id: 'd',
        label: 'The ranges overlap',
      },
    ],
    answer: 'a',
    explanation: 'Routes are needed on both sides.',
    tags: ['cloud', 'vpc-peering', 'routing'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pt-mesh',
    type: 'input',
    prompt: 'How many peering connections does a full mesh of 10 VPCs need?',
    accept: ['45'],
    format: 'text',
    explanation: 'n(n−1)/2 = 10 × 9 / 2.',
    tags: ['cloud', 'vpc-peering'],
    placeholder: 'a number',
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pt-tgw',
    type: 'single',
    prompt:
      'An organisation has 40 VPCs and two VPN sites that all need controlled connectivity. What fits best?',
    options: [
      {
        id: 'a',
        label: 'A full mesh of peerings',
      },
      {
        id: 'b',
        label: 'A transit gateway (or Azure hub / Virtual WAN)',
      },
      {
        id: 'c',
        label: 'Internet gateways',
      },
      {
        id: 'd',
        label: 'Private endpoints',
      },
    ],
    answer: 'b',
    explanation: 'Hub-and-spoke with central route tables scales; 780 peerings don’t.',
    tags: ['cloud', 'transit-gateway'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pt-path',
    type: 'single',
    prompt: 'Traffic over a peering connection travels…',
    options: [
      {
        id: 'a',
        label: 'Over the public internet, encrypted',
      },
      {
        id: 'b',
        label: 'Over the provider’s private backbone using private addresses',
      },
      {
        id: 'c',
        label: 'Through the NAT gateway',
      },
      {
        id: 'd',
        label: 'Through on-premises routers',
      },
    ],
    answer: 'b',
    explanation: 'Peering never touches the internet.',
    tags: ['cloud', 'vpc-peering'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pt-sg',
    type: 'single',
    prompt:
      'Peering is set up with routes on both sides, but connections are refused at the server. What else is needed?',
    options: [
      {
        id: 'a',
        label: 'Security group/NSG rules allowing the peer’s range',
      },
      {
        id: 'b',
        label: 'A second peering',
      },
      {
        id: 'c',
        label: 'A public IP',
      },
      {
        id: 'd',
        label: 'A NAT gateway',
      },
    ],
    answer: 'a',
    explanation: 'Peering provides a path, not permission.',
    tags: ['cloud', 'vpc-peering', 'security-group'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pt-inspect',
    type: 'single',
    prompt: 'Which design makes it easy to route traffic between VPCs through central firewall appliances?',
    options: [
      {
        id: 'a',
        label: 'Direct peerings',
      },
      {
        id: 'b',
        label: 'A transit hub',
      },
      {
        id: 'c',
        label: 'Gateway endpoints',
      },
      {
        id: 'd',
        label: 'Elastic IPs',
      },
    ],
    answer: 'b',
    explanation: 'The hub’s route tables can steer traffic through an inspection VPC.',
    tags: ['cloud', 'transit-gateway'],
    objectives: ['np009:1.3'],
    difficulty: 'stretch',
  },
];
