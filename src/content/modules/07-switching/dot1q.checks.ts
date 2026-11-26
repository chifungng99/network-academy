import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 07-switching/dot1q. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dq-size',
    type: 'input',
    prompt: 'How many bytes does an 802.1Q tag add to a frame?',
    accept: ['4'],
    format: 'number',
    explanation: 'TPID (2 bytes) plus PCP, DEI and VLAN ID (2 bytes).',
    tags: ['dot1q'],
    objectives: ['ccna2:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'dq-tpid',
    type: 'input',
    prompt: 'What TPID value identifies an 802.1Q tag? (hex, e.g. 0x....)',
    accept: ['0x8100', '8100'],
    format: 'text',
    explanation: '0x8100 sits where the EtherType would be.',
    tags: ['dot1q'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'dq-vidbits',
    type: 'input',
    prompt: 'How many bits is the VLAN ID field?',
    accept: ['12'],
    format: 'number',
    explanation: '12 bits give 4096 values, 1–4094 usable.',
    tags: ['dot1q'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'dq-pcp',
    type: 'single',
    prompt: 'What is the 3-bit PCP field used for?',
    options: [
      {
        id: 'a',
        label: 'The VLAN number',
      },
      {
        id: 'b',
        label: 'Priority (class of service) for QoS',
      },
      {
        id: 'c',
        label: 'Error checking',
      },
      {
        id: 'd',
        label: 'Fragment offset',
      },
    ],
    answer: 'b',
    explanation: 'PCP carries the 802.1p priority, 0–7; voice is usually 5.',
    tags: ['dot1q', 'qos'],
    objectives: ['ccna2:2.1'],
    difficulty: 'core',
  },
  {
    id: 'dq-native',
    type: 'single',
    prompt: 'How do frames in the native VLAN cross a trunk?',
    options: [
      {
        id: 'a',
        label: 'Double-tagged',
      },
      {
        id: 'b',
        label: 'Untagged',
      },
      {
        id: 'c',
        label: 'Tagged with VLAN 0',
      },
      {
        id: 'd',
        label: 'They are dropped',
      },
    ],
    answer: 'b',
    explanation: 'The native VLAN is sent untagged; untagged frames arriving on a trunk are put in it.',
    tags: ['dot1q', 'native-vlan'],
    objectives: ['ccna2:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'dq-mismatch',
    type: 'single',
    prompt: 'SW1’s trunk has native VLAN 10, SW2’s has native VLAN 20. What happens?',
    options: [
      {
        id: 'a',
        label: 'Nothing — native VLANs are local',
      },
      {
        id: 'b',
        label: 'Untagged traffic leaks between VLAN 10 and VLAN 20 and connectivity breaks',
      },
      {
        id: 'c',
        label: 'The trunk carries no VLANs',
      },
      {
        id: 'd',
        label: 'All VLANs become native',
      },
    ],
    answer: 'b',
    explanation: 'SW1 sends VLAN 10 untagged; SW2 puts it in VLAN 20. CDP logs a native VLAN mismatch.',
    tags: ['native-vlan', 'troubleshooting'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'dq-hop',
    type: 'order',
    prompt: 'Put the double-tagging attack in order.',
    items: [
      {
        id: 'a',
        label: 'Attacker sends a frame with outer tag = native VLAN, inner tag = target VLAN',
      },
      {
        id: 'b',
        label: 'The first switch removes the outer tag',
      },
      {
        id: 'c',
        label: 'It forwards the frame onto the trunk untagged (native VLAN), inner tag exposed',
      },
      {
        id: 'd',
        label: 'The second switch reads the inner tag and delivers into the target VLAN',
      },
    ],
    answer: ['a', 'b', 'c', 'd'],
    explanation: 'Each switch removes only one tag, so the inner one survives the first hop.',
    tags: ['vlan-hopping', 'attacks'],
    objectives: ['ccna2:4.7', 'np009:4.2'],
    difficulty: 'stretch',
  },
  {
    id: 'dq-defend',
    type: 'multi',
    prompt: 'Which measures defeat double-tagging VLAN hopping? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'Set the trunk native VLAN to an unused VLAN',
      },
      {
        id: 'b',
        label: 'Tag the native VLAN as well',
      },
      {
        id: 'c',
        label: 'Put user ports in VLAN 1',
      },
      {
        id: 'd',
        label: 'Increase the MAC aging time',
      },
    ],
    answer: ['a', 'b'],
    explanation:
      'With no hosts in the native VLAN, or the native VLAN tagged, the outer tag never matches and is never removed.',
    tags: ['vlan-hopping', 'security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
];
