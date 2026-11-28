import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 18-wireless/wlan-architecture. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'wa-light',
    type: 'single',
    prompt: 'What manages lightweight APs?',
    options: [
      {
        id: 'a',
        label: 'Each AP individually',
      },
      {
        id: 'b',
        label: 'A wireless LAN controller (WLC)',
      },
      {
        id: 'c',
        label: 'The DHCP server',
      },
      {
        id: 'd',
        label: 'RADIUS',
      },
    ],
    answer: 'b',
    explanation: 'Split-MAC: real-time radio at the AP, the rest at the WLC.',
    tags: ['wireless', 'wlc'],
    objectives: ['ccna2:1.5'],
    difficulty: 'foundation',
  },
  {
    id: 'wa-capwap',
    type: 'single',
    prompt: 'Which protocol carries control and data between lightweight APs and a WLC?',
    options: [
      {
        id: 'a',
        label: 'LWAPP over TCP',
      },
      {
        id: 'b',
        label: 'CAPWAP, UDP 5246 (control) and 5247 (data)',
      },
      {
        id: 'c',
        label: 'SNMP',
      },
      {
        id: 'd',
        label: 'GRE',
      },
    ],
    answer: 'b',
    explanation: 'Control is DTLS-encrypted.',
    tags: ['wireless', 'capwap', 'port'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'wa-port',
    type: 'single',
    prompt: 'In local mode, why can a lightweight AP’s switch port be an access port?',
    options: [
      {
        id: 'a',
        label: 'APs don’t use VLANs',
      },
      {
        id: 'b',
        label: 'Client traffic is tunnelled to the WLC in CAPWAP, which maps it to VLANs there',
      },
      {
        id: 'c',
        label: 'Trunks are not supported',
      },
      {
        id: 'd',
        label: 'It must be a trunk',
      },
    ],
    answer: 'b',
    explanation: 'Autonomous APs need trunks for their SSID VLANs.',
    tags: ['wireless', 'vlan'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'wa-flex',
    type: 'single',
    prompt: 'What does FlexConnect change?',
    options: [
      {
        id: 'a',
        label: 'Encryption',
      },
      {
        id: 'b',
        label: 'Client traffic is switched locally at the AP, while control still goes to a central WLC',
      },
      {
        id: 'c',
        label: 'The band',
      },
      {
        id: 'd',
        label: 'It disables CAPWAP',
      },
    ],
    answer: 'b',
    explanation: 'Common at branch offices.',
    tags: ['wireless', 'wlc'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'wa-auto',
    type: 'single',
    prompt: 'What is the main drawback of autonomous APs at scale?',
    options: [
      {
        id: 'a',
        label: 'They can’t encrypt',
      },
      {
        id: 'b',
        label: 'Each is configured separately, so keeping many consistent is hard',
      },
      {
        id: 'c',
        label: 'They need a WLC',
      },
      {
        id: 'd',
        label: 'They only support 2.4 GHz',
      },
    ],
    answer: 'b',
    explanation: 'Configuration drift again.',
    tags: ['wireless'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'wa-ssidvlan',
    type: 'single',
    prompt: 'On an autonomous AP with two SSIDs, what does the switch port need?',
    options: [
      {
        id: 'a',
        label: 'An access port',
      },
      {
        id: 'b',
        label: 'A trunk carrying both SSIDs’ VLANs',
      },
      {
        id: 'c',
        label: 'PoE only',
      },
      {
        id: 'd',
        label: 'Nothing special',
      },
    ],
    answer: 'b',
    explanation: 'Each SSID maps to a VLAN.',
    tags: ['wireless', 'vlan'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'wa-cloud',
    type: 'single',
    prompt: 'What does a cloud-managed AP depend on the vendor’s cloud for?',
    options: [
      {
        id: 'a',
        label: 'Forwarding every frame',
      },
      {
        id: 'b',
        label: 'Management and monitoring (not usually forwarding)',
      },
      {
        id: 'c',
        label: 'Nothing',
      },
      {
        id: 'd',
        label: 'DHCP',
      },
    ],
    answer: 'b',
    explanation: 'Client traffic is switched locally.',
    tags: ['wireless'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'wa-split',
    type: 'single',
    prompt: 'In split-MAC, which tasks stay on the AP?',
    options: [
      {
        id: 'a',
        label: 'Authentication and roaming',
      },
      {
        id: 'b',
        label: 'Real-time radio tasks such as beacons, acknowledgements and encryption',
      },
      {
        id: 'c',
        label: 'RF management',
      },
      {
        id: 'd',
        label: 'Rogue detection',
      },
    ],
    answer: 'b',
    explanation: 'The WLC handles the rest.',
    tags: ['wireless', 'wlc'],
    objectives: ['ccna2:1.5'],
    difficulty: 'stretch',
  },
];
