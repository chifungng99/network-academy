import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 09-routing/inter-vlan. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'iv-why',
    type: 'single',
    prompt: 'Why do two PCs in different VLANs need a router to communicate?',
    options: [
      {
        id: 'a',
        label: 'VLANs block all traffic',
      },
      {
        id: 'b',
        label:
          'Each VLAN is a separate IP subnet and broadcast domain, so traffic between them must be routed',
      },
      {
        id: 'c',
        label: 'Switches cannot forward unicast',
      },
      {
        id: 'd',
        label: 'They don’t',
      },
    ],
    answer: 'b',
    explanation: 'Different subnets mean routing.',
    tags: ['vlan', 'inter-vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'iv-gw',
    type: 'single',
    prompt: 'What should a PC in VLAN 10 use as its default gateway with router-on-a-stick?',
    options: [
      {
        id: 'a',
        label: 'The switch’s management IP',
      },
      {
        id: 'b',
        label: 'The router subinterface address for VLAN 10',
      },
      {
        id: 'c',
        label: 'The router’s physical interface IP',
      },
      {
        id: 'd',
        label: 'Any address in VLAN 20',
      },
    ],
    answer: 'b',
    explanation: 'The subinterface is the gateway for its VLAN.',
    tags: ['default-gateway'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'iv-encap',
    type: 'single',
    prompt: 'Which command ties a router subinterface to VLAN 20?',
    options: [
      {
        id: 'a',
        label: 'switchport access vlan 20',
      },
      {
        id: 'b',
        label: 'encapsulation dot1q 20',
      },
      {
        id: 'c',
        label: 'vlan 20',
      },
      {
        id: 'd',
        label: 'ip vlan 20',
      },
    ],
    answer: 'b',
    explanation: 'encapsulation dot1q <vlan> on the subinterface.',
    tags: ['router-on-a-stick', 'config'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'iv-svi',
    type: 'single',
    prompt: 'On a Layer 3 switch, what provides the gateway for VLAN 10?',
    options: [
      {
        id: 'a',
        label: 'A subinterface',
      },
      {
        id: 'b',
        label: 'An SVI: interface vlan 10 with an IP address',
      },
      {
        id: 'c',
        label: 'A trunk port',
      },
      {
        id: 'd',
        label: 'The native VLAN',
      },
    ],
    answer: 'b',
    explanation: 'With ip routing enabled, the switch routes between SVIs.',
    tags: ['svi'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'iv-iprouting',
    type: 'single',
    prompt:
      'SVIs for VLAN 10 and 20 are up, but PCs in the two VLANs can’t reach each other through the L3 switch. What is likely missing?',
    options: [
      {
        id: 'a',
        label: 'ip routing',
      },
      {
        id: 'b',
        label: 'spanning-tree',
      },
      {
        id: 'c',
        label: 'switchport mode trunk',
      },
      {
        id: 'd',
        label: 'encapsulation dot1q',
      },
    ],
    answer: 'a',
    explanation: 'Without ip routing the switch does not route between SVIs.',
    tags: ['svi', 'troubleshooting'],
    objectives: ['ccna2:2.1', 'ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'iv-svidown',
    type: 'single',
    prompt: 'Which condition keeps an SVI down?',
    options: [
      {
        id: 'a',
        label: 'The VLAN has no ports up or forwarding',
      },
      {
        id: 'b',
        label: 'It has a /24 mask',
      },
      {
        id: 'c',
        label: 'The switch runs Rapid PVST+',
      },
      {
        id: 'd',
        label: 'CDP is enabled',
      },
    ],
    answer: 'a',
    explanation: 'Autostate: an SVI needs the VLAN to exist and at least one active port in it.',
    tags: ['svi'],
    objectives: ['ccna2:2.1'],
    difficulty: 'stretch',
  },
  {
    id: 'iv-roas-limit',
    type: 'single',
    prompt: 'What is the main limitation of router-on-a-stick?',
    options: [
      {
        id: 'a',
        label: 'It only supports two VLANs',
      },
      {
        id: 'b',
        label: 'All inter-VLAN traffic crosses one trunk link twice',
      },
      {
        id: 'c',
        label: 'It needs one cable per VLAN',
      },
      {
        id: 'd',
        label: 'It can’t carry IPv6',
      },
    ],
    answer: 'b',
    explanation: 'The single trunk becomes a bottleneck.',
    tags: ['router-on-a-stick'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'iv-ttl',
    type: 'single',
    prompt:
      'PC-A in VLAN 10 pings PC-D in VLAN 20 through router-on-a-stick. What TTL arrives at PC-D if PC-A sends 128?',
    options: [
      {
        id: 'a',
        label: '128',
      },
      {
        id: 'b',
        label: '127',
      },
      {
        id: 'c',
        label: '126',
      },
      {
        id: 'd',
        label: '125',
      },
    ],
    answer: 'b',
    explanation: 'One routed hop. Switches and trunks don’t change the TTL.',
    tags: ['ttl', 'inter-vlan'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
];
