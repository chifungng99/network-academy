import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 18-wireless/rf. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'rf-dbm',
    type: 'single',
    prompt: 'How much power is 0 dBm?',
    options: [
      {
        id: 'a',
        label: '0 mW',
      },
      {
        id: 'b',
        label: '1 mW',
      },
      {
        id: 'c',
        label: '10 mW',
      },
      {
        id: 'd',
        label: '100 mW',
      },
    ],
    answer: 'b',
    explanation: 'dBm is relative to 1 mW; 20 dBm = 100 mW.',
    tags: ['wireless', 'rf'],
    objectives: ['ccna2:1.5'],
    difficulty: 'foundation',
  },
  {
    id: 'rf-3db',
    type: 'single',
    prompt: 'A signal increases by 3 dB. What happened to its power?',
    options: [
      {
        id: 'a',
        label: 'It tripled',
      },
      {
        id: 'b',
        label: 'It doubled',
      },
      {
        id: 'c',
        label: 'It increased tenfold',
      },
      {
        id: 'd',
        label: 'It halved',
      },
    ],
    answer: 'b',
    explanation: '+10 dB multiplies by ten.',
    tags: ['wireless', 'rf'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'rf-band',
    type: 'single',
    prompt: 'Why does 2.4 GHz usually reach further through walls than 5 GHz?',
    options: [
      {
        id: 'a',
        label: 'It uses more power',
      },
      {
        id: 'b',
        label: 'Its longer wavelength suffers less path loss and absorption',
      },
      {
        id: 'c',
        label: 'It uses MIMO',
      },
      {
        id: 'd',
        label: 'It is licensed',
      },
    ],
    answer: 'b',
    explanation: 'But it has few channels and is crowded.',
    tags: ['wireless', 'rf'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'rf-rssi',
    type: 'single',
    prompt: 'Which received signal level is a common design minimum for voice over Wi-Fi?',
    options: [
      {
        id: 'a',
        label: '−30 dBm',
      },
      {
        id: 'b',
        label: '−67 dBm',
      },
      {
        id: 'c',
        label: '−90 dBm',
      },
      {
        id: 'd',
        label: '+20 dBm',
      },
    ],
    answer: 'b',
    explanation: 'Below about −80 dBm connections struggle.',
    tags: ['wireless', 'rf'],
    objectives: ['np009:2.3'],
    difficulty: 'core',
  },
  {
    id: 'rf-snr',
    type: 'input',
    prompt: 'A signal is at −65 dBm and the noise floor at −92 dBm. What is the SNR in dB?',
    accept: ['27'],
    format: 'number',
    explanation: 'SNR = signal − noise = −65 − (−92) = 27 dB.',
    tags: ['wireless', 'rf'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'rf-eirp',
    type: 'single',
    prompt: 'What is EIRP?',
    options: [
      {
        id: 'a',
        label: 'Receiver sensitivity',
      },
      {
        id: 'b',
        label: 'Transmit power minus cable loss plus antenna gain',
      },
      {
        id: 'c',
        label: 'The noise floor',
      },
      {
        id: 'd',
        label: 'A channel width',
      },
    ],
    answer: 'b',
    explanation: 'Regulators cap it.',
    tags: ['wireless', 'rf'],
    objectives: ['ccna2:1.5'],
    difficulty: 'stretch',
  },
  {
    id: 'rf-half',
    type: 'single',
    prompt: 'Why is Wi-Fi airtime a scarce resource?',
    options: [
      {
        id: 'a',
        label: 'Radios are full-duplex',
      },
      {
        id: 'b',
        label: 'It is half-duplex and shared: only one device transmits on a channel at a time (CSMA/CA)',
      },
      {
        id: 'c',
        label: 'APs limit clients to one',
      },
      {
        id: 'd',
        label: 'Encryption is slow',
      },
    ],
    answer: 'b',
    explanation: 'Every client shares the channel.',
    tags: ['wireless'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'rf-bssid',
    type: 'single',
    prompt: 'What identifies a single AP radio’s network (BSS)?',
    options: [
      {
        id: 'a',
        label: 'The SSID',
      },
      {
        id: 'b',
        label: 'The BSSID — the AP radio’s MAC address',
      },
      {
        id: 'c',
        label: 'The channel',
      },
      {
        id: 'd',
        label: 'The VLAN',
      },
    ],
    answer: 'b',
    explanation: 'Several BSSs with one SSID form an ESS.',
    tags: ['wireless'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
];
