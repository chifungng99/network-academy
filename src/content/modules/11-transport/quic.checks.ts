import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 11-transport/quic. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'qu-over',
    type: 'single',
    prompt: 'QUIC runs over which protocol?',
    options: [
      {
        id: 'a',
        label: 'TCP',
      },
      {
        id: 'b',
        label: 'UDP',
      },
      {
        id: 'c',
        label: 'IP directly',
      },
      {
        id: 'd',
        label: 'SCTP',
      },
    ],
    answer: 'b',
    explanation: 'UDP port 443 for HTTP/3.',
    tags: ['quic'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'qu-tls',
    type: 'single',
    prompt: 'How does QUIC handle encryption?',
    options: [
      {
        id: 'a',
        label: 'It doesn’t',
      },
      {
        id: 'b',
        label: 'TLS 1.3 is built into its handshake',
      },
      {
        id: 'c',
        label: 'It uses IPsec',
      },
      {
        id: 'd',
        label: 'It relies on WPA3',
      },
    ],
    answer: 'b',
    explanation: 'The transport and crypto handshakes are combined (RFC 9001).',
    tags: ['quic', 'tls'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'qu-rtt',
    type: 'single',
    prompt: 'How many round trips does a new QUIC connection take before HTTP data (no resumption)?',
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
        label: '2',
      },
      {
        id: 'd',
        label: '3',
      },
    ],
    answer: 'b',
    explanation: '1 RTT, versus TCP (1) + TLS 1.3 (1). Resumption can use 0-RTT.',
    tags: ['quic'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'qu-hol',
    type: 'single',
    prompt: 'What problem do QUIC streams avoid?',
    options: [
      {
        id: 'a',
        label: 'DNS spoofing',
      },
      {
        id: 'b',
        label: 'Head-of-line blocking: a loss in one stream doesn’t stall the others',
      },
      {
        id: 'c',
        label: 'ARP flooding',
      },
      {
        id: 'd',
        label: 'IP fragmentation',
      },
    ],
    answer: 'b',
    explanation: 'With TCP, one lost segment stalls every HTTP/2 stream behind it.',
    tags: ['quic'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'qu-migrate',
    type: 'single',
    prompt: 'Why can a QUIC connection survive a phone moving from Wi-Fi to 4G?',
    options: [
      {
        id: 'a',
        label: 'It uses the MAC address',
      },
      {
        id: 'b',
        label: 'Connections are identified by a connection ID, not the 5-tuple',
      },
      {
        id: 'c',
        label: 'It reconnects automatically with TCP',
      },
      {
        id: 'd',
        label: 'It can’t',
      },
    ],
    answer: 'b',
    explanation: 'The IP address can change while the connection ID stays.',
    tags: ['quic'],
    objectives: ['np009:1.1'],
    difficulty: 'stretch',
  },
  {
    id: 'qu-block',
    type: 'single',
    prompt: 'A company blocks UDP 443 at its firewall. What happens to browsers trying HTTP/3?',
    options: [
      {
        id: 'a',
        label: 'The websites fail',
      },
      {
        id: 'b',
        label: 'They fall back to HTTP/2 or HTTP/1.1 over TCP',
      },
      {
        id: 'c',
        label: 'They switch to UDP 80',
      },
      {
        id: 'd',
        label: 'They use FTP',
      },
    ],
    answer: 'b',
    explanation: 'Browsers fall back to TCP when QUIC fails.',
    tags: ['quic'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'qu-why',
    type: 'single',
    prompt: 'Why is QUIC implemented over UDP rather than as a new IP protocol?',
    options: [
      {
        id: 'a',
        label: 'UDP is faster than IP',
      },
      {
        id: 'b',
        label:
          'Every network and middlebox already passes UDP, and it can evolve in applications rather than OS kernels',
      },
      {
        id: 'c',
        label: 'UDP provides reliability',
      },
      {
        id: 'd',
        label: 'It is required by HTTP',
      },
    ],
    answer: 'b',
    explanation: 'Deployability: new IP protocols and TCP changes are blocked by middleboxes.',
    tags: ['quic'],
    objectives: ['np009:1.1'],
    difficulty: 'stretch',
  },
  {
    id: 'qu-inspect',
    type: 'single',
    prompt: 'Why does QUIC matter to organisations using TLS-inspecting proxies?',
    options: [
      {
        id: 'a',
        label: 'QUIC traffic is unencrypted',
      },
      {
        id: 'b',
        label: 'Their TCP-based TLS inspection doesn’t see QUIC, so it must be inspected or blocked',
      },
      {
        id: 'c',
        label: 'QUIC disables proxies',
      },
      {
        id: 'd',
        label: 'It doesn’t matter',
      },
    ],
    answer: 'b',
    explanation: 'Otherwise web traffic can bypass inspection over UDP 443.',
    tags: ['quic', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
