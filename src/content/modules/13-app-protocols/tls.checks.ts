import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 13-app-protocols/tls. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'tl-props',
    type: 'multi',
    prompt: 'Which properties does TLS provide? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'Confidentiality',
      },
      {
        id: 'b',
        label: 'Integrity',
      },
      {
        id: 'c',
        label: 'Server authentication',
      },
      {
        id: 'd',
        label: 'Hiding the server’s IP address',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'IP addresses, ports and traffic sizes stay visible.',
    tags: ['tls'],
    objectives: ['np009:4.1'],
    difficulty: 'foundation',
  },
  {
    id: 'tl-rtt',
    type: 'single',
    prompt: 'How many round trips does a full TLS 1.3 handshake take before the client can send data?',
    options: [
      {
        id: 'a',
        label: 'None',
      },
      {
        id: 'b',
        label: 'One',
      },
      {
        id: 'c',
        label: 'Two',
      },
      {
        id: 'd',
        label: 'Three',
      },
    ],
    answer: 'b',
    explanation: 'TLS 1.2 needed two. (0-RTT is only for resumption.)',
    tags: ['tls'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'tl-keyshare',
    type: 'single',
    prompt: 'Why does the TLS 1.3 ClientHello already contain a key share?',
    options: [
      {
        id: 'a',
        label: 'To sign the certificate',
      },
      {
        id: 'b',
        label: 'So the server can complete the key exchange in its first reply, saving a round trip',
      },
      {
        id: 'c',
        label: 'For SNI',
      },
      {
        id: 'd',
        label: 'It doesn’t',
      },
    ],
    answer: 'b',
    explanation: 'The client guesses the group the server will choose.',
    tags: ['tls'],
    objectives: ['np009:1.4'],
    difficulty: 'stretch',
  },
  {
    id: 'tl-sni',
    type: 'single',
    prompt: 'Which piece of information is normally visible in clear in a TLS 1.3 handshake?',
    options: [
      {
        id: 'a',
        label: 'The URL path',
      },
      {
        id: 'b',
        label: 'The server name (SNI)',
      },
      {
        id: 'c',
        label: 'The cookies',
      },
      {
        id: 'd',
        label: 'The certificate',
      },
    ],
    answer: 'b',
    explanation: 'Without Encrypted Client Hello, SNI is in clear; TLS 1.3 encrypts the certificate.',
    tags: ['tls'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'tl-pfs',
    type: 'single',
    prompt: 'What does forward secrecy protect against?',
    options: [
      {
        id: 'a',
        label: 'Expired certificates',
      },
      {
        id: 'b',
        label: 'Decrypting recorded traffic after the server’s private key is stolen later',
      },
      {
        id: 'c',
        label: 'Replay attacks',
      },
      {
        id: 'd',
        label: 'DNS spoofing',
      },
    ],
    answer: 'b',
    explanation: 'Ephemeral (EC)DHE keys are discarded after each session.',
    tags: ['tls', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'tl-chain',
    type: 'single',
    prompt: 'A browser checks a certificate chain. What must it lead to?',
    options: [
      {
        id: 'a',
        label: 'Any CA',
      },
      {
        id: 'b',
        label: 'A root CA in the browser’s trust store',
      },
      {
        id: 'c',
        label: 'The server’s own key',
      },
      {
        id: 'd',
        label: 'A DNS record',
      },
    ],
    answer: 'b',
    explanation: 'Intermediates are sent by the server; the root must already be trusted.',
    tags: ['tls', 'certificate'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'tl-old',
    type: 'single',
    prompt: 'Which versions should be disabled on a server today?',
    options: [
      {
        id: 'a',
        label: 'TLS 1.2 and 1.3',
      },
      {
        id: 'b',
        label: 'SSL 3.0, TLS 1.0 and TLS 1.1',
      },
      {
        id: 'c',
        label: 'Only TLS 1.3',
      },
      {
        id: 'd',
        label: 'None',
      },
    ],
    answer: 'b',
    explanation: 'RFC 8996 deprecated TLS 1.0 and 1.1.',
    tags: ['tls', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'tl-0rtt',
    type: 'single',
    prompt: 'What risk does TLS 1.3 0-RTT data carry?',
    options: [
      {
        id: 'a',
        label: 'No encryption',
      },
      {
        id: 'b',
        label: 'It can be replayed by an attacker',
      },
      {
        id: 'c',
        label: 'It disables certificates',
      },
      {
        id: 'd',
        label: 'It uses RSA key exchange',
      },
    ],
    answer: 'b',
    explanation: 'Only idempotent requests should use it.',
    tags: ['tls', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'stretch',
  },
];
