import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 15-firewalls/ngfw. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ng-why',
    type: 'single',
    prompt: 'Why isn’t “allow TCP 443 out” very meaningful any more?',
    options: [
      {
        id: 'a',
        label: '443 is deprecated',
      },
      {
        id: 'b',
        label: 'Almost every application — and plenty of malware — uses 443',
      },
      {
        id: 'c',
        label: 'HTTPS is blocked',
      },
      {
        id: 'd',
        label: 'It only covers IPv6',
      },
    ],
    answer: 'b',
    explanation: 'NGFWs identify the application instead of trusting the port.',
    tags: ['ngfw'],
    objectives: ['np009:1.2'],
    difficulty: 'foundation',
  },
  {
    id: 'ng-app',
    type: 'single',
    prompt: 'What does application identification let an NGFW do?',
    options: [
      {
        id: 'a',
        label: 'Speed up routing',
      },
      {
        id: 'b',
        label: 'Allow or block applications whatever port they use',
      },
      {
        id: 'c',
        label: 'Encrypt traffic',
      },
      {
        id: 'd',
        label: 'Assign IP addresses',
      },
    ],
    answer: 'b',
    explanation: 'Rules like “allow Teams, block personal file sharing”.',
    tags: ['ngfw'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'ng-user',
    type: 'single',
    prompt: 'Where does an NGFW usually get user identity from?',
    options: [
      {
        id: 'a',
        label: 'MAC addresses',
      },
      {
        id: 'b',
        label: 'The directory or SSO — e.g. Active Directory logins mapped to IP addresses',
      },
      {
        id: 'c',
        label: 'DNS',
      },
      {
        id: 'd',
        label: 'DHCP option 82',
      },
    ],
    answer: 'b',
    explanation: 'Rules by group, not just by subnet.',
    tags: ['ngfw'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'ng-tls',
    type: 'single',
    prompt: 'What does TLS inspection require on managed devices?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'Trusting the organisation’s own CA, so the firewall can re-sign certificates',
      },
      {
        id: 'c',
        label: 'Disabling TLS',
      },
      {
        id: 'd',
        label: 'IPv6',
      },
    ],
    answer: 'b',
    explanation: 'Otherwise users get certificate warnings.',
    tags: ['ngfw', 'tls'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'ng-without',
    type: 'single',
    prompt: 'Without TLS inspection, what can an NGFW still see about HTTPS traffic?',
    options: [
      {
        id: 'a',
        label: 'The full URL and content',
      },
      {
        id: 'b',
        label: 'The server name (SNI), certificate details, and traffic patterns',
      },
      {
        id: 'c',
        label: 'Nothing at all',
      },
      {
        id: 'd',
        label: 'Passwords',
      },
    ],
    answer: 'b',
    explanation: 'Useful, but much less than the content.',
    tags: ['ngfw', 'tls'],
    objectives: ['np009:1.2'],
    difficulty: 'stretch',
  },
  {
    id: 'ng-ips',
    type: 'single',
    prompt: 'What is the main trade-off of turning on many IPS signatures?',
    options: [
      {
        id: 'a',
        label: 'None',
      },
      {
        id: 'b',
        label: 'More false positives and lower throughput',
      },
      {
        id: 'c',
        label: 'It disables NAT',
      },
      {
        id: 'd',
        label: 'It needs IPv6',
      },
    ],
    answer: 'b',
    explanation: 'Tune signatures to what you run.',
    tags: ['ngfw', 'ids'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'ng-utm',
    type: 'single',
    prompt: 'What is UTM?',
    options: [
      {
        id: 'a',
        label: 'A routing protocol',
      },
      {
        id: 'b',
        label: 'Unified threat management: firewall, IPS, antivirus, web filtering and VPN in one appliance',
      },
      {
        id: 'c',
        label: 'A type of NAT',
      },
      {
        id: 'd',
        label: 'A cable standard',
      },
    ],
    answer: 'b',
    explanation: 'Common in small businesses.',
    tags: ['ngfw'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'ng-audit',
    type: 'single',
    prompt: 'An NGFW’s rule base is mostly “any application, any user, TCP 443” rules. What is the finding?',
    options: [
      {
        id: 'a',
        label: 'None',
      },
      {
        id: 'b',
        label: 'The NGFW features aren’t being used — it is effectively a stateful firewall',
      },
      {
        id: 'c',
        label: 'The rules are too strict',
      },
      {
        id: 'd',
        label: 'TLS is broken',
      },
    ],
    answer: 'b',
    explanation: 'Expensive licences, little benefit.',
    tags: ['ngfw', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
