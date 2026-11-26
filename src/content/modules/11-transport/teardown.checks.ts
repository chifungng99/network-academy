import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 11-transport/teardown. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'td-fin',
    type: 'single',
    prompt: 'What does a FIN mean?',
    options: [
      {
        id: 'a',
        label: '"Abort the connection"',
      },
      {
        id: 'b',
        label: '"I have no more data to send"',
      },
      {
        id: 'c',
        label: '"Resend everything"',
      },
      {
        id: 'd',
        label: '"Open a new connection"',
      },
    ],
    answer: 'b',
    explanation: 'FIN closes one direction; the other may keep sending (half-close).',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'td-tw',
    type: 'single',
    prompt: 'Which side enters TIME-WAIT?',
    options: [
      {
        id: 'a',
        label: 'The side that closes first',
      },
      {
        id: 'b',
        label: 'Always the server',
      },
      {
        id: 'c',
        label: 'Always the client',
      },
      {
        id: 'd',
        label: 'Neither',
      },
    ],
    answer: 'a',
    explanation: 'The active closer waits 2 × MSL after its final ACK.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'td-why',
    type: 'single',
    prompt: 'Why does TIME-WAIT exist?',
    options: [
      {
        id: 'a',
        label: 'To keep the port reserved for ever',
      },
      {
        id: 'b',
        label: 'To answer a retransmitted FIN if the final ACK is lost, and let stray segments die out',
      },
      {
        id: 'c',
        label: 'To compress data',
      },
      {
        id: 'd',
        label: 'To measure RTT',
      },
    ],
    answer: 'b',
    explanation: 'Both reasons protect the next connection with the same 5-tuple.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'stretch',
  },
  {
    id: 'td-rst',
    type: 'single',
    prompt: 'How does RST differ from FIN?',
    options: [
      {
        id: 'a',
        label: 'RST is graceful',
      },
      {
        id: 'b',
        label: 'RST aborts immediately, discarding buffered data, with no TIME-WAIT',
      },
      {
        id: 'c',
        label: 'They are the same',
      },
      {
        id: 'd',
        label: 'RST only appears in UDP',
      },
    ],
    answer: 'b',
    explanation: 'RST is the abrupt close.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'td-half',
    type: 'single',
    prompt: 'After A sends FIN and B acknowledges it, can B still send data to A?',
    options: [
      {
        id: 'a',
        label: 'No',
      },
      {
        id: 'b',
        label: 'Yes — that is a half-close',
      },
      {
        id: 'c',
        label: 'Only urgent data',
      },
      {
        id: 'd',
        label: 'Only if A sends SYN again',
      },
    ],
    answer: 'b',
    explanation: 'Each direction closes separately.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'stretch',
  },
  {
    id: 'td-rstwhy',
    type: 'multi',
    prompt: 'When is a RST sent? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'A SYN arrives for a port with nothing listening',
      },
      {
        id: 'b',
        label: 'An application aborts a connection',
      },
      {
        id: 'c',
        label: 'A firewall/IPS kills a connection',
      },
      {
        id: 'd',
        label: 'After every normal close',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'Normal closes use FIN.',
    tags: ['tcp'],
    objectives: ['np009:1.1', 'np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'td-count',
    type: 'input',
    prompt: 'A common close: FIN, FIN-ACK, ACK. How many segments is that?',
    accept: ['3'],
    format: 'number',
    explanation: 'The second side combines its ACK and FIN.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'td-linux',
    type: 'single',
    prompt: 'How long does Linux keep a socket in TIME-WAIT?',
    options: [
      {
        id: 'a',
        label: '1 second',
      },
      {
        id: 'b',
        label: '60 seconds',
      },
      {
        id: 'c',
        label: '10 minutes',
      },
      {
        id: 'd',
        label: 'Until reboot',
      },
    ],
    answer: 'b',
    explanation: 'Linux uses 60 s; Windows defaults to 120 s.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'stretch',
  },
];
