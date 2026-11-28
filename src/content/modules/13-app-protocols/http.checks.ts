import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 13-app-protocols/http. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ht-host',
    type: 'single',
    prompt: 'Why is the Host header required in HTTP/1.1?',
    options: [
      {
        id: 'a',
        label: 'For caching',
      },
      {
        id: 'b',
        label: 'So one server at one IP address can host many sites',
      },
      {
        id: 'c',
        label: 'To encrypt the request',
      },
      {
        id: 'd',
        label: 'It carries the client’s address',
      },
    ],
    answer: 'b',
    explanation: 'Name-based virtual hosting; SNI does the same job for TLS.',
    tags: ['http'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'ht-404',
    type: 'single',
    prompt: 'A server answers 404. What does that mean?',
    options: [
      {
        id: 'a',
        label: 'Server error',
      },
      {
        id: 'b',
        label: 'The resource was not found',
      },
      {
        id: 'c',
        label: 'Redirect',
      },
      {
        id: 'd',
        label: 'Access denied after login',
      },
    ],
    answer: 'b',
    explanation: '4xx are client errors; 404 Not Found.',
    tags: ['http'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'ht-502',
    type: 'single',
    prompt: 'A user gets 502 Bad Gateway. Where is the problem most likely?',
    options: [
      {
        id: 'a',
        label: 'The user’s browser',
      },
      {
        id: 'b',
        label: 'Between a proxy or load balancer and the server behind it',
      },
      {
        id: 'c',
        label: 'DNS',
      },
      {
        id: 'd',
        label: 'The user’s Wi-Fi',
      },
    ],
    answer: 'b',
    explanation: 'The proxy answered, but couldn’t get a valid response from upstream.',
    tags: ['http', 'troubleshooting'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'ht-h2',
    type: 'single',
    prompt: 'What is the main improvement of HTTP/2 over HTTP/1.1?',
    options: [
      {
        id: 'a',
        label: 'Encryption',
      },
      {
        id: 'b',
        label: 'Many requests multiplexed as streams on one connection, with header compression',
      },
      {
        id: 'c',
        label: 'UDP transport',
      },
      {
        id: 'd',
        label: 'New methods',
      },
    ],
    answer: 'b',
    explanation: 'Binary framing and streams; still over TCP.',
    tags: ['http'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ht-h3',
    type: 'single',
    prompt: 'Which transport does HTTP/3 use?',
    options: [
      {
        id: 'a',
        label: 'TCP 443',
      },
      {
        id: 'b',
        label: 'QUIC over UDP 443',
      },
      {
        id: 'c',
        label: 'SCTP',
      },
      {
        id: 'd',
        label: 'TCP 80',
      },
    ],
    answer: 'b',
    explanation: 'QUIC brings its own streams and TLS 1.3.',
    tags: ['http', 'quic'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ht-hol',
    type: 'single',
    prompt: 'Why does one lost TCP segment slow every stream in an HTTP/2 connection?',
    options: [
      {
        id: 'a',
        label: 'HTTP/2 retransmits everything',
      },
      {
        id: 'b',
        label: 'TCP delivers bytes in order, so later data waits for the missing segment',
      },
      {
        id: 'c',
        label: 'Streams share a window',
      },
      {
        id: 'd',
        label: 'It doesn’t',
      },
    ],
    answer: 'b',
    explanation: 'Transport-level head-of-line blocking; QUIC removes it.',
    tags: ['http'],
    objectives: ['np009:1.4'],
    difficulty: 'stretch',
  },
  {
    id: 'ht-stateless',
    type: 'single',
    prompt: 'How do web applications keep a user logged in when HTTP is stateless?',
    options: [
      {
        id: 'a',
        label: 'The TCP connection stays open forever',
      },
      {
        id: 'b',
        label: 'Cookies or tokens sent with every request',
      },
      {
        id: 'c',
        label: 'The IP address',
      },
      {
        id: 'd',
        label: 'DNS',
      },
    ],
    answer: 'b',
    explanation: 'Set-Cookie, then Cookie on later requests.',
    tags: ['http'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ht-hsts',
    type: 'single',
    prompt: 'What does the Strict-Transport-Security header do?',
    options: [
      {
        id: 'a',
        label: 'Blocks HTTP/3',
      },
      {
        id: 'b',
        label: 'Tells the browser to use only HTTPS for the site in future',
      },
      {
        id: 'c',
        label: 'Signs the page',
      },
      {
        id: 'd',
        label: 'Enables caching',
      },
    ],
    answer: 'b',
    explanation: 'Stops later visits being downgraded to plain HTTP.',
    tags: ['http', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
];
