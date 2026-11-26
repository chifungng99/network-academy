import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 11-transport/seq-ack. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sa-what',
    type: 'single',
    prompt: 'What does TCP’s sequence number count?',
    options: [
      {
        id: 'a',
        label: 'Segments',
      },
      {
        id: 'b',
        label: 'Bytes',
      },
      {
        id: 'c',
        label: 'Packets',
      },
      {
        id: 'd',
        label: 'Seconds',
      },
    ],
    answer: 'b',
    explanation: 'Every byte has a number; a segment’s Seq is its first byte.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'sa-ackmean',
    type: 'single',
    prompt: 'What does Ack = 5001 mean?',
    options: [
      {
        id: 'a',
        label: 'Segment 5001 arrived',
      },
      {
        id: 'b',
        label: 'Everything up to byte 5000 arrived; send byte 5001 next',
      },
      {
        id: 'c',
        label: '5001 bytes are missing',
      },
      {
        id: 'd',
        label: 'The window is 5001',
      },
    ],
    answer: 'b',
    explanation: 'Acknowledgements are cumulative and name the next byte expected.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'sa-next',
    type: 'input',
    prompt: 'A segment has Seq=1001 and carries 500 bytes. What is the sequence number of the next segment?',
    accept: ['1501'],
    format: 'number',
    explanation: 'Next Seq = Seq + Len.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'sa-ack',
    type: 'input',
    prompt: 'The client sends Seq=1, Len=120. What Ack does the server send when it has received it?',
    accept: ['121'],
    format: 'number',
    explanation: 'Ack = Seq + Len of the data received.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'sa-rel',
    type: 'single',
    prompt: 'Why does Wireshark show sequence numbers starting at 0?',
    options: [
      {
        id: 'a',
        label: 'TCP always starts at 0',
      },
      {
        id: 'b',
        label: 'It shows them relative to each side’s random initial sequence number',
      },
      {
        id: 'c',
        label: 'It resets them every second',
      },
      {
        id: 'd',
        label: 'The capture is corrupt',
      },
    ],
    answer: 'b',
    explanation: 'The raw 32-bit values are random; relative numbers are easier to read.',
    tags: ['tools'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'sa-syn',
    type: 'single',
    prompt: 'How many sequence numbers does a SYN or FIN consume?',
    options: [
      {
        id: 'a',
        label: '0',
      },
      {
        id: 'b',
        label: '1',
      },
      {
        id: 'c',
        label: 'The MSS',
      },
      {
        id: 'd',
        label: '2',
      },
    ],
    answer: 'b',
    explanation: 'Each counts as one byte so it can be acknowledged.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'sa-cumul',
    type: 'single',
    prompt:
      'Bytes 1–1000 and 2001–3000 have arrived, but 1001–2000 is missing. What Ack does the receiver send?',
    options: [
      {
        id: 'a',
        label: '3001',
      },
      {
        id: 'b',
        label: '1001',
      },
      {
        id: 'c',
        label: '2001',
      },
      {
        id: 'd',
        label: 'It sends no ACK',
      },
    ],
    answer: 'b',
    explanation:
      'Acknowledgements are cumulative: only contiguous data can be acknowledged (SACK can report the rest).',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'stretch',
  },
  {
    id: 'sa-unseen',
    type: 'single',
    prompt: 'Wireshark marks a segment "[TCP ACKed unseen segment]". What does that usually mean?',
    options: [
      {
        id: 'a',
        label: 'The network lost the data',
      },
      {
        id: 'b',
        label: 'The capture missed a segment that the receiver did get',
      },
      {
        id: 'c',
        label: 'TCP is broken',
      },
      {
        id: 'd',
        label: 'A firewall changed the numbers',
      },
    ],
    answer: 'b',
    explanation: 'The receiver acknowledged data the capture point never saw.',
    tags: ['tools'],
    objectives: ['np009:5.5'],
    difficulty: 'stretch',
  },
];
