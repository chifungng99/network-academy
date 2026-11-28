import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 21-cloud/vpc-vnet. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'vv-model',
    type: 'single',
    prompt:
      'A company runs its own operating systems on virtual machines it creates in a cloud VPC. Which service model is this?',
    options: [
      {
        id: 'a',
        label: 'IaaS',
      },
      {
        id: 'b',
        label: 'PaaS',
      },
      {
        id: 'c',
        label: 'SaaS',
      },
      {
        id: 'd',
        label: 'On premises',
      },
    ],
    answer: 'a',
    explanation:
      'In IaaS you manage the OS and the network configuration; the provider runs the hardware and hypervisor.',
    tags: ['cloud'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'vv-saas',
    type: 'single',
    prompt: 'Staff use a web-based email service; the company manages only its users and data. Which model?',
    options: [
      {
        id: 'a',
        label: 'IaaS',
      },
      {
        id: 'b',
        label: 'PaaS',
      },
      {
        id: 'c',
        label: 'SaaS',
      },
      {
        id: 'd',
        label: 'Private cloud',
      },
    ],
    answer: 'c',
    explanation: 'SaaS delivers a finished application.',
    tags: ['cloud'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'vv-elastic',
    type: 'single',
    prompt:
      'Servers are added automatically at 9 a.m. and removed at 6 p.m. as load changes. Which characteristic is this?',
    options: [
      {
        id: 'a',
        label: 'Multitenancy',
      },
      {
        id: 'b',
        label: 'Elasticity',
      },
      {
        id: 'c',
        label: 'Measured service',
      },
      {
        id: 'd',
        label: 'Broad network access',
      },
    ],
    answer: 'b',
    explanation: 'Elasticity is capacity following demand automatically.',
    tags: ['cloud'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'vv-hybrid',
    type: 'single',
    prompt:
      'An organisation keeps its databases in its own data centre and runs web servers in a public cloud, connected by VPN. Which deployment model?',
    options: [
      {
        id: 'a',
        label: 'Public',
      },
      {
        id: 'b',
        label: 'Private',
      },
      {
        id: 'c',
        label: 'Hybrid',
      },
      {
        id: 'd',
        label: 'Community',
      },
    ],
    answer: 'c',
    explanation: 'Hybrid combines on-premises (or private) and public cloud, connected.',
    tags: ['cloud'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'vv-overlap',
    type: 'single',
    prompt: 'Another customer’s VPC uses 10.0.0.0/16, the same as yours. What happens?',
    options: [
      {
        id: 'a',
        label: 'Both VPCs fail',
      },
      {
        id: 'b',
        label: 'Nothing — VPCs are isolated from each other',
      },
      {
        id: 'c',
        label: 'The provider renumbers one',
      },
      {
        id: 'd',
        label: 'Traffic is shared',
      },
    ],
    answer: 'b',
    explanation: 'Each VPC is a separate private network; overlap matters only if you try to connect them.',
    tags: ['cloud', 'vpc'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'vv-map',
    type: 'single',
    prompt: 'What is the cloud equivalent of an ACL applied to a subnet on an on-premises router?',
    options: [
      {
        id: 'a',
        label: 'A network ACL (AWS) or an NSG on the subnet (Azure)',
      },
      {
        id: 'b',
        label: 'An internet gateway',
      },
      {
        id: 'c',
        label: 'A route table',
      },
      {
        id: 'd',
        label: 'An availability zone',
      },
    ],
    answer: 'a',
    explanation: 'Both filter traffic entering and leaving a subnet.',
    tags: ['cloud'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'vv-missing',
    type: 'multi',
    prompt: 'Which of these do you NOT configure in a cloud VPC? (Choose two.)',
    options: [
      {
        id: 'a',
        label: 'STP',
      },
      {
        id: 'b',
        label: 'VLAN tags on switch ports',
      },
      {
        id: 'c',
        label: 'Route tables',
      },
      {
        id: 'd',
        label: 'Security groups',
      },
    ],
    answer: ['a', 'b'],
    explanation:
      'The provider’s software-defined network delivers packets directly; you configure routing and filtering policy, not switches.',
    tags: ['cloud', 'vpc'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'vv-resp',
    type: 'single',
    prompt: 'In IaaS, who is responsible for a security group that allows SSH from 0.0.0.0/0?',
    options: [
      {
        id: 'a',
        label: 'The cloud provider',
      },
      {
        id: 'b',
        label: 'The customer',
      },
      {
        id: 'c',
        label: 'The ISP',
      },
      {
        id: 'd',
        label: 'Nobody',
      },
    ],
    answer: 'b',
    explanation: 'Everything you configure is on your side of the shared-responsibility line.',
    tags: ['cloud'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
];
