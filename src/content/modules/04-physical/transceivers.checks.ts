import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 04-physical/transceivers. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'tr-sfpplus',
    type: 'single',
    prompt: 'Which form factor is the usual choice for a 10 Gb/s uplink?',
    options: [
      {
        id: 'a',
        label: 'SFP',
      },
      {
        id: 'b',
        label: 'SFP+',
      },
      {
        id: 'c',
        label: 'QSFP28',
      },
      {
        id: 'd',
        label: 'RJ11',
      },
    ],
    answer: 'b',
    explanation: 'SFP+ is the 10 Gb/s small form-factor pluggable.',
    tags: ['transceivers'],
    objectives: ['np009:1.5'],
    difficulty: 'foundation',
  },
  {
    id: 'tr-qsfp28',
    type: 'single',
    prompt: 'What speed is a QSFP28 module typically?',
    options: [
      {
        id: 'a',
        label: '1 Gb/s',
      },
      {
        id: 'b',
        label: '10 Gb/s',
      },
      {
        id: 'c',
        label: '25 Gb/s',
      },
      {
        id: 'd',
        label: '100 Gb/s',
      },
    ],
    answer: 'd',
    explanation:
      'QSFP28 carries 100 Gb/s (four 25 Gb/s lanes) and can often break out into four 25 Gb/s links.',
    tags: ['transceivers'],
    objectives: ['np009:1.5'],
    difficulty: 'core',
  },
  {
    id: 'tr-match',
    type: 'single',
    prompt: 'One end of a fibre link has a 10GBASE-SR optic. What must the other end have?',
    options: [
      {
        id: 'a',
        label: 'Any 10 Gb/s optic',
      },
      {
        id: 'b',
        label: 'A matching 10GBASE-SR optic on the same multimode fibre',
      },
      {
        id: 'c',
        label: 'A 10GBASE-LR optic',
      },
      {
        id: 'd',
        label: 'An RJ45 module',
      },
    ],
    answer: 'b',
    explanation: 'Both ends must use the same optical standard (wavelength, fibre type) to communicate.',
    tags: ['transceivers'],
    objectives: ['np009:1.5'],
    difficulty: 'core',
  },
  {
    id: 'tr-dac',
    type: 'single',
    prompt: 'A server three metres away in the same rack needs a 10 Gb/s link. What is usually cheapest?',
    options: [
      {
        id: 'a',
        label: 'Two LR optics and single-mode fibre',
      },
      {
        id: 'b',
        label: 'A DAC (direct-attach copper) cable',
      },
      {
        id: 'c',
        label: 'A Cat5e cable',
      },
      {
        id: 'd',
        label: 'An MPO trunk',
      },
    ],
    answer: 'b',
    explanation:
      'A DAC has the transceiver shells fused to twinax cable — cheap and low-power for short runs.',
    tags: ['transceivers'],
    objectives: ['np009:1.5'],
    difficulty: 'core',
  },
  {
    id: 'tr-lc',
    type: 'single',
    prompt: 'Which fibre connector is used on almost all SFP and SFP+ optics?',
    options: [
      {
        id: 'a',
        label: 'ST',
      },
      {
        id: 'b',
        label: 'SC',
      },
      {
        id: 'c',
        label: 'LC',
      },
      {
        id: 'd',
        label: 'F-type',
      },
    ],
    answer: 'c',
    explanation: 'LC is small and latching and usually comes as a duplex pair.',
    tags: ['transceivers'],
    objectives: ['np009:1.5'],
    difficulty: 'foundation',
  },
  {
    id: 'tr-mpo',
    type: 'single',
    prompt: 'What is an MPO connector used for?',
    options: [
      {
        id: 'a',
        label: 'A single fibre',
      },
      {
        id: 'b',
        label: 'Many fibres in one ferrule, for parallel optics such as 100GBASE-SR4',
      },
      {
        id: 'c',
        label: 'Coax',
      },
      {
        id: 'd',
        label: 'Telephone lines',
      },
    ],
    answer: 'b',
    explanation: 'MPO/MTP terminates 8, 12 or more fibres, used for parallel optics and trunk cabling.',
    tags: ['transceivers'],
    objectives: ['np009:1.5'],
    difficulty: 'core',
  },
  {
    id: 'tr-dom',
    type: 'single',
    prompt: 'Which information does digital optical monitoring (DOM) give you?',
    options: [
      {
        id: 'a',
        label: 'The VLAN of the port',
      },
      {
        id: 'b',
        label: 'Transceiver temperature, voltage and transmit/receive light levels',
      },
      {
        id: 'c',
        label: 'The MAC table',
      },
      {
        id: 'd',
        label: 'The CPU load of the switch',
      },
    ],
    answer: 'b',
    explanation:
      'DOM values, e.g. in show interfaces transceiver, help diagnose dirty connectors, damaged fibre and over-long runs.',
    tags: ['transceivers', 'troubleshooting'],
    objectives: ['ccna2:1.1'],
    difficulty: 'core',
  },
  {
    id: 'tr-rx-low',
    type: 'single',
    prompt:
      'Received optical power is near the low-alarm threshold on a link with CRC errors. What does that suggest?',
    options: [
      {
        id: 'a',
        label: 'Duplex mismatch',
      },
      {
        id: 'b',
        label: 'Too much light: the link is too short',
      },
      {
        id: 'c',
        label: 'Loss in the path: dirty or damaged connectors or fibre, or a run too long for the optic',
      },
      {
        id: 'd',
        label: 'A VLAN mismatch',
      },
    ],
    answer: 'c',
    explanation: 'Low receive power means light is being lost somewhere along the path.',
    tags: ['transceivers', 'troubleshooting'],
    objectives: ['ccna2:1.1'],
    difficulty: 'core',
  },
];
