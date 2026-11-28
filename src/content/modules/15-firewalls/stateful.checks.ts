import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 15-firewalls/stateful. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'st-what',
    type: 'single',
    prompt: 'What does a stateful firewall keep that an ACL doesn’t?',
    options: [
      {
        id: 'a',
        label: 'A MAC address table',
      },
      {
        id: 'b',
        label: 'A session table of connections it has allowed',
      },
      {
        id: 'c',
        label: 'A routing table',
      },
      {
        id: 'd',
        label: 'A NAT pool',
      },
    ],
    answer: 'b',
    explanation: 'Replies are matched against it.',
    tags: ['firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'foundation',
  },
  {
    id: 'st-reply',
    type: 'single',
    prompt:
      'An inside PC opens a web connection out. Why does the reply get back in through a stateful firewall with no inbound rules?',
    options: [
      {
        id: 'a',
        label: 'Port 80 is always allowed',
      },
      {
        id: 'b',
        label: 'It matches the session recorded on the way out (addresses and ports reversed)',
      },
      {
        id: 'c',
        label: 'Replies are never filtered',
      },
      {
        id: 'd',
        label: 'The router forwards everything inbound',
      },
    ],
    answer: 'b',
    explanation: 'That’s the whole idea of state.',
    tags: ['firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'st-est',
    type: 'single',
    prompt: 'Why is permit tcp any any established a weak substitute for stateful inspection?',
    options: [
      {
        id: 'a',
        label: 'It is slower',
      },
      {
        id: 'b',
        label:
          'It lets in any TCP segment with ACK or RST set, from anyone — and does nothing for UDP or ICMP',
      },
      {
        id: 'c',
        label: 'It blocks web traffic',
      },
      {
        id: 'd',
        label: 'It isn’t supported on IOS',
      },
    ],
    answer: 'b',
    explanation: 'A heuristic, not state.',
    tags: ['firewall', 'acl'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'st-zone',
    type: 'single',
    prompt: 'On a zone-based firewall, what happens to traffic between two zones with no policy?',
    options: [
      {
        id: 'a',
        label: 'It is allowed',
      },
      {
        id: 'b',
        label: 'It is dropped',
      },
      {
        id: 'c',
        label: 'It is logged and allowed',
      },
      {
        id: 'd',
        label: 'It is sent to the self zone',
      },
    ],
    answer: 'b',
    explanation: 'Default deny between zones.',
    tags: ['firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'st-same',
    type: 'single',
    prompt: 'Two interfaces are in the same zone. What policy does traffic between them need?',
    options: [
      {
        id: 'a',
        label: 'An inspect policy',
      },
      {
        id: 'b',
        label: 'None — traffic within a zone flows freely',
      },
      {
        id: 'c',
        label: 'A pass policy',
      },
      {
        id: 'd',
        label: 'It can’t flow',
      },
    ],
    answer: 'b',
    explanation: 'Policies are only between zones.',
    tags: ['firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'st-inspect',
    type: 'single',
    prompt: 'What is the difference between inspect and pass in a zone-pair policy?',
    options: [
      {
        id: 'a',
        label: 'None',
      },
      {
        id: 'b',
        label:
          'Inspect allows and tracks the session so replies return; pass allows one direction only, statelessly',
      },
      {
        id: 'c',
        label: 'Pass is stateful',
      },
      {
        id: 'd',
        label: 'Inspect drops',
      },
    ],
    answer: 'b',
    explanation: 'Pass needs a rule for the reverse direction too.',
    tags: ['firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'stretch',
  },
  {
    id: 'st-udp',
    type: 'single',
    prompt: 'How can a stateful firewall track UDP, which has no connections?',
    options: [
      {
        id: 'a',
        label: 'It can’t',
      },
      {
        id: 'b',
        label:
          'It records the address/port pair of the outgoing datagram and accepts matching replies until an idle timeout',
      },
      {
        id: 'c',
        label: 'It converts UDP to TCP',
      },
      {
        id: 'd',
        label: 'By sequence numbers',
      },
    ],
    answer: 'b',
    explanation: 'Pseudo-sessions with short timeouts.',
    tags: ['firewall', 'udp'],
    objectives: ['np009:4.3'],
    difficulty: 'stretch',
  },
  {
    id: 'st-where',
    type: 'single',
    prompt: 'Where are stateless ACLs still the right tool?',
    options: [
      {
        id: 'a',
        label: 'Nowhere',
      },
      {
        id: 'b',
        label:
          'Coarse, high-speed filtering in hardware — anti-spoofing at the edge, management-plane protection, inter-VLAN filtering on switches',
      },
      {
        id: 'c',
        label: 'Only on firewalls',
      },
      {
        id: 'd',
        label: 'Only for IPv6',
      },
    ],
    answer: 'b',
    explanation: 'Stateful inspection where traffic crosses a trust boundary.',
    tags: ['acl', 'firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
