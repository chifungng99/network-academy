import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 18-wireless/wireless-attacks. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'wa-evil',
    type: 'single',
    prompt: 'What is an evil twin?',
    options: [
      {
        id: 'a',
        label: 'A duplicate DHCP server',
      },
      {
        id: 'b',
        label: 'An attacker’s AP broadcasting a legitimate SSID to lure clients',
      },
      {
        id: 'c',
        label: 'A backup AP',
      },
      {
        id: 'd',
        label: 'A cloned MAC address',
      },
    ],
    answer: 'b',
    explanation: 'With PEAP and no certificate validation it can capture credentials.',
    tags: ['wireless', 'attacks'],
    objectives: ['np009:4.2'],
    difficulty: 'foundation',
  },
  {
    id: 'wa-rogue',
    type: 'single',
    prompt: 'What is a rogue AP?',
    options: [
      {
        id: 'a',
        label: 'Any neighbour’s AP',
      },
      {
        id: 'b',
        label: 'An unauthorised AP connected to the organisation’s wired network',
      },
      {
        id: 'c',
        label: 'An evil twin',
      },
      {
        id: 'd',
        label: 'A misconfigured channel',
      },
    ],
    answer: 'b',
    explanation: 'A back door around network controls.',
    tags: ['wireless', 'attacks'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'wa-deauth',
    type: 'single',
    prompt: 'Why do attackers send forged deauthentication frames to WPA2 clients?',
    options: [
      {
        id: 'a',
        label: 'To encrypt traffic',
      },
      {
        id: 'b',
        label: 'To disconnect them — a denial of service, or to force a reconnect and capture the handshake',
      },
      {
        id: 'c',
        label: 'To assign IP addresses',
      },
      {
        id: 'd',
        label: 'To enable WPS',
      },
    ],
    answer: 'b',
    explanation: 'PMF stops it.',
    tags: ['wireless', 'attacks'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'wa-wps',
    type: 'single',
    prompt: 'Why should WPS be disabled?',
    options: [
      {
        id: 'a',
        label: 'It slows Wi-Fi',
      },
      {
        id: 'b',
        label: 'Its PIN can be brute-forced quickly, revealing the passphrase',
      },
      {
        id: 'c',
        label: 'It disables WPA3',
      },
      {
        id: 'd',
        label: 'It needs RADIUS',
      },
    ],
    answer: 'b',
    explanation: 'The PIN is checked in two halves.',
    tags: ['wireless', 'attacks'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'wa-krack',
    type: 'single',
    prompt: 'What did KRACK (2017) exploit?',
    options: [
      {
        id: 'a',
        label: 'Weak passphrases',
      },
      {
        id: 'b',
        label: 'Replayed handshake messages making clients reinstall keys and reuse nonces',
      },
      {
        id: 'c',
        label: 'Rogue APs',
      },
      {
        id: 'd',
        label: 'DFS',
      },
    ],
    answer: 'b',
    explanation: 'Fixed by patching clients and APs.',
    tags: ['wireless', 'attacks'],
    objectives: ['np009:4.2'],
    difficulty: 'stretch',
  },
  {
    id: 'wa-cert',
    type: 'single',
    prompt: 'Which control stops an evil twin capturing PEAP credentials?',
    options: [
      {
        id: 'a',
        label: 'A hidden SSID',
      },
      {
        id: 'b',
        label: 'Clients validating the RADIUS server’s certificate (or EAP-TLS)',
      },
      {
        id: 'c',
        label: 'MAC filtering',
      },
      {
        id: 'd',
        label: 'A higher channel',
      },
    ],
    answer: 'b',
    explanation: 'Hidden SSIDs and MAC filters are not security controls.',
    tags: ['wireless', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'wa-wips',
    type: 'single',
    prompt: 'What does a WIPS do?',
    options: [
      {
        id: 'a',
        label: 'Assign channels',
      },
      {
        id: 'b',
        label: 'Watch the air for rogue APs, evil twins and attacks, and locate devices',
      },
      {
        id: 'c',
        label: 'Encrypt traffic',
      },
      {
        id: 'd',
        label: 'Replace RADIUS',
      },
    ],
    answer: 'b',
    explanation: 'Controllers include basic WIPS features.',
    tags: ['wireless', 'ids'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'wa-hidden',
    type: 'single',
    prompt: 'Does hiding the SSID secure a network?',
    options: [
      {
        id: 'a',
        label: 'Yes',
      },
      {
        id: 'b',
        label: 'No — clients reveal it in probe requests, and it can hinder roaming',
      },
      {
        id: 'c',
        label: 'Only with WPA2',
      },
      {
        id: 'd',
        label: 'Only on 5 GHz',
      },
    ],
    answer: 'b',
    explanation: 'Security comes from WPA3/802.1X, not obscurity.',
    tags: ['wireless', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
