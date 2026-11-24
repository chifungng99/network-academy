import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 04-physical/interface-errors. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ie-down-down',
    type: 'single',
    prompt: 'An interface shows “down, line protocol is down”. Which layer is the likely problem?',
    options: [
      {
        id: 'a',
        label: 'Layer 1',
      },
      {
        id: 'b',
        label: 'Layer 3',
      },
      {
        id: 'c',
        label: 'Layer 4',
      },
      {
        id: 'd',
        label: 'Layer 7',
      },
    ],
    answer: 'a',
    explanation: 'No physical link: cable, far-end device, or optic.',
    tags: ['interface-errors'],
    objectives: ['ccna2:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'ie-admin',
    type: 'single',
    prompt: 'An interface shows “administratively down”. Why?',
    options: [
      {
        id: 'a',
        label: 'The cable is cut',
      },
      {
        id: 'b',
        label: 'It has been shut down in the configuration',
      },
      {
        id: 'c',
        label: 'Duplex mismatch',
      },
      {
        id: 'd',
        label: 'The MAC table is full',
      },
    ],
    answer: 'b',
    explanation: 'The shutdown command disables an interface administratively.',
    tags: ['interface-errors'],
    objectives: ['ccna2:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'ie-crc-only',
    type: 'single',
    prompt:
      'A 10 Gb/s fibre uplink shows steadily rising CRC errors, no collisions, no runts. Most likely cause?',
    options: [
      {
        id: 'a',
        label: 'Duplex mismatch',
      },
      {
        id: 'b',
        label: 'Congestion',
      },
      {
        id: 'c',
        label: 'Physical damage or dirt in the fibre path, or a failing optic',
      },
      {
        id: 'd',
        label: 'MTU mismatch',
      },
    ],
    answer: 'c',
    explanation: 'CRC errors alone, at full duplex, point to frames being damaged in transit.',
    tags: ['interface-errors'],
    objectives: ['ccna2:1.1', 'np009:5.2'],
    difficulty: 'core',
  },
  {
    id: 'ie-giants',
    type: 'single',
    prompt: 'A port shows thousands of giants but no CRC errors. What is the likely cause?',
    options: [
      {
        id: 'a',
        label: 'A bad cable',
      },
      {
        id: 'b',
        label: 'The neighbour is sending frames larger than the port’s MTU (jumbo frames)',
      },
      {
        id: 'c',
        label: 'Duplex mismatch',
      },
      {
        id: 'd',
        label: 'Too many VLANs',
      },
    ],
    answer: 'b',
    explanation: 'Giants with valid CRCs are oversized frames — an MTU mismatch.',
    tags: ['interface-errors', 'mtu'],
    objectives: ['np009:5.2'],
    difficulty: 'core',
  },
  {
    id: 'ie-drops',
    type: 'single',
    prompt:
      'Output drops climb on a server port while the output rate is close to line rate and there are no errors. What is it?',
    options: [
      {
        id: 'a',
        label: 'A faulty cable',
      },
      {
        id: 'b',
        label: 'Congestion: the queue overflows because traffic exceeds the link speed',
      },
      {
        id: 'c',
        label: 'A duplex mismatch',
      },
      {
        id: 'd',
        label: 'Port security',
      },
    ],
    answer: 'b',
    explanation:
      'No errors plus output drops at high utilisation means the port can’t send everything it is given.',
    tags: ['interface-errors', 'performance'],
    objectives: ['np009:5.4'],
    difficulty: 'core',
  },
  {
    id: 'ie-late',
    type: 'single',
    prompt: 'Late collisions are most commonly caused by…',
    options: [
      {
        id: 'a',
        label: 'Congestion',
      },
      {
        id: 'b',
        label: 'A duplex mismatch (seen on the half-duplex side)',
      },
      {
        id: 'c',
        label: 'A VLAN mismatch',
      },
      {
        id: 'd',
        label: 'Wrong IP address',
      },
    ],
    answer: 'b',
    explanation:
      'Late collisions happen after the first 64 bytes — normally impossible on a correctly working segment.',
    tags: ['interface-errors', 'duplex'],
    objectives: ['ccna2:1.1'],
    difficulty: 'core',
  },
  {
    id: 'ie-cumulative',
    type: 'single',
    prompt: 'You see 12,000 CRC errors on a port. What should you do before acting?',
    options: [
      {
        id: 'a',
        label: 'Replace the switch immediately',
      },
      {
        id: 'b',
        label:
          'Check whether the counter is still growing: clear counters or read it twice a few minutes apart',
      },
      {
        id: 'c',
        label: 'Reboot every PC',
      },
      {
        id: 'd',
        label: 'Ignore it',
      },
    ],
    answer: 'b',
    explanation:
      'Counters accumulate since the last clear; only growing counters describe a current problem.',
    tags: ['interface-errors', 'troubleshooting'],
    objectives: ['np009:5.2'],
    difficulty: 'core',
  },
  {
    id: 'ie-runts',
    type: 'single',
    prompt: 'What is a runt?',
    options: [
      {
        id: 'a',
        label: 'A frame longer than the maximum size',
      },
      {
        id: 'b',
        label: 'A frame shorter than the 64-byte minimum',
      },
      {
        id: 'c',
        label: 'A frame with the wrong VLAN',
      },
      {
        id: 'd',
        label: 'A dropped broadcast',
      },
    ],
    answer: 'b',
    explanation: 'Runts are undersized frames — often cut-off frames from collisions or a duplex mismatch.',
    tags: ['interface-errors'],
    objectives: ['ccna2:1.1'],
    difficulty: 'core',
  },
];
