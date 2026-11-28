import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 19-enterprise/proxies. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'px-fwd',
    type: 'single',
    prompt: 'An organisation wants to block gambling sites and log web use. Which device fits?',
    options: [
      {
        id: 'a',
        label: 'A reverse proxy',
      },
      {
        id: 'b',
        label: 'A forward proxy',
      },
      {
        id: 'c',
        label: 'A load balancer',
      },
      {
        id: 'd',
        label: 'A spine switch',
      },
    ],
    answer: 'b',
    explanation:
      'A forward proxy acts for the organisation’s clients, so it can filter and log what they request.',
    tags: ['enterprise', 'proxy'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'px-rev',
    type: 'single',
    prompt:
      'Only one address of a web service is reachable from the internet; the servers behind it stay hidden. What is in front of them?',
    options: [
      {
        id: 'a',
        label: 'A forward proxy',
      },
      {
        id: 'b',
        label: 'A reverse proxy',
      },
      {
        id: 'c',
        label: 'A hub',
      },
      {
        id: 'd',
        label: 'A DHCP server',
      },
    ],
    answer: 'b',
    explanation: 'A reverse proxy receives requests on the servers’ behalf.',
    tags: ['enterprise', 'proxy'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'px-connect',
    type: 'single',
    prompt:
      'Through an explicit proxy without TLS inspection, what can the proxy learn about an HTTPS request?',
    options: [
      {
        id: 'a',
        label: 'The full URL and content',
      },
      {
        id: 'b',
        label: 'Only the destination host and port from CONNECT',
      },
      {
        id: 'c',
        label: 'Nothing at all',
      },
      {
        id: 'd',
        label: 'The user’s password',
      },
    ],
    answer: 'b',
    explanation: 'CONNECT names the destination; after that the proxy just relays the encrypted tunnel.',
    tags: ['enterprise', 'proxy', 'tls'],
    objectives: ['np009:1.2'],
    difficulty: 'stretch',
  },
  {
    id: 'px-inspect',
    type: 'single',
    prompt: 'Why must managed devices trust the company CA for TLS inspection to work?',
    options: [
      {
        id: 'a',
        label: 'The proxy presents certificates it signs itself for every site',
      },
      {
        id: 'b',
        label: 'It speeds up DNS',
      },
      {
        id: 'c',
        label: 'The CA encrypts the proxy logs',
      },
      {
        id: 'd',
        label: 'It is needed for caching',
      },
    ],
    answer: 'a',
    explanation:
      'The proxy impersonates each site with its own certificate; devices that don’t trust the signer show errors.',
    tags: ['enterprise', 'proxy', 'tls'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'px-transparent',
    type: 'single',
    prompt:
      'Users haven’t configured a proxy, yet their web traffic is filtered. What kind of proxy is this?',
    options: [
      {
        id: 'a',
        label: 'Explicit',
      },
      {
        id: 'b',
        label: 'Transparent',
      },
      {
        id: 'c',
        label: 'Reverse',
      },
      {
        id: 'd',
        label: 'PAC',
      },
    ],
    answer: 'b',
    explanation: 'The network redirects traffic to a transparent proxy without the client knowing.',
    tags: ['enterprise', 'proxy'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'px-revuses',
    type: 'multi',
    prompt: 'Which are reverse-proxy roles? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'Web application firewall',
      },
      {
        id: 'b',
        label: 'TLS termination for a website',
      },
      {
        id: 'c',
        label: 'CDN edge caching',
      },
      {
        id: 'd',
        label: 'Filtering staff browsing',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'Filtering staff browsing is a forward proxy’s job.',
    tags: ['enterprise', 'proxy'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'px-trust',
    type: 'single',
    prompt: 'Why should a server trust an X-Forwarded-For header only from its own proxies?',
    options: [
      {
        id: 'a',
        label: 'Clients can write any value in it',
      },
      {
        id: 'b',
        label: 'It is encrypted',
      },
      {
        id: 'c',
        label: 'Only proxies can read it',
      },
      {
        id: 'd',
        label: 'It contains the server’s address',
      },
    ],
    answer: 'a',
    explanation: 'Any client can send the header; only one added by a known proxy is meaningful.',
    tags: ['enterprise', 'proxy'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'px-cache',
    type: 'single',
    prompt: 'A branch office’s 40 PCs download the same 2 GB update. How does a caching forward proxy help?',
    options: [
      {
        id: 'a',
        label: 'It downloads it once over the WAN and serves the copies locally',
      },
      {
        id: 'b',
        label: 'It compresses the PCs',
      },
      {
        id: 'c',
        label: 'It blocks the update',
      },
      {
        id: 'd',
        label: 'It encrypts it',
      },
    ],
    answer: 'a',
    explanation: 'Caching saves WAN bandwidth for repeated content.',
    tags: ['enterprise', 'proxy'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
];
