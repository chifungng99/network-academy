import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 16-secure-access/ztna-sase. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'zt-principle',
    type: 'single',
    prompt: 'Which statement captures Zero Trust?',
    options: [
      {
        id: 'a',
        label: 'Trust everything inside the firewall',
      },
      {
        id: 'b',
        label:
          'No implicit trust from network location — verify every request on identity, device and context',
      },
      {
        id: 'c',
        label: 'Block all remote access',
      },
      {
        id: 'd',
        label: 'Use only VPNs',
      },
    ],
    answer: 'b',
    explanation: 'NIST SP 800-207.',
    tags: ['zero-trust'],
    objectives: ['np009:4.1'],
    difficulty: 'foundation',
  },
  {
    id: 'zt-vpn',
    type: 'single',
    prompt: 'What is the main weakness of a traditional remote-access VPN that ZTNA addresses?',
    options: [
      {
        id: 'a',
        label: 'It’s unencrypted',
      },
      {
        id: 'b',
        label: 'It puts the device on the network, usually with far broader access than the user needs',
      },
      {
        id: 'c',
        label: 'It can’t use MFA',
      },
      {
        id: 'd',
        label: 'It only works on Windows',
      },
    ],
    answer: 'b',
    explanation: 'ZTNA grants access per application.',
    tags: ['ztna', 'vpn'],
    objectives: ['np009:1.8'],
    difficulty: 'core',
  },
  {
    id: 'zt-inbound',
    type: 'single',
    prompt: 'How do ZTNA app connectors avoid exposing applications to the internet?',
    options: [
      {
        id: 'a',
        label: 'They use a VPN',
      },
      {
        id: 'b',
        label: 'They dial out to a broker, so nothing listens for inbound connections',
      },
      {
        id: 'c',
        label: 'They use port knocking',
      },
      {
        id: 'd',
        label: 'They hide behind NAT only',
      },
    ],
    answer: 'b',
    explanation: 'The broker stitches user and app together.',
    tags: ['ztna'],
    objectives: ['np009:1.8'],
    difficulty: 'core',
  },
  {
    id: 'zt-decide',
    type: 'single',
    prompt: 'On what does a ZTNA broker decide access?',
    options: [
      {
        id: 'a',
        label: 'Source IP address only',
      },
      {
        id: 'b',
        label: 'User identity (with MFA), device posture and context, per application',
      },
      {
        id: 'c',
        label: 'The VLAN',
      },
      {
        id: 'd',
        label: 'Time of day only',
      },
    ],
    answer: 'b',
    explanation: 'Re-evaluated per session or request.',
    tags: ['ztna'],
    objectives: ['np009:1.8'],
    difficulty: 'core',
  },
  {
    id: 'zt-sase',
    type: 'multi',
    prompt: 'Which components does SASE combine? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'SD-WAN',
      },
      {
        id: 'b',
        label: 'ZTNA',
      },
      {
        id: 'c',
        label: 'Secure web gateway',
      },
      {
        id: 'd',
        label: 'Spanning tree',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'Plus CASB and firewall as a service. SSE is SASE without SD-WAN.',
    tags: ['sase'],
    objectives: ['np009:1.8'],
    difficulty: 'core',
  },
  {
    id: 'zt-sse',
    type: 'single',
    prompt: 'What is SSE?',
    options: [
      {
        id: 'a',
        label: 'A Wi-Fi standard',
      },
      {
        id: 'b',
        label: 'The security services of SASE (ZTNA, SWG, CASB) without the SD-WAN part',
      },
      {
        id: 'c',
        label: 'A type of VPN',
      },
      {
        id: 'd',
        label: 'An IPsec mode',
      },
    ],
    answer: 'b',
    explanation: 'Security service edge.',
    tags: ['sase'],
    objectives: ['np009:1.8'],
    difficulty: 'core',
  },
  {
    id: 'zt-casb',
    type: 'single',
    prompt: 'What does a CASB do?',
    options: [
      {
        id: 'a',
        label: 'Routes traffic',
      },
      {
        id: 'b',
        label: 'Gives visibility and control over the use of cloud (SaaS) applications',
      },
      {
        id: 'c',
        label: 'Encrypts disks',
      },
      {
        id: 'd',
        label: 'Assigns IP addresses',
      },
    ],
    answer: 'b',
    explanation: 'Cloud access security broker.',
    tags: ['sase'],
    objectives: ['np009:1.8'],
    difficulty: 'core',
  },
  {
    id: 'zt-claim',
    type: 'single',
    prompt:
      'A client says “we’re Zero Trust” but its legacy VPN still gives broad network access. What is the finding?',
    options: [
      {
        id: 'a',
        label: 'None',
      },
      {
        id: 'b',
        label:
          'The old path still provides implicit, network-level trust — Zero Trust isn’t achieved while it remains',
      },
      {
        id: 'c',
        label: 'The VPN should be split-tunnel',
      },
      {
        id: 'd',
        label: 'They need more VLANs',
      },
    ],
    answer: 'b',
    explanation: 'Zero Trust is a direction, measured by what access is actually possible.',
    tags: ['zero-trust', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
];
