import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 14-nat/cgnat. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'cg-range',
    type: 'single',
    prompt: 'Which range is reserved as shared address space for CGNAT?',
    options: [
      {
        id: 'a',
        label: '10.0.0.0/8',
      },
      {
        id: 'b',
        label: '100.64.0.0/10',
      },
      {
        id: 'c',
        label: '169.254.0.0/16',
      },
      {
        id: 'd',
        label: '192.0.2.0/24',
      },
    ],
    answer: 'b',
    explanation: 'RFC 6598.',
    tags: ['cgnat', 'addressing'],
    objectives: ['np009:1.7'],
    difficulty: 'foundation',
  },
  {
    id: 'cg-why1918',
    type: 'single',
    prompt: 'Why not use RFC 1918 space between the customer and the ISP’s CGN?',
    options: [
      {
        id: 'a',
        label: 'It is too small',
      },
      {
        id: 'b',
        label:
          'Customers already use those ranges inside; the same prefix on both sides of their router would break routing',
      },
      {
        id: 'c',
        label: 'It is routed on the internet',
      },
      {
        id: 'd',
        label: 'It is reserved for IPv6',
      },
    ],
    answer: 'b',
    explanation: 'Hence a separate shared range.',
    tags: ['cgnat'],
    objectives: ['np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'cg-tell',
    type: 'single',
    prompt: 'A customer router’s WAN address is 100.80.3.7. What does that suggest?',
    options: [
      {
        id: 'a',
        label: 'A misconfiguration',
      },
      {
        id: 'b',
        label: 'The customer is behind carrier-grade NAT',
      },
      {
        id: 'c',
        label: 'A public static address',
      },
      {
        id: 'd',
        label: 'APIPA',
      },
    ],
    answer: 'b',
    explanation: '100.64.0.0/10 is shared address space.',
    tags: ['cgnat', 'troubleshooting'],
    objectives: ['np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'cg-444',
    type: 'single',
    prompt: 'What does NAT444 describe?',
    options: [
      {
        id: 'a',
        label: 'Three NAT layers in IPv6',
      },
      {
        id: 'b',
        label: 'Private → shared → public, two IPv4 NAT layers',
      },
      {
        id: 'c',
        label: 'NAT on port 444',
      },
      {
        id: 'd',
        label: 'IPv4 to IPv6 translation',
      },
    ],
    answer: 'b',
    explanation: 'Home router NAT plus the ISP’s CGN.',
    tags: ['cgnat'],
    objectives: ['np009:2.1'],
    difficulty: 'stretch',
  },
  {
    id: 'cg-forward',
    type: 'single',
    prompt: 'What can a customer behind CGNAT not do?',
    options: [
      {
        id: 'a',
        label: 'Browse the web',
      },
      {
        id: 'b',
        label: 'Accept inbound connections with a port forward',
      },
      {
        id: 'c',
        label: 'Use DNS',
      },
      {
        id: 'd',
        label: 'Use HTTPS',
      },
    ],
    answer: 'b',
    explanation: 'They don’t control the ISP’s NAT.',
    tags: ['cgnat'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'cg-attr',
    type: 'single',
    prompt: 'To identify a CGNAT customer from a server log, what must the ISP be given?',
    options: [
      {
        id: 'a',
        label: 'The public IP only',
      },
      {
        id: 'b',
        label: 'The public IP, source port and exact time',
      },
      {
        id: 'c',
        label: 'The MAC address',
      },
      {
        id: 'd',
        label: 'The DNS name',
      },
    ],
    answer: 'b',
    explanation: 'Hundreds of customers share each public IP.',
    tags: ['cgnat', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'cg-rep',
    type: 'single',
    prompt: 'Why can one infected customer cause CAPTCHAs for many others behind CGNAT?',
    options: [
      {
        id: 'a',
        label: 'They share a MAC',
      },
      {
        id: 'b',
        label: 'They share public addresses, so a blocklisted address affects everyone using it',
      },
      {
        id: 'c',
        label: 'CGNAT spreads malware',
      },
      {
        id: 'd',
        label: 'It can’t',
      },
    ],
    answer: 'b',
    explanation: 'Shared reputation.',
    tags: ['cgnat'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'cg-fix',
    type: 'single',
    prompt: 'What is the long-term fix for CGNAT’s problems?',
    options: [
      {
        id: 'a',
        label: 'More NAT',
      },
      {
        id: 'b',
        label: 'IPv6',
      },
      {
        id: 'c',
        label: 'Bigger port blocks',
      },
      {
        id: 'd',
        label: 'Static IPs for everyone in IPv4',
      },
    ],
    answer: 'b',
    explanation: 'Enough addresses for every device.',
    tags: ['cgnat', 'ipv6'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
];
