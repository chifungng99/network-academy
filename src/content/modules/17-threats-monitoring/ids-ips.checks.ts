import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 17-threats-monitoring/ids-ips. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ii-diff',
    type: 'single',
    prompt: 'What is the key difference between an IDS and an IPS?',
    options: [
      {
        id: 'a',
        label: 'The detection rules',
      },
      {
        id: 'b',
        label: 'Position: an IDS watches a copy and alerts; an IPS sits inline and can block',
      },
      {
        id: 'c',
        label: 'An IDS is hardware',
      },
      {
        id: 'd',
        label: 'None',
      },
    ],
    answer: 'b',
    explanation: 'Same engine, different place.',
    tags: ['ids'],
    objectives: ['np009:4.3'],
    difficulty: 'foundation',
  },
  {
    id: 'ii-span',
    type: 'single',
    prompt: 'How does an out-of-band IDS sensor get traffic from a switch?',
    options: [
      {
        id: 'a',
        label: 'From the routing table',
      },
      {
        id: 'b',
        label: 'A SPAN (port-mirroring) session or a network TAP',
      },
      {
        id: 'c',
        label: 'By ARP spoofing',
      },
      {
        id: 'd',
        label: 'Through DHCP',
      },
    ],
    answer: 'b',
    explanation: 'monitor session … source … destination.',
    tags: ['ids', 'span'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'ii-unicast',
    type: 'single',
    prompt: 'Without SPAN, why doesn’t an IDS on a switch port see other hosts’ traffic?',
    options: [
      {
        id: 'a',
        label: 'It is encrypted',
      },
      {
        id: 'b',
        label: 'Switches forward known unicast only out of the destination’s port',
      },
      {
        id: 'c',
        label: 'IDSs need IPv6',
      },
      {
        id: 'd',
        label: 'It does see it',
      },
    ],
    answer: 'b',
    explanation: 'It sees only broadcasts and its own traffic.',
    tags: ['ids', 'switching'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'ii-sig',
    type: 'single',
    prompt: 'What is the weakness of signature-based detection?',
    options: [
      {
        id: 'a',
        label: 'Too many false positives',
      },
      {
        id: 'b',
        label: 'It can’t recognise attacks it has no signature for',
      },
      {
        id: 'c',
        label: 'It needs a baseline',
      },
      {
        id: 'd',
        label: 'It can’t see TCP',
      },
    ],
    answer: 'b',
    explanation: 'Anomaly detection can catch the unknown, with more false positives.',
    tags: ['ids'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ii-fp',
    type: 'single',
    prompt: 'Why must an IPS be tuned to favour fewer false positives?',
    options: [
      {
        id: 'a',
        label: 'To save disk',
      },
      {
        id: 'b',
        label: 'A false positive on an inline device drops legitimate traffic',
      },
      {
        id: 'c',
        label: 'Signatures are expensive',
      },
      {
        id: 'd',
        label: 'It doesn’t matter',
      },
    ],
    answer: 'b',
    explanation: 'An IDS false positive only wastes an analyst’s time.',
    tags: ['ips'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ii-fn',
    type: 'single',
    prompt: 'Which is more dangerous in practice?',
    options: [
      {
        id: 'a',
        label: 'A false positive',
      },
      {
        id: 'b',
        label: 'A false negative — an attack with no alert',
      },
      {
        id: 'c',
        label: 'Both are harmless',
      },
      {
        id: 'd',
        label: 'A true positive',
      },
    ],
    answer: 'b',
    explanation: 'Invisible by definition.',
    tags: ['ids'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ii-tap',
    type: 'single',
    prompt: 'What is a network TAP?',
    options: [
      {
        id: 'a',
        label: 'A type of switch',
      },
      {
        id: 'b',
        label: 'A passive device that copies all traffic on a link, including errored frames',
      },
      {
        id: 'c',
        label: 'An IPS',
      },
      {
        id: 'd',
        label: 'A VPN',
      },
    ],
    answer: 'b',
    explanation: 'More faithful than SPAN, which can drop frames under load.',
    tags: ['ids'],
    objectives: ['np009:3.2'],
    difficulty: 'stretch',
  },
  {
    id: 'ii-tls',
    type: 'single',
    prompt: 'How does widespread TLS affect network IDS?',
    options: [
      {
        id: 'a',
        label: 'No effect',
      },
      {
        id: 'b',
        label:
          'It sees metadata but not content unless traffic is decrypted, pushing detection to endpoints and metadata',
      },
      {
        id: 'c',
        label: 'IDS can decrypt everything',
      },
      {
        id: 'd',
        label: 'TLS disables IDS',
      },
    ],
    answer: 'b',
    explanation: 'EDR and flow analysis fill the gap.',
    tags: ['ids', 'tls'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
