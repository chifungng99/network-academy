import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 23-capstone/enterprise-build. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'eb-first',
    type: 'single',
    prompt: 'Where should a network design start?',
    options: [
      {
        id: 'a',
        label: 'With the requirements and the policy',
      },
      {
        id: 'b',
        label: 'With the device models',
      },
      {
        id: 'c',
        label: 'With the IP addresses',
      },
      {
        id: 'd',
        label: 'With the cabling',
      },
    ],
    answer: 'a',
    explanation: 'Segments, addresses and rules all follow from who must reach what.',
    tags: ['capstone'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'eb-guestdns',
    type: 'single',
    prompt: 'Guests may reach only the internet. Which DNS server should DHCP give the guest VLAN?',
    options: [
      {
        id: 'a',
        label: 'A public resolver, outside the network',
      },
      {
        id: 'b',
        label: 'The internal DNS server',
      },
      {
        id: 'c',
        label: 'The guest gateway',
      },
      {
        id: 'd',
        label: 'None',
      },
    ],
    answer: 'a',
    explanation: 'The policy forbids guests the internal server, so they need an external one.',
    tags: ['capstone', 'dhcp', 'dns'],
    objectives: ['np009:1.6'],
    difficulty: 'stretch',
  },
  {
    id: 'eb-acldir',
    type: 'single',
    prompt: 'Where should the extended ACL GUEST-IN be applied?',
    options: [
      {
        id: 'a',
        label: 'Inbound on the guest VLAN’s gateway interface',
      },
      {
        id: 'b',
        label: 'Outbound on the internet interface',
      },
      {
        id: 'c',
        label: 'Inbound on the server VLAN',
      },
      {
        id: 'd',
        label: 'On the access switch’s trunk',
      },
    ],
    answer: 'a',
    explanation: 'Extended ACLs go close to the source (Module 15).',
    tags: ['capstone', 'acl'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'eb-range',
    type: 'single',
    prompt: 'Why does GUEST-IN deny 192.168.0.0/16 rather than listing VLANs 10 and 30?',
    options: [
      {
        id: 'a',
        label: 'A VLAN added later is protected without editing the ACL',
      },
      {
        id: 'b',
        label: 'It is faster',
      },
      {
        id: 'c',
        label: 'IOS requires /16',
      },
      {
        id: 'd',
        label: 'To allow guests to reach the servers',
      },
    ],
    answer: 'a',
    explanation: 'Write rules for the intent (everything internal), not today’s list.',
    tags: ['capstone', 'acl'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'eb-encap',
    type: 'single',
    prompt: 'Which command makes a router subinterface handle VLAN 20?',
    options: [
      {
        id: 'a',
        label: 'encapsulation dot1Q 20',
      },
      {
        id: 'b',
        label: 'switchport access vlan 20',
      },
      {
        id: 'c',
        label: 'vlan 20',
      },
      {
        id: 'd',
        label: 'ip nat inside 20',
      },
    ],
    answer: 'a',
    explanation: 'Router-on-a-stick: one subinterface per VLAN, each with its own address.',
    tags: ['capstone', 'vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'eb-trunk',
    type: 'single',
    prompt:
      'Guests have no network at all; staff are fine. `show interfaces trunk` shows allowed VLANs 10,30. Cause?',
    options: [
      {
        id: 'a',
        label: 'VLAN 20 isn’t allowed on the trunk to the router',
      },
      {
        id: 'b',
        label: 'The ACL',
      },
      {
        id: 'c',
        label: 'NAT',
      },
      {
        id: 'd',
        label: 'DNS',
      },
    ],
    answer: 'a',
    explanation: 'Guest frames never reach their gateway.',
    tags: ['capstone', 'vlan', 'trunk'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'eb-nat',
    type: 'single',
    prompt:
      'Guest traffic reaches the internet with source 192.168.20.21 and replies never return. What is missing?',
    options: [
      {
        id: 'a',
        label: 'ip nat inside on the guest subinterface',
      },
      {
        id: 'b',
        label: 'An ACL',
      },
      {
        id: 'c',
        label: 'A trunk',
      },
      {
        id: 'd',
        label: 'A DNS record',
      },
    ],
    answer: 'a',
    explanation:
      'Private addresses aren’t routed on the internet; every inside interface needs ip nat inside.',
    tags: ['capstone', 'nat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'eb-test',
    type: 'single',
    prompt: 'Why test that a guest CANNOT reach a server?',
    options: [
      {
        id: 'a',
        label: 'A missing ACL breaks the policy without breaking connectivity — nobody would report it',
      },
      {
        id: 'b',
        label: 'To check the cabling',
      },
      {
        id: 'c',
        label: 'To measure latency',
      },
      {
        id: 'd',
        label: 'It isn’t necessary',
      },
    ],
    answer: 'a',
    explanation: 'Security requirements need their own tests, including those that must fail.',
    tags: ['capstone'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
];
