import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 22-troubleshooting/host-tools. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'ht-apipa',
    type: 'single',
    prompt: '`ipconfig` shows 169.254.23.7. What is the most likely problem?',
    options: [
      {
        id: 'a',
        label: 'The host got no answer from a DHCP server',
      },
      {
        id: 'b',
        label: 'A duplicate address',
      },
      {
        id: 'c',
        label: 'The wrong DNS server',
      },
      {
        id: 'd',
        label: 'A routing loop',
      },
    ],
    answer: 'a',
    explanation: 'APIPA means DHCP failed: check the server, relay, VLAN and cable.',
    tags: ['troubleshooting', 'dhcp'],
    objectives: ['ccna2:1.6', 'ccna2:1.3'],
    difficulty: 'core',
  },
  {
    id: 'ht-linux',
    type: 'single',
    prompt: 'Which command shows a Linux host’s routing table?',
    options: [
      {
        id: 'a',
        label: 'ip route',
      },
      {
        id: 'b',
        label: 'ip neigh',
      },
      {
        id: 'c',
        label: 'ss -tln',
      },
      {
        id: 'd',
        label: 'resolvectl status',
      },
    ],
    answer: 'a',
    explanation: '`ip neigh` is the ARP/neighbour cache; `ss` lists sockets; `resolvectl` shows DNS.',
    tags: ['troubleshooting'],
    objectives: ['ccna2:1.6'],
    difficulty: 'core',
  },
  {
    id: 'ht-arp',
    type: 'single',
    prompt:
      'After pinging its gateway, a PC’s `arp -a` has no entry for the gateway. What does that tell you?',
    options: [
      {
        id: 'a',
        label: 'Nothing answered ARP for the gateway address — wrong gateway, wrong VLAN or a link problem',
      },
      {
        id: 'b',
        label: 'The gateway blocks ping only',
      },
      {
        id: 'c',
        label: 'DNS is broken',
      },
      {
        id: 'd',
        label: 'The ARP cache is full',
      },
    ],
    answer: 'a',
    explanation: 'No ARP entry means no Layer 2 reachability to that address.',
    tags: ['troubleshooting', 'arp'],
    objectives: ['ccna2:1.6'],
    difficulty: 'core',
  },
  {
    id: 'ht-mask',
    type: 'single',
    prompt:
      'A PC has 192.168.10.10 with mask 255.255.0.0 on a /24 network. What happens when it sends to 192.168.30.80?',
    options: [
      {
        id: 'a',
        label: 'It treats the address as local and ARPs for it directly',
      },
      {
        id: 'b',
        label: 'It sends to its gateway',
      },
      {
        id: 'c',
        label: 'It refuses to send',
      },
      {
        id: 'd',
        label: 'It uses DNS',
      },
    ],
    answer: 'a',
    explanation: 'The too-short mask makes remote addresses look local.',
    tags: ['troubleshooting', 'subnetting'],
    objectives: ['ccna2:1.3'],
    difficulty: 'core',
  },
  {
    id: 'ht-flush',
    type: 'single',
    prompt:
      'A server’s address changed, but one Windows PC still connects to the old one. Which command clears its DNS cache?',
    options: [
      {
        id: 'a',
        label: 'ipconfig /flushdns',
      },
      {
        id: 'b',
        label: 'ipconfig /release',
      },
      {
        id: 'c',
        label: 'arp -d',
      },
      {
        id: 'd',
        label: 'route print',
      },
    ],
    answer: 'a',
    explanation: '`/displaydns` shows the cache; `/flushdns` clears it.',
    tags: ['troubleshooting', 'dns'],
    objectives: ['ccna2:1.6'],
    difficulty: 'core',
  },
  {
    id: 'ht-routeget',
    type: 'single',
    prompt:
      'Which command shows exactly which route and source address a Linux host would use for 192.168.30.80?',
    options: [
      {
        id: 'a',
        label: 'ip route get 192.168.30.80',
      },
      {
        id: 'b',
        label: 'ip link',
      },
      {
        id: 'c',
        label: 'ping 192.168.30.80',
      },
      {
        id: 'd',
        label: 'dig 192.168.30.80',
      },
    ],
    answer: 'a',
    explanation: 'It answers the routing question for one destination.',
    tags: ['troubleshooting'],
    objectives: ['ccna2:1.6'],
    difficulty: 'stretch',
  },
  {
    id: 'ht-v6',
    type: 'single',
    prompt: 'A host has only an fe80:: IPv6 address and no global one. What does that suggest?',
    options: [
      {
        id: 'a',
        label: 'No router advertisements or DHCPv6 reached it',
      },
      {
        id: 'b',
        label: 'IPv6 is working normally for internet access',
      },
      {
        id: 'c',
        label: 'A duplicate IPv4 address',
      },
      {
        id: 'd',
        label: 'Its DNS is wrong',
      },
    ],
    answer: 'a',
    explanation: 'Link-local addresses are always present; global ones come from RAs (SLAAC) or DHCPv6.',
    tags: ['troubleshooting', 'ipv6'],
    objectives: ['ccna2:1.4'],
    difficulty: 'core',
  },
  {
    id: 'ht-mac',
    type: 'multi',
    prompt: 'Which macOS commands show network configuration? (Choose two.)',
    options: [
      {
        id: 'a',
        label: 'networksetup -getinfo Wi-Fi',
      },
      {
        id: 'b',
        label: 'scutil --dns',
      },
      {
        id: 'c',
        label: 'ipconfig /all',
      },
      {
        id: 'd',
        label: 'ip addr',
      },
    ],
    answer: ['a', 'b'],
    explanation: '`ipconfig /all` is Windows; `ip addr` is Linux.',
    tags: ['troubleshooting'],
    objectives: ['ccna2:1.6'],
    difficulty: 'core',
  },
];
