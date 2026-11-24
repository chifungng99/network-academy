import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 03-ipv4/summarisation. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sum-four-24s',
    type: 'input',
    prompt:
      'What single route exactly summarises 10.8.8.0/24, 10.8.9.0/24, 10.8.10.0/24 and 10.8.11.0/24? Answer like 10.0.0.0/8.',
    accept: ['10.8.8.0/22'],
    explanation:
      'Third octets 8–11 = 000010xx: 16 + 6 = 22 common bits, starting at 8 (a multiple of 4). Summary 10.8.8.0/22.',
    tags: ['summarisation'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'sum-two-24s',
    type: 'input',
    prompt: 'What single route exactly summarises 192.168.20.0/24 and 192.168.21.0/24?',
    accept: ['192.168.20.0/23'],
    explanation:
      '20 = 00010100 and 21 = 00010101 share 7 bits of the third octet: 16 + 7 = /23, starting at 20 (even).',
    tags: ['summarisation'],
    difficulty: 'foundation',
  },
  {
    id: 'sum-not-exact',
    type: 'single',
    prompt:
      'The smallest single summary of 192.168.1.0/24 and 192.168.2.0/24 is 192.168.0.0/22. What is the problem with advertising it?',
    options: [
      {
        id: 'a',
        label: 'It also covers 192.168.0.0/24 and 192.168.3.0/24, which may not be behind this router',
      },
      { id: 'b', label: 'Nothing — it covers exactly the two networks' },
      { id: 'c', label: '/22 is not a valid prefix length' },
    ],
    answer: 'a',
    explanation:
      'The two /24s straddle a /23 boundary, so the summary has to widen to /22 and covers twice the space. That attracts traffic for addresses that live elsewhere (or nowhere).',
    tags: ['summarisation'],
    difficulty: 'core',
  },
  {
    id: 'sum-conditions',
    type: 'multi',
    prompt:
      'For a summary to cover exactly the networks being summarised, the networks must be… (select all that apply)',
    options: [
      { id: 'a', label: 'Contiguous (no gaps)' },
      { id: 'b', label: 'A power-of-two number of equal blocks' },
      { id: 'c', label: 'Aligned on the summary’s boundary' },
      { id: 'd', label: 'All in the 10.0.0.0/8 range' },
    ],
    answer: ['a', 'b', 'c'],
    explanation:
      'Summaries are themselves CIDR blocks, so the covered set must be contiguous, a power of two in size, and aligned. Whether the space is private does not matter.',
    tags: ['summarisation'],
    difficulty: 'core',
  },
  {
    id: 'sum-benefit',
    type: 'single',
    prompt:
      'A subnet at a branch flaps up and down every few minutes. Head office only receives the branch’s summary route. What does head office see?',
    options: [
      {
        id: 'a',
        label: 'Nothing changes — the summary stays advertised while the branch has any of its subnets',
      },
      { id: 'b', label: 'The summary is withdrawn and re-advertised with every flap' },
      { id: 'c', label: 'Head office’s routing table fills with duplicate routes' },
    ],
    answer: 'a',
    explanation:
      'Summaries hide detail, including instability, from the rest of the network. That improves stability and convergence elsewhere.',
    tags: ['summarisation', 'routing'],
    difficulty: 'foundation',
  },
  {
    id: 'sum-lpm',
    type: 'single',
    prompt:
      'A router knows 10.20.0.0/16 via R-Sydney and 10.20.99.0/24 via R-Melbourne. Where does it send a packet for 10.20.99.7?',
    options: [
      { id: 'a', label: 'R-Melbourne — the /24 is the longest match' },
      { id: 'b', label: 'R-Sydney — summaries take priority' },
      { id: 'c', label: 'Both, load-balanced' },
    ],
    answer: 'a',
    explanation: 'Longest prefix match: the more specific /24 wins over the /16 summary.',
    tags: ['summarisation', 'routing'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'sum-hijack',
    type: 'single',
    prompt:
      'An organisation announces 203.0.112.0/22 to the internet. Another network wrongly announces 203.0.113.0/24. What happens to traffic for 203.0.113.50 across much of the internet?',
    options: [
      { id: 'a', label: 'It goes to the wrong network, because the /24 is more specific' },
      { id: 'b', label: 'It still reaches the legitimate owner, because it announced first' },
      { id: 'c', label: 'It is dropped everywhere as a conflict' },
    ],
    answer: 'a',
    explanation:
      'Routers everywhere prefer the longest match, so the more-specific announcement wins. This is how many BGP hijacks and leaks work. RPKI route-origin validation and prefix filtering mitigate it.',
    tags: ['summarisation', 'security', 'routing'],
    objectives: ['np009:4.2'],
    difficulty: 'stretch',
  },
  {
    id: 'sum-null0',
    type: 'single',
    prompt:
      'When a Cisco router creates a summary route in OSPF or EIGRP, it also installs a route for the summary pointing to Null0. Why?',
    options: [
      {
        id: 'a',
        label:
          'To discard traffic for addresses inside the summary that have no more-specific route, preventing loops',
      },
      { id: 'b', label: 'To advertise the summary to neighbours' },
      { id: 'c', label: 'To encrypt traffic to the summarised networks' },
    ],
    answer: 'a',
    explanation:
      'Without it, traffic for an unused part of the summary could follow a default route back towards where it came from and loop. Null0 drops it cleanly.',
    tags: ['summarisation', 'routing'],
    difficulty: 'stretch',
  },
];
