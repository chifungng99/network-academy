import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 17-threats-monitoring/netflow. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'nf-what',
    type: 'single',
    prompt: 'What does a NetFlow record contain?',
    options: [
      {
        id: 'a',
        label: 'The full packets',
      },
      {
        id: 'b',
        label: 'Who talked to whom, protocol, ports, counts, times and TCP flags — no payload',
      },
      {
        id: 'c',
        label: 'Only byte counts',
      },
      {
        id: 'd',
        label: 'Passwords',
      },
    ],
    answer: 'b',
    explanation: 'Metadata, cheap to keep.',
    tags: ['netflow'],
    objectives: ['np009:3.2'],
    difficulty: 'foundation',
  },
  {
    id: 'nf-key',
    type: 'single',
    prompt: 'Which fields form a classic flow key?',
    options: [
      {
        id: 'a',
        label: 'MAC addresses',
      },
      {
        id: 'b',
        label: 'Source/destination IP, protocol, source/destination port, ingress interface',
      },
      {
        id: 'c',
        label: 'TTL and checksum',
      },
      {
        id: 'd',
        label: 'VLAN only',
      },
    ],
    answer: 'b',
    explanation: 'Plus ToS.',
    tags: ['netflow'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'nf-scan',
    type: 'single',
    prompt: 'In flow records, what does a port scan look like?',
    options: [
      {
        id: 'a',
        label: 'One long flow',
      },
      {
        id: 'b',
        label: 'Many one-packet SYN flows from one source to different ports',
      },
      {
        id: 'c',
        label: 'A large byte count',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'b',
    explanation: 'A fan-out of tiny flows.',
    tags: ['netflow', 'attacks'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'nf-beacon',
    type: 'single',
    prompt: 'Small, regular flows from one host to the same external address every minute suggest…',
    options: [
      {
        id: 'a',
        label: 'Normal browsing',
      },
      {
        id: 'b',
        label: 'Malware beaconing to its command-and-control server',
      },
      {
        id: 'c',
        label: 'A DoS attack',
      },
      {
        id: 'd',
        label: 'DHCP',
      },
    ],
    answer: 'b',
    explanation: 'Regularity is the giveaway.',
    tags: ['netflow', 'attacks'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'nf-port',
    type: 'single',
    prompt: 'Which transport carries NetFlow exports by default here?',
    options: [
      {
        id: 'a',
        label: 'TCP 443',
      },
      {
        id: 'b',
        label: 'UDP (port 2055 is common)',
      },
      {
        id: 'c',
        label: 'TCP 22',
      },
      {
        id: 'd',
        label: 'ICMP',
      },
    ],
    answer: 'b',
    explanation: 'Exports are not acknowledged; the sequence number reveals losses.',
    tags: ['netflow', 'port'],
    objectives: ['np009:1.4'],
    difficulty: 'core',
  },
  {
    id: 'nf-ipfix',
    type: 'single',
    prompt: 'What is IPFIX?',
    options: [
      {
        id: 'a',
        label: 'A Cisco routing protocol',
      },
      {
        id: 'b',
        label: 'The IETF standard for flow export, based on NetFlow v9',
      },
      {
        id: 'c',
        label: 'A firewall',
      },
      {
        id: 'd',
        label: 'A SIEM',
      },
    ],
    answer: 'b',
    explanation: 'Sometimes called NetFlow v10.',
    tags: ['netflow'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'nf-tls',
    type: 'single',
    prompt: 'Why does NetFlow stay useful when nearly all traffic is encrypted?',
    options: [
      {
        id: 'a',
        label: 'It decrypts TLS',
      },
      {
        id: 'b',
        label: 'It never relied on payloads — addresses, ports, sizes and timing remain visible',
      },
      {
        id: 'c',
        label: 'It only sees plain text',
      },
      {
        id: 'd',
        label: 'It doesn’t',
      },
    ],
    answer: 'b',
    explanation: 'Metadata survives encryption.',
    tags: ['netflow'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'nf-sflow',
    type: 'single',
    prompt: 'How does sFlow differ from NetFlow?',
    options: [
      {
        id: 'a',
        label: 'It is encrypted',
      },
      {
        id: 'b',
        label: 'It samples one packet in N instead of tracking every flow',
      },
      {
        id: 'c',
        label: 'It uses TCP',
      },
      {
        id: 'd',
        label: 'It records payloads only',
      },
    ],
    answer: 'b',
    explanation: 'Cheaper on busy switches; less precise.',
    tags: ['netflow'],
    objectives: ['np009:3.2'],
    difficulty: 'stretch',
  },
];
