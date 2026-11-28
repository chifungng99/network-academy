import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 19-enterprise/qos. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'qos-when',
    type: 'single',
    prompt: 'When does QoS make a difference?',
    options: [
      {
        id: 'a',
        label: 'Always',
      },
      {
        id: 'b',
        label: 'Only when a link is congested',
      },
      {
        id: 'c',
        label: 'Only on wireless links',
      },
      {
        id: 'd',
        label: 'Only with IPv6',
      },
    ],
    answer: 'b',
    explanation:
      'With spare capacity every packet goes straight through; QoS decides who waits and who is dropped when there isn’t.',
    tags: ['enterprise', 'qos'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'qos-ef',
    type: 'input',
    prompt: 'What DSCP value does EF (Expedited Forwarding, used for voice) have?',
    accept: ['46'],
    format: 'text',
    explanation: 'EF is 46 (binary 101110).',
    tags: ['enterprise', 'qos', 'dscp'],
    placeholder: 'a number',
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'qos-trust',
    type: 'single',
    prompt: 'Why does an access port usually re-mark traffic from PCs but trust an IP phone?',
    options: [
      {
        id: 'a',
        label: 'PCs can’t mark packets',
      },
      {
        id: 'b',
        label: 'Otherwise users could mark their own traffic as voice',
      },
      {
        id: 'c',
        label: 'Phones don’t use DSCP',
      },
      {
        id: 'd',
        label: 'Trust only works on trunks',
      },
    ],
    answer: 'b',
    explanation: 'The trust boundary stops anyone giving themselves priority.',
    tags: ['enterprise', 'qos'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'qos-llq',
    type: 'single',
    prompt: 'What does LLQ add to CBWFQ?',
    options: [
      {
        id: 'a',
        label: 'A strict-priority queue, policed, for voice',
      },
      {
        id: 'b',
        label: 'Random early drops',
      },
      {
        id: 'c',
        label: 'A larger buffer',
      },
      {
        id: 'd',
        label: 'Shaping',
      },
    ],
    answer: 'a',
    explanation: 'Voice is always served first, but capped so it can’t starve the other classes.',
    tags: ['enterprise', 'qos', 'llq'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'qos-fifo',
    type: 'single',
    prompt: 'A backup fills a FIFO-queued WAN link. What happens to voice calls?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'They lose packets and suffer delay like everything else',
      },
      {
        id: 'c',
        label: 'They are dropped completely',
      },
      {
        id: 'd',
        label: 'They move to another link',
      },
    ],
    answer: 'b',
    explanation: 'FIFO treats every packet alike.',
    tags: ['enterprise', 'qos'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'qos-shape',
    type: 'single',
    prompt: 'A provider polices a customer to 50 Mb/s. What should the customer do?',
    options: [
      {
        id: 'a',
        label: 'Shape their outbound traffic to 50 Mb/s',
      },
      {
        id: 'b',
        label: 'Police it to 100 Mb/s',
      },
      {
        id: 'c',
        label: 'Use FIFO',
      },
      {
        id: 'd',
        label: 'Mark everything EF',
      },
    ],
    answer: 'a',
    explanation: 'Shaping buffers bursts so the provider’s policer has nothing to drop.',
    tags: ['enterprise', 'qos'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'qos-wred',
    type: 'single',
    prompt: 'What problem does WRED address?',
    options: [
      {
        id: 'a',
        label: 'Voice delay',
      },
      {
        id: 'b',
        label: 'TCP global synchronisation caused by tail drop',
      },
      {
        id: 'c',
        label: 'Duplex mismatches',
      },
      {
        id: 'd',
        label: 'STP loops',
      },
    ],
    answer: 'b',
    explanation: 'Dropping a few packets early, lower priorities first, makes flows back off one at a time.',
    tags: ['enterprise', 'qos'],
    objectives: ['np009:2.1'],
    difficulty: 'stretch',
  },
  {
    id: 'qos-cac',
    type: 'single',
    prompt:
      'Too many calls exceed the priority queue’s limit, and every call sounds poor. What is the right fix?',
    options: [
      {
        id: 'a',
        label: 'Remove the policer',
      },
      {
        id: 'b',
        label: 'Call admission control to refuse calls beyond capacity',
      },
      {
        id: 'c',
        label: 'Mark voice AF21',
      },
      {
        id: 'd',
        label: 'Switch to FIFO',
      },
    ],
    answer: 'b',
    explanation:
      'Refusing a call keeps the others clear; removing the policer would let voice starve everything else.',
    tags: ['enterprise', 'qos'],
    objectives: ['np009:2.1'],
    difficulty: 'core',
  },
];
