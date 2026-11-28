import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 15-firewalls/segmentation. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sg-flat',
    type: 'single',
    prompt: 'What is the main risk of a flat network?',
    options: [
      {
        id: 'a',
        label: 'Too many broadcasts',
      },
      {
        id: 'b',
        label: 'One compromised device can reach and attack everything else',
      },
      {
        id: 'c',
        label: 'It needs more IP addresses',
      },
      {
        id: 'd',
        label: 'It can’t use DHCP',
      },
    ],
    answer: 'b',
    explanation: 'Segmentation contains compromises.',
    tags: ['segmentation'],
    objectives: ['np009:4.1'],
    difficulty: 'foundation',
  },
  {
    id: 'sg-vlan',
    type: 'single',
    prompt: 'Are VLANs on their own a security control?',
    options: [
      {
        id: 'a',
        label: 'Yes, fully',
      },
      {
        id: 'b',
        label:
          'No — they separate traffic, but if the router between them routes everything, any host can reach any other',
      },
      {
        id: 'c',
        label: 'Only for IPv6',
      },
      {
        id: 'd',
        label: 'Only with STP',
      },
    ],
    answer: 'b',
    explanation: 'The filtering between segments makes it segmentation.',
    tags: ['segmentation', 'vlan'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'sg-micro',
    type: 'single',
    prompt: 'What is microsegmentation?',
    options: [
      {
        id: 'a',
        label: 'Using /30 subnets',
      },
      {
        id: 'b',
        label:
          'Enforcing policy at each workload (host, hypervisor or cloud security group), often by labels',
      },
      {
        id: 'c',
        label: 'Splitting VLANs',
      },
      {
        id: 'd',
        label: 'A type of NAT',
      },
    ],
    answer: 'b',
    explanation: 'Workload-to-workload control.',
    tags: ['segmentation'],
    objectives: ['np009:1.8'],
    difficulty: 'core',
  },
  {
    id: 'sg-zt',
    type: 'single',
    prompt: 'Which principle does Zero Trust (NIST SP 800-207) add?',
    options: [
      {
        id: 'a',
        label: 'Trust everything inside',
      },
      {
        id: 'b',
        label: 'No implicit trust from network location — every flow is allowed explicitly',
      },
      {
        id: 'c',
        label: 'Use only VPNs',
      },
      {
        id: 'd',
        label: 'Disable firewalls',
      },
    ],
    answer: 'b',
    explanation: 'Segmentation is one of its building blocks.',
    tags: ['segmentation', 'zero-trust'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'sg-plan',
    type: 'order',
    prompt: 'Put the steps of a segmentation project in order.',
    items: [
      {
        id: 'a',
        label: 'Inventory and classify systems',
      },
      {
        id: 'b',
        label: 'Map the flows actually needed',
      },
      {
        id: 'c',
        label: 'Group systems into zones',
      },
      {
        id: 'd',
        label: 'Write default-deny policy between zones',
      },
      {
        id: 'e',
        label: 'Monitor, then enforce',
      },
    ],
    answer: ['a', 'b', 'c', 'd', 'e'],
    explanation: 'Flows come from logs or flow data, not memory.',
    tags: ['segmentation'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'sg-test',
    type: 'single',
    prompt: 'How do you verify segmentation during an assessment?',
    options: [
      {
        id: 'a',
        label: 'Read the network diagram',
      },
      {
        id: 'b',
        label: 'Test from each segment: can it reach management interfaces, backups, OT, other zones?',
      },
      {
        id: 'c',
        label: 'Count the VLANs',
      },
      {
        id: 'd',
        label: 'Check the DHCP scopes',
      },
    ],
    answer: 'b',
    explanation: 'Diagrams describe intent; tests show reality.',
    tags: ['segmentation', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'sg-mgmt',
    type: 'single',
    prompt: 'Where should switch, hypervisor and backup management interfaces be reachable from?',
    options: [
      {
        id: 'a',
        label: 'Everywhere inside',
      },
      {
        id: 'b',
        label: 'Only a dedicated management network or admin jump hosts',
      },
      {
        id: 'c',
        label: 'The guest Wi-Fi',
      },
      {
        id: 'd',
        label: 'The internet, over HTTPS',
      },
    ],
    answer: 'b',
    explanation: 'A common Essential Eight-aligned recommendation.',
    tags: ['segmentation', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'sg-flows',
    type: 'single',
    prompt: 'Where should the list of required flows between zones come from?',
    options: [
      {
        id: 'a',
        label: 'Memory',
      },
      {
        id: 'b',
        label: 'Firewall logs and flow data (NetFlow/IPFIX), confirmed with system owners',
      },
      {
        id: 'c',
        label: 'The vendor’s defaults',
      },
      {
        id: 'd',
        label: 'The DHCP server',
      },
    ],
    answer: 'b',
    explanation: 'Real traffic, then owner sign-off.',
    tags: ['segmentation'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
];
