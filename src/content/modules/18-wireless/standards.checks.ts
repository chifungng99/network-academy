import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 18-wireless/standards. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'st-6',
    type: 'single',
    prompt: 'Which standard is Wi-Fi 6?',
    options: [
      {
        id: 'a',
        label: '802.11n',
      },
      {
        id: 'b',
        label: '802.11ac',
      },
      {
        id: 'c',
        label: '802.11ax',
      },
      {
        id: 'd',
        label: '802.11be',
      },
    ],
    answer: 'c',
    explanation: 'Wi-Fi 4 = n, 5 = ac, 6 = ax, 7 = be.',
    tags: ['wireless', 'standards'],
    objectives: ['np009:2.3'],
    difficulty: 'foundation',
  },
  {
    id: 'st-ac',
    type: 'single',
    prompt: 'Which band does 802.11ac (Wi-Fi 5) use?',
    options: [
      {
        id: 'a',
        label: '2.4 GHz only',
      },
      {
        id: 'b',
        label: '5 GHz',
      },
      {
        id: 'c',
        label: '6 GHz',
      },
      {
        id: 'd',
        label: '900 MHz',
      },
    ],
    answer: 'b',
    explanation: 'Wi-Fi 4 and 6 use both 2.4 and 5 GHz.',
    tags: ['wireless', 'standards'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'st-ofdma',
    type: 'single',
    prompt: 'What does OFDMA add in Wi-Fi 6?',
    options: [
      {
        id: 'a',
        label: 'Encryption',
      },
      {
        id: 'b',
        label: 'Dividing a channel’s subcarriers among several clients in one transmission',
      },
      {
        id: 'c',
        label: 'A new band',
      },
      {
        id: 'd',
        label: 'Longer range',
      },
    ],
    answer: 'b',
    explanation: 'Big gains in busy networks.',
    tags: ['wireless', 'standards'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'st-mimo',
    type: 'single',
    prompt: 'What does MIMO do?',
    options: [
      {
        id: 'a',
        label: 'Encrypts frames',
      },
      {
        id: 'b',
        label: 'Uses several antennas to send several spatial streams at once',
      },
      {
        id: 'c',
        label: 'Bonds channels',
      },
      {
        id: 'd',
        label: 'Scans for rogues',
      },
    ],
    answer: 'b',
    explanation: 'MU-MIMO serves several clients at once.',
    tags: ['wireless', 'standards'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'st-mlo',
    type: 'single',
    prompt: 'What is multi-link operation in Wi-Fi 7?',
    options: [
      {
        id: 'a',
        label: 'Using several SSIDs',
      },
      {
        id: 'b',
        label: 'A device using links in several bands at once',
      },
      {
        id: 'c',
        label: 'Roaming between APs',
      },
      {
        id: 'd',
        label: 'Bonding Ethernet ports',
      },
    ],
    answer: 'b',
    explanation: 'For speed or resilience.',
    tags: ['wireless', 'standards'],
    objectives: ['np009:2.3'],
    difficulty: 'stretch',
  },
  {
    id: 'st-real',
    type: 'single',
    prompt: 'Why is real Wi-Fi throughput far below the advertised rate?',
    options: [
      {
        id: 'a',
        label: 'Marketing lies only',
      },
      {
        id: 'b',
        label:
          'Half-duplex, shared airtime, protocol overhead and clients with fewer antennas or weaker signal',
      },
      {
        id: 'c',
        label: 'Encryption halves it',
      },
      {
        id: 'd',
        label: 'It isn’t',
      },
    ],
    answer: 'b',
    explanation: 'Often under half the link rate.',
    tags: ['wireless', 'standards'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'st-b',
    type: 'single',
    prompt: 'Which early standard used 2.4 GHz at up to 11 Mb/s?',
    options: [
      {
        id: 'a',
        label: '802.11a',
      },
      {
        id: 'b',
        label: '802.11b',
      },
      {
        id: 'c',
        label: '802.11g',
      },
      {
        id: 'd',
        label: '802.11n',
      },
    ],
    answer: 'b',
    explanation: '802.11a was 5 GHz at 54 Mb/s.',
    tags: ['wireless', 'standards'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'st-qam',
    type: 'single',
    prompt: 'Why are high-order QAM rates (1024-QAM, 4096-QAM) only reached close to the AP?',
    options: [
      {
        id: 'a',
        label: 'Licensing',
      },
      {
        id: 'b',
        label: 'They need very high SNR',
      },
      {
        id: 'c',
        label: 'They use 2.4 GHz',
      },
      {
        id: 'd',
        label: 'They need DFS',
      },
    ],
    answer: 'b',
    explanation: 'More bits per symbol, less tolerance for noise.',
    tags: ['wireless', 'standards'],
    objectives: ['np009:2.3'],
    difficulty: 'stretch',
  },
];
