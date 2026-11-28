import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 15-firewalls/allow-deny-drop. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ad-ios',
    type: 'single',
    prompt: 'An IOS ACL denies a packet. By default, what does the sender receive?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'ICMP Destination Unreachable, code 13 (administratively prohibited)',
      },
      {
        id: 'c',
        label: 'A TCP RST',
      },
      {
        id: 'd',
        label: 'ICMP Time Exceeded',
      },
    ],
    answer: 'b',
    explanation: 'no ip unreachables turns it off.',
    tags: ['acl', 'icmp'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'ad-drop',
    type: 'single',
    prompt: 'What does the sender see when a firewall silently drops its packets?',
    options: [
      {
        id: 'a',
        label: 'An immediate error',
      },
      {
        id: 'b',
        label: 'Nothing — a timeout after retries',
      },
      {
        id: 'c',
        label: 'A redirect',
      },
      {
        id: 'd',
        label: 'A TCP RST',
      },
    ],
    answer: 'b',
    explanation: 'Silent drops are slow and uninformative for the sender — and for scanners.',
    tags: ['firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'foundation',
  },
  {
    id: 'ad-reject',
    type: 'single',
    prompt: 'What does a firewall reject (as opposed to drop) usually send back?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'An ICMP unreachable or a TCP reset',
      },
      {
        id: 'c',
        label: 'A DNS answer',
      },
      {
        id: 'd',
        label: 'A copy of the packet',
      },
    ],
    answer: 'b',
    explanation: 'The sender fails fast with a reason.',
    tags: ['firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ad-internet',
    type: 'single',
    prompt: 'Which is generally better for traffic blocked at the internet edge?',
    options: [
      {
        id: 'a',
        label: 'Reject, to be polite',
      },
      {
        id: 'b',
        label: 'Drop silently',
      },
      {
        id: 'c',
        label: 'Permit and log',
      },
      {
        id: 'd',
        label: 'Redirect',
      },
    ],
    answer: 'b',
    explanation: 'Rejects confirm the device exists and help scanners map you.',
    tags: ['firewall', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ad-inside',
    type: 'single',
    prompt: 'Why might reject be preferred inside the network?',
    options: [
      {
        id: 'a',
        label: 'It is more secure',
      },
      {
        id: 'b',
        label: 'Users and applications fail fast with a clear reason, and troubleshooting is quicker',
      },
      {
        id: 'c',
        label: 'It uses less bandwidth',
      },
      {
        id: 'd',
        label: 'It is required by IOS',
      },
    ],
    answer: 'b',
    explanation: 'A trade-off between stealth and operability.',
    tags: ['firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ad-symptom',
    type: 'single',
    prompt: 'ping returns “Communication administratively prohibited” from 10.0.12.1. Where do you look?',
    options: [
      {
        id: 'a',
        label: 'DNS',
      },
      {
        id: 'b',
        label: 'An ACL or filter on the router 10.0.12.1',
      },
      {
        id: 'c',
        label: 'The destination host',
      },
      {
        id: 'd',
        label: 'The local ARP cache',
      },
    ],
    answer: 'b',
    explanation: 'Code 13 comes from a filter.',
    tags: ['troubleshooting', 'acl'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ad-netun',
    type: 'single',
    prompt: '“Destination net unreachable” from a router most likely means…',
    options: [
      {
        id: 'a',
        label: 'An ACL denied the packet',
      },
      {
        id: 'b',
        label: 'That router has no route to the destination',
      },
      {
        id: 'c',
        label: 'The destination is switched off',
      },
      {
        id: 'd',
        label: 'The TTL expired',
      },
    ],
    answer: 'b',
    explanation: 'Code 0: a routing problem, not a filter.',
    tags: ['troubleshooting', 'icmp'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ad-scan',
    type: 'single',
    prompt: 'In a port scan, a port shows as “filtered” rather than “closed”. What does that usually mean?',
    options: [
      {
        id: 'a',
        label: 'A service is listening',
      },
      {
        id: 'b',
        label: 'Something dropped the probe silently; “closed” would be a reset from the host',
      },
      {
        id: 'c',
        label: 'The port is encrypted',
      },
      {
        id: 'd',
        label: 'The host is down',
      },
    ],
    answer: 'b',
    explanation: 'Drop vs reject seen from the attacker’s side.',
    tags: ['security', 'firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'stretch',
  },
];
