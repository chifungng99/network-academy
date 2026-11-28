import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 18-wireless/wpa. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'wp-wep',
    type: 'single',
    prompt: 'Why must WEP never be used?',
    options: [
      {
        id: 'a',
        label: 'It is slow',
      },
      {
        id: 'b',
        label: 'It is broken: keys can be recovered in minutes',
      },
      {
        id: 'c',
        label: 'It needs RADIUS',
      },
      {
        id: 'd',
        label: 'It only works on 5 GHz',
      },
    ],
    answer: 'b',
    explanation: 'WPA2 or WPA3 only.',
    tags: ['wireless', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'foundation',
  },
  {
    id: 'wp-ccmp',
    type: 'single',
    prompt: 'What encryption does WPA2 use?',
    options: [
      {
        id: 'a',
        label: 'RC4',
      },
      {
        id: 'b',
        label: 'AES (CCMP)',
      },
      {
        id: 'c',
        label: 'TKIP',
      },
      {
        id: 'd',
        label: 'DES',
      },
    ],
    answer: 'b',
    explanation: 'TKIP belongs to the obsolete WPA.',
    tags: ['wireless', 'security'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'wp-ent',
    type: 'single',
    prompt: 'How does WPA2/WPA3-Enterprise authenticate users?',
    options: [
      {
        id: 'a',
        label: 'A shared passphrase',
      },
      {
        id: 'b',
        label: 'Individually, with 802.1X/EAP against a RADIUS server',
      },
      {
        id: 'c',
        label: 'By MAC address',
      },
      {
        id: 'd',
        label: 'It doesn’t',
      },
    ],
    answer: 'b',
    explanation: 'No shared secret; per-user revocation and policy.',
    tags: ['wireless', 'dot1x'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'wp-mic',
    type: 'single',
    prompt: 'In WPA2-Personal, where does a wrong passphrase show up?',
    options: [
      {
        id: 'a',
        label: 'In the Probe Response',
      },
      {
        id: 'b',
        label: 'In message 2 of the 4-way handshake: the MIC doesn’t match',
      },
      {
        id: 'c',
        label: 'In DHCP',
      },
      {
        id: 'd',
        label: 'In association',
      },
    ],
    answer: 'b',
    explanation: 'The passphrase itself is never sent.',
    tags: ['wireless', 'security'],
    objectives: ['ccna2:1.5'],
    difficulty: 'core',
  },
  {
    id: 'wp-offline',
    type: 'single',
    prompt: 'Why can a captured WPA2-Personal handshake be attacked offline?',
    options: [
      {
        id: 'a',
        label: 'It contains the passphrase',
      },
      {
        id: 'b',
        label: 'Messages 1 and 2 let an attacker test each passphrase guess by recomputing the MIC',
      },
      {
        id: 'c',
        label: 'It is unencrypted',
      },
      {
        id: 'd',
        label: 'It can’t',
      },
    ],
    answer: 'b',
    explanation: 'Strong passphrases resist it; WPA3 SAE prevents it.',
    tags: ['wireless', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'wp-sae',
    type: 'single',
    prompt: 'What does WPA3’s SAE prevent?',
    options: [
      {
        id: 'a',
        label: 'Roaming',
      },
      {
        id: 'b',
        label: 'Offline dictionary attacks on a captured exchange',
      },
      {
        id: 'c',
        label: 'Encryption',
      },
      {
        id: 'd',
        label: 'DHCP',
      },
    ],
    answer: 'b',
    explanation: 'Each guess needs a live exchange; it also adds forward secrecy.',
    tags: ['wireless', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'wp-pmf',
    type: 'single',
    prompt: 'What do Protected Management Frames stop?',
    options: [
      {
        id: 'a',
        label: 'Eavesdropping on data',
      },
      {
        id: 'b',
        label: 'Forged deauthentication and disassociation frames',
      },
      {
        id: 'c',
        label: 'Rogue APs',
      },
      {
        id: 'd',
        label: 'Jamming',
      },
    ],
    answer: 'b',
    explanation: 'Mandatory in WPA3.',
    tags: ['wireless', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'wp-owe',
    type: 'single',
    prompt: 'What does OWE (Enhanced Open) provide?',
    options: [
      {
        id: 'a',
        label: 'A password for guests',
      },
      {
        id: 'b',
        label: 'Encryption on open networks without a password',
      },
      {
        id: 'c',
        label: '802.1X',
      },
      {
        id: 'd',
        label: 'WPS',
      },
    ],
    answer: 'b',
    explanation: 'Protects open guest Wi-Fi from passive eavesdropping.',
    tags: ['wireless', 'security'],
    objectives: ['np009:2.3'],
    difficulty: 'stretch',
  },
];
