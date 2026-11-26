import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 12-dns-dhcp/dhcp-leases. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dl-t1',
    type: 'single',
    prompt: 'When does a DHCP client first try to renew its lease?',
    options: [
      {
        id: 'a',
        label: 'When it expires',
      },
      {
        id: 'b',
        label: 'At 50 % of the lease time (T1), with the server that granted it',
      },
      {
        id: 'c',
        label: 'Every hour',
      },
      {
        id: 'd',
        label: 'At 87.5 %',
      },
    ],
    answer: 'b',
    explanation: 'T2 = 87.5 %: any server, by broadcast.',
    tags: ['dhcp'],
    objectives: ['ccna2:1.7'],
    difficulty: 'core',
  },
  {
    id: 'dl-reserve',
    type: 'single',
    prompt: 'What is a DHCP reservation?',
    options: [
      {
        id: 'a',
        label: 'A blocked address',
      },
      {
        id: 'b',
        label: 'A fixed address always given to a particular MAC address',
      },
      {
        id: 'c',
        label: 'An excluded range',
      },
      {
        id: 'd',
        label: 'A backup server',
      },
    ],
    answer: 'b',
    explanation: 'Predictable addresses with central management.',
    tags: ['dhcp'],
    objectives: ['ccna2:1.7', 'np009:3.4'],
    difficulty: 'foundation',
  },
  {
    id: 'dl-exclude',
    type: 'single',
    prompt: 'On an IOS DHCP server, how do you keep 192.168.10.1–99 for static use?',
    options: [
      {
        id: 'a',
        label: 'ip dhcp excluded-address 192.168.10.1 192.168.10.99',
      },
      {
        id: 'b',
        label: 'no network 192.168.10.1',
      },
      {
        id: 'c',
        label: 'default-router 192.168.10.99',
      },
      {
        id: 'd',
        label: 'lease 99',
      },
    ],
    answer: 'a',
    explanation: 'Excluded addresses are never handed out.',
    tags: ['dhcp', 'config'],
    objectives: ['ccna2:1.7'],
    difficulty: 'core',
  },
  {
    id: 'dl-defrouter',
    type: 'single',
    prompt: 'Which pool command sets the default gateway handed to clients?',
    options: [
      {
        id: 'a',
        label: 'gateway',
      },
      {
        id: 'b',
        label: 'default-router',
      },
      {
        id: 'c',
        label: 'ip route',
      },
      {
        id: 'd',
        label: 'dns-server',
      },
    ],
    answer: 'b',
    explanation: 'default-router 192.168.10.1.',
    tags: ['dhcp', 'config'],
    objectives: ['ccna2:1.7'],
    difficulty: 'core',
  },
  {
    id: 'dl-guest',
    type: 'single',
    prompt: 'Guest Wi-Fi with hundreds of passing devices is running out of addresses. What helps?',
    options: [
      {
        id: 'a',
        label: 'Longer leases',
      },
      {
        id: 'b',
        label: 'Shorter leases (or a larger subnet)',
      },
      {
        id: 'c',
        label: 'More reservations',
      },
      {
        id: 'd',
        label: 'Disabling DHCP',
      },
    ],
    answer: 'b',
    explanation: 'Short leases recycle addresses of devices that have left.',
    tags: ['dhcp', 'design'],
    objectives: ['np009:3.4'],
    difficulty: 'core',
  },
  {
    id: 'dl-expire',
    type: 'single',
    prompt: 'What must a client do if its lease expires without renewal?',
    options: [
      {
        id: 'a',
        label: 'Keep the address',
      },
      {
        id: 'b',
        label: 'Stop using the address and start again from Discover',
      },
      {
        id: 'c',
        label: 'Switch to IPv6',
      },
      {
        id: 'd',
        label: 'Use the gateway’s address',
      },
    ],
    answer: 'b',
    explanation: 'The address may already be given to someone else.',
    tags: ['dhcp'],
    objectives: ['ccna2:1.7'],
    difficulty: 'stretch',
  },
  {
    id: 'dl-v6stateless',
    type: 'single',
    prompt: 'In stateless DHCPv6, what does DHCPv6 provide?',
    options: [
      {
        id: 'a',
        label: 'The address',
      },
      {
        id: 'b',
        label: 'Only options such as DNS servers; the address comes from SLAAC',
      },
      {
        id: 'c',
        label: 'Nothing',
      },
      {
        id: 'd',
        label: 'The default gateway',
      },
    ],
    answer: 'b',
    explanation:
      'Stateful DHCPv6 assigns addresses; stateless only options. (The gateway always comes from router advertisements.)',
    tags: ['dhcp', 'ipv6'],
    objectives: ['np009:3.4', 'ccna2:1.4'],
    difficulty: 'stretch',
  },
  {
    id: 'dl-logs',
    type: 'single',
    prompt: 'Why do incident responders care about DHCP logs?',
    options: [
      {
        id: 'a',
        label: 'They don’t',
      },
      {
        id: 'b',
        label: 'They map an IP address at a given time to a MAC address (and so a device)',
      },
      {
        id: 'c',
        label: 'They contain passwords',
      },
      {
        id: 'd',
        label: 'They show DNS queries',
      },
    ],
    answer: 'b',
    explanation: 'Logs often record only IPs; DHCP history identifies the device.',
    tags: ['dhcp', 'security'],
    objectives: ['np009:3.1'],
    difficulty: 'stretch',
  },
];
