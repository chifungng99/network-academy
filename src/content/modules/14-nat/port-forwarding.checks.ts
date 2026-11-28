import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 14-nat/port-forwarding. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'pf-why',
    type: 'single',
    prompt: 'Why can’t an outside host connect to an inside host behind PAT by default?',
    options: [
      {
        id: 'a',
        label: 'The firewall blocks it',
      },
      {
        id: 'b',
        label:
          'No translation exists until an inside host sends something, so the router doesn’t know where to send it',
      },
      {
        id: 'c',
        label: 'TCP forbids it',
      },
      {
        id: 'd',
        label: 'DNS fails',
      },
    ],
    answer: 'b',
    explanation: 'A static entry solves that.',
    tags: ['nat', 'pat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'foundation',
  },
  {
    id: 'pf-cmd',
    type: 'single',
    prompt: 'Which command forwards TCP 443 on the router’s outside interface to 192.168.10.30:443?',
    options: [
      {
        id: 'a',
        label: 'ip nat inside source static tcp 192.168.10.30 443 interface Gi0/1 443',
      },
      {
        id: 'b',
        label: 'ip nat inside source static 192.168.10.30 443',
      },
      {
        id: 'c',
        label: 'ip nat outside source static tcp 443',
      },
      {
        id: 'd',
        label: 'ip forward 443 192.168.10.30',
      },
    ],
    answer: 'a',
    explanation: 'Static PAT, sharing the interface address.',
    tags: ['nat', 'config'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'pf-vs',
    type: 'single',
    prompt: 'How does a port forward differ from static NAT?',
    options: [
      {
        id: 'a',
        label: 'No difference',
      },
      {
        id: 'b',
        label: 'A port forward maps one address and port; static NAT maps every port of a whole address',
      },
      {
        id: 'c',
        label: 'Static NAT uses UDP',
      },
      {
        id: 'd',
        label: 'Port forwards need a pool',
      },
    ],
    answer: 'b',
    explanation: 'Port forwards can share the router’s single public address.',
    tags: ['nat'],
    objectives: ['ccna2:4.3'],
    difficulty: 'core',
  },
  {
    id: 'pf-hairpin',
    type: 'single',
    prompt:
      'Inside users can’t reach the company web server by its public address, though outside users can. What is the likely cause?',
    options: [
      {
        id: 'a',
        label: 'DNS is down',
      },
      {
        id: 'b',
        label: 'The router doesn’t support hairpinning (NAT loopback)',
      },
      {
        id: 'c',
        label: 'The server is off',
      },
      {
        id: 'd',
        label: 'PAT is exhausted',
      },
    ],
    answer: 'b',
    explanation: 'Split-horizon DNS giving inside users the private address avoids it.',
    tags: ['nat', 'troubleshooting'],
    objectives: ['np009:2.1'],
    difficulty: 'stretch',
  },
  {
    id: 'pf-upnp',
    type: 'single',
    prompt: 'What is the risk of UPnP on an edge router?',
    options: [
      {
        id: 'a',
        label: 'It slows routing',
      },
      {
        id: 'b',
        label: 'Any inside device — including malware — can open port forwards without authentication',
      },
      {
        id: 'c',
        label: 'It disables NAT',
      },
      {
        id: 'd',
        label: 'None',
      },
    ],
    answer: 'b',
    explanation: 'Disable it on business networks.',
    tags: ['nat', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'pf-rdp',
    type: 'single',
    prompt:
      'A scan shows TCP 3389 open on a client’s public IP. What is the most likely configuration and the concern?',
    options: [
      {
        id: 'a',
        label: 'A web server; low risk',
      },
      {
        id: 'b',
        label: 'A port forward to Remote Desktop — a common ransomware entry point',
      },
      {
        id: 'c',
        label: 'SNMP; low risk',
      },
      {
        id: 'd',
        label: 'A VPN',
      },
    ],
    answer: 'b',
    explanation: 'RDP should be behind a VPN or gateway, never forwarded directly.',
    tags: ['nat', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'pf-port',
    type: 'single',
    prompt: 'Publishing RDP on port 53389 instead of 3389 does what?',
    options: [
      {
        id: 'a',
        label: 'Secures it',
      },
      {
        id: 'b',
        label: 'Hides it from the laziest scans, and from nothing else',
      },
      {
        id: 'c',
        label: 'Encrypts it',
      },
      {
        id: 'd',
        label: 'Breaks it',
      },
    ],
    answer: 'b',
    explanation: 'Obscurity, not security.',
    tags: ['nat', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'pf-dnat',
    type: 'single',
    prompt: 'Port forwarding is a form of…',
    options: [
      {
        id: 'a',
        label: 'Source NAT',
      },
      {
        id: 'b',
        label: 'Destination NAT',
      },
      {
        id: 'c',
        label: 'Dynamic NAT',
      },
      {
        id: 'd',
        label: 'CGNAT',
      },
    ],
    answer: 'b',
    explanation: 'The destination of incoming traffic is rewritten.',
    tags: ['nat'],
    objectives: ['np009:2.1'],
    difficulty: 'foundation',
  },
];
