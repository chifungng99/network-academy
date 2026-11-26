import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 07-switching/port-security. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ps-default',
    type: 'single',
    prompt: 'What is the default port security violation mode?',
    options: [
      {
        id: 'a',
        label: 'protect',
      },
      {
        id: 'b',
        label: 'restrict',
      },
      {
        id: 'c',
        label: 'shutdown',
      },
      {
        id: 'd',
        label: 'log',
      },
    ],
    answer: 'c',
    explanation: 'shutdown is the default: the port goes err-disabled.',
    tags: ['port-security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'foundation',
  },
  {
    id: 'ps-protect',
    type: 'single',
    prompt: 'Which violation mode drops offending frames without logging or counting?',
    options: [
      {
        id: 'a',
        label: 'shutdown',
      },
      {
        id: 'b',
        label: 'restrict',
      },
      {
        id: 'c',
        label: 'protect',
      },
      {
        id: 'd',
        label: 'None of them',
      },
    ],
    answer: 'c',
    explanation: 'protect drops silently; restrict drops and logs and counts.',
    tags: ['port-security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'ps-restrict',
    type: 'single',
    prompt: 'Which mode keeps the port up and the legitimate device working, but logs violations?',
    options: [
      {
        id: 'a',
        label: 'shutdown',
      },
      {
        id: 'b',
        label: 'restrict',
      },
      {
        id: 'c',
        label: 'protect',
      },
      {
        id: 'd',
        label: 'sticky',
      },
    ],
    answer: 'b',
    explanation: 'restrict drops the new MAC’s frames, sends syslog and increments the counter.',
    tags: ['port-security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'ps-sticky',
    type: 'single',
    prompt: 'What does mac-address sticky do?',
    options: [
      {
        id: 'a',
        label: 'Makes the port a trunk',
      },
      {
        id: 'b',
        label: 'Writes learned secure MACs into the running configuration',
      },
      {
        id: 'c',
        label: 'Disables aging',
      },
      {
        id: 'd',
        label: 'Blocks all MACs',
      },
    ],
    answer: 'b',
    explanation: 'Sticky MACs survive a reload once the running config is saved.',
    tags: ['port-security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'ps-max',
    type: 'input',
    prompt: 'What is the default maximum number of secure MAC addresses on a port?',
    accept: ['1'],
    format: 'number',
    explanation: 'The default maximum is 1.',
    tags: ['port-security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'ps-recover',
    type: 'single',
    prompt: 'A port is err-disabled by port security. How can an administrator bring it back manually?',
    options: [
      {
        id: 'a',
        label: 'clear mac address-table',
      },
      {
        id: 'b',
        label: 'shutdown then no shutdown on the interface',
      },
      {
        id: 'c',
        label: 'reload the VLAN',
      },
      {
        id: 'd',
        label: 'It recovers by itself always',
      },
    ],
    answer: 'b',
    explanation: 'Fix the cause, then shut / no shut — or configure errdisable recovery.',
    tags: ['port-security', 'err-disabled'],
    objectives: ['ccna2:4.7', 'ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'ps-desk',
    type: 'single',
    prompt:
      'A user plugs a small desk switch into a secured port (max 1, shutdown) and connects a second laptop. What happens when the second laptop sends a frame?',
    options: [
      {
        id: 'a',
        label: 'Only the second laptop is blocked',
      },
      {
        id: 'b',
        label: 'The port err-disables and both devices lose connectivity',
      },
      {
        id: 'c',
        label: 'Nothing',
      },
      {
        id: 'd',
        label: 'The switch adds a second secure MAC',
      },
    ],
    answer: 'b',
    explanation: 'In shutdown mode the whole port goes down — collateral damage to the legitimate device.',
    tags: ['port-security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'ps-limit',
    type: 'single',
    prompt: 'Why is port security not enough on its own where access really matters?',
    options: [
      {
        id: 'a',
        label: 'It slows the switch',
      },
      {
        id: 'b',
        label: 'An attacker can copy the authorised device’s MAC address',
      },
      {
        id: 'c',
        label: 'It only works on trunks',
      },
      {
        id: 'd',
        label: 'It disables VLANs',
      },
    ],
    answer: 'b',
    explanation: 'MAC addresses are easily spoofed; 802.1X authenticates the device or user instead.',
    tags: ['port-security', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'stretch',
  },
];
