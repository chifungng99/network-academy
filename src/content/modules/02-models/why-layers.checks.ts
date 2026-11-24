import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 02-models/why-layers. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'wl-main-benefit',
    type: 'single',
    prompt: 'What is the main benefit of building networks in layers?',
    options: [
      {
        id: 'a',
        label: 'Each layer can change or be replaced without changing the others',
      },
      {
        id: 'b',
        label: 'It removes the need for headers',
      },
      {
        id: 'c',
        label: 'It makes every packet travel faster',
      },
      {
        id: 'd',
        label: 'It guarantees delivery',
      },
    ],
    answer: 'a',
    explanation:
      'Layers hide their details behind a service. That is why Wi-Fi can replace Ethernet under IP, or HTTP/2 replace HTTP/1.1 over TCP, without rebuilding everything else.',
    tags: ['layers'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'wl-peer',
    type: 'single',
    prompt: 'Your computer’s TCP adds a header with sequence numbers. Which device is that header meant for?',
    options: [
      {
        id: 'a',
        label: 'The next switch',
      },
      {
        id: 'b',
        label: 'The next router',
      },
      {
        id: 'c',
        label: 'TCP on the destination host',
      },
      {
        id: 'd',
        label: 'Every device on the path',
      },
    ],
    answer: 'c',
    explanation:
      'Each layer talks to its peer layer on the other end. Switches and routers carry the TCP header without reading it.',
    tags: ['layers', 'tcp'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'wl-wifi',
    type: 'single',
    prompt: 'A laptop moves from Ethernet to Wi-Fi. Which layers have to change?',
    options: [
      {
        id: 'a',
        label: 'All of them',
      },
      {
        id: 'b',
        label: 'Only the lowest layers (physical and data link)',
      },
      {
        id: 'c',
        label: 'Only the application',
      },
      {
        id: 'd',
        label: 'Transport and application',
      },
    ],
    answer: 'b',
    explanation:
      'Wi-Fi and Ethernet are different link technologies, but both carry IP packets. IP, TCP and the applications above them stay the same.',
    tags: ['layers'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'wl-payload',
    type: 'single',
    prompt: 'IP receives a TCP segment from the layer above. What does IP do with the TCP header?',
    options: [
      {
        id: 'a',
        label: 'Reads it to choose a route',
      },
      {
        id: 'b',
        label: 'Treats it as payload and adds its own header in front',
      },
      {
        id: 'c',
        label: 'Replaces it with an IP header',
      },
      {
        id: 'd',
        label: 'Encrypts it',
      },
    ],
    answer: 'b',
    explanation:
      'Each layer treats everything from above as opaque payload and only adds (or reads) its own header. That is encapsulation.',
    tags: ['layers', 'encapsulation'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'wl-overhead',
    type: 'single',
    prompt: 'What is a cost of layering?',
    options: [
      {
        id: 'a',
        label: 'Each layer adds header overhead to every PDU',
      },
      {
        id: 'b',
        label: 'Layers prevent applications from using the network',
      },
      {
        id: 'c',
        label: 'Only one application can run at a time',
      },
      {
        id: 'd',
        label: 'Layers make routing impossible',
      },
    ],
    answer: 'a',
    explanation:
      'Every layer adds its own header. A small web request carries 54 bytes of Ethernet, IP and TCP headers before any of its own data.',
    tags: ['layers'],
    difficulty: 'core',
  },
  {
    id: 'wl-violation',
    type: 'single',
    prompt:
      'Which common device deliberately works across layers, rewriting both IP addresses and TCP/UDP ports?',
    options: [
      {
        id: 'a',
        label: 'A hub',
      },
      {
        id: 'b',
        label: 'A NAT router',
      },
      {
        id: 'c',
        label: 'A Layer 2 switch',
      },
      {
        id: 'd',
        label: 'A repeater',
      },
    ],
    answer: 'b',
    explanation:
      'NAT changes Layer 3 addresses and Layer 4 ports, so it has to understand both. Middleboxes like this are where layering gets bent in practice.',
    tags: ['layers', 'nat'],
    difficulty: 'core',
  },
  {
    id: 'wl-control',
    type: 'single',
    prompt: 'A firewall only filters on IP addresses and port numbers. What can it NOT detect?',
    options: [
      {
        id: 'a',
        label: 'Traffic to a blocked port',
      },
      {
        id: 'b',
        label: 'Traffic from a blocked address',
      },
      {
        id: 'c',
        label: 'A malicious file uploaded inside an allowed HTTPS connection',
      },
      {
        id: 'd',
        label: 'A connection attempt to an internal server',
      },
    ],
    answer: 'c',
    explanation:
      'A Layer 3/4 filter sees addresses and ports. Content inside an allowed application connection is above what it inspects.',
    tags: ['layers', 'security'],
    difficulty: 'core',
  },
  {
    id: 'wl-models',
    type: 'single',
    prompt: 'Which statement about the OSI and TCP/IP models is correct?',
    options: [
      {
        id: 'a',
        label: 'OSI is the model the internet’s protocols were built on',
      },
      {
        id: 'b',
        label:
          'TCP/IP describes the internet’s actual protocols; OSI’s layer numbers are the common vocabulary',
      },
      {
        id: 'c',
        label: 'They describe unrelated networks',
      },
      {
        id: 'd',
        label: 'TCP/IP has seven layers',
      },
    ],
    answer: 'b',
    explanation:
      'The internet runs TCP/IP (four layers, RFC 1122). Engineers still use OSI layer numbers to talk about it.',
    tags: ['layers'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
];
