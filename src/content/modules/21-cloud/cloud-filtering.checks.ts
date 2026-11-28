import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 21-cloud/cloud-filtering. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'cf-sg-state',
    type: 'single',
    prompt: 'A security group allows inbound TCP 443. Is an outbound rule needed for the replies?',
    options: [
      {
        id: 'a',
        label: 'Yes, for ports 1024–65535',
      },
      {
        id: 'b',
        label: 'No — security groups are stateful',
      },
      {
        id: 'c',
        label: 'Yes, for port 443',
      },
      {
        id: 'd',
        label: 'Only in Azure',
      },
    ],
    answer: 'b',
    explanation: 'Replies to allowed connections are permitted automatically.',
    tags: ['cloud', 'security-group'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cf-nacl-state',
    type: 'single',
    prompt:
      'An app server’s HTTPS requests to the internet leave, but replies never arrive. The subnet has a custom NACL. What is most likely missing?',
    options: [
      {
        id: 'a',
        label: 'An inbound rule for ephemeral ports 1024–65535',
      },
      {
        id: 'b',
        label: 'An outbound rule for port 443 in the security group',
      },
      {
        id: 'c',
        label: 'A route to the local VPC',
      },
      {
        id: 'd',
        label: 'A public IP on the NAT gateway',
      },
    ],
    answer: 'a',
    explanation: 'NACLs are stateless; replies come back to the client’s ephemeral port.',
    tags: ['cloud', 'nacl'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cf-deny',
    type: 'single',
    prompt: 'You must block one abusive address range from a whole subnet. Which control can do it?',
    options: [
      {
        id: 'a',
        label: 'A security group',
      },
      {
        id: 'b',
        label: 'A network ACL',
      },
      {
        id: 'c',
        label: 'A route table',
      },
      {
        id: 'd',
        label: 'An internet gateway',
      },
    ],
    answer: 'b',
    explanation: 'Security groups can only allow; NACLs can deny.',
    tags: ['cloud', 'nacl'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cf-ref',
    type: 'single',
    prompt: 'What does an app-tier rule “allow TCP 8080 from web-sg” achieve?',
    options: [
      {
        id: 'a',
        label: 'Allows any instance in the web tier, whatever its address',
      },
      {
        id: 'b',
        label: 'Allows the whole VPC',
      },
      {
        id: 'c',
        label: 'Allows only one fixed IP',
      },
      {
        id: 'd',
        label: 'Allows the internet',
      },
    ],
    answer: 'a',
    explanation: 'Referencing a security group keeps the rule right as web servers come and go.',
    tags: ['cloud', 'security-group'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cf-order',
    type: 'single',
    prompt: 'How are a network ACL’s rules evaluated?',
    options: [
      {
        id: 'a',
        label: 'All together; most permissive wins',
      },
      {
        id: 'b',
        label: 'In number order; first match wins',
      },
      {
        id: 'c',
        label: 'Randomly',
      },
      {
        id: 'd',
        label: 'Deny rules first',
      },
    ],
    answer: 'b',
    explanation: 'Like an IOS ACL, with a final deny.',
    tags: ['cloud', 'nacl'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cf-nsg',
    type: 'single',
    prompt: 'Which is true of an Azure NSG?',
    options: [
      {
        id: 'a',
        label: 'It is stateless',
      },
      {
        id: 'b',
        label: 'It can allow or deny, by priority, and is stateful',
      },
      {
        id: 'c',
        label: 'It can only be applied to subnets',
      },
      {
        id: 'd',
        label: 'It has no default rules',
      },
    ],
    answer: 'b',
    explanation:
      'NSGs combine prioritised allow/deny rules with stateful behaviour, on subnets and/or interfaces.',
    tags: ['cloud', 'nsg', 'azure'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cf-compare',
    type: 'multi',
    prompt: 'Which statements about security groups are true? (Choose two.)',
    options: [
      {
        id: 'a',
        label: 'They attach to an instance’s network interface',
      },
      {
        id: 'b',
        label: 'They are evaluated in rule-number order',
      },
      {
        id: 'c',
        label: 'By default they deny all inbound traffic',
      },
      {
        id: 'd',
        label: 'They can deny a specific address',
      },
    ],
    answer: ['a', 'c'],
    explanation: 'Security groups are allow-only, unordered, per interface, and deny inbound by default.',
    tags: ['cloud', 'security-group'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'cf-prio',
    type: 'single',
    prompt:
      'An Azure NSG has rule 200 deny TCP 22 from anywhere and rule 100 allow TCP 22 from 172.16.0.0/16. An admin at 172.16.5.5 connects over SSH. Result?',
    options: [
      {
        id: 'a',
        label: 'Allowed — priority 100 is evaluated first',
      },
      {
        id: 'b',
        label: 'Denied — deny always wins',
      },
      {
        id: 'c',
        label: 'Denied — 200 is higher',
      },
      {
        id: 'd',
        label: 'Both rules apply',
      },
    ],
    answer: 'a',
    explanation: 'Lower numbers are evaluated first, and evaluation stops at the first match.',
    tags: ['cloud', 'nsg', 'azure'],
    objectives: ['np009:1.3'],
    difficulty: 'stretch',
  },
];
