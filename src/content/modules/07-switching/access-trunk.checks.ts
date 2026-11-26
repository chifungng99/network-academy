import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 07-switching/access-trunk. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'at-access',
    type: 'single',
    prompt: 'What does an access port carry?',
    options: [
      {
        id: 'a',
        label: 'Tagged frames for many VLANs',
      },
      {
        id: 'b',
        label: 'Untagged frames for one VLAN',
      },
      {
        id: 'c',
        label: 'Only voice traffic',
      },
      {
        id: 'd',
        label: 'Only management traffic',
      },
    ],
    answer: 'b',
    explanation: 'An access port belongs to one VLAN; end devices never see tags.',
    tags: ['vlan', 'access'],
    objectives: ['ccna2:2.1', 'np009:2.2'],
    difficulty: 'foundation',
  },
  {
    id: 'at-trunk',
    type: 'single',
    prompt: 'Where are trunks normally used?',
    options: [
      {
        id: 'a',
        label: 'To PCs',
      },
      {
        id: 'b',
        label: 'Between switches, and to routers, firewalls and VM hosts',
      },
      {
        id: 'c',
        label: 'To printers',
      },
      {
        id: 'd',
        label: 'Only to the internet',
      },
    ],
    answer: 'b',
    explanation: 'Trunks carry many VLANs on one link between infrastructure devices.',
    tags: ['trunk'],
    objectives: ['ccna2:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'at-allowed',
    type: 'single',
    prompt: 'VLAN 20 works on SW1 but not on SW2. The trunk between them is up. What should you check first?',
    options: [
      {
        id: 'a',
        label: 'The allowed VLAN list on both ends of the trunk',
      },
      {
        id: 'b',
        label: 'The MAC table aging time',
      },
      {
        id: 'c',
        label: 'CDP timers',
      },
      {
        id: 'd',
        label: 'The router’s routing table',
      },
    ],
    answer: 'a',
    explanation: 'A VLAN missing from the allowed list on either end cannot cross the trunk.',
    tags: ['trunk', 'troubleshooting'],
    objectives: ['ccna2:2.4', 'ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'at-show',
    type: 'single',
    prompt: 'Which command shows trunk ports, native VLAN and allowed VLANs?',
    options: [
      {
        id: 'a',
        label: 'show vlan brief',
      },
      {
        id: 'b',
        label: 'show interfaces trunk',
      },
      {
        id: 'c',
        label: 'show cdp neighbors',
      },
      {
        id: 'd',
        label: 'show port-security',
      },
    ],
    answer: 'b',
    explanation: 'show interfaces trunk lists mode, encapsulation, status, native VLAN and allowed VLANs.',
    tags: ['trunk'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'at-auto',
    type: 'single',
    prompt: 'Two switch ports are both set to dynamic auto. What happens?',
    options: [
      {
        id: 'a',
        label: 'A trunk forms',
      },
      {
        id: 'b',
        label: 'No trunk forms — both wait to be asked',
      },
      {
        id: 'c',
        label: 'The ports err-disable',
      },
      {
        id: 'd',
        label: 'They form an EtherChannel',
      },
    ],
    answer: 'b',
    explanation: 'auto only responds; with neither side asking, the link stays access.',
    tags: ['trunk', 'dtp'],
    objectives: ['ccna2:2.1'],
    difficulty: 'stretch',
  },
  {
    id: 'at-spoof',
    type: 'single',
    prompt: 'How do you prevent switch spoofing on user ports?',
    options: [
      {
        id: 'a',
        label: 'Set switchport mode access (DTP off)',
      },
      {
        id: 'b',
        label: 'Enable CDP',
      },
      {
        id: 'c',
        label: 'Use VLAN 1',
      },
      {
        id: 'd',
        label: 'Set dynamic desirable',
      },
    ],
    answer: 'a',
    explanation: 'Static access mode stops an attacker negotiating a trunk with DTP.',
    tags: ['trunk', 'dtp', 'security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'at-rots',
    type: 'single',
    prompt: 'Router-on-a-stick uses…',
    options: [
      {
        id: 'a',
        label: 'One physical router port per VLAN',
      },
      {
        id: 'b',
        label: 'One trunked router port with a subinterface per VLAN',
      },
      {
        id: 'c',
        label: 'An SVI per VLAN on the router',
      },
      {
        id: 'd',
        label: 'A hub',
      },
    ],
    answer: 'b',
    explanation: 'Each subinterface has encapsulation dot1q <vlan> and the gateway IP for that VLAN.',
    tags: ['inter-vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'at-svi',
    type: 'single',
    prompt: 'On a Layer 3 switch, what does interface vlan 10 create?',
    options: [
      {
        id: 'a',
        label: 'An access port',
      },
      {
        id: 'b',
        label: 'A switched virtual interface — the routed gateway for VLAN 10',
      },
      {
        id: 'c',
        label: 'A trunk',
      },
      {
        id: 'd',
        label: 'A subinterface',
      },
    ],
    answer: 'b',
    explanation:
      'An SVI is a virtual routed interface for the VLAN; ip routing enables routing between SVIs.',
    tags: ['inter-vlan', 'svi'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
];
