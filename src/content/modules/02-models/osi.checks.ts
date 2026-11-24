import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 02-models/osi. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'osi-order',
    type: 'order',
    prompt: 'Put the OSI layers in order, from Layer 1 to Layer 7.',
    items: [
      {
        id: 'app',
        label: 'Application',
      },
      {
        id: 'phy',
        label: 'Physical',
      },
      {
        id: 'tra',
        label: 'Transport',
      },
      {
        id: 'ses',
        label: 'Session',
      },
      {
        id: 'dl',
        label: 'Data link',
      },
      {
        id: 'pre',
        label: 'Presentation',
      },
      {
        id: 'net',
        label: 'Network',
      },
    ],
    answer: ['phy', 'dl', 'net', 'tra', 'ses', 'pre', 'app'],
    explanation:
      'Physical, Data link, Network, Transport, Session, Presentation, Application — “Please Do Not Throw Sausage Pizza Away”.',
    tags: ['osi'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'osi-mac',
    type: 'single',
    prompt: 'At which OSI layer are MAC addresses used?',
    options: [
      {
        id: 'a',
        label: 'Layer 1',
      },
      {
        id: 'b',
        label: 'Layer 2',
      },
      {
        id: 'c',
        label: 'Layer 3',
      },
      {
        id: 'd',
        label: 'Layer 4',
      },
    ],
    answer: 'b',
    explanation: 'MAC addresses identify interfaces on a link: Layer 2, data link.',
    tags: ['osi'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'osi-ports',
    type: 'single',
    prompt: 'Which layer uses port numbers to deliver data to the right application?',
    options: [
      {
        id: 'a',
        label: 'Network',
      },
      {
        id: 'b',
        label: 'Transport',
      },
      {
        id: 'c',
        label: 'Session',
      },
      {
        id: 'd',
        label: 'Data link',
      },
    ],
    answer: 'b',
    explanation: 'TCP and UDP ports are Layer 4 (transport).',
    tags: ['osi', 'ports'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'osi-router',
    type: 'single',
    prompt:
      'A device chooses where to send traffic based on the destination IP address. At which layer does it work?',
    options: [
      {
        id: 'a',
        label: 'Layer 2',
      },
      {
        id: 'b',
        label: 'Layer 3',
      },
      {
        id: 'c',
        label: 'Layer 4',
      },
      {
        id: 'd',
        label: 'Layer 7',
      },
    ],
    answer: 'b',
    explanation: 'Forwarding by IP address is routing — Layer 3.',
    tags: ['osi', 'devices'],
    objectives: ['np009:1.1', 'np009:1.2'],
    difficulty: 'foundation',
  },
  {
    id: 'osi-hub',
    type: 'single',
    prompt: 'Which device works only at Layer 1?',
    options: [
      {
        id: 'a',
        label: 'Switch',
      },
      {
        id: 'b',
        label: 'Router',
      },
      {
        id: 'c',
        label: 'Hub',
      },
      {
        id: 'd',
        label: 'Wireless LAN controller',
      },
    ],
    answer: 'c',
    explanation: 'A hub repeats bits out of every port without reading any addresses.',
    tags: ['osi', 'devices'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'osi-encoding',
    type: 'single',
    prompt:
      'Converting data between character encodings, compressing it and encrypting it are classic functions of which OSI layer?',
    options: [
      {
        id: 'a',
        label: 'Session',
      },
      {
        id: 'b',
        label: 'Presentation',
      },
      {
        id: 'c',
        label: 'Transport',
      },
      {
        id: 'd',
        label: 'Network',
      },
    ],
    answer: 'b',
    explanation:
      'Presentation (Layer 6) is about how data is represented. In real stacks, applications and TLS usually do this work.',
    tags: ['osi'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'osi-l7',
    type: 'multi',
    prompt: 'Which of these are application-layer (Layer 7) protocols? Select all that apply.',
    options: [
      {
        id: 'http',
        label: 'HTTP',
      },
      {
        id: 'dns',
        label: 'DNS',
      },
      {
        id: 'tcp',
        label: 'TCP',
      },
      {
        id: 'ssh',
        label: 'SSH',
      },
      {
        id: 'ip',
        label: 'IP',
      },
    ],
    answer: ['http', 'dns', 'ssh'],
    explanation: 'HTTP, DNS and SSH are application protocols. TCP is Layer 4; IP is Layer 3.',
    tags: ['osi', 'protocols'],
    objectives: ['np009:1.1', 'np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'osi-l7-fw',
    type: 'single',
    prompt: 'A vendor describes its firewall as “Layer 7”. What does that tell you?',
    options: [
      {
        id: 'a',
        label: 'It only checks cables',
      },
      {
        id: 'b',
        label: 'It can recognise and filter applications, not just addresses and ports',
      },
      {
        id: 'c',
        label: 'It routes between VLANs',
      },
      {
        id: 'd',
        label: 'It works only with wireless traffic',
      },
    ],
    answer: 'b',
    explanation:
      'A Layer 7 (application-aware) firewall inspects application data, e.g. recognising which web application or HTTP method is in use.',
    tags: ['osi', 'security'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'osi-cable',
    type: 'single',
    prompt: 'A user’s PC shows “network cable unplugged”. Which layer is the problem at?',
    options: [
      {
        id: 'a',
        label: 'Layer 1',
      },
      {
        id: 'b',
        label: 'Layer 3',
      },
      {
        id: 'c',
        label: 'Layer 4',
      },
      {
        id: 'd',
        label: 'Layer 7',
      },
    ],
    answer: 'a',
    explanation: 'No link at all means nothing physical is getting through: Layer 1.',
    tags: ['osi', 'troubleshooting'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
];
