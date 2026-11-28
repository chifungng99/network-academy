import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 20-operations/documentation. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'do-l1',
    type: 'single',
    prompt: 'Which diagram shows which port connects to which, and the cable types?',
    options: [
      {
        id: 'a',
        label: 'Logical diagram',
      },
      {
        id: 'b',
        label: 'Physical (Layer 1) diagram',
      },
      {
        id: 'c',
        label: 'IP address plan',
      },
      {
        id: 'd',
        label: 'Rack diagram',
      },
    ],
    answer: 'b',
    explanation: 'Logical diagrams show VLANs, subnets and flows.',
    tags: ['documentation'],
    objectives: ['np009:3.1'],
    difficulty: 'foundation',
  },
  {
    id: 'do-l3',
    type: 'single',
    prompt: 'Which document shows subnets, VLANs and routing domains — how traffic flows?',
    options: [
      {
        id: 'a',
        label: 'Physical diagram',
      },
      {
        id: 'b',
        label: 'Logical (Layer 2/3) diagram',
      },
      {
        id: 'c',
        label: 'Asset inventory',
      },
      {
        id: 'd',
        label: 'Change record',
      },
    ],
    answer: 'b',
    explanation: 'Both kinds of diagram are needed.',
    tags: ['documentation'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
  {
    id: 'do-baseline',
    type: 'single',
    prompt: 'Why record a performance baseline?',
    options: [
      {
        id: 'a',
        label: 'For billing',
      },
      {
        id: 'b',
        label: 'So unusual utilisation, errors or traffic can be recognised as abnormal',
      },
      {
        id: 'c',
        label: 'To speed up the network',
      },
      {
        id: 'd',
        label: 'Vendors require it',
      },
    ],
    answer: 'b',
    explanation: 'Thresholds are set relative to it.',
    tags: ['documentation', 'monitoring'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'do-eol',
    type: 'single',
    prompt: 'Why track end-of-support dates in the asset inventory?',
    options: [
      {
        id: 'a',
        label: 'For warranty claims only',
      },
      {
        id: 'b',
        label: 'Unsupported devices stop receiving security fixes',
      },
      {
        id: 'c',
        label: 'They run slower',
      },
      {
        id: 'd',
        label: 'It isn’t needed',
      },
    ],
    answer: 'b',
    explanation: 'Lifecycle management.',
    tags: ['documentation'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
  {
    id: 'do-change',
    type: 'order',
    prompt: 'Put the steps of a change in order.',
    items: [
      {
        id: 'a',
        label: 'Request and risk assessment',
      },
      {
        id: 'b',
        label: 'Approval',
      },
      {
        id: 'c',
        label: 'Implement in a maintenance window, with a rollback plan',
      },
      {
        id: 'd',
        label: 'Record and review',
      },
    ],
    answer: ['a', 'b', 'c', 'd'],
    explanation: 'Standard changes can be pre-approved; emergency changes reviewed afterwards.',
    tags: ['documentation', 'change-management'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
  {
    id: 'do-stale',
    type: 'single',
    prompt: 'Why can out-of-date documentation be worse than none?',
    options: [
      {
        id: 'a',
        label: 'It wastes disk space',
      },
      {
        id: 'b',
        label: 'People trust it and act on wrong information',
      },
      {
        id: 'c',
        label: 'It is a legal risk only',
      },
      {
        id: 'd',
        label: 'It isn’t',
      },
    ],
    answer: 'b',
    explanation: 'Generate it from the network where possible.',
    tags: ['documentation'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
  {
    id: 'do-ipam',
    type: 'single',
    prompt: 'What does an IPAM record?',
    options: [
      {
        id: 'a',
        label: 'MAC addresses only',
      },
      {
        id: 'b',
        label: 'Every subnet, its purpose and VLAN, and assigned and reserved addresses',
      },
      {
        id: 'c',
        label: 'Firewall rules',
      },
      {
        id: 'd',
        label: 'Passwords',
      },
    ],
    answer: 'b',
    explanation: 'IP address management.',
    tags: ['documentation', 'addressing'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
  {
    id: 'do-undoc',
    type: 'single',
    prompt: 'An assessment finds devices that aren’t in the inventory. Why does it matter?',
    options: [
      {
        id: 'a',
        label: 'It doesn’t',
      },
      {
        id: 'b',
        label: 'Undocumented devices are usually unmanaged — unpatched and unmonitored',
      },
      {
        id: 'c',
        label: 'They slow the network',
      },
      {
        id: 'd',
        label: 'Only for licensing',
      },
    ],
    answer: 'b',
    explanation: 'Reconcile the documentation with discovery.',
    tags: ['documentation', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
];
