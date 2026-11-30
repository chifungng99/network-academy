import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 22-troubleshooting/sockets-tools. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'so-listen',
    type: 'single',
    prompt: 'Which Linux command lists listening TCP and UDP ports with their processes?',
    options: [
      {
        id: 'a',
        label: 'ss -tulpn',
      },
      {
        id: 'b',
        label: 'ip route',
      },
      {
        id: 'c',
        label: 'dig',
      },
      {
        id: 'd',
        label: 'arp -a',
      },
    ],
    answer: 'a',
    explanation: '`netstat -ano` is the Windows equivalent.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'so-loopback',
    type: 'single',
    prompt: '`ss -tln` shows 127.0.0.1:5432. Remote clients get “connection refused”. Why?',
    options: [
      {
        id: 'a',
        label: 'The service listens on loopback only',
      },
      {
        id: 'b',
        label: 'The firewall blocks it',
      },
      {
        id: 'c',
        label: 'DNS is wrong',
      },
      {
        id: 'd',
        label: 'The route is missing',
      },
    ],
    answer: 'a',
    explanation: 'Bind it to the server’s address or 0.0.0.0, deliberately.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'so-refused',
    type: 'single',
    prompt: 'Test-NetConnection to port 443 is refused immediately. What does that mean?',
    options: [
      {
        id: 'a',
        label: 'The host replied with RST: reachable, but nothing listening on 443',
      },
      {
        id: 'b',
        label: 'The host is down',
      },
      {
        id: 'c',
        label: 'A firewall silently dropped it',
      },
      {
        id: 'd',
        label: 'DNS failed',
      },
    ],
    answer: 'a',
    explanation: 'A silent drop gives a timeout instead.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'so-synsent',
    type: 'single',
    prompt: 'A client shows many connections stuck in SYN-SENT to one server. What does that suggest?',
    options: [
      {
        id: 'a',
        label: 'Its SYNs get no answer — a path, firewall or return-route problem',
      },
      {
        id: 'b',
        label: 'The connections are working',
      },
      {
        id: 'c',
        label: 'The client is a server',
      },
      {
        id: 'd',
        label: 'DNS caching',
      },
    ],
    answer: 'a',
    explanation: 'SYN-SENT means waiting for a SYN-ACK.',
    tags: ['troubleshooting', 'tcp'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'so-curl',
    type: 'single',
    prompt: 'Which curl option shows the connection, TLS handshake and headers of a request?',
    options: [
      {
        id: 'a',
        label: '-v',
      },
      {
        id: 'b',
        label: '-o',
      },
      {
        id: 'c',
        label: '-L',
      },
      {
        id: 'd',
        label: '-k',
      },
    ],
    answer: 'a',
    explanation: '-L follows redirects; -k skips certificate checks (tests only).',
    tags: ['troubleshooting', 'http'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'so-502',
    type: 'single',
    prompt: 'A site behind a load balancer returns 502 Bad Gateway. Where is the problem?',
    options: [
      {
        id: 'a',
        label: 'Between the load balancer/proxy and the server behind it',
      },
      {
        id: 'b',
        label: 'In the client’s DNS',
      },
      {
        id: 'c',
        label: 'In the client’s browser',
      },
      {
        id: 'd',
        label: 'In the internet route',
      },
    ],
    answer: 'a',
    explanation: 'The proxy got no valid response from its upstream.',
    tags: ['troubleshooting', 'http'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'so-resolve',
    type: 'single',
    prompt: 'How do you test one specific web server behind a load balancer without changing DNS?',
    options: [
      {
        id: 'a',
        label: 'curl --resolve name:443:server-ip https://name/',
      },
      {
        id: 'b',
        label: 'ipconfig /flushdns',
      },
      {
        id: 'c',
        label: 'Edit the zone',
      },
      {
        id: 'd',
        label: 'ping the load balancer',
      },
    ],
    answer: 'a',
    explanation: 'The request uses the real name (for TLS and Host) but goes to the chosen address.',
    tags: ['troubleshooting', 'http'],
    objectives: ['np009:5.5'],
    difficulty: 'stretch',
  },
  {
    id: 'so-outcomes',
    type: 'multi',
    prompt: 'A TCP port test can end three ways. Which pairings are right? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'Succeeded → something is listening',
      },
      {
        id: 'b',
        label: 'Refused → reachable, nothing listening',
      },
      {
        id: 'c',
        label: 'Timed out → dropped, or no route back',
      },
      {
        id: 'd',
        label: 'Timed out → the service crashed after accepting',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'The same three fingerprints as the troubleshooting tickets.',
    tags: ['troubleshooting'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
];
