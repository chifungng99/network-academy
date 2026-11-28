import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 21-cloud/hybrid. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'hy-fast',
    type: 'single',
    prompt: 'A team needs connectivity to the cloud by this afternoon. Which option?',
    options: [
      {
        id: 'a',
        label: 'Site-to-site VPN',
      },
      {
        id: 'b',
        label: 'Direct Connect / ExpressRoute',
      },
      {
        id: 'c',
        label: 'Peering',
      },
      {
        id: 'd',
        label: 'A private endpoint',
      },
    ],
    answer: 'a',
    explanation: 'A VPN takes minutes; a dedicated circuit takes weeks.',
    tags: ['cloud', 'hybrid', 'vpn'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'hy-predict',
    type: 'single',
    prompt: 'A company moves 50 TB a month and needs predictable latency to the cloud. Which option?',
    options: [
      {
        id: 'a',
        label: 'Site-to-site VPN',
      },
      {
        id: 'b',
        label: 'A dedicated connection: Direct Connect or ExpressRoute',
      },
      {
        id: 'c',
        label: 'Internet gateway',
      },
      {
        id: 'd',
        label: 'NAT gateway',
      },
    ],
    answer: 'b',
    explanation: 'Private circuits give predictable performance and cheaper bulk transfer.',
    tags: ['cloud', 'hybrid'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'hy-encrypt',
    type: 'single',
    prompt: 'Is traffic over Direct Connect or ExpressRoute encrypted by default?',
    options: [
      {
        id: 'a',
        label: 'Yes, always',
      },
      {
        id: 'b',
        label: 'No — it is private but not encrypted; add IPsec or MACsec if needed',
      },
      {
        id: 'c',
        label: 'Only HTTP traffic',
      },
      {
        id: 'd',
        label: 'Only in Azure',
      },
    ],
    answer: 'b',
    explanation: 'Private is not the same as secret.',
    tags: ['cloud', 'hybrid'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'hy-bgp',
    type: 'single',
    prompt: 'Which protocol normally exchanges routes over hybrid connections, enabling automatic failover?',
    options: [
      {
        id: 'a',
        label: 'OSPF',
      },
      {
        id: 'b',
        label: 'BGP',
      },
      {
        id: 'c',
        label: 'RIP',
      },
      {
        id: 'd',
        label: 'STP',
      },
    ],
    answer: 'b',
    explanation: 'BGP advertises prefixes both ways; route propagation installs them in VPC route tables.',
    tags: ['cloud', 'hybrid', 'bgp'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'hy-tunnels',
    type: 'single',
    prompt: 'An AWS site-to-site VPN connection provides two tunnels. Why configure both on your router?',
    options: [
      {
        id: 'a',
        label: 'So maintenance or failure of one endpoint doesn’t cut you off',
      },
      {
        id: 'b',
        label: 'To double encryption',
      },
      {
        id: 'c',
        label: 'Because one carries only replies',
      },
      {
        id: 'd',
        label: 'It isn’t necessary',
      },
    ],
    answer: 'a',
    explanation: 'The two tunnels terminate on different AWS endpoints for redundancy.',
    tags: ['cloud', 'hybrid', 'vpn'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'hy-backup',
    type: 'single',
    prompt: 'What is a common, cost-effective way to back up a dedicated cloud connection?',
    options: [
      {
        id: 'a',
        label: 'A site-to-site VPN, with BGP moving traffic over on failure',
      },
      {
        id: 'b',
        label: 'A second NAT gateway',
      },
      {
        id: 'c',
        label: 'Peering',
      },
      {
        id: 'd',
        label: 'A larger security group',
      },
    ],
    answer: 'a',
    explanation: 'When the circuit fails, BGP withdraws its routes and the VPN takes over.',
    tags: ['cloud', 'hybrid', 'high-availability'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'hy-overlap',
    type: 'single',
    prompt:
      'On-premises uses 10.0.0.0/16 and the new VPC was created with 10.0.0.0/16. What problem follows?',
    options: [
      {
        id: 'a',
        label: 'The networks can’t be routed to each other',
      },
      {
        id: 'b',
        label: 'None',
      },
      {
        id: 'c',
        label: 'Only DNS breaks',
      },
      {
        id: 'd',
        label: 'The VPN encrypts twice',
      },
    ],
    answer: 'a',
    explanation:
      'Overlapping ranges can’t be connected by routing; plan cloud addressing with the enterprise IP plan.',
    tags: ['cloud', 'hybrid'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'hy-path',
    type: 'order',
    prompt: 'Order the path of a packet from an on-premises PC to a cloud server over a site-to-site VPN.',
    items: [
      {
        id: 'a',
        label: 'On-premises router routes it to the tunnel',
      },
      {
        id: 'b',
        label: 'IPsec encrypts it',
      },
      {
        id: 'c',
        label: 'It crosses the internet',
      },
      {
        id: 'd',
        label: 'The cloud VPN gateway decrypts it',
      },
      {
        id: 'e',
        label: 'The VPC delivers it to the server, through its security group',
      },
    ],
    answer: ['a', 'b', 'c', 'd', 'e'],
    explanation: 'Routed into the tunnel, encrypted, carried, decrypted, then filtered and delivered.',
    tags: ['cloud', 'hybrid', 'vpn'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
];
