import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 17-threats-monitoring/logging-siem. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ls-what',
    type: 'single',
    prompt: 'What does a SIEM do that individual device logs don’t?',
    options: [
      {
        id: 'a',
        label: 'Encrypts logs',
      },
      {
        id: 'b',
        label: 'Collects, normalises and correlates events from many sources, alerts, and retains them',
      },
      {
        id: 'c',
        label: 'Replaces firewalls',
      },
      {
        id: 'd',
        label: 'Routes traffic',
      },
    ],
    answer: 'b',
    explanation: 'Correlation is the core value.',
    tags: ['siem'],
    objectives: ['np009:3.2'],
    difficulty: 'foundation',
  },
  {
    id: 'ls-ntp',
    type: 'single',
    prompt: 'Why must every log source use NTP?',
    options: [
      {
        id: 'a',
        label: 'To compress logs',
      },
      {
        id: 'b',
        label: 'So timestamps line up when events from different devices are correlated',
      },
      {
        id: 'c',
        label: 'For encryption',
      },
      {
        id: 'd',
        label: 'It isn’t necessary',
      },
    ],
    answer: 'b',
    explanation: 'Log in UTC everywhere.',
    tags: ['siem', 'ntp'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'ls-attrib',
    type: 'single',
    prompt: 'Which logs are essential to tie an IP address to a device at a given time?',
    options: [
      {
        id: 'a',
        label: 'Interface counters',
      },
      {
        id: 'b',
        label: 'DHCP and NAT logs',
      },
      {
        id: 'c',
        label: 'STP logs',
      },
      {
        id: 'd',
        label: 'CDP logs',
      },
    ],
    answer: 'b',
    explanation: 'Addresses change hands; these record who had which, when.',
    tags: ['siem', 'logging'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'ls-dns',
    type: 'single',
    prompt: 'What can DNS query logs reveal?',
    options: [
      {
        id: 'a',
        label: 'Nothing useful',
      },
      {
        id: 'b',
        label: 'Lookups of malware domains, DNS tunnelling and C2',
      },
      {
        id: 'c',
        label: 'Only web traffic volume',
      },
      {
        id: 'd',
        label: 'Passwords',
      },
    ],
    answer: 'b',
    explanation: 'A cheap, high-value source.',
    tags: ['siem', 'dns'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'ls-soar',
    type: 'single',
    prompt: 'What does SOAR add to a SIEM?',
    options: [
      {
        id: 'a',
        label: 'Storage',
      },
      {
        id: 'b',
        label: 'Automated response actions, such as isolating a host or disabling an account',
      },
      {
        id: 'c',
        label: 'Faster disks',
      },
      {
        id: 'd',
        label: 'NetFlow export',
      },
    ],
    answer: 'b',
    explanation: 'Security orchestration, automation and response.',
    tags: ['siem'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'ls-retain',
    type: 'single',
    prompt: 'An incident started 90 days ago, but logs are kept for 30. What is lost?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'The evidence of how the attacker got in and what they did early on',
      },
      {
        id: 'c',
        label: 'Only firewall logs',
      },
      {
        id: 'd',
        label: 'The SIEM licence',
      },
    ],
    answer: 'b',
    explanation: 'Retention must match investigation needs.',
    tags: ['siem', 'logging'],
    objectives: ['np009:3.2'],
    difficulty: 'core',
  },
  {
    id: 'ls-sev',
    type: 'single',
    prompt: 'IDS1 sends an ARP-spoofing alert with syslog severity 2. What is that level called?',
    options: [
      {
        id: 'a',
        label: 'Errors',
      },
      {
        id: 'b',
        label: 'Critical',
      },
      {
        id: 'c',
        label: 'Warnings',
      },
      {
        id: 'd',
        label: 'Debugging',
      },
    ],
    answer: 'b',
    explanation: '0 emergencies, 1 alerts, 2 critical, 3 errors, 4 warnings.',
    tags: ['syslog'],
    objectives: ['ccna2:5.6'],
    difficulty: 'core',
  },
  {
    id: 'ls-unused',
    type: 'single',
    prompt: 'A SIEM collects everything but nobody reviews its alerts. What is the finding?',
    options: [
      {
        id: 'a',
        label: 'None — logs exist',
      },
      {
        id: 'b',
        label: 'Collection without monitoring: attacks are recorded but not detected in time',
      },
      {
        id: 'c',
        label: 'Too much storage',
      },
      {
        id: 'd',
        label: 'It needs NetFlow',
      },
    ],
    answer: 'b',
    explanation: 'Ask who triages alerts, and how fast.',
    tags: ['siem'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
