import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 15-firewalls/rule-design. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'rd-order',
    type: 'single',
    prompt: 'You want guests to reach one web server but no other server. Which order is right?',
    options: [
      {
        id: 'a',
        label: 'Deny guests→servers, then permit guests→web server',
      },
      {
        id: 'b',
        label: 'Permit guests→web server, then deny guests→servers, then permit everything else',
      },
      {
        id: 'c',
        label: 'Permit any any, then deny guests→servers',
      },
      {
        id: 'd',
        label: 'Order doesn’t matter',
      },
    ],
    answer: 'b',
    explanation: 'Exceptions before the general rule.',
    tags: ['acl'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'rd-shadow',
    type: 'single',
    prompt: 'What is a shadowed rule?',
    options: [
      {
        id: 'a',
        label: 'A rule that logs',
      },
      {
        id: 'b',
        label: 'A rule an earlier rule always matches first, so it can never be hit',
      },
      {
        id: 'c',
        label: 'The implicit deny',
      },
      {
        id: 'd',
        label: 'A disabled rule',
      },
    ],
    answer: 'b',
    explanation: 'permit ip any any above a deny is the classic example.',
    tags: ['acl'],
    objectives: ['ccna2:4.6', 'np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'rd-onlydeny',
    type: 'single',
    prompt: 'An ACL contains only deny lines. What does it do?',
    options: [
      {
        id: 'a',
        label: 'Blocks only what the lines name',
      },
      {
        id: 'b',
        label: 'Blocks everything — unmatched traffic hits the implicit deny',
      },
      {
        id: 'c',
        label: 'Nothing until a permit is added',
      },
      {
        id: 'd',
        label: 'Permits everything else',
      },
    ],
    answer: 'b',
    explanation: 'End with a permit if the intent is “block X, allow the rest”.',
    tags: ['acl'],
    objectives: ['ccna2:4.6'],
    difficulty: 'foundation',
  },
  {
    id: 'rd-log',
    type: 'single',
    prompt: 'How can you count and log what an ACL’s final deny catches?',
    options: [
      {
        id: 'a',
        label: 'show implicit-deny',
      },
      {
        id: 'b',
        label: 'Add an explicit deny ip any any log as the last line',
      },
      {
        id: 'c',
        label: 'logging trap debugging',
      },
      {
        id: 'd',
        label: 'You can’t',
      },
    ],
    answer: 'b',
    explanation: 'The implicit deny isn’t counted; an explicit one is, and log sends syslog messages.',
    tags: ['acl', 'syslog'],
    objectives: ['ccna2:4.6'],
    difficulty: 'core',
  },
  {
    id: 'rd-ospf',
    type: 'single',
    prompt: 'After applying an inbound ACL to a link, an OSPF neighbour goes down. Why?',
    options: [
      {
        id: 'a',
        label: 'ACLs disable OSPF',
      },
      {
        id: 'b',
        label: 'The ACL doesn’t permit OSPF, so the implicit deny drops the Hellos',
      },
      {
        id: 'c',
        label: 'OSPF needs NAT',
      },
      {
        id: 'd',
        label: 'The ACL changed the router ID',
      },
    ],
    answer: 'b',
    explanation: 'Permit ospf any any (or the neighbour) on inbound ACLs facing routing peers.',
    tags: ['acl', 'ospf', 'troubleshooting'],
    objectives: ['ccna2:4.6'],
    difficulty: 'stretch',
  },
  {
    id: 'rd-est',
    type: 'single',
    prompt: 'What does the established keyword match?',
    options: [
      {
        id: 'a',
        label: 'Any TCP segment',
      },
      {
        id: 'b',
        label: 'TCP segments with ACK or RST set — replies to connections opened from the other side',
      },
      {
        id: 'c',
        label: 'UDP replies',
      },
      {
        id: 'd',
        label: 'Packets from known hosts',
      },
    ],
    answer: 'b',
    explanation: 'A weak substitute for stateful inspection.',
    tags: ['acl'],
    objectives: ['ccna2:4.6'],
    difficulty: 'stretch',
  },
  {
    id: 'rd-remark',
    type: 'single',
    prompt: 'Why put a remark on ACL lines?',
    options: [
      {
        id: 'a',
        label: 'It speeds up matching',
      },
      {
        id: 'b',
        label: 'So reviewers know what each rule is for and who needs it',
      },
      {
        id: 'c',
        label: 'IOS requires it',
      },
      {
        id: 'd',
        label: 'It enables logging',
      },
    ],
    answer: 'b',
    explanation: 'Unexplained rules are rarely removed.',
    tags: ['acl'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'rd-remote',
    type: 'single',
    prompt:
      'You’re about to change an inbound ACL on a remote router over SSH. What safety net do many engineers use?',
    options: [
      {
        id: 'a',
        label: 'None needed',
      },
      {
        id: 'b',
        label: 'reload in 10 before the change, reload cancel once it works',
      },
      {
        id: 'c',
        label: 'clear access-list counters',
      },
      {
        id: 'd',
        label: 'shutdown the interface',
      },
    ],
    answer: 'b',
    explanation: 'If the ACL locks you out, the router reloads the saved configuration.',
    tags: ['acl', 'operations'],
    objectives: ['ccna2:4.6'],
    difficulty: 'stretch',
  },
];
