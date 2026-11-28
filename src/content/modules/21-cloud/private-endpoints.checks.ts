import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 21-cloud/private-endpoints. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'pe-what',
    type: 'single',
    prompt: 'What does an interface endpoint (PrivateLink) or Azure private endpoint create?',
    options: [
      {
        id: 'a',
        label: 'A network interface with a private IP in your subnet that leads to the service',
      },
      {
        id: 'b',
        label: 'A public IP for the service',
      },
      {
        id: 'c',
        label: 'A new VPC',
      },
      {
        id: 'd',
        label: 'A VPN tunnel',
      },
    ],
    answer: 'a',
    explanation: 'The service becomes reachable at a private address inside your network.',
    tags: ['cloud', 'private-endpoint'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pe-why',
    type: 'multi',
    prompt: 'Why use a private endpoint for a storage service? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'Traffic doesn’t cross the internet',
      },
      {
        id: 'b',
        label: 'It avoids NAT gateway data charges',
      },
      {
        id: 'c',
        label: 'On-premises servers can reach it over VPN or dedicated links',
      },
      {
        id: 'd',
        label: 'It makes DNS unnecessary',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'DNS is essential: the service name must resolve to the private IP.',
    tags: ['cloud', 'private-endpoint'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pe-dns',
    type: 'single',
    prompt:
      'After creating a private endpoint, the app still connects to the service’s public address. What should you check first?',
    options: [
      {
        id: 'a',
        label: 'DNS — whether the name resolves to the private IP',
      },
      {
        id: 'b',
        label: 'The NAT gateway’s size',
      },
      {
        id: 'c',
        label: 'The internet gateway',
      },
      {
        id: 'd',
        label: 'STP',
      },
    ],
    answer: 'a',
    explanation: 'Private DNS zones make the normal name resolve to the endpoint.',
    tags: ['cloud', 'private-endpoint', 'dns'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pe-gw',
    type: 'single',
    prompt: 'How does an AWS gateway endpoint (for S3) differ from an interface endpoint?',
    options: [
      {
        id: 'a',
        label: 'It adds a route to the route table instead of an interface',
      },
      {
        id: 'b',
        label: 'It uses the internet',
      },
      {
        id: 'c',
        label: 'It needs a public IP',
      },
      {
        id: 'd',
        label: 'It works for every service',
      },
    ],
    answer: 'a',
    explanation: 'Gateway endpoints exist only for S3 and DynamoDB and use route-table entries.',
    tags: ['cloud', 'private-endpoint'],
    objectives: ['np009:1.3'],
    difficulty: 'stretch',
  },
  {
    id: 'pe-lock',
    type: 'single',
    prompt:
      'A database should accept connections only from your network, never from the internet. With private endpoints, what can you do?',
    options: [
      {
        id: 'a',
        label: 'Restrict the service to accept traffic only through your endpoints',
      },
      {
        id: 'b',
        label: 'Give it two public IPs',
      },
      {
        id: 'c',
        label: 'Remove the route table',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'a',
    explanation: 'Removing public access eliminates its internet exposure.',
    tags: ['cloud', 'private-endpoint'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pe-split',
    type: 'single',
    prompt:
      'The same service name resolves to 10.0.2.50 inside the VPC and to a public address elsewhere. What is this called?',
    options: [
      {
        id: 'a',
        label: 'Split-horizon DNS',
      },
      {
        id: 'b',
        label: 'DNS spoofing',
      },
      {
        id: 'c',
        label: 'Round robin',
      },
      {
        id: 'd',
        label: 'Anycast',
      },
    ],
    answer: 'a',
    explanation: 'Private zones answer inside the network; public DNS answers everyone else.',
    tags: ['cloud', 'dns'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pe-onprem',
    type: 'single',
    prompt: 'On-premises clients can’t resolve the endpoint’s private name. What is needed?',
    options: [
      {
        id: 'a',
        label: 'Their DNS servers forward the zone to the cloud’s resolver',
      },
      {
        id: 'b',
        label: 'A NAT gateway',
      },
      {
        id: 'c',
        label: 'A public IP on the endpoint',
      },
      {
        id: 'd',
        label: 'A peering',
      },
    ],
    answer: 'a',
    explanation: 'Conditional forwarding to Route 53 Resolver or Azure DNS Private Resolver endpoints.',
    tags: ['cloud', 'dns'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'pe-svcep',
    type: 'single',
    prompt: 'Microsoft now recommends which over Azure service endpoints?',
    options: [
      {
        id: 'a',
        label: 'Private Link and private endpoints',
      },
      {
        id: 'b',
        label: 'Public IPs',
      },
      {
        id: 'c',
        label: 'NAT Gateway',
      },
      {
        id: 'd',
        label: 'VPN Gateway',
      },
    ],
    answer: 'a',
    explanation: 'Private endpoints give the service a private IP in your VNet.',
    tags: ['cloud', 'private-endpoint', 'azure'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
];
