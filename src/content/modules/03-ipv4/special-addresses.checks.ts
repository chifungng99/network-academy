import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 03-ipv4/special-addresses. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'sa-private',
    type: 'multi',
    prompt: 'Which of these addresses are private (RFC 1918)? Select all that apply.',
    options: [
      { id: 'a', label: '10.200.1.5' },
      { id: 'b', label: '172.32.0.10' },
      { id: 'c', label: '172.20.8.1' },
      { id: 'd', label: '192.169.1.1' },
      { id: 'e', label: '192.168.254.3' },
    ],
    answer: ['a', 'c', 'e'],
    explanation:
      '10.0.0.0/8, 172.16.0.0/12 (172.16–172.31) and 192.168.0.0/16. 172.32.0.10 is just outside the /12, and 192.169.1.1 is not in 192.168.0.0/16 — both are public.',
    tags: ['special-addresses'],
    objectives: ['np009:1.7', 'ccna2:1.3'],
    difficulty: 'core',
  },
  {
    id: 'sa-apipa',
    type: 'single',
    prompt:
      'A user’s laptop shows IP address 169.254.71.12 and cannot reach anything except a printer next to it. What is the most likely cause?',
    options: [
      {
        id: 'a',
        label:
          'The laptop could not obtain an address from a DHCP server and assigned itself a link-local address',
      },
      { id: 'b', label: 'The DNS server is down' },
      { id: 'c', label: 'The laptop is behind carrier-grade NAT' },
      { id: 'd', label: 'The default gateway has the wrong MAC address' },
    ],
    answer: 'a',
    explanation:
      '169.254.0.0/16 is the IPv4 link-local (APIPA) range, used only when DHCP fails. Check the cable or Wi-Fi association, the VLAN, the DHCP server and any DHCP relay.',
    tags: ['special-addresses', 'troubleshooting'],
    objectives: ['ccna2:1.6', 'np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'sa-loopback',
    type: 'single',
    prompt: '`ping 127.0.0.1` succeeds on a PC that cannot reach anything else. What does that prove?',
    options: [
      { id: 'a', label: 'The PC’s own TCP/IP stack is working — nothing about the NIC, cable or network' },
      { id: 'b', label: 'The default gateway is reachable' },
      { id: 'c', label: 'DNS is working' },
      { id: 'd', label: 'The network cable is connected' },
    ],
    answer: 'a',
    explanation:
      'Loopback traffic never leaves the host, so it only tests the local IP stack. Next, ping the PC’s own address, then the gateway.',
    tags: ['special-addresses', 'troubleshooting'],
    difficulty: 'foundation',
  },
  {
    id: 'sa-cgnat',
    type: 'single',
    prompt: 'A small office router shows its internet (WAN) address as 100.72.14.9. What does that tell you?',
    options: [
      {
        id: 'a',
        label:
          'The ISP is using carrier-grade NAT; inbound connections to the office can’t simply be port-forwarded',
      },
      { id: 'b', label: 'The router failed to get an address' },
      { id: 'c', label: 'It is a normal public address' },
      { id: 'd', label: 'It is a documentation address and must be changed' },
    ],
    answer: 'a',
    explanation:
      '100.64.0.0/10 is shared address space for CGNAT (RFC 6598). The office shares a public address with other customers, translated by the ISP.',
    tags: ['special-addresses', 'nat'],
    objectives: ['np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'sa-172-boundary',
    type: 'input',
    prompt: 'What is the last address of the RFC 1918 range that starts at 172.16.0.0?',
    accept: ['172.31.255.255'],
    format: 'ipv4',
    explanation: '172.16.0.0/12 covers 172.16.0.0 to 172.31.255.255 (a block of 16 in the second octet).',
    tags: ['special-addresses'],
    difficulty: 'core',
  },
  {
    id: 'sa-reservation',
    type: 'single',
    prompt:
      'A department needs its printers to keep the same IP addresses, but the network team wants all address assignment managed centrally. Which approach fits best?',
    options: [
      { id: 'a', label: 'DHCP reservations based on each printer’s MAC address' },
      { id: 'b', label: 'Static addresses typed into each printer from the middle of the DHCP pool' },
      { id: 'c', label: 'APIPA addresses' },
      { id: 'd', label: 'Public IP addresses' },
    ],
    answer: 'a',
    explanation:
      'Reservations give a fixed address while keeping assignment in DHCP. Static addresses inside the pool risk duplicate-address conflicts.',
    tags: ['addressing'],
    objectives: ['np009:3.4'],
    difficulty: 'foundation',
  },
  {
    id: 'sa-documentation',
    type: 'single',
    prompt:
      'During a configuration review you find a firewall rule permitting traffic to 198.51.100.25. What is notable about this address?',
    options: [
      {
        id: 'a',
        label:
          'It is from a documentation range (RFC 5737) — likely copied from an example and possibly a mistake',
      },
      { id: 'b', label: 'It is a private address' },
      { id: 'c', label: 'It is a multicast address' },
      { id: 'd', label: 'Nothing — it is an ordinary public address' },
    ],
    answer: 'a',
    explanation:
      '192.0.2.0/24, 198.51.100.0/24 and 203.0.113.0/24 are reserved for documentation. Seeing one in production configuration suggests a copied example or a placeholder that was never updated — worth querying.',
    tags: ['special-addresses', 'configuration-review'],
    difficulty: 'stretch',
  },
  {
    id: 'sa-spoofing',
    type: 'single',
    prompt: 'Which control stops packets arriving from the internet that claim to come from 10.1.2.3?',
    options: [
      { id: 'a', label: 'Ingress (anti-spoofing) filtering at the perimeter, as in BCP 38' },
      { id: 'b', label: 'DHCP snooping' },
      { id: 'c', label: 'A DNS sinkhole' },
      { id: 'd', label: 'Changing the internal range to 172.16.0.0/12' },
    ],
    answer: 'a',
    explanation:
      'Private source addresses can never legitimately arrive from the internet. Perimeter ingress filtering drops them (and other bogons) before they reach anything else.',
    tags: ['special-addresses', 'security'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'sa-exhaustion',
    type: 'single',
    prompt: 'Why do almost all enterprise devices use private addresses internally?',
    options: [
      {
        id: 'a',
        label:
          'Public IPv4 addresses are scarce, and NAT lets many private hosts share a few public addresses',
      },
      { id: 'b', label: 'Private addresses are faster' },
      { id: 'c', label: 'Private addresses are encrypted' },
      { id: 'd', label: 'Public addresses cannot be used on Ethernet' },
    ],
    answer: 'a',
    explanation:
      'IPv4 address exhaustion is the reason. Private addressing is not a security control in itself — NAT and firewalls do the work (Modules 14–15).',
    tags: ['special-addresses', 'nat'],
    difficulty: 'foundation',
  },
];
