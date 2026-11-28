import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 18-wireless/enterprise-wifi. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ew-ssids',
    type: 'single',
    prompt: 'Why keep the number of SSIDs small?',
    options: [
      {
        id: 'a',
        label: 'Clients can only see three',
      },
      {
        id: 'b',
        label: 'Each SSID adds beacons and management overhead on every channel',
      },
      {
        id: 'c',
        label: 'RADIUS limits them',
      },
      {
        id: 'd',
        label: 'No reason',
      },
    ],
    answer: 'b',
    explanation: 'Use RADIUS-assigned VLANs instead of an SSID per group.',
    tags: ['wireless'],
    objectives: ['np009:2.3'],
    difficulty: 'foundation',
  },
  {
    id: 'ew-guest',
    type: 'single',
    prompt: 'What should a guest SSID give visitors?',
    options: [
      {
        id: 'a',
        label: 'Access to the internal network',
      },
      {
        id: 'b',
        label: 'Internet access only, isolated from internal networks and each other',
      },
      {
        id: 'c',
        label: 'The staff VLAN',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'b',
    explanation: 'Client isolation and a separate VLAN or firewall policy.',
    tags: ['wireless', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ew-survey',
    type: 'single',
    prompt: 'Which site survey measures existing signals without connecting?',
    options: [
      {
        id: 'a',
        label: 'Predictive',
      },
      {
        id: 'b',
        label: 'Passive',
      },
      {
        id: 'c',
        label: 'Active',
      },
      {
        id: 'd',
        label: 'Captive',
      },
    ],
    answer: 'b',
    explanation: 'Active surveys connect and test throughput.',
    tags: ['wireless'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'ew-overlap',
    type: 'single',
    prompt: 'Why design about 15–20 % overlap between AP cells?',
    options: [
      {
        id: 'a',
        label: 'To waste power',
      },
      {
        id: 'b',
        label: 'So clients can roam before the signal from the old AP fails',
      },
      {
        id: 'c',
        label: 'For DFS',
      },
      {
        id: 'd',
        label: 'For WPS',
      },
    ],
    answer: 'b',
    explanation: 'Too little causes drops; too much, co-channel contention.',
    tags: ['wireless', 'roaming'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'ew-who',
    type: 'single',
    prompt: 'Who decides when a Wi-Fi client roams?',
    options: [
      {
        id: 'a',
        label: 'The AP',
      },
      {
        id: 'b',
        label: 'The client, usually when the signal drops',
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
    explanation: '802.11k/v can advise it.',
    tags: ['wireless', 'roaming'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'ew-11r',
    type: 'single',
    prompt: 'What does 802.11r do?',
    options: [
      {
        id: 'a',
        label: 'Encrypts management frames',
      },
      {
        id: 'b',
        label: 'Fast transition: pre-establishes keys so roaming avoids a full re-authentication',
      },
      {
        id: 'c',
        label: 'Lists neighbour APs',
      },
      {
        id: 'd',
        label: 'Adds 6 GHz',
      },
    ],
    answer: 'b',
    explanation: '802.11k gives neighbour reports; 802.11v suggests APs.',
    tags: ['wireless', 'roaming'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'ew-sticky',
    type: 'single',
    prompt: 'What is a sticky client?',
    options: [
      {
        id: 'a',
        label: 'One that won’t authenticate',
      },
      {
        id: 'b',
        label: 'One that clings to a distant AP with a weak signal instead of roaming',
      },
      {
        id: 'c',
        label: 'One on a static IP',
      },
      {
        id: 'd',
        label: 'A rogue AP',
      },
    ],
    answer: 'b',
    explanation: 'Design and client drivers both play a part.',
    tags: ['wireless', 'roaming'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'ew-capacity',
    type: 'single',
    prompt: 'A lecture hall has good signal everywhere but Wi-Fi is slow when full. Why?',
    options: [
      {
        id: 'a',
        label: 'Coverage problem',
      },
      {
        id: 'b',
        label: 'Capacity: too many clients sharing too few APs’ airtime',
      },
      {
        id: 'c',
        label: 'DFS',
      },
      {
        id: 'd',
        label: 'DHCP exhaustion only',
      },
    ],
    answer: 'b',
    explanation: 'Design for capacity, not just coverage.',
    tags: ['wireless'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
];
