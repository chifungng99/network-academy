import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 21-cloud/gateways. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'gw-see',
    type: 'single',
    prompt:
      'A web server has public IP 203.0.113.10 and private IP 10.0.1.10. Which address does its operating system show on its interface?',
    options: [
      {
        id: 'a',
        label: '203.0.113.10',
      },
      {
        id: 'b',
        label: '10.0.1.10',
      },
      {
        id: 'c',
        label: 'Both',
      },
      {
        id: 'd',
        label: 'Neither',
      },
    ],
    answer: 'b',
    explanation: 'The public address lives in the internet gateway, which translates one-to-one.',
    tags: ['cloud', 'internet-gateway'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'gw-reach',
    type: 'multi',
    prompt: 'What must be in place for an instance to be reachable from the internet? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'A public IP',
      },
      {
        id: 'b',
        label: 'A route to the internet gateway in its subnet',
      },
      {
        id: 'c',
        label: 'Security group and NACL rules allowing the traffic',
      },
      {
        id: 'd',
        label: 'A NAT gateway',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'A NAT gateway is for outbound-only access.',
    tags: ['cloud', 'internet-gateway'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'gw-nat-in',
    type: 'single',
    prompt: 'Can a server on the internet start a connection to a private instance through a NAT gateway?',
    options: [
      {
        id: 'a',
        label: 'Yes, on any port',
      },
      {
        id: 'b',
        label: 'No — the NAT gateway only translates connections started from inside',
      },
      {
        id: 'c',
        label: 'Yes, if it knows the private IP',
      },
      {
        id: 'd',
        label: 'Only over UDP',
      },
    ],
    answer: 'b',
    explanation: 'There is no mapping for an unsolicited inbound connection.',
    tags: ['cloud', 'nat-gateway'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'gw-where',
    type: 'single',
    prompt: 'Where does a NAT gateway sit?',
    options: [
      {
        id: 'a',
        label: 'In the private subnet it serves',
      },
      {
        id: 'b',
        label: 'In a public subnet',
      },
      {
        id: 'c',
        label: 'On premises',
      },
      {
        id: 'd',
        label: 'In the peered VPC',
      },
    ],
    answer: 'b',
    explanation: 'It needs the public subnet’s route to the internet gateway.',
    tags: ['cloud', 'nat-gateway'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'gw-az',
    type: 'single',
    prompt: 'For resilience against the loss of an availability zone, how should NAT gateways be deployed?',
    options: [
      {
        id: 'a',
        label: 'One for the whole VPC',
      },
      {
        id: 'b',
        label: 'One per AZ, each private subnet routing to its own zone’s gateway',
      },
      {
        id: 'c',
        label: 'None',
      },
      {
        id: 'd',
        label: 'One per instance',
      },
    ],
    answer: 'b',
    explanation: 'A NAT gateway is zonal.',
    tags: ['cloud', 'nat-gateway', 'high-availability'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'gw-eip',
    type: 'single',
    prompt:
      'A partner’s firewall must allow your server’s public address, which must never change. What do you use?',
    options: [
      {
        id: 'a',
        label: 'An auto-assigned public IP',
      },
      {
        id: 'b',
        label: 'An elastic IP / static public IP',
      },
      {
        id: 'c',
        label: 'A private endpoint',
      },
      {
        id: 'd',
        label: 'The NAT gateway’s private IP',
      },
    ],
    answer: 'b',
    explanation: 'Auto-assigned public IPs can change on stop/start.',
    tags: ['cloud', 'internet-gateway'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'gw-pat',
    type: 'single',
    prompt:
      'Twenty private servers reach the internet through one NAT gateway. What kind of translation is this?',
    options: [
      {
        id: 'a',
        label: 'Static NAT',
      },
      {
        id: 'b',
        label: 'PAT — many addresses share one, distinguished by port',
      },
      {
        id: 'c',
        label: 'No translation',
      },
      {
        id: 'd',
        label: 'IPv6 translation',
      },
    ],
    answer: 'b',
    explanation: 'Like PAT on a router (Module 14).',
    tags: ['cloud', 'nat-gateway', 'pat'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'gw-cost',
    type: 'single',
    prompt: 'Why can heavy traffic from private servers to a cloud storage service become expensive?',
    options: [
      {
        id: 'a',
        label: 'NAT gateways charge per gigabyte processed',
      },
      {
        id: 'b',
        label: 'Storage refuses private traffic',
      },
      {
        id: 'c',
        label: 'The internet gateway charges per packet',
      },
      {
        id: 'd',
        label: 'Security groups charge per rule',
      },
    ],
    answer: 'a',
    explanation: 'Private endpoints avoid the NAT gateway for this traffic.',
    tags: ['cloud', 'nat-gateway'],
    objectives: ['np009:1.3'],
    difficulty: 'stretch',
  },
];
