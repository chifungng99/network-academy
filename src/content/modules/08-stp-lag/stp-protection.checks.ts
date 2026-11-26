import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 08-stp-lag/stp-protection. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sp-portfast',
    type: 'single',
    prompt: 'What does PortFast do?',
    options: [
      {
        id: 'a',
        label: 'Makes the port faster than 1 Gb/s',
      },
      {
        id: 'b',
        label: 'Puts an edge port straight into forwarding, skipping listening and learning',
      },
      {
        id: 'c',
        label: 'Disables STP on the switch',
      },
      {
        id: 'd',
        label: 'Bundles links',
      },
    ],
    answer: 'b',
    explanation: 'For ports to end devices only.',
    tags: ['portfast'],
    objectives: ['ccna2:2.5', 'ccna2:2.2'],
    difficulty: 'foundation',
  },
  {
    id: 'sp-where',
    type: 'single',
    prompt: 'Where should PortFast NOT be enabled?',
    options: [
      {
        id: 'a',
        label: 'A port to a PC',
      },
      {
        id: 'b',
        label: 'A port to a printer',
      },
      {
        id: 'c',
        label: 'A link to another switch',
      },
      {
        id: 'd',
        label: 'A port to an IP phone',
      },
    ],
    answer: 'c',
    explanation: 'PortFast on a switch link can create a temporary loop.',
    tags: ['portfast'],
    objectives: ['ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'sp-bpduguard',
    type: 'single',
    prompt: 'What does BPDU guard do when a BPDU arrives?',
    options: [
      {
        id: 'a',
        label: 'Ignores it',
      },
      {
        id: 'b',
        label: 'Err-disables the port',
      },
      {
        id: 'c',
        label: 'Makes the sender the root',
      },
      {
        id: 'd',
        label: 'Blocks the port until BPDUs stop',
      },
    ],
    answer: 'b',
    explanation: 'A BPDU on an edge port means a switch is connected where it shouldn’t be.',
    tags: ['bpdu-guard'],
    objectives: ['ccna2:4.7', 'ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'sp-rootguard',
    type: 'single',
    prompt: 'Root guard receives a superior BPDU. What happens?',
    options: [
      {
        id: 'a',
        label: 'The port is err-disabled',
      },
      {
        id: 'b',
        label: 'The port becomes root-inconsistent (blocked) until superior BPDUs stop',
      },
      {
        id: 'c',
        label: 'The root changes',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'b',
    explanation: 'Root guard blocks, and recovers automatically when the superior BPDUs stop.',
    tags: ['root-guard'],
    objectives: ['ccna2:4.7', 'ccna2:2.5'],
    difficulty: 'core',
  },
  {
    id: 'sp-rogue',
    type: 'single',
    prompt: 'Someone plugs a switch with priority 0 into an access port without protection. What can happen?',
    options: [
      {
        id: 'a',
        label: 'Nothing — access ports ignore BPDUs',
      },
      {
        id: 'b',
        label: 'It becomes root, the tree is rebuilt, and traffic may be disrupted or pass through it',
      },
      {
        id: 'c',
        label: 'Only its own traffic is affected',
      },
      {
        id: 'd',
        label: 'The port automatically err-disables',
      },
    ],
    answer: 'b',
    explanation: 'Without BPDU guard or root guard, the lowest bridge ID wins — wherever it is plugged in.',
    tags: ['stp', 'attacks'],
    objectives: ['ccna2:4.7', 'np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'sp-loopguard',
    type: 'single',
    prompt:
      'Which feature stops an alternate port becoming forwarding when BPDUs stop arriving because a fibre link failed in one direction?',
    options: [
      {
        id: 'a',
        label: 'PortFast',
      },
      {
        id: 'b',
        label: 'Loop guard',
      },
      {
        id: 'c',
        label: 'BPDU filter',
      },
      {
        id: 'd',
        label: 'Root guard',
      },
    ],
    answer: 'b',
    explanation:
      'Loop guard puts the port into loop-inconsistent state; UDLD detects one-way links directly.',
    tags: ['loop-guard'],
    objectives: ['ccna2:2.5'],
    difficulty: 'stretch',
  },
  {
    id: 'sp-global',
    type: 'single',
    prompt: 'Which command enables BPDU guard on every PortFast port?',
    options: [
      {
        id: 'a',
        label: 'spanning-tree portfast bpduguard default',
      },
      {
        id: 'b',
        label: 'spanning-tree bpduguard all',
      },
      {
        id: 'c',
        label: 'spanning-tree guard root',
      },
      {
        id: 'd',
        label: 'bpduguard enable',
      },
    ],
    answer: 'a',
    explanation: 'Global configuration; applies to all ports that are operationally PortFast.',
    tags: ['bpdu-guard', 'config'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'sp-baseline',
    type: 'single',
    prompt: 'For access ports, what is the usual baseline?',
    options: [
      {
        id: 'a',
        label: 'PortFast with BPDU guard',
      },
      {
        id: 'b',
        label: 'Root guard only',
      },
      {
        id: 'c',
        label: 'STP disabled',
      },
      {
        id: 'd',
        label: 'Trunk mode',
      },
    ],
    answer: 'a',
    explanation: 'Fast start for hosts, and protection against switches and BPDU injection.',
    tags: ['portfast', 'bpdu-guard'],
    objectives: ['ccna2:4.7', 'np009:2.2'],
    difficulty: 'core',
  },
];
