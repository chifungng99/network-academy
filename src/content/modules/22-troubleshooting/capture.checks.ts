import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 22-troubleshooting/capture. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ca-where',
    type: 'single',
    prompt:
      'Users say the server never replies; the server team says it never receives anything. Where is the single most useful capture?',
    options: [
      {
        id: 'a',
        label: 'On the server',
      },
      {
        id: 'b',
        label: 'On a user PC only',
      },
      {
        id: 'c',
        label: 'On the DNS server',
      },
      {
        id: 'd',
        label: 'On the internet',
      },
    ],
    answer: 'a',
    explanation: 'It shows whether requests arrive and whether replies leave.',
    tags: ['troubleshooting', 'capture'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ca-filter',
    type: 'single',
    prompt: 'Which is a tcpdump capture filter for traffic to or from one host on port 80?',
    options: [
      {
        id: 'a',
        label: 'host 192.168.10.10 and port 80',
      },
      {
        id: 'b',
        label: 'ip.addr == 192.168.10.10 && tcp.port == 80',
      },
      {
        id: 'c',
        label: 'filter=192.168.10.10:80',
      },
      {
        id: 'd',
        label: '-host 192.168.10.10 -port 80',
      },
    ],
    answer: 'a',
    explanation: 'Option b is Wireshark display-filter syntax.',
    tags: ['troubleshooting', 'capture'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ca-display',
    type: 'single',
    prompt: 'What is a display filter?',
    options: [
      {
        id: 'a',
        label: 'A filter that chooses which already-captured packets you see',
      },
      {
        id: 'b',
        label: 'A filter that decides what is recorded',
      },
      {
        id: 'c',
        label: 'A switch ACL',
      },
      {
        id: 'd',
        label: 'A firewall rule',
      },
    ],
    answer: 'a',
    explanation: 'Capture filters decide what is recorded.',
    tags: ['troubleshooting', 'capture'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ca-syns',
    type: 'single',
    prompt: 'A capture on the client shows SYN, SYN, SYN to port 443 and nothing back. What next?',
    options: [
      {
        id: 'a',
        label: 'Capture at the server to see whether SYNs arrive and SYN-ACKs leave',
      },
      {
        id: 'b',
        label: 'Restart the client',
      },
      {
        id: 'c',
        label: 'Flush DNS',
      },
      {
        id: 'd',
        label: 'Change the client’s IP',
      },
    ],
    answer: 'a',
    explanation: 'It separates a forward-path problem from a return-path problem.',
    tags: ['troubleshooting', 'capture', 'tcp'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ca-retrans',
    type: 'single',
    prompt: 'A capture shows many retransmissions and duplicate ACKs on one link. Likely causes?',
    options: [
      {
        id: 'a',
        label: 'Packet loss: errors, congestion or a duplex mismatch',
      },
      {
        id: 'b',
        label: 'A missing DNS record',
      },
      {
        id: 'c',
        label: 'A wrong default gateway',
      },
      {
        id: 'd',
        label: 'A certificate problem',
      },
    ],
    answer: 'a',
    explanation: 'Check interface error counters and utilisation.',
    tags: ['troubleshooting', 'capture', 'performance'],
    objectives: ['np009:5.4'],
    difficulty: 'core',
  },
  {
    id: 'ca-zero',
    type: 'single',
    prompt: 'The server keeps advertising a zero TCP window. What does that indicate?',
    options: [
      {
        id: 'a',
        label: 'The receiving application can’t keep up — a host problem, not the network',
      },
      {
        id: 'b',
        label: 'A routing loop',
      },
      {
        id: 'c',
        label: 'An ACL block',
      },
      {
        id: 'd',
        label: 'A duplex mismatch',
      },
    ],
    answer: 'a',
    explanation: 'Flow control is telling the sender to wait (Module 11).',
    tags: ['troubleshooting', 'capture', 'tcp'],
    objectives: ['np009:5.4'],
    difficulty: 'stretch',
  },
  {
    id: 'ca-file',
    type: 'single',
    prompt: 'Which tcpdump option saves packets to a file for Wireshark?',
    options: [
      {
        id: 'a',
        label: '-w capture.pcap',
      },
      {
        id: 'b',
        label: '-r capture.pcap',
      },
      {
        id: 'c',
        label: '-nn',
      },
      {
        id: 'd',
        label: '-c capture.pcap',
      },
    ],
    answer: 'a',
    explanation: '-r reads a file; -nn disables name resolution; -c sets a packet count.',
    tags: ['troubleshooting', 'capture'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ca-care',
    type: 'multi',
    prompt: 'Which practices apply to packet captures? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'Capture only where you are authorised to',
      },
      {
        id: 'b',
        label: 'Filter to what the problem needs',
      },
      {
        id: 'c',
        label: 'Store securely and delete when done',
      },
      {
        id: 'd',
        label: 'Share them freely — they’re just packets',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'Captures can contain credentials and personal data.',
    tags: ['troubleshooting', 'capture', 'security'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
];
