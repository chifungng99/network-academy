import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 05-ethernet-arp/mtu. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'mtu-std',
    type: 'input',
    prompt: 'What is the standard Ethernet MTU in bytes?',
    accept: ['1500'],
    format: 'number',
    explanation: '1500 bytes of packet, inside a 1518-byte frame.',
    tags: ['mtu'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'mtu-df',
    type: 'single',
    prompt:
      'A router must forward a 1500-byte IPv4 packet with DF set over a link with an MTU of 1400. What happens?',
    options: [
      {
        id: 'a',
        label: 'It fragments the packet',
      },
      {
        id: 'b',
        label: 'It drops it and sends ICMP “fragmentation needed” back to the source',
      },
      {
        id: 'c',
        label: 'It forwards it anyway',
      },
      {
        id: 'd',
        label: 'It increases the MTU',
      },
    ],
    answer: 'b',
    explanation:
      'With Don’t Fragment set, the router must drop and report the MTU in an ICMP type 3, code 4 message.',
    tags: ['mtu', 'icmp'],
    objectives: ['np009:1.1'],
    difficulty: 'core',
  },
  {
    id: 'mtu-blackhole',
    type: 'single',
    prompt:
      'Users can ping a site and load small pages, but big downloads hang. ICMP is blocked by a firewall. What is the likely cause?',
    options: [
      {
        id: 'a',
        label: 'DNS failure',
      },
      {
        id: 'b',
        label: 'A Path MTU Discovery black hole: “fragmentation needed” messages are blocked',
      },
      {
        id: 'c',
        label: 'A duplex mismatch',
      },
      {
        id: 'd',
        label: 'Wrong default gateway',
      },
    ],
    answer: 'b',
    explanation: 'Without the ICMP messages, large packets with DF set vanish while small ones get through.',
    tags: ['mtu', 'troubleshooting'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'mtu-ipv6',
    type: 'single',
    prompt: 'How does IPv6 handle a packet too big for the next link?',
    options: [
      {
        id: 'a',
        label: 'The router fragments it',
      },
      {
        id: 'b',
        label: 'The router drops it and sends ICMPv6 Packet Too Big; the source sends smaller packets',
      },
      {
        id: 'c',
        label: 'It is padded',
      },
      {
        id: 'd',
        label: 'It is sent anyway',
      },
    ],
    answer: 'b',
    explanation: 'IPv6 routers never fragment.',
    tags: ['mtu', 'ipv6'],
    difficulty: 'core',
  },
  {
    id: 'mtu-ipv6-min',
    type: 'input',
    prompt: 'What is the minimum MTU every IPv6 link must support, in bytes?',
    accept: ['1280'],
    format: 'number',
    explanation: '1280 bytes (RFC 8200).',
    tags: ['mtu', 'ipv6'],
    difficulty: 'stretch',
  },
  {
    id: 'mtu-jumbo',
    type: 'single',
    prompt: 'A server is set to MTU 9000, but its switch port uses 1500. What will the switch port show?',
    options: [
      {
        id: 'a',
        label: 'CRC errors',
      },
      {
        id: 'b',
        label: 'Giants',
      },
      {
        id: 'c',
        label: 'Late collisions',
      },
      {
        id: 'd',
        label: 'Nothing',
      },
    ],
    answer: 'b',
    explanation: 'Oversized frames with valid CRCs are counted as giants and dropped.',
    tags: ['mtu', 'interface-errors'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'mtu-tunnel',
    type: 'single',
    prompt: 'Why do VPN tunnels often use an inner MTU of about 1400?',
    options: [
      {
        id: 'a',
        label: 'Encryption needs smaller packets',
      },
      {
        id: 'b',
        label: 'The tunnel headers (e.g. ESP, outer IP) take up part of the 1500 bytes',
      },
      {
        id: 'c',
        label: 'VPNs only support small packets',
      },
      {
        id: 'd',
        label: 'To save power',
      },
    ],
    answer: 'b',
    explanation: 'Encapsulation overhead reduces the space left for the inner packet.',
    tags: ['mtu', 'vpn'],
    difficulty: 'core',
  },
  {
    id: 'mtu-clamp',
    type: 'single',
    prompt: 'What does TCP MSS clamping do?',
    options: [
      {
        id: 'a',
        label: 'Encrypts TCP',
      },
      {
        id: 'b',
        label:
          'A router rewrites the MSS in TCP SYNs to a smaller value, so endpoints never send packets too big for the path',
      },
      {
        id: 'c',
        label: 'Limits the number of TCP connections',
      },
      {
        id: 'd',
        label: 'Disables Path MTU Discovery',
      },
    ],
    answer: 'b',
    explanation: 'Clamping avoids relying on ICMP for PMTUD across tunnels.',
    tags: ['mtu', 'tcp'],
    difficulty: 'stretch',
  },
];
