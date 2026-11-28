import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 16-secure-access/dot1x. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dx-roles',
    type: 'order',
    prompt: 'Match the 802.1X flow: put the roles in the order an authentication passes through them.',
    items: [
      {
        id: 'a',
        label: 'Supplicant (the laptop)',
      },
      {
        id: 'b',
        label: 'Authenticator (the switch)',
      },
      {
        id: 'c',
        label: 'Authentication server (RADIUS)',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'EAP over Ethernet to the switch, then EAP inside RADIUS to the server.',
    tags: ['dot1x'],
    objectives: ['np009:4.3'],
    difficulty: 'foundation',
  },
  {
    id: 'dx-before',
    type: 'single',
    prompt: 'Before a device authenticates on an 802.1X port, what traffic does the switch pass?',
    options: [
      {
        id: 'a',
        label: 'Everything',
      },
      {
        id: 'b',
        label: 'Only EAP authentication traffic (EAPoL)',
      },
      {
        id: 'c',
        label: 'Only DHCP',
      },
      {
        id: 'd',
        label: 'Only DNS',
      },
    ],
    answer: 'b',
    explanation: 'No authentication, no network.',
    tags: ['dot1x'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'dx-tls',
    type: 'single',
    prompt: 'Which EAP method uses certificates on both client and server?',
    options: [
      {
        id: 'a',
        label: 'PEAP',
      },
      {
        id: 'b',
        label: 'EAP-TLS',
      },
      {
        id: 'c',
        label: 'EAP-MD5',
      },
      {
        id: 'd',
        label: 'MAB',
      },
    ],
    answer: 'b',
    explanation: 'Strongest; needs a PKI.',
    tags: ['dot1x', 'eap'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'dx-peap',
    type: 'single',
    prompt: 'What is the main risk with PEAP-MSCHAPv2 if clients don’t validate the server certificate?',
    options: [
      {
        id: 'a',
        label: 'None',
      },
      {
        id: 'b',
        label: 'A fake access point or authenticator can capture users’ credentials',
      },
      {
        id: 'c',
        label: 'The port stays closed',
      },
      {
        id: 'd',
        label: 'DHCP fails',
      },
    ],
    answer: 'b',
    explanation: 'Configure clients to check the server certificate.',
    tags: ['dot1x', 'eap', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'dx-mab',
    type: 'single',
    prompt: 'A printer has no 802.1X supplicant. What is MAB?',
    options: [
      {
        id: 'a',
        label: 'A stronger EAP method',
      },
      {
        id: 'b',
        label: 'MAC Authentication Bypass: the switch uses the device’s MAC as its identity',
      },
      {
        id: 'c',
        label: 'A guest VLAN',
      },
      {
        id: 'd',
        label: 'A firewall rule',
      },
    ],
    answer: 'b',
    explanation: 'Easy to spoof — combine with profiling and a restricted VLAN.',
    tags: ['dot1x'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'dx-vlan',
    type: 'single',
    prompt: 'What can the RADIUS server tell the switch besides “accept”?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'Which VLAN or ACL to apply to the device',
      },
      {
        id: 'c',
        label: 'The device’s IP address',
      },
      {
        id: 'd',
        label: 'The switch’s hostname',
      },
    ],
    answer: 'b',
    explanation: 'Dynamic segmentation.',
    tags: ['dot1x', 'radius'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'dx-nac',
    type: 'single',
    prompt: 'What does NAC add to plain 802.1X?',
    options: [
      {
        id: 'a',
        label: 'Encryption',
      },
      {
        id: 'b',
        label: 'Posture checks — is the device managed, patched, protected — with remediation for failures',
      },
      {
        id: 'c',
        label: 'Faster logins',
      },
      {
        id: 'd',
        label: 'IPv6 support',
      },
    ],
    answer: 'b',
    explanation: 'Identity plus device health.',
    tags: ['dot1x'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'dx-multi',
    type: 'single',
    prompt: 'Why is “multi-host” mode on an 802.1X port a finding?',
    options: [
      {
        id: 'a',
        label: 'It’s slower',
      },
      {
        id: 'b',
        label:
          'Once one device authenticates, anything else behind that port (e.g. via a hub) gets access too',
      },
      {
        id: 'c',
        label: 'It disables RADIUS',
      },
      {
        id: 'd',
        label: 'It isn’t',
      },
    ],
    answer: 'b',
    explanation: 'Prefer multi-auth or single-host.',
    tags: ['dot1x', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'stretch',
  },
];
