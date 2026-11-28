import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 16-secure-access/ipsec. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ip-parts',
    type: 'single',
    prompt: 'What do IKE and ESP each do in IPsec?',
    options: [
      {
        id: 'a',
        label: 'IKE encrypts data; ESP negotiates keys',
      },
      {
        id: 'b',
        label: 'IKE negotiates keys and authenticates the peers; ESP carries the protected traffic',
      },
      {
        id: 'c',
        label: 'Both encrypt data',
      },
      {
        id: 'd',
        label: 'IKE routes; ESP switches',
      },
    ],
    answer: 'b',
    explanation: 'Control plane and data plane.',
    tags: ['ipsec'],
    objectives: ['ccna2:4.5'],
    difficulty: 'foundation',
  },
  {
    id: 'ip-ports',
    type: 'single',
    prompt:
      'Which ports and protocols must a firewall allow between two IPsec peers with no NAT between them?',
    options: [
      {
        id: 'a',
        label: 'TCP 443',
      },
      {
        id: 'b',
        label: 'UDP 500 for IKE and IP protocol 50 for ESP',
      },
      {
        id: 'c',
        label: 'UDP 4500 only',
      },
      {
        id: 'd',
        label: 'TCP 22',
      },
    ],
    answer: 'b',
    explanation: 'Add UDP 4500 when NAT traversal is in use.',
    tags: ['ipsec', 'port'],
    objectives: ['ccna2:4.5'],
    difficulty: 'core',
  },
  {
    id: 'ip-init',
    type: 'single',
    prompt: 'What does the IKE_SA_INIT exchange carry?',
    options: [
      {
        id: 'a',
        label: 'Usernames and passwords',
      },
      {
        id: 'b',
        label: 'Algorithm proposals, Diffie-Hellman public values and nonces',
      },
      {
        id: 'c',
        label: 'The encrypted user traffic',
      },
      {
        id: 'd',
        label: 'Routing updates',
      },
    ],
    answer: 'b',
    explanation: 'Nothing secret — Diffie-Hellman lets both sides compute the same key.',
    tags: ['ipsec', 'ike'],
    objectives: ['ccna2:4.5'],
    difficulty: 'core',
  },
  {
    id: 'ip-auth',
    type: 'single',
    prompt: 'In which IKEv2 exchange do the peers prove their identities?',
    options: [
      {
        id: 'a',
        label: 'IKE_SA_INIT',
      },
      {
        id: 'b',
        label: 'IKE_AUTH',
      },
      {
        id: 'c',
        label: 'ESP',
      },
      {
        id: 'd',
        label: 'INFORMATIONAL',
      },
    ],
    answer: 'b',
    explanation: 'Already encrypted with keys from IKE_SA_INIT.',
    tags: ['ipsec', 'ike'],
    objectives: ['ccna2:4.5'],
    difficulty: 'core',
  },
  {
    id: 'ip-tunnel',
    type: 'single',
    prompt: 'In tunnel mode, what can an observer on the internet see?',
    options: [
      {
        id: 'a',
        label: 'The original private addresses',
      },
      {
        id: 'b',
        label: 'Only the outer header between the two gateways',
      },
      {
        id: 'c',
        label: 'The application data',
      },
      {
        id: 'd',
        label: 'Nothing at all',
      },
    ],
    answer: 'b',
    explanation: 'The whole original packet is encrypted inside ESP.',
    tags: ['ipsec'],
    objectives: ['ccna2:4.5'],
    difficulty: 'core',
  },
  {
    id: 'ip-first',
    type: 'single',
    prompt: 'Why does the first ping across a new site-to-site tunnel often time out?',
    options: [
      {
        id: 'a',
        label: 'The tunnel is broken',
      },
      {
        id: 'b',
        label: 'The gateway drops the triggering packet while IKE negotiates the SA',
      },
      {
        id: 'c',
        label: 'ICMP is not allowed over IPsec',
      },
      {
        id: 'd',
        label: 'The TTL is too low',
      },
    ],
    answer: 'b',
    explanation: 'Later pings go through once the SA is up.',
    tags: ['ipsec', 'troubleshooting'],
    objectives: ['ccna2:4.5'],
    difficulty: 'core',
  },
  {
    id: 'ip-noprop',
    type: 'single',
    prompt: 'A tunnel fails with NO_PROPOSAL_CHOSEN. What do you check?',
    options: [
      {
        id: 'a',
        label: 'The pre-shared keys',
      },
      {
        id: 'b',
        label: 'That both peers allow a common encryption, integrity/PRF and DH group',
      },
      {
        id: 'c',
        label: 'The routing table',
      },
      {
        id: 'd',
        label: 'The ESP sequence numbers',
      },
    ],
    answer: 'b',
    explanation: 'Authentication failures show as AUTHENTICATION_FAILED instead.',
    tags: ['ipsec', 'troubleshooting'],
    objectives: ['ccna2:4.5'],
    difficulty: 'core',
  },
  {
    id: 'ip-natt',
    type: 'single',
    prompt: 'Why does IPsec need NAT traversal (UDP 4500) when a NAT sits between the peers?',
    options: [
      {
        id: 'a',
        label: 'NAT encrypts ESP',
      },
      {
        id: 'b',
        label: 'ESP has no ports, so PAT can’t translate it; wrapping it in UDP fixes that',
      },
      {
        id: 'c',
        label: 'IKE requires TCP',
      },
      {
        id: 'd',
        label: 'It doesn’t',
      },
    ],
    answer: 'b',
    explanation: 'IKEv2 detects NAT during IKE_SA_INIT.',
    tags: ['ipsec', 'nat'],
    objectives: ['ccna2:4.5'],
    difficulty: 'stretch',
  },
];
