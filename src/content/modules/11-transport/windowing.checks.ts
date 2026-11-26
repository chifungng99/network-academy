import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 11-transport/windowing. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'wi-rwnd',
    type: 'single',
    prompt: 'What does the receive window advertised in every TCP segment protect?',
    options: [
      {
        id: 'a',
        label: 'The network',
      },
      {
        id: 'b',
        label: 'The receiver’s buffer',
      },
      {
        id: 'c',
        label: 'The sender’s CPU',
      },
      {
        id: 'd',
        label: 'The switch',
      },
    ],
    answer: 'b',
    explanation: 'Flow control: never more unacknowledged data than the receiver can hold.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'wi-cwnd',
    type: 'single',
    prompt: 'Which window is NOT visible in a packet capture?',
    options: [
      {
        id: 'a',
        label: 'The receive window',
      },
      {
        id: 'b',
        label: 'The congestion window',
      },
      {
        id: 'c',
        label: 'Both are visible',
      },
      {
        id: 'd',
        label: 'Neither is visible',
      },
    ],
    answer: 'b',
    explanation: 'cwnd lives only in the sender; you infer it from how much it sends.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'wi-limit',
    type: 'single',
    prompt: 'How much unacknowledged data may a sender have in flight?',
    options: [
      {
        id: 'a',
        label: 'cwnd + rwnd',
      },
      {
        id: 'b',
        label: 'min(cwnd, rwnd)',
      },
      {
        id: 'c',
        label: 'max(cwnd, rwnd)',
      },
      {
        id: 'd',
        label: 'Always 64 KB',
      },
    ],
    answer: 'b',
    explanation: 'The smaller of the two limits wins.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'wi-slowstart',
    type: 'single',
    prompt: 'During slow start, how does cwnd grow?',
    options: [
      {
        id: 'a',
        label: 'By one segment per round trip',
      },
      {
        id: 'b',
        label: 'By one segment per ACK — doubling every round trip',
      },
      {
        id: 'c',
        label: 'It stays fixed',
      },
      {
        id: 'd',
        label: 'It halves every round trip',
      },
    ],
    answer: 'b',
    explanation: 'Exponential growth until ssthresh, then congestion avoidance.',
    tags: ['tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'wi-3dup',
    type: 'single',
    prompt: 'A sender receives three duplicate ACKs. What does it do?',
    options: [
      {
        id: 'a',
        label: 'Waits for the retransmission timer',
      },
      {
        id: 'b',
        label: 'Fast retransmit: resends the missing segment and halves cwnd',
      },
      {
        id: 'c',
        label: 'Closes the connection',
      },
      {
        id: 'd',
        label: 'Resets cwnd to 1 and waits',
      },
    ],
    answer: 'b',
    explanation: 'Duplicate ACKs mean data still flows; only one segment is missing.',
    tags: ['tcp'],
    objectives: ['np009:5.4'],
    difficulty: 'core',
  },
  {
    id: 'wi-rto',
    type: 'single',
    prompt: 'After a retransmission timeout, what happens to cwnd?',
    options: [
      {
        id: 'a',
        label: 'It doubles',
      },
      {
        id: 'b',
        label: 'It falls to one segment (back to slow start)',
      },
      {
        id: 'c',
        label: 'It halves',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'b',
    explanation: 'A timeout is treated as serious congestion.',
    tags: ['tcp'],
    objectives: ['np009:5.4'],
    difficulty: 'core',
  },
  {
    id: 'wi-zero',
    type: 'single',
    prompt: 'A capture shows the receiver advertising "ZeroWindow" repeatedly. What is the likely cause?',
    options: [
      {
        id: 'a',
        label: 'Packet loss on the WAN',
      },
      {
        id: 'b',
        label: 'The receiving application isn’t reading data fast enough',
      },
      {
        id: 'c',
        label: 'A duplex mismatch',
      },
      {
        id: 'd',
        label: 'DNS failure',
      },
    ],
    answer: 'b',
    explanation: 'Flow control is pausing the sender because the receiver’s buffer is full.',
    tags: ['tcp', 'troubleshooting'],
    objectives: ['np009:5.4', 'np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'wi-bdp',
    type: 'single',
    prompt:
      'One TCP connection uses a 64 KB window over a 100 ms round trip. Roughly what is its maximum throughput?',
    options: [
      {
        id: 'a',
        label: 'About 5 Mb/s',
      },
      {
        id: 'b',
        label: 'About 64 Mb/s',
      },
      {
        id: 'c',
        label: 'About 640 Mb/s',
      },
      {
        id: 'd',
        label: 'The link speed',
      },
    ],
    answer: 'a',
    explanation:
      'Throughput ≤ window / RTT = 65,535 B / 0.1 s ≈ 655 KB/s ≈ 5.2 Mb/s. Window scaling fixes this.',
    tags: ['tcp', 'throughput'],
    objectives: ['np009:5.4'],
    difficulty: 'stretch',
  },
];
