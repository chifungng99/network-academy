import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 17-threats-monitoring/attacks-by-layer. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'al-arp',
    type: 'single',
    prompt: 'At which layer does ARP spoofing operate?',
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
        label: 'Layer 4',
      },
      {
        id: 'd',
        label: 'Layer 7',
      },
    ],
    answer: 'b',
    explanation: 'It abuses ARP, which maps IP to MAC on the local link.',
    tags: ['attacks'],
    objectives: ['np009:4.2'],
    difficulty: 'foundation',
  },
  {
    id: 'al-control',
    type: 'single',
    prompt: 'Which control answers MAC flooding?',
    options: [
      {
        id: 'a',
        label: 'DNSSEC',
      },
      {
        id: 'b',
        label: 'Port security',
      },
      {
        id: 'c',
        label: 'RPKI',
      },
      {
        id: 'd',
        label: 'SYN cookies',
      },
    ],
    answer: 'b',
    explanation: 'Limit MAC addresses per port.',
    tags: ['attacks', 'port-security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'al-syn',
    type: 'single',
    prompt: 'What does a SYN flood exhaust?',
    options: [
      {
        id: 'a',
        label: 'The MAC table',
      },
      {
        id: 'b',
        label: 'The server’s table of half-open connections',
      },
      {
        id: 'c',
        label: 'DNS caches',
      },
      {
        id: 'd',
        label: 'ARP caches',
      },
    ],
    answer: 'b',
    explanation: 'SYN cookies avoid keeping state for half-open connections.',
    tags: ['attacks', 'tcp'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'al-amp',
    type: 'single',
    prompt: 'What makes a DNS amplification attack work?',
    options: [
      {
        id: 'a',
        label: 'Encrypted DNS',
      },
      {
        id: 'b',
        label: 'Small spoofed queries to open resolvers that send large replies to the victim',
      },
      {
        id: 'c',
        label: 'Long TTLs',
      },
      {
        id: 'd',
        label: 'DNSSEC',
      },
    ],
    answer: 'b',
    explanation: 'Close open resolvers; filter spoofed source addresses (BCP 38).',
    tags: ['attacks', 'dns'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'al-ddos',
    type: 'single',
    prompt: 'Why can a large volumetric DDoS usually only be stopped upstream?',
    options: [
      {
        id: 'a',
        label: 'Firewalls can’t see it',
      },
      {
        id: 'b',
        label: 'It fills the victim’s internet link before any on-site device can drop it',
      },
      {
        id: 'c',
        label: 'It is encrypted',
      },
      {
        id: 'd',
        label: 'It uses IPv6',
      },
    ],
    answer: 'b',
    explanation: 'The ISP or a scrubbing service absorbs it.',
    tags: ['attacks'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'al-spoof',
    type: 'single',
    prompt: 'Which control stops packets with forged source addresses leaving a network?',
    options: [
      {
        id: 'a',
        label: 'Ingress/egress filtering (BCP 38) or uRPF',
      },
      {
        id: 'b',
        label: 'DHCP snooping',
      },
      {
        id: 'c',
        label: 'TLS',
      },
      {
        id: 'd',
        label: 'HSRP',
      },
    ],
    answer: 'a',
    explanation: 'Drop packets whose source doesn’t belong where they came from.',
    tags: ['attacks'],
    objectives: ['np009:4.3'],
    difficulty: 'stretch',
  },
  {
    id: 'al-chain',
    type: 'order',
    prompt: 'Put these steps of a typical internal attack in order.',
    items: [
      {
        id: 'a',
        label: 'Phishing email compromises a laptop',
      },
      {
        id: 'b',
        label: 'Scan the internal network',
      },
      {
        id: 'c',
        label: 'Capture credentials (e.g. ARP spoofing, clear-text protocols)',
      },
      {
        id: 'd',
        label: 'Move laterally to servers',
      },
    ],
    answer: ['a', 'b', 'c', 'd'],
    explanation:
      'MITRE ATT&CK names these tactics: initial access, discovery, credential access, lateral movement.',
    tags: ['attacks'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'al-clear',
    type: 'single',
    prompt: 'Which protocol leaks credentials to anyone capturing traffic?',
    options: [
      {
        id: 'a',
        label: 'SSH',
      },
      {
        id: 'b',
        label: 'Telnet',
      },
      {
        id: 'c',
        label: 'SNMPv3 authPriv',
      },
      {
        id: 'd',
        label: 'HTTPS',
      },
    ],
    answer: 'b',
    explanation: 'So do HTTP basic auth, FTP and SNMPv1/2c communities.',
    tags: ['attacks', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'foundation',
  },
];
