import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 22-troubleshooting/dns-tools. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dt-server',
    type: 'single',
    prompt: 'How do you ask a specific DNS server, 192.168.30.53, with dig?',
    options: [
      {
        id: 'a',
        label: 'dig @192.168.30.53 intranet.corp.example',
      },
      {
        id: 'b',
        label: 'dig intranet.corp.example 192.168.30.53 -server',
      },
      {
        id: 'c',
        label: 'dig -x 192.168.30.53',
      },
      {
        id: 'd',
        label: 'dig +trace 192.168.30.53',
      },
    ],
    answer: 'a',
    explanation: 'nslookup takes the server as a second argument instead.',
    tags: ['troubleshooting', 'dns'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'dt-nx',
    type: 'single',
    prompt: 'dig returns status: NXDOMAIN from the zone’s authoritative server. What is wrong?',
    options: [
      {
        id: 'a',
        label: 'The name doesn’t exist in the zone — a missing record or a typo',
      },
      {
        id: 'b',
        label: 'The DNS server is unreachable',
      },
      {
        id: 'c',
        label: 'The network is down',
      },
      {
        id: 'd',
        label: 'The TTL expired',
      },
    ],
    answer: 'a',
    explanation: 'NXDOMAIN is an authoritative “no such name”.',
    tags: ['troubleshooting', 'dns'],
    objectives: ['ccna2:4.4', 'np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'dt-timeout',
    type: 'single',
    prompt: 'nslookup says “DNS request timed out”. What should you check?',
    options: [
      {
        id: 'a',
        label: 'Whether the client can reach its DNS server at all (address, gateway, UDP/TCP 53)',
      },
      {
        id: 'b',
        label: 'The A record',
      },
      {
        id: 'c',
        label: 'The web server',
      },
      {
        id: 'd',
        label: 'The hosts file',
      },
    ],
    answer: 'a',
    explanation: 'No answer at all is a reachability problem, not a record problem.',
    tags: ['troubleshooting', 'dns'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'dt-servfail',
    type: 'single',
    prompt: 'What does SERVFAIL usually indicate?',
    options: [
      {
        id: 'a',
        label:
          'The resolver couldn’t complete the lookup — broken delegation, DNSSEC failure, unreachable authoritative servers',
      },
      {
        id: 'b',
        label: 'The name doesn’t exist',
      },
      {
        id: 'c',
        label: 'The answer is cached',
      },
      {
        id: 'd',
        label: 'The client has no IP address',
      },
    ],
    answer: 'a',
    explanation: '`dig +trace` shows where the delegation breaks.',
    tags: ['troubleshooting', 'dns'],
    objectives: ['np009:5.3'],
    difficulty: 'stretch',
  },
  {
    id: 'dt-hosts',
    type: 'single',
    prompt:
      'nslookup returns the correct new address, but the browser still goes to the old server. What should you check?',
    options: [
      {
        id: 'a',
        label: 'The hosts file and the browser’s/OS cache',
      },
      {
        id: 'b',
        label: 'The DNS server’s zone',
      },
      {
        id: 'c',
        label: 'The default gateway',
      },
      {
        id: 'd',
        label: 'The MTU',
      },
    ],
    answer: 'a',
    explanation: 'nslookup and dig don’t read the hosts file or use the OS cache the same way.',
    tags: ['troubleshooting', 'dns'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'dt-aa',
    type: 'single',
    prompt: 'In dig output, what does the aa flag mean?',
    options: [
      {
        id: 'a',
        label: 'The answer came from a server authoritative for the zone',
      },
      {
        id: 'b',
        label: 'The answer is cached',
      },
      {
        id: 'c',
        label: 'Recursion is available',
      },
      {
        id: 'd',
        label: 'The query failed',
      },
    ],
    answer: 'a',
    explanation: 'Non-authoritative answers come from caches.',
    tags: ['troubleshooting', 'dns'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'dt-ttl',
    type: 'single',
    prompt: 'You will move a website to a new address next week. What should you do now?',
    options: [
      {
        id: 'a',
        label: 'Lower the record’s TTL so caches expire quickly after the change',
      },
      {
        id: 'b',
        label: 'Raise the TTL',
      },
      {
        id: 'c',
        label: 'Delete the record',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'a',
    explanation: 'Lower it at least one old-TTL period before the change.',
    tags: ['troubleshooting', 'dns'],
    objectives: ['ccna2:4.4'],
    difficulty: 'core',
  },
  {
    id: 'dt-ptr',
    type: 'single',
    prompt: 'Which command performs a reverse lookup of 192.168.30.80?',
    options: [
      {
        id: 'a',
        label: 'dig -x 192.168.30.80',
      },
      {
        id: 'b',
        label: 'dig 192.168.30.80 A',
      },
      {
        id: 'c',
        label: 'dig +short 192.168.30.80',
      },
      {
        id: 'd',
        label: 'dig MX 192.168.30.80',
      },
    ],
    answer: 'a',
    explanation: 'Reverse lookups query PTR records.',
    tags: ['troubleshooting', 'dns'],
    objectives: ['ccna2:4.4'],
    difficulty: 'core',
  },
];
