import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 17-threats-monitoring/misconfigurations. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'mc-default',
    type: 'single',
    prompt: 'Why are default credentials so dangerous?',
    options: [
      {
        id: 'a',
        label: 'They are long',
      },
      {
        id: 'b',
        label: 'They are published and the first thing attackers try',
      },
      {
        id: 'c',
        label: 'They expire',
      },
      {
        id: 'd',
        label: 'They are encrypted',
      },
    ],
    answer: 'b',
    explanation: 'Change them at deployment.',
    tags: ['misconfiguration'],
    objectives: ['np009:4.1'],
    difficulty: 'foundation',
  },
  {
    id: 'mc-flat',
    type: 'single',
    prompt: 'What does a flat network let an attacker do after compromising one laptop?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'Reach and attack almost any other system directly',
      },
      {
        id: 'c',
        label: 'Only browse the web',
      },
      {
        id: 'd',
        label: 'Only reach the printer',
      },
    ],
    answer: 'b',
    explanation: 'Segment with filtering between zones.',
    tags: ['misconfiguration', 'segmentation'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'mc-mgmt',
    type: 'single',
    prompt: 'A switch’s web management page is reachable from the user VLAN. What is the risk?',
    options: [
      {
        id: 'a',
        label: 'None',
      },
      {
        id: 'b',
        label: 'Any compromised user device can attack the admin interface',
      },
      {
        id: 'c',
        label: 'The switch slows down',
      },
      {
        id: 'd',
        label: 'DHCP breaks',
      },
    ],
    answer: 'b',
    explanation: 'Restrict management to a management network.',
    tags: ['misconfiguration'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'mc-snmp',
    type: 'single',
    prompt: 'SNMPv2c with community “public” is enabled on routers. Why is that a finding?',
    options: [
      {
        id: 'a',
        label: 'It is fine',
      },
      {
        id: 'b',
        label:
          'The community string is a clear-text, guessable password giving read access to device information',
      },
      {
        id: 'c',
        label: 'SNMP is obsolete',
      },
      {
        id: 'd',
        label: 'It disables syslog',
      },
    ],
    answer: 'b',
    explanation: 'Use SNMPv3 with authPriv, and ACLs.',
    tags: ['misconfiguration', 'snmp'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'mc-logging',
    type: 'single',
    prompt: 'Why is “insufficient logging and monitoring” on lists of top misconfigurations?',
    options: [
      {
        id: 'a',
        label: 'Logs use bandwidth',
      },
      {
        id: 'b',
        label: 'Attacks go unnoticed and incidents can’t be investigated',
      },
      {
        id: 'c',
        label: 'Logs are required by law everywhere',
      },
      {
        id: 'd',
        label: 'It isn’t',
      },
    ],
    answer: 'b',
    explanation: 'Detection and investigation depend on it.',
    tags: ['misconfiguration', 'logging'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'mc-why',
    type: 'single',
    prompt: 'Why do insecure configurations often persist for years?',
    options: [
      {
        id: 'a',
        label: 'They are faster',
      },
      {
        id: 'b',
        label: '“It works”, fear of breaking dependencies, and no clear owner',
      },
      {
        id: 'c',
        label: 'Vendors require them',
      },
      {
        id: 'd',
        label: 'They can’t be changed',
      },
    ],
    answer: 'b',
    explanation: 'Configuration management attacks the root cause.',
    tags: ['misconfiguration'],
    objectives: ['np009:3.1'],
    difficulty: 'core',
  },
  {
    id: 'mc-patch',
    type: 'single',
    prompt: 'Which devices should be patched first?',
    options: [
      {
        id: 'a',
        label: 'Printers',
      },
      {
        id: 'b',
        label: 'Internet-facing devices such as VPN headends and firewalls',
      },
      {
        id: 'c',
        label: 'Lab switches',
      },
      {
        id: 'd',
        label: 'Unused ports',
      },
    ],
    answer: 'b',
    explanation: 'Their vulnerabilities are exploited quickly and at scale.',
    tags: ['misconfiguration', 'patching'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'mc-report',
    type: 'single',
    prompt: 'In a report, how should a misconfiguration finding be framed?',
    options: [
      {
        id: 'a',
        label: 'As a list of settings',
      },
      {
        id: 'b',
        label: 'With evidence, the attack it enables, and the fix — most dangerous first',
      },
      {
        id: 'c',
        label: 'Alphabetically',
      },
      {
        id: 'd',
        label: 'Only the fix',
      },
    ],
    answer: 'b',
    explanation: 'Impact drives priority.',
    tags: ['misconfiguration'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
