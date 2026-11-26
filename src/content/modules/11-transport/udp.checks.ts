import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 11-transport/udp. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ud-hdr',
    type: 'input',
    prompt: 'How many bytes is the UDP header?',
    accept: ['8'],
    format: 'number',
    explanation: 'Source port, destination port, length, checksum: 2 bytes each.',
    tags: ['udp'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'ud-not',
    type: 'multi',
    prompt: 'Which does UDP NOT provide? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'Port numbers',
      },
      {
        id: 'b',
        label: 'Acknowledgements and retransmission',
      },
      {
        id: 'c',
        label: 'Ordering',
      },
      {
        id: 'd',
        label: 'Congestion control',
      },
    ],
    answer: ['b', 'c', 'd'],
    explanation: 'UDP adds only ports and a checksum to IP.',
    tags: ['udp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'ud-voip',
    type: 'single',
    prompt: 'Why does VoIP media use UDP rather than TCP?',
    options: [
      {
        id: 'a',
        label: 'UDP is encrypted',
      },
      {
        id: 'b',
        label: 'A late packet is useless; retransmitting it would only add delay',
      },
      {
        id: 'c',
        label: 'TCP can’t carry audio',
      },
      {
        id: 'd',
        label: 'UDP guarantees delivery',
      },
    ],
    answer: 'b',
    explanation: 'Real-time traffic prefers loss to delay.',
    tags: ['udp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'ud-dns',
    type: 'single',
    prompt: 'Why is a DNS query usually sent over UDP?',
    options: [
      {
        id: 'a',
        label: 'DNS answers are always huge',
      },
      {
        id: 'b',
        label: 'One small request and one small reply — no handshake round trip needed',
      },
      {
        id: 'c',
        label: 'DNS needs encryption',
      },
      {
        id: 'd',
        label: 'UDP is required by firewalls',
      },
    ],
    answer: 'b',
    explanation: 'Large answers and zone transfers use TCP 53.',
    tags: ['udp', 'dns'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ud-multicast',
    type: 'single',
    prompt: 'Which can use broadcast or multicast?',
    options: [
      {
        id: 'a',
        label: 'TCP only',
      },
      {
        id: 'b',
        label: 'UDP',
      },
      {
        id: 'c',
        label: 'Neither',
      },
      {
        id: 'd',
        label: 'Both equally',
      },
    ],
    answer: 'b',
    explanation: 'TCP connections are always one-to-one.',
    tags: ['udp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'ud-quic',
    type: 'single',
    prompt: 'What runs over UDP to provide a reliable, encrypted transport for HTTP/3?',
    options: [
      {
        id: 'a',
        label: 'SCTP',
      },
      {
        id: 'b',
        label: 'QUIC',
      },
      {
        id: 'c',
        label: 'RTP',
      },
      {
        id: 'd',
        label: 'DTLS',
      },
    ],
    answer: 'b',
    explanation: 'QUIC builds reliability and TLS 1.3 on top of UDP.',
    tags: ['quic'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ud-amp',
    type: 'single',
    prompt: 'Why are open UDP services useful for amplification attacks?',
    options: [
      {
        id: 'a',
        label: 'UDP is faster',
      },
      {
        id: 'b',
        label:
          'No handshake verifies the source address, so small spoofed requests can trigger large replies at a victim',
      },
      {
        id: 'c',
        label: 'UDP has no checksum',
      },
      {
        id: 'd',
        label: 'They aren’t',
      },
    ],
    answer: 'b',
    explanation: 'DNS, NTP, memcached and SSDP have all been abused this way.',
    tags: ['udp', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'stretch',
  },
  {
    id: 'ud-syslog',
    type: 'single',
    prompt: 'Which port does traditional syslog use?',
    options: [
      {
        id: 'a',
        label: '514 UDP',
      },
      {
        id: 'b',
        label: '161 UDP',
      },
      {
        id: 'c',
        label: '123 UDP',
      },
      {
        id: 'd',
        label: '69 UDP',
      },
    ],
    answer: 'a',
    explanation: 'Syslog: UDP 514 (TCP 6514 for syslog over TLS).',
    tags: ['port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
];
