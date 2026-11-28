import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 19-enterprise/load-balancers. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'lb-vip',
    type: 'single',
    prompt: 'What address do clients connect to when a website is load balanced?',
    options: [
      {
        id: 'a',
        label: 'Each server’s own address in turn',
      },
      {
        id: 'b',
        label: 'The load balancer’s virtual IP',
      },
      {
        id: 'c',
        label: 'The default gateway',
      },
      {
        id: 'd',
        label: 'A multicast address',
      },
    ],
    answer: 'b',
    explanation: 'DNS points the name at the VIP; the pool behind it can change without clients noticing.',
    tags: ['enterprise', 'load-balancer'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'lb-health',
    type: 'single',
    prompt: 'One server in a pool crashes. What stops the load balancer sending clients to it?',
    options: [
      {
        id: 'a',
        label: 'Session persistence',
      },
      {
        id: 'b',
        label: 'Health checks',
      },
      {
        id: 'c',
        label: 'Round robin',
      },
      {
        id: 'd',
        label: 'TLS offload',
      },
    ],
    answer: 'b',
    explanation: 'Failed health checks take the server out of the pool until it passes again.',
    tags: ['enterprise', 'load-balancer'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'lb-l7',
    type: 'single',
    prompt: 'Requests for /api/ must go to one pool and /images/ to another. What is needed?',
    options: [
      {
        id: 'a',
        label: 'A Layer 4 load balancer',
      },
      {
        id: 'b',
        label: 'A Layer 7 load balancer',
      },
      {
        id: 'c',
        label: 'Two VIPs on a Layer 4 balancer with the same port',
      },
      {
        id: 'd',
        label: 'DNS round robin',
      },
    ],
    answer: 'b',
    explanation: 'Only a Layer 7 load balancer reads the HTTP request, including its path.',
    tags: ['enterprise', 'load-balancer'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'lb-least',
    type: 'single',
    prompt: 'Requests vary from milliseconds to minutes. Which method balances load best?',
    options: [
      {
        id: 'a',
        label: 'Round robin',
      },
      {
        id: 'b',
        label: 'Least connections',
      },
      {
        id: 'c',
        label: 'Source-IP hash',
      },
      {
        id: 'd',
        label: 'Always the first server',
      },
    ],
    answer: 'b',
    explanation: 'Least connections accounts for servers still busy with long requests; round robin doesn’t.',
    tags: ['enterprise', 'load-balancer'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'lb-sticky',
    type: 'single',
    prompt: 'Users’ baskets empty when they are sent to a different server. What is the quick fix?',
    options: [
      {
        id: 'a',
        label: 'Session persistence',
      },
      {
        id: 'b',
        label: 'More servers',
      },
      {
        id: 'c',
        label: 'A Layer 4 balancer',
      },
      {
        id: 'd',
        label: 'Shorter health checks',
      },
    ],
    answer: 'a',
    explanation:
      'Sticky sessions keep a user on one server; the better long-term fix is shared session storage.',
    tags: ['enterprise', 'load-balancer'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'lb-xff',
    type: 'single',
    prompt:
      'After adding a load balancer, the web server logs show every request coming from 10.20.0.2. Why?',
    options: [
      {
        id: 'a',
        label: 'The servers are misconfigured',
      },
      {
        id: 'b',
        label: 'The load balancer is now the client of the server; the real address is in X-Forwarded-For',
      },
      {
        id: 'c',
        label: 'NAT on the clients',
      },
      {
        id: 'd',
        label: 'DNS caching',
      },
    ],
    answer: 'b',
    explanation:
      'A terminating load balancer opens its own connections; it passes the client address in a header.',
    tags: ['enterprise', 'load-balancer'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'lb-why',
    type: 'multi',
    prompt: 'Which benefits does a load balancer bring? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'Scale by adding servers',
      },
      {
        id: 'b',
        label: 'Automatic removal of failed servers',
      },
      {
        id: 'c',
        label: 'Patching servers without an outage',
      },
      {
        id: 'd',
        label: 'Encryption of traffic between users and their ISP',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'It spreads load and hides server failures; it does nothing for the user’s own ISP link.',
    tags: ['enterprise', 'load-balancer'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'lb-pair',
    type: 'single',
    prompt: 'How do you stop the load balancer itself being a single point of failure?',
    options: [
      {
        id: 'a',
        label: 'Deploy it as an HA pair sharing the VIP',
      },
      {
        id: 'b',
        label: 'Use round robin',
      },
      {
        id: 'c',
        label: 'Give it more memory',
      },
      {
        id: 'd',
        label: 'Remove health checks',
      },
    ],
    answer: 'a',
    explanation: 'An active-standby (or active-active) pair keeps the VIP alive if one unit fails.',
    tags: ['enterprise', 'load-balancer', 'high-availability'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
];
