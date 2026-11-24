import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 01-fundamentals/switching-methods. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sm-circuit',
    type: 'single',
    prompt: 'What characterises circuit switching?',
    options: [
      {
        id: 'a',
        label: 'A path and capacity are reserved for the whole conversation after a setup phase',
      },
      {
        id: 'b',
        label: 'Each packet is routed independently',
      },
      {
        id: 'c',
        label: 'There is no setup',
      },
      {
        id: 'd',
        label: 'Capacity is shared packet by packet',
      },
    ],
    answer: 'a',
    explanation: 'The traditional telephone network reserved a circuit per call.',
    tags: ['switching'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'sm-packet',
    type: 'single',
    prompt: 'How does packet switching share a link?',
    options: [
      {
        id: 'a',
        label: 'Each user gets a fixed time slot',
      },
      {
        id: 'b',
        label: 'Packets from many conversations are interleaved; whoever is sending uses the link',
      },
      {
        id: 'c',
        label: 'Only one user may use the link per day',
      },
      {
        id: 'd',
        label: 'By reserving bandwidth in advance',
      },
    ],
    answer: 'b',
    explanation: 'Links are shared dynamically, packet by packet.',
    tags: ['switching'],
    objectives: ['np009:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'sm-bursty',
    type: 'single',
    prompt: 'Why is packet switching more efficient for computer traffic?',
    options: [
      {
        id: 'a',
        label: 'Computer traffic is bursty, so reserved capacity would sit idle most of the time',
      },
      {
        id: 'b',
        label: 'Packets are smaller than circuits',
      },
      {
        id: 'c',
        label: 'Computers can’t use circuits',
      },
      {
        id: 'd',
        label: 'Packet switching has no delay',
      },
    ],
    answer: 'a',
    explanation:
      'Bursty sources leave reserved capacity unused; sharing lets far more users use the same link.',
    tags: ['switching'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'sm-weakness',
    type: 'single',
    prompt: 'What is a disadvantage of packet switching compared with circuit switching?',
    options: [
      {
        id: 'a',
        label: 'It needs a setup phase',
      },
      {
        id: 'b',
        label: 'Delay can vary and packets can be lost when queues fill',
      },
      {
        id: 'c',
        label: 'It wastes idle capacity',
      },
      {
        id: 'd',
        label: 'It cannot route around failures',
      },
    ],
    answer: 'b',
    explanation: 'With no reservations there are no guarantees: queues cause jitter and, when full, loss.',
    tags: ['switching'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'sm-store-forward',
    type: 'single',
    prompt: 'What does store-and-forward mean?',
    options: [
      {
        id: 'a',
        label: 'Routers save packets permanently',
      },
      {
        id: 'b',
        label: 'A router receives a whole packet before forwarding it',
      },
      {
        id: 'c',
        label: 'Packets are stored on the sender until acknowledged',
      },
      {
        id: 'd',
        label: 'Switches cache web pages',
      },
    ],
    answer: 'b',
    explanation:
      'Each hop must receive the complete packet first, adding one packet transmission time per hop.',
    tags: ['switching'],
    difficulty: 'core',
  },
  {
    id: 'sm-busy',
    type: 'single',
    prompt:
      'A link is divided into 10 circuits, all in use. An 11th caller tries to connect. What happens in a circuit-switched network?',
    options: [
      {
        id: 'a',
        label: 'The call is refused (busy)',
      },
      {
        id: 'b',
        label: 'Everyone slows down a little',
      },
      {
        id: 'c',
        label: 'The call is routed over the internet',
      },
      {
        id: 'd',
        label: 'The longest call is dropped',
      },
    ],
    answer: 'a',
    explanation:
      'Circuits are reserved; when they are all taken, new calls are blocked even if the existing ones are silent.',
    tags: ['switching'],
    objectives: ['np009:1.6'],
    difficulty: 'core',
  },
  {
    id: 'sm-resilience',
    type: 'single',
    prompt:
      'Paul Baran’s 1960s work favoured breaking messages into blocks routed independently. What property was he after?',
    options: [
      {
        id: 'a',
        label: 'Lower cost cables',
      },
      {
        id: 'b',
        label: 'Resilience: the network keeps working when parts of it fail',
      },
      {
        id: 'c',
        label: 'Better voice quality',
      },
      {
        id: 'd',
        label: 'Encryption',
      },
    ],
    answer: 'b',
    explanation: 'Independent routing lets traffic flow around damaged links and nodes.',
    tags: ['switching', 'history'],
    difficulty: 'stretch',
  },
  {
    id: 'sm-qos',
    type: 'single',
    prompt:
      'Which technology makes some packets behave a little more like circuits on a packet-switched network?',
    options: [
      {
        id: 'a',
        label: 'QoS prioritisation',
      },
      {
        id: 'b',
        label: 'A hub',
      },
      {
        id: 'c',
        label: 'ARP',
      },
      {
        id: 'd',
        label: 'DHCP',
      },
    ],
    answer: 'a',
    explanation:
      'QoS gives priority to delay-sensitive traffic such as voice, approximating circuit-like guarantees.',
    tags: ['switching', 'qos'],
    difficulty: 'core',
  },
];
