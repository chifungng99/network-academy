import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 07-switching/mac-table. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'mt-aging',
    type: 'input',
    prompt: 'What is the default MAC address table aging time on Cisco switches, in seconds?',
    accept: ['300'],
    format: 'number',
    explanation: '300 seconds (5 minutes) without traffic from that MAC.',
    tags: ['mac-table'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'mt-cmd',
    type: 'single',
    prompt: 'Which command shows the learned MAC addresses on a Cisco switch?',
    options: [
      {
        id: 'a',
        label: 'show ip arp',
      },
      {
        id: 'b',
        label: 'show mac address-table',
      },
      {
        id: 'c',
        label: 'show interfaces trunk',
      },
      {
        id: 'd',
        label: 'show vlan brief',
      },
    ],
    answer: 'b',
    explanation: 'show mac address-table lists VLAN, MAC, type and port.',
    tags: ['mac-table'],
    objectives: ['ccna2:2.4'],
    difficulty: 'foundation',
  },
  {
    id: 'mt-many',
    type: 'single',
    prompt: 'An access port shows twelve dynamic MAC addresses. What is the most likely explanation?',
    options: [
      {
        id: 'a',
        label: 'The port is a trunk',
      },
      {
        id: 'b',
        label: 'Another switch, hub or VM host is connected to it',
      },
      {
        id: 'c',
        label: 'The table is corrupt',
      },
      {
        id: 'd',
        label: 'The port is err-disabled',
      },
    ],
    answer: 'b',
    explanation:
      'An access port normally has one device; many MACs means something switching or hosting VMs behind it.',
    tags: ['mac-table'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'mt-flap',
    type: 'single',
    prompt: 'The same MAC keeps moving between two ports every few seconds. What should you suspect?',
    options: [
      {
        id: 'a',
        label: 'Normal operation',
      },
      {
        id: 'b',
        label: 'A Layer 2 loop or MAC spoofing',
      },
      {
        id: 'c',
        label: 'A duplex mismatch',
      },
      {
        id: 'd',
        label: 'A DHCP failure',
      },
    ],
    answer: 'b',
    explanation: 'MAC flapping is a classic sign of a loop, or of two devices using the same MAC.',
    tags: ['mac-table'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'mt-flood-attack',
    type: 'single',
    prompt: 'What does a MAC flooding attack try to achieve?',
    options: [
      {
        id: 'a',
        label: 'Crash the router',
      },
      {
        id: 'b',
        label: 'Fill the table so the switch floods traffic the attacker can then capture',
      },
      {
        id: 'c',
        label: 'Change the native VLAN',
      },
      {
        id: 'd',
        label: 'Steal IP addresses',
      },
    ],
    answer: 'b',
    explanation:
      'With the table full, frames for unlearned destinations are flooded — including to the attacker.',
    tags: ['mac-table', 'attacks'],
    objectives: ['ccna2:4.7', 'np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'mt-defence',
    type: 'single',
    prompt: 'Which switch feature most directly limits a MAC flooding attack?',
    options: [
      {
        id: 'a',
        label: 'Port security',
      },
      {
        id: 'b',
        label: 'CDP',
      },
      {
        id: 'c',
        label: 'Voice VLAN',
      },
      {
        id: 'd',
        label: 'Store-and-forward',
      },
    ],
    answer: 'a',
    explanation: 'Port security caps the number of MACs a port can learn.',
    tags: ['mac-table', 'port-security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'mt-static',
    type: 'single',
    prompt: 'How does a STATIC entry get into the MAC table?',
    options: [
      {
        id: 'a',
        label: 'From any received frame',
      },
      {
        id: 'b',
        label: 'By configuration or port security',
      },
      {
        id: 'c',
        label: 'From ARP',
      },
      {
        id: 'd',
        label: 'From CDP',
      },
    ],
    answer: 'b',
    explanation: 'Static entries are configured or created by port security; dynamic ones are learned.',
    tags: ['mac-table'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'mt-vlan',
    type: 'single',
    prompt: 'Can the same MAC address appear twice in the table?',
    options: [
      {
        id: 'a',
        label: 'Never',
      },
      {
        id: 'b',
        label: 'Yes, in different VLANs',
      },
      {
        id: 'c',
        label: 'Only on trunks',
      },
      {
        id: 'd',
        label: 'Only if static',
      },
    ],
    answer: 'b',
    explanation:
      'The table is kept per VLAN, so one MAC can be learned in several VLANs (a router-on-a-stick port does this).',
    tags: ['mac-table', 'vlan'],
    objectives: ['ccna2:2.4'],
    difficulty: 'stretch',
  },
];
