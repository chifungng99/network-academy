import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 06-ipv6/ipv6-security. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sec-rogue',
    type: 'single',
    prompt: 'A laptop on the user VLAN sends Router Advertisements. What can happen?',
    options: [
      {
        id: 'a',
        label: 'Nothing — hosts only accept RAs from configured routers',
      },
      {
        id: 'b',
        label:
          'Hosts add it as a default router, giving it a man-in-the-middle or denial-of-service position',
      },
      {
        id: 'c',
        label: 'The switch shuts the port automatically',
      },
      {
        id: 'd',
        label: 'Only IPv4 is affected',
      },
    ],
    answer: 'b',
    explanation: 'NDP has no authentication; hosts trust RAs.',
    tags: ['ipv6-security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'sec-raguard',
    type: 'single',
    prompt: 'Which switch feature drops Router Advertisements on host-facing ports?',
    options: [
      {
        id: 'a',
        label: 'DHCP snooping',
      },
      {
        id: 'b',
        label: 'RA Guard',
      },
      {
        id: 'c',
        label: 'Port security',
      },
      {
        id: 'd',
        label: 'BPDU guard',
      },
    ],
    answer: 'b',
    explanation: 'RA Guard (RFC 6105) allows RAs only from router-facing ports.',
    tags: ['ipv6-security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'sec-v4only',
    type: 'single',
    prompt: 'Why can an “IPv4-only” network still be attacked over IPv6?',
    options: [
      {
        id: 'a',
        label: 'It can’t',
      },
      {
        id: 'b',
        label: 'Hosts enable IPv6 by default, form link-local addresses and listen to RAs and DHCPv6',
      },
      {
        id: 'c',
        label: 'Switches convert IPv4 to IPv6',
      },
      {
        id: 'd',
        label: 'DNS is always IPv6',
      },
    ],
    answer: 'b',
    explanation: 'Modern operating systems run IPv6 on every link unless it is disabled.',
    tags: ['ipv6-security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'sec-dhcpv6',
    type: 'single',
    prompt:
      'An attacker answers DHCPv6 requests and gives out its own address as the DNS server. Which control stops this?',
    options: [
      {
        id: 'a',
        label: 'RA Guard',
      },
      {
        id: 'b',
        label: 'DHCPv6 Guard',
      },
      {
        id: 'c',
        label: 'NAT64',
      },
      {
        id: 'd',
        label: 'EUI-64',
      },
    ],
    answer: 'b',
    explanation: 'DHCPv6 Guard permits DHCPv6 server messages only on trusted ports.',
    tags: ['ipv6-security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'sec-ptb',
    type: 'single',
    prompt: 'Which ICMPv6 message must a firewall NOT block, because IPv6 routers never fragment?',
    options: [
      {
        id: 'a',
        label: 'Echo Request',
      },
      {
        id: 'b',
        label: 'Packet Too Big',
      },
      {
        id: 'c',
        label: 'Router Renumbering',
      },
      {
        id: 'd',
        label: 'Node Information Query',
      },
    ],
    answer: 'b',
    explanation: 'Without Packet Too Big, Path MTU Discovery fails and large packets vanish.',
    tags: ['ipv6-security', 'mtu'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'sec-nat',
    type: 'single',
    prompt:
      'A home router gives every device a global IPv6 address. What protects them from unsolicited inbound connections?',
    options: [
      {
        id: 'a',
        label: 'NAT',
      },
      {
        id: 'b',
        label: 'A stateful firewall that allows only established return traffic',
      },
      {
        id: 'c',
        label: 'Link-local addresses',
      },
      {
        id: 'd',
        label: 'Nothing is needed',
      },
    ],
    answer: 'b',
    explanation: 'Without NAT, filtering inbound traffic is the firewall’s job.',
    tags: ['ipv6-security', 'firewall'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'sec-scan',
    type: 'single',
    prompt: 'Why is brute-force scanning of an IPv6 /64 impractical?',
    options: [
      {
        id: 'a',
        label: 'IPv6 blocks scanning',
      },
      {
        id: 'b',
        label: 'A /64 has 2⁶⁴ addresses — far too many to probe one by one',
      },
      {
        id: 'c',
        label: 'Routers drop ICMPv6',
      },
      {
        id: 'd',
        label: 'Hosts have no addresses',
      },
    ],
    answer: 'b',
    explanation: 'Attackers find hosts other ways: DNS, logs, multicast on the link, predictable addresses.',
    tags: ['ipv6-security'],
    difficulty: 'core',
  },
  {
    id: 'sec-na-spoof',
    type: 'single',
    prompt: 'Forged Neighbor Advertisements are the IPv6 equivalent of which IPv4 attack?',
    options: [
      {
        id: 'a',
        label: 'DNS spoofing',
      },
      {
        id: 'b',
        label: 'ARP spoofing',
      },
      {
        id: 'c',
        label: 'SYN flooding',
      },
      {
        id: 'd',
        label: 'VLAN hopping',
      },
    ],
    answer: 'b',
    explanation: 'Both poison the mapping from IP address to MAC address.',
    tags: ['ipv6-security', 'ndp'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
];
