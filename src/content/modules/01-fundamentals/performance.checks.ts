import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 01-fundamentals/performance. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'pf-bw-vs-tp',
    type: 'single',
    prompt: 'A link is rated at 1 Gb/s, but a download measures 620 Mb/s. What are these two numbers?',
    options: [
      {
        id: 'a',
        label: '1 Gb/s is throughput; 620 Mb/s is bandwidth',
      },
      {
        id: 'b',
        label: '1 Gb/s is bandwidth; 620 Mb/s is throughput',
      },
      {
        id: 'c',
        label: 'Both are latency',
      },
      {
        id: 'd',
        label: 'Both are jitter',
      },
    ],
    answer: 'b',
    explanation: 'Bandwidth is the capacity; throughput is what a transfer actually achieves.',
    tags: ['performance'],
    objectives: ['np009:5.4'],
    difficulty: 'foundation',
  },
  {
    id: 'pf-bytes',
    type: 'input',
    prompt: 'A 200 Mb/s connection downloads at most how many megabytes per second?',
    accept: ['25'],
    format: 'number',
    explanation: 'Divide bits by 8: 200 ÷ 8 = 25 MB/s.',
    tags: ['performance'],
    difficulty: 'foundation',
  },
  {
    id: 'pf-latency',
    type: 'single',
    prompt: 'Doubling the bandwidth of a link mostly helps which of these?',
    options: [
      {
        id: 'a',
        label: 'Loading many small web pages over a long distance',
      },
      {
        id: 'b',
        label: 'Downloading a 50 GB file',
      },
      {
        id: 'c',
        label: 'Reducing jitter on a voice call',
      },
      {
        id: 'd',
        label: 'Reducing round-trip time',
      },
    ],
    answer: 'b',
    explanation:
      'Bandwidth makes the pipe wider, not shorter. Large transfers benefit; small, round-trip-bound requests barely change.',
    tags: ['performance'],
    objectives: ['np009:5.4'],
    difficulty: 'core',
  },
  {
    id: 'pf-voice',
    type: 'single',
    prompt: 'Which matters most for a VoIP call?',
    options: [
      {
        id: 'a',
        label: 'High bandwidth',
      },
      {
        id: 'b',
        label: 'Low latency and low jitter',
      },
      {
        id: 'c',
        label: 'Large TCP windows',
      },
      {
        id: 'd',
        label: 'Jumbo frames',
      },
    ],
    answer: 'b',
    explanation:
      'Voice uses little bandwidth but needs packets to arrive quickly and evenly; there is no time to resend late packets.',
    tags: ['performance', 'voip'],
    objectives: ['np009:5.4'],
    difficulty: 'core',
  },
  {
    id: 'pf-jitter',
    type: 'single',
    prompt: 'What is jitter?',
    options: [
      {
        id: 'a',
        label: 'The total delay of a packet',
      },
      {
        id: 'b',
        label: 'The variation in delay between packets',
      },
      {
        id: 'c',
        label: 'The percentage of packets lost',
      },
      {
        id: 'd',
        label: 'The link’s capacity',
      },
    ],
    answer: 'b',
    explanation: 'Jitter is inconsistency in delay, usually caused by changing queues.',
    tags: ['performance'],
    objectives: ['np009:5.4'],
    difficulty: 'foundation',
  },
  {
    id: 'pf-distance',
    type: 'single',
    prompt:
      'Light in fibre covers about 200,000 km per second. Roughly how much one-way delay does 2,000 km of fibre add?',
    options: [
      {
        id: 'a',
        label: '0.1 ms',
      },
      {
        id: 'b',
        label: '1 ms',
      },
      {
        id: 'c',
        label: '10 ms',
      },
      {
        id: 'd',
        label: '100 ms',
      },
    ],
    answer: 'c',
    explanation: '2,000 km ÷ 200,000 km/s = 0.01 s = 10 ms, before any router or queue.',
    tags: ['performance', 'latency'],
    difficulty: 'core',
  },
  {
    id: 'pf-window',
    type: 'single',
    prompt:
      'A server and client 100 ms apart can only use a 64 KB TCP window. Roughly what is the maximum throughput, whatever the link speed?',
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
        label: 'Unlimited',
      },
    ],
    answer: 'a',
    explanation:
      'Throughput ≤ window ÷ RTT = 65,535 × 8 bits ÷ 0.1 s ≈ 5.2 Mb/s. TCP window scaling removes this limit.',
    tags: ['performance', 'tcp'],
    difficulty: 'stretch',
  },
  {
    id: 'pf-causes',
    type: 'multi',
    prompt: 'Which of these reduce throughput below the link’s bandwidth? Select all that apply.',
    options: [
      {
        id: 'hdr',
        label: 'Protocol header overhead',
      },
      {
        id: 'cong',
        label: 'Congestion from other traffic',
      },
      {
        id: 'loss',
        label: 'Packet loss and retransmission',
      },
      {
        id: 'colour',
        label: 'The colour of the cable',
      },
    ],
    answer: ['hdr', 'cong', 'loss'],
    explanation: 'Headers, sharing, loss and window limits all reduce achieved throughput.',
    tags: ['performance'],
    objectives: ['np009:5.4'],
    difficulty: 'core',
  },
];
