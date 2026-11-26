import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 09-routing/hop-by-hop. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'hb-ip',
    type: 'single',
    prompt:
      'As a packet crosses three routers, what happens to the source and destination IP addresses (no NAT)?',
    options: [
      {
        id: 'a',
        label: 'They change at every router',
      },
      {
        id: 'b',
        label: 'They stay the same',
      },
      {
        id: 'c',
        label: 'Only the source changes',
      },
      {
        id: 'd',
        label: 'They are swapped',
      },
    ],
    answer: 'b',
    explanation: 'IP addresses identify the endpoints end to end.',
    tags: ['routing'],
    objectives: ['ccna2:3.1'],
    difficulty: 'foundation',
  },
  {
    id: 'hb-mac',
    type: 'single',
    prompt:
      'On the link between R2 and R3, what is the destination MAC of a packet heading for a server behind R3?',
    options: [
      {
        id: 'a',
        label: 'The server’s MAC',
      },
      {
        id: 'b',
        label: 'R3’s interface MAC',
      },
      {
        id: 'c',
        label: 'R2’s MAC',
      },
      {
        id: 'd',
        label: 'Broadcast',
      },
    ],
    answer: 'b',
    explanation: 'The destination MAC is always the next device on the current link.',
    tags: ['routing', 'mac-address'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'hb-ttl',
    type: 'input',
    prompt:
      'A Windows PC sends a packet with TTL 128 across four routers. What TTL arrives at the destination?',
    accept: ['124'],
    format: 'number',
    explanation: 'One decrement per router: 128 − 4.',
    tags: ['ttl'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'hb-tracert',
    type: 'single',
    prompt: 'How does traceroute discover each router?',
    options: [
      {
        id: 'a',
        label: 'It asks each router for its routing table',
      },
      {
        id: 'b',
        label: 'It sends packets with TTL 1, 2, 3… and records who sends ICMP Time Exceeded',
      },
      {
        id: 'c',
        label: 'It uses ARP',
      },
      {
        id: 'd',
        label: 'It reads CDP',
      },
    ],
    answer: 'b',
    explanation: 'Each router reveals itself by expiring the TTL.',
    tags: ['ttl', 'tools'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'hb-stars',
    type: 'single',
    prompt: 'Traceroute shows "* * *" for one hop but later hops answer. What does that mean?',
    options: [
      {
        id: 'a',
        label: 'The path is broken there',
      },
      {
        id: 'b',
        label: 'That hop didn’t answer (often ICMP filtered), but traffic passes through it',
      },
      {
        id: 'c',
        label: 'The TTL was too high',
      },
      {
        id: 'd',
        label: 'A routing loop',
      },
    ],
    answer: 'b',
    explanation: 'Later hops answering prove the path works.',
    tags: ['tools'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'hb-v6',
    type: 'single',
    prompt: 'What is the IPv6 equivalent of the TTL?',
    options: [
      {
        id: 'a',
        label: 'Flow label',
      },
      {
        id: 'b',
        label: 'Hop limit',
      },
      {
        id: 'c',
        label: 'Traffic class',
      },
      {
        id: 'd',
        label: 'Payload length',
      },
    ],
    answer: 'b',
    explanation: 'Decremented by one per router, like the TTL.',
    tags: ['ipv6'],
    objectives: ['ccna2:3.1', 'ccna2:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'hb-checksum',
    type: 'single',
    prompt: 'Why must an IPv4 router recompute the header checksum?',
    options: [
      {
        id: 'a',
        label: 'The source IP changes',
      },
      {
        id: 'b',
        label: 'The TTL changed, so the header changed',
      },
      {
        id: 'c',
        label: 'The payload is encrypted',
      },
      {
        id: 'd',
        label: 'It doesn’t',
      },
    ],
    answer: 'b',
    explanation: 'Any header change invalidates the checksum. IPv6 has no header checksum.',
    tags: ['routing'],
    objectives: ['ccna2:3.1'],
    difficulty: 'stretch',
  },
  {
    id: 'hb-loop',
    type: 'single',
    prompt: 'What ends a packet caught in a routing loop?',
    options: [
      {
        id: 'a',
        label: 'The switch',
      },
      {
        id: 'b',
        label: 'The TTL reaching zero',
      },
      {
        id: 'c',
        label: 'ARP timeout',
      },
      {
        id: 'd',
        label: 'Nothing — it loops for ever',
      },
    ],
    answer: 'b',
    explanation: 'Each router decrements the TTL; at zero the packet is dropped.',
    tags: ['routing-loop', 'ttl'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
];
