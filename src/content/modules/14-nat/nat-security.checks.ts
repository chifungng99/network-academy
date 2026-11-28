import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 14-nat/nat-security. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ns-why',
    type: 'single',
    prompt: 'Why does a PAT router drop an unsolicited inbound packet?',
    options: [
      {
        id: 'a',
        label: 'It applies a deny rule',
      },
      {
        id: 'b',
        label: 'There is no translation telling it which inside host the packet is for',
      },
      {
        id: 'c',
        label: 'It inspects the payload',
      },
      {
        id: 'd',
        label: 'It doesn’t',
      },
    ],
    answer: 'b',
    explanation: 'A side effect, not a policy.',
    tags: ['nat', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'foundation',
  },
  {
    id: 'ns-open',
    type: 'multi',
    prompt: 'Which of these create a path from the internet to an inside host? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'A port forward',
      },
      {
        id: 'b',
        label: 'Static NAT',
      },
      {
        id: 'c',
        label: 'UPnP',
      },
      {
        id: 'd',
        label: 'Turning off DNS',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'All three create translations that accept inbound connections.',
    tags: ['nat', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'ns-c2',
    type: 'single',
    prompt: 'Why doesn’t NAT stop malware command-and-control?',
    options: [
      {
        id: 'a',
        label: 'Malware uses IPv6 only',
      },
      {
        id: 'b',
        label: 'The malware connects out, creating its own translation; replies come back through it',
      },
      {
        id: 'c',
        label: 'NAT encrypts it',
      },
      {
        id: 'd',
        label: 'It does stop it',
      },
    ],
    answer: 'b',
    explanation: 'Outbound filtering and inspection are needed.',
    tags: ['nat', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'ns-v6',
    type: 'single',
    prompt:
      'An office enables IPv6 with no firewall policy. What changes for devices that were “protected by NAT”?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label: 'They get global IPv6 addresses and are directly reachable from the internet',
      },
      {
        id: 'c',
        label: 'They lose internet access',
      },
      {
        id: 'd',
        label: 'NAT applies to IPv6 automatically',
      },
    ],
    answer: 'b',
    explanation: 'Apply the same policy to IPv6.',
    tags: ['nat', 'ipv6', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'ns-hiding',
    type: 'single',
    prompt: 'What security benefit does NAT genuinely give?',
    options: [
      {
        id: 'a',
        label: 'Encryption',
      },
      {
        id: 'b',
        label: 'Topology hiding: outsiders can’t see inside addressing',
      },
      {
        id: 'c',
        label: 'Malware scanning',
      },
      {
        id: 'd',
        label: 'Authentication',
      },
    ],
    answer: 'b',
    explanation: 'A stateful firewall gives the same, deliberately.',
    tags: ['nat', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'ns-instead',
    type: 'single',
    prompt: 'What should protect an office edge instead of relying on NAT?',
    options: [
      {
        id: 'a',
        label: 'A longer NAT timeout',
      },
      {
        id: 'b',
        label:
          'A stateful firewall policy: default deny inbound, allow replies, explicit rules for published services',
      },
      {
        id: 'c',
        label: 'More public addresses',
      },
      {
        id: 'd',
        label: 'CGNAT',
      },
    ],
    answer: 'b',
    explanation: 'With logs, rules you can audit, and the same policy for IPv6.',
    tags: ['nat', 'firewall'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ns-claim',
    type: 'single',
    prompt: 'A client says “we don’t need a firewall, we have NAT”. How should a consultant treat this?',
    options: [
      {
        id: 'a',
        label: 'Agree',
      },
      {
        id: 'b',
        label:
          'As a finding: NAT isn’t a security control and does nothing for IPv6, outbound traffic or published services',
      },
      {
        id: 'c',
        label: 'Recommend CGNAT',
      },
      {
        id: 'd',
        label: 'Ignore it',
      },
    ],
    answer: 'b',
    explanation: 'Check IPv6 and UPnP first.',
    tags: ['nat', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'ns-out',
    type: 'single',
    prompt: 'Why filter outbound traffic at the edge?',
    options: [
      {
        id: 'a',
        label: 'It speeds up browsing',
      },
      {
        id: 'b',
        label: 'To limit where compromised hosts can connect and stop data leaving by unusual ports',
      },
      {
        id: 'c',
        label: 'NAT requires it',
      },
      {
        id: 'd',
        label: 'It has no value',
      },
    ],
    answer: 'b',
    explanation: 'Workstations rarely need more than web and DNS through approved resolvers.',
    tags: ['firewall', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
