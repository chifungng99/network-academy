import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 07-switching/voice-vlan. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'vv-pc',
    type: 'single',
    prompt:
      'A PC is plugged into an IP phone on a port with switchport access vlan 10 and switchport voice vlan 150. Which VLAN is the PC in?',
    options: [
      {
        id: 'a',
        label: '10',
      },
      {
        id: 'b',
        label: '150',
      },
      {
        id: 'c',
        label: '1',
      },
      {
        id: 'd',
        label: 'Both',
      },
    ],
    answer: 'a',
    explanation: 'The PC’s untagged frames land in the access (data) VLAN.',
    tags: ['voice-vlan'],
    objectives: ['ccna2:2.2'],
    difficulty: 'foundation',
  },
  {
    id: 'vv-phone',
    type: 'single',
    prompt: 'How do the phone’s own frames reach the voice VLAN?',
    options: [
      {
        id: 'a',
        label: 'Untagged',
      },
      {
        id: 'b',
        label: 'Tagged with the voice VLAN ID',
      },
      {
        id: 'c',
        label: 'Through a separate cable',
      },
      {
        id: 'd',
        label: 'Through the router',
      },
    ],
    answer: 'b',
    explanation: 'The phone tags voice frames (with CoS 5) for the voice VLAN.',
    tags: ['voice-vlan', 'dot1q'],
    objectives: ['ccna2:2.2'],
    difficulty: 'core',
  },
  {
    id: 'vv-learn',
    type: 'single',
    prompt: 'How does the phone learn the voice VLAN number?',
    options: [
      {
        id: 'a',
        label: 'DHCP option 82',
      },
      {
        id: 'b',
        label: 'CDP or LLDP-MED from the switch',
      },
      {
        id: 'c',
        label: 'ARP',
      },
      {
        id: 'd',
        label: 'It must be typed on each phone',
      },
    ],
    answer: 'b',
    explanation: 'The switch advertises the voice VLAN via CDP (Cisco) or LLDP-MED.',
    tags: ['voice-vlan', 'cdp-lldp'],
    objectives: ['ccna2:2.2', 'ccna2:2.3'],
    difficulty: 'core',
  },
  {
    id: 'vv-cos',
    type: 'input',
    prompt: 'Which 802.1p priority value is usually used for voice?',
    accept: ['5'],
    format: 'number',
    explanation: 'CoS 5 is the usual marking for voice.',
    tags: ['voice-vlan', 'qos'],
    objectives: ['np009:2.2'],
    difficulty: 'core',
  },
  {
    id: 'vv-mode',
    type: 'single',
    prompt: 'What mode is a port with a voice VLAN?',
    options: [
      {
        id: 'a',
        label: 'Trunk',
      },
      {
        id: 'b',
        label: 'Access (with an auxiliary VLAN)',
      },
      {
        id: 'c',
        label: 'Dynamic desirable',
      },
      {
        id: 'd',
        label: 'Routed',
      },
    ],
    answer: 'b',
    explanation: 'It stays an access port; the voice VLAN is an extra, tagged VLAN on it.',
    tags: ['voice-vlan'],
    objectives: ['ccna2:2.2'],
    difficulty: 'core',
  },
  {
    id: 'vv-why',
    type: 'multi',
    prompt: 'Why give voice its own VLAN? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'Easier QoS prioritisation',
      },
      {
        id: 'b',
        label: 'Separate addressing and policy',
      },
      {
        id: 'c',
        label: 'To make voice traffic bypass the switch',
      },
      {
        id: 'd',
        label: 'To limit what a PC on the phone can reach',
      },
    ],
    answer: ['a', 'b', 'd'],
    explanation: 'Voice VLANs help QoS, separate IP plans and policy, and isolate voice from data devices.',
    tags: ['voice-vlan'],
    objectives: ['np009:2.2'],
    difficulty: 'core',
  },
  {
    id: 'vv-power',
    type: 'single',
    prompt: 'How are most desk IP phones powered?',
    options: [
      {
        id: 'a',
        label: 'A wall adapter only',
      },
      {
        id: 'b',
        label: 'PoE from the switch port',
      },
      {
        id: 'c',
        label: 'A battery',
      },
      {
        id: 'd',
        label: 'The PC',
      },
    ],
    answer: 'b',
    explanation: 'PoE from the access switch powers most phones, so the switch needs a PoE budget.',
    tags: ['voice-vlan', 'poe'],
    objectives: ['np009:2.2'],
    difficulty: 'foundation',
  },
  {
    id: 'vv-risk',
    type: 'single',
    prompt:
      'A tester plugs a laptop into a phone port and starts sending frames tagged for the voice VLAN. What made that easy?',
    options: [
      {
        id: 'a',
        label: 'The voice VLAN ID is advertised in clear text by CDP/LLDP',
      },
      {
        id: 'b',
        label: 'DHCP snooping',
      },
      {
        id: 'c',
        label: 'Port security',
      },
      {
        id: 'd',
        label: 'STP',
      },
    ],
    answer: 'a',
    explanation: 'CDP/LLDP announcements reveal the voice VLAN; 802.1X or ACLs limit what that access gains.',
    tags: ['voice-vlan', 'security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'stretch',
  },
];
