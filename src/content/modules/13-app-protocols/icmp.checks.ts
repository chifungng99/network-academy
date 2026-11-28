import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 13-app-protocols/icmp. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ic-te',
    type: 'single',
    prompt: 'Which ICMP message does a router send when it discards a packet whose TTL ran out?',
    options: [
      {
        id: 'a',
        label: 'Echo Reply',
      },
      {
        id: 'b',
        label: 'Time Exceeded (type 11)',
      },
      {
        id: 'c',
        label: 'Destination Unreachable (type 3)',
      },
      {
        id: 'd',
        label: 'Redirect (type 5)',
      },
    ],
    answer: 'b',
    explanation: 'Code 0: TTL exceeded in transit.',
    tags: ['icmp'],
    objectives: ['np009:1.4'],
    difficulty: 'foundation',
  },
  {
    id: 'ic-how',
    type: 'single',
    prompt: 'How does traceroute discover each router?',
    options: [
      {
        id: 'a',
        label: 'It asks DNS',
      },
      {
        id: 'b',
        label: 'It sends probes with increasing TTL; each router that drops one replies with Time Exceeded',
      },
      {
        id: 'c',
        label: 'It reads routing tables',
      },
      {
        id: 'd',
        label: 'It uses ARP',
      },
    ],
    answer: 'b',
    explanation: 'TTL 1 reveals hop 1, TTL 2 hop 2…',
    tags: ['icmp', 'traceroute'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ic-star',
    type: 'single',
    prompt: 'A trace shows * at hop 3 but hops 4 and 5 answer. What does that mean?',
    options: [
      {
        id: 'a',
        label: 'The path is broken at hop 3',
      },
      {
        id: 'b',
        label: 'Hop 3 doesn’t send Time Exceeded (or rate-limits it), but traffic passes through it',
      },
      {
        id: 'c',
        label: 'Hop 3 is the destination',
      },
      {
        id: 'd',
        label: 'A routing loop',
      },
    ],
    answer: 'b',
    explanation: 'Later hops answering prove the probes went through.',
    tags: ['traceroute', 'troubleshooting'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ic-loop',
    type: 'single',
    prompt: 'A trace alternates between 10.0.23.2 and 10.0.12.2 until the hop limit. What is wrong?',
    options: [
      {
        id: 'a',
        label: 'Load balancing',
      },
      {
        id: 'b',
        label: 'A routing loop between two routers',
      },
      {
        id: 'c',
        label: 'ICMP filtering',
      },
      {
        id: 'd',
        label: 'The destination is down',
      },
    ],
    answer: 'b',
    explanation: 'Each router’s route points at the other.',
    tags: ['traceroute', 'troubleshooting'],
    objectives: ['ccna2:3.2'],
    difficulty: 'core',
  },
  {
    id: 'ic-linux',
    type: 'single',
    prompt: 'Linux traceroute’s default probes reach the destination. What does the destination send back?',
    options: [
      {
        id: 'a',
        label: 'Echo Reply',
      },
      {
        id: 'b',
        label: 'ICMP Port Unreachable',
      },
      {
        id: 'c',
        label: 'Time Exceeded',
      },
      {
        id: 'd',
        label: 'TCP RST',
      },
    ],
    answer: 'b',
    explanation: 'The UDP probes go to unused high ports.',
    tags: ['traceroute'],
    objectives: ['np009:5.5'],
    difficulty: 'stretch',
  },
  {
    id: 'ic-pmtud',
    type: 'single',
    prompt:
      'Blocking all ICMP at a firewall makes large transfers over a VPN hang. Which message was needed?',
    options: [
      {
        id: 'a',
        label: 'Echo Request',
      },
      {
        id: 'b',
        label: 'Destination Unreachable, fragmentation needed and DF set (type 3 code 4)',
      },
      {
        id: 'c',
        label: 'Redirect',
      },
      {
        id: 'd',
        label: 'Time Exceeded',
      },
    ],
    answer: 'b',
    explanation: 'Path MTU discovery depends on it — a PMTUD black hole.',
    tags: ['icmp', 'troubleshooting'],
    objectives: ['np009:5.4'],
    difficulty: 'core',
  },
  {
    id: 'ic-ttl',
    type: 'single',
    prompt:
      'A ping reply shows TTL=125 from a Windows server (initial TTL 128). How many routers are in the path?',
    options: [
      {
        id: 'a',
        label: '1',
      },
      {
        id: 'b',
        label: '3',
      },
      {
        id: 'c',
        label: '125',
      },
      {
        id: 'd',
        label: 'Impossible to say',
      },
    ],
    answer: 'b',
    explanation: '128 − 125 = 3.',
    tags: ['icmp', 'ttl'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'ic-netun',
    type: 'single',
    prompt:
      'tracert ends with “10.0.12.2 reports: Destination net unreachable.” Where should you look first?',
    options: [
      {
        id: 'a',
        label: 'The destination server',
      },
      {
        id: 'b',
        label: 'The routing table of the router at 10.0.12.2',
      },
      {
        id: 'c',
        label: 'DNS',
      },
      {
        id: 'd',
        label: 'The local PC’s ARP cache',
      },
    ],
    answer: 'b',
    explanation: 'That router had no route for the destination.',
    tags: ['traceroute', 'troubleshooting'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
];
