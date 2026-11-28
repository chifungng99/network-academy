import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 21-cloud/cloud-lb-dns. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ld-l7',
    type: 'single',
    prompt:
      'Requests must be routed by URL path, with TLS terminated at the load balancer. Which AWS load balancer?',
    options: [
      {
        id: 'a',
        label: 'Application Load Balancer',
      },
      {
        id: 'b',
        label: 'Network Load Balancer',
      },
      {
        id: 'c',
        label: 'A NAT gateway',
      },
      {
        id: 'd',
        label: 'An internet gateway',
      },
    ],
    answer: 'a',
    explanation: 'ALB is Layer 7; NLB is Layer 4.',
    tags: ['cloud', 'load-balancer'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'ld-az',
    type: 'single',
    prompt: 'Where does a highly available public application place its load balancer and servers?',
    options: [
      {
        id: 'a',
        label: 'Load balancer in public subnets in two AZs; servers in private subnets',
      },
      {
        id: 'b',
        label: 'Everything in one public subnet',
      },
      {
        id: 'c',
        label: 'Servers with public IPs, no load balancer',
      },
      {
        id: 'd',
        label: 'The load balancer on premises',
      },
    ],
    answer: 'a',
    explanation: 'Only the load balancer is exposed; the servers have no public IPs.',
    tags: ['cloud', 'load-balancer'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'ld-sg',
    type: 'single',
    prompt: 'What should the web servers’ security group allow inbound?',
    options: [
      {
        id: 'a',
        label: 'HTTPS from the load balancer’s security group only',
      },
      {
        id: 'b',
        label: 'All traffic from 0.0.0.0/0',
      },
      {
        id: 'c',
        label: 'SSH from anywhere',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'a',
    explanation: 'Clients reach the servers only through the load balancer.',
    tags: ['cloud', 'load-balancer', 'security-group'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'ld-asg',
    type: 'single',
    prompt:
      'CPU load across the web tier stays above 70%. What adds servers automatically and registers them with the load balancer?',
    options: [
      {
        id: 'a',
        label: 'An auto scaling group / VM scale set',
      },
      {
        id: 'b',
        label: 'A NAT gateway',
      },
      {
        id: 'c',
        label: 'A private endpoint',
      },
      {
        id: 'd',
        label: 'A transit gateway',
      },
    ],
    answer: 'a',
    explanation: 'Elasticity in practice.',
    tags: ['cloud', 'elasticity'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'ld-alias',
    type: 'single',
    prompt: 'Why point a DNS name at a cloud load balancer with an alias record rather than an A record?',
    options: [
      {
        id: 'a',
        label: 'The load balancer’s addresses can change; the alias follows them',
      },
      {
        id: 'b',
        label: 'A records are slower',
      },
      {
        id: 'c',
        label: 'Aliases are encrypted',
      },
      {
        id: 'd',
        label: 'A records can’t hold IPv4',
      },
    ],
    answer: 'a',
    explanation: 'An alias resolves to the load balancer’s current addresses, even at the zone apex.',
    tags: ['cloud', 'dns'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'ld-private',
    type: 'single',
    prompt: 'A private DNS zone answers queries from…',
    options: [
      {
        id: 'a',
        label: 'Anyone on the internet',
      },
      {
        id: 'b',
        label: 'Only the VPCs/VNets it is attached to',
      },
      {
        id: 'c',
        label: 'Only on-premises clients',
      },
      {
        id: 'd',
        label: 'Only the provider',
      },
    ],
    answer: 'b',
    explanation: 'Used for internal names and private endpoints.',
    tags: ['cloud', 'dns'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'ld-failover',
    type: 'single',
    prompt:
      'A DNS failover record has a TTL of 300 seconds. The primary site fails. How long might some clients keep using it?',
    options: [
      {
        id: 'a',
        label: 'Up to about 5 minutes, until cached answers expire',
      },
      {
        id: 'b',
        label: 'Never — failover is instant',
      },
      {
        id: 'c',
        label: '24 hours',
      },
      {
        id: 'd',
        label: 'Forever',
      },
    ],
    answer: 'a',
    explanation: 'DNS-based failover is only as fast as the TTL.',
    tags: ['cloud', 'dns'],
    objectives: ['np009:1.3'],
    difficulty: 'stretch',
  },
  {
    id: 'ld-weighted',
    type: 'single',
    prompt: 'You want to send 10% of users to a new version of an application. Which DNS routing policy?',
    options: [
      {
        id: 'a',
        label: 'Weighted',
      },
      {
        id: 'b',
        label: 'Failover',
      },
      {
        id: 'c',
        label: 'Geolocation',
      },
      {
        id: 'd',
        label: 'Simple',
      },
    ],
    answer: 'a',
    explanation: 'Weights split answers in proportion.',
    tags: ['cloud', 'dns'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
];
