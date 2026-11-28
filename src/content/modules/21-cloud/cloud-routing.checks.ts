import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 21-cloud/cloud-routing. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'cr-usable',
    type: 'input',
    prompt: 'How many usable addresses does a /24 subnet in AWS or Azure have?',
    accept: ['251'],
    format: 'text',
    explanation:
      '256 minus the five reserved addresses: the network address, three for the provider (router, DNS, future use) and the last.',
    tags: ['cloud', 'subnetting'],
    placeholder: 'a number',
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cr-public',
    type: 'single',
    prompt: 'What makes an AWS subnet public?',
    options: [
      {
        id: 'a',
        label: 'Its name',
      },
      {
        id: 'b',
        label: 'A route table that sends 0.0.0.0/0 to an internet gateway',
      },
      {
        id: 'c',
        label: 'A security group',
      },
      {
        id: 'd',
        label: 'Being in the first availability zone',
      },
    ],
    answer: 'b',
    explanation: 'Public or private is a routing decision.',
    tags: ['cloud', 'routing'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cr-local',
    type: 'single',
    prompt: 'Two subnets in the same VPC can reach each other without any routes being added. Why?',
    options: [
      {
        id: 'a',
        label: 'Every route table contains the local route for the VPC range',
      },
      {
        id: 'b',
        label: 'They share a switch',
      },
      {
        id: 'c',
        label: 'Peering is automatic',
      },
      {
        id: 'd',
        label: 'The NAT gateway forwards it',
      },
    ],
    answer: 'a',
    explanation: 'The local route covers the whole VPC and can’t be removed.',
    tags: ['cloud', 'routing'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cr-lpm',
    type: 'single',
    prompt:
      'A route table has 0.0.0.0/0 → NAT gateway and 10.1.0.0/16 → peering. Where does a packet to 10.1.0.40 go?',
    options: [
      {
        id: 'a',
        label: 'The NAT gateway',
      },
      {
        id: 'b',
        label: 'The peering connection',
      },
      {
        id: 'c',
        label: 'Both',
      },
      {
        id: 'd',
        label: 'It is dropped',
      },
    ],
    answer: 'b',
    explanation: 'Longest prefix match: /16 beats /0.',
    tags: ['cloud', 'routing'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cr-reply',
    type: 'single',
    prompt:
      'The public subnet’s default route to the internet gateway is deleted. An internet client connects to the web server’s public IP. What happens?',
    options: [
      {
        id: 'a',
        label: 'The request is refused at the internet gateway',
      },
      {
        id: 'b',
        label: 'The request arrives but the reply has no route, so the client times out',
      },
      {
        id: 'c',
        label: 'It works',
      },
      {
        id: 'd',
        label: 'Traffic goes through the NAT gateway',
      },
    ],
    answer: 'b',
    explanation: 'The internet gateway still delivers inbound to the public IP; the reply needs the route.',
    tags: ['cloud', 'routing'],
    objectives: ['np009:1.3'],
    difficulty: 'stretch',
  },
  {
    id: 'cr-private',
    type: 'single',
    prompt: 'What does a private subnet’s default route usually point to?',
    options: [
      {
        id: 'a',
        label: 'An internet gateway',
      },
      {
        id: 'b',
        label: 'A NAT gateway',
      },
      {
        id: 'c',
        label: 'Nothing — private subnets have no routes at all',
      },
      {
        id: 'd',
        label: 'A peering connection',
      },
    ],
    answer: 'b',
    explanation: 'Outbound-only access through a NAT gateway in a public subnet.',
    tags: ['cloud', 'routing'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cr-udr',
    type: 'single',
    prompt: 'In Azure, how do you send all of a subnet’s outbound traffic through a firewall appliance?',
    options: [
      {
        id: 'a',
        label: 'A user-defined route with the appliance as next hop',
      },
      {
        id: 'b',
        label: 'An NSG rule',
      },
      {
        id: 'c',
        label: 'A private endpoint',
      },
      {
        id: 'd',
        label: 'A peering',
      },
    ],
    answer: 'a',
    explanation: 'UDRs override Azure’s system routes.',
    tags: ['cloud', 'routing', 'azure'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cr-small',
    type: 'input',
    prompt: 'How many usable addresses does the smallest AWS subnet, a /28, have?',
    accept: ['11'],
    format: 'text',
    explanation: '16 addresses minus 5 reserved.',
    tags: ['cloud', 'subnetting'],
    placeholder: 'a number',
    objectives: ['np009:1.3'],
    difficulty: 'stretch',
  },
];
