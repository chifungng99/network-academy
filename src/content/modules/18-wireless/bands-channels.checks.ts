import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 18-wireless/bands-channels. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'bc-three',
    type: 'single',
    prompt: 'Which 2.4 GHz channels don’t overlap each other?',
    options: [
      {
        id: 'a',
        label: '1, 2, 3',
      },
      {
        id: 'b',
        label: '1, 6, 11',
      },
      {
        id: 'c',
        label: '1, 7, 13',
      },
      {
        id: 'd',
        label: 'All of them',
      },
    ],
    answer: 'b',
    explanation: 'Channels must be 5 apart.',
    tags: ['wireless', 'channels'],
    objectives: ['ccna2:1.5'],
    difficulty: 'foundation',
  },
  {
    id: 'bc-why',
    type: 'single',
    prompt: 'Why do neighbouring 2.4 GHz channels overlap?',
    options: [
      {
        id: 'a',
        label: 'They share an SSID',
      },
      {
        id: 'b',
        label: 'Channels are 5 MHz apart but each transmission is about 20 MHz wide',
      },
      {
        id: 'c',
        label: 'Of DFS',
      },
      {
        id: 'd',
        label: 'They don’t',
      },
    ],
    answer: 'b',
    explanation: 'Hence only three clear channels.',
    tags: ['wireless', 'channels'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'bc-cci',
    type: 'single',
    prompt: 'Two neighbouring APs are on the same channel. What happens?',
    options: [
      {
        id: 'a',
        label: 'They corrupt each other’s frames',
      },
      {
        id: 'b',
        label: 'They hear each other and take turns, sharing the airtime',
      },
      {
        id: 'c',
        label: 'Nothing',
      },
      {
        id: 'd',
        label: 'One shuts down',
      },
    ],
    answer: 'b',
    explanation: 'Co-channel contention.',
    tags: ['wireless', 'channels'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'bc-aci',
    type: 'single',
    prompt: 'Why are overlapping channels (1 and 3) worse than the same channel?',
    options: [
      {
        id: 'a',
        label: 'They aren’t',
      },
      {
        id: 'b',
        label: 'The APs don’t recognise each other’s frames to wait for them, so each is noise to the other',
      },
      {
        id: 'c',
        label: 'They use more power',
      },
      {
        id: 'd',
        label: 'They break DFS',
      },
    ],
    answer: 'b',
    explanation: 'Adjacent-channel interference corrupts frames.',
    tags: ['wireless', 'channels'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'bc-dfs',
    type: 'single',
    prompt: 'What does DFS require of APs on certain 5 GHz channels?',
    options: [
      {
        id: 'a',
        label: 'Higher power',
      },
      {
        id: 'b',
        label: 'Detecting radar and moving off the channel when it appears',
      },
      {
        id: 'c',
        label: 'WPA3',
      },
      {
        id: 'd',
        label: '40 MHz channels',
      },
    ],
    answer: 'b',
    explanation: 'Can briefly disconnect clients.',
    tags: ['wireless', 'channels'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'bc-width',
    type: 'single',
    prompt: 'Why can wide 80 MHz channels hurt a dense office network?',
    options: [
      {
        id: 'a',
        label: 'They are slower',
      },
      {
        id: 'b',
        label: 'They use up the band, leaving few non-overlapping channels for neighbouring APs',
      },
      {
        id: 'c',
        label: 'They need 2.4 GHz',
      },
      {
        id: 'd',
        label: 'They disable roaming',
      },
    ],
    answer: 'b',
    explanation: 'Many narrower channels often beat a few wide ones.',
    tags: ['wireless', 'channels'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'bc-6ghz',
    type: 'single',
    prompt: 'What is required to use the 6 GHz band (Wi-Fi 6E)?',
    options: [
      {
        id: 'a',
        label: 'WEP',
      },
      {
        id: 'b',
        label: 'WPA3 (or OWE for open networks)',
      },
      {
        id: 'c',
        label: 'A licence',
      },
      {
        id: 'd',
        label: '802.11b clients',
      },
    ],
    answer: 'b',
    explanation: 'No legacy security on 6 GHz.',
    tags: ['wireless', 'security'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'bc-power',
    type: 'single',
    prompt: 'Besides channel choice, what else controls how far an AP’s cell interferes?',
    options: [
      {
        id: 'a',
        label: 'The SSID',
      },
      {
        id: 'b',
        label: 'Transmit power',
      },
      {
        id: 'c',
        label: 'The VLAN',
      },
      {
        id: 'd',
        label: 'DHCP',
      },
    ],
    answer: 'b',
    explanation: 'Smaller cells allow closer reuse; controllers tune it with RRM.',
    tags: ['wireless', 'channels'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
];
