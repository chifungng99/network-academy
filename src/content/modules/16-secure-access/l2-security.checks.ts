import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 16-secure-access/l2-security. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'l2-arp',
    type: 'single',
    prompt: 'How does ARP spoofing redirect a victim’s traffic?',
    options: [
      {
        id: 'a',
        label: 'By changing the victim’s IP address',
      },
      {
        id: 'b',
        label: 'By sending forged ARP replies so the victim maps the gateway’s IP to the attacker’s MAC',
      },
      {
        id: 'c',
        label: 'By flooding the MAC table',
      },
      {
        id: 'd',
        label: 'By sending fake DHCP Offers',
      },
    ],
    answer: 'b',
    explanation: 'ARP has no authentication; hosts update existing entries from unsolicited replies.',
    tags: ['l2-security', 'arp'],
    objectives: ['np009:4.2'],
    difficulty: 'foundation',
  },
  {
    id: 'l2-dai',
    type: 'single',
    prompt: 'What does Dynamic ARP Inspection check?',
    options: [
      {
        id: 'a',
        label: 'That ARP requests are broadcast',
      },
      {
        id: 'b',
        label:
          'That the sender IP and MAC in ARP messages on untrusted ports match the DHCP snooping bindings',
      },
      {
        id: 'c',
        label: 'That ARP replies are encrypted',
      },
      {
        id: 'd',
        label: 'The ARP cache size',
      },
    ],
    answer: 'b',
    explanation: 'Forgeries are dropped and logged.',
    tags: ['l2-security', 'dai'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'l2-trust',
    type: 'single',
    prompt: 'Why must the uplink to the router be trusted for DAI?',
    options: [
      {
        id: 'a',
        label: 'For speed',
      },
      {
        id: 'b',
        label: 'The router has no DHCP binding, so its ARP messages would otherwise be dropped',
      },
      {
        id: 'c',
        label: 'DAI only works on trunks',
      },
      {
        id: 'd',
        label: 'It doesn’t need to be',
      },
    ],
    answer: 'b',
    explanation: 'Trust ports towards routers and other switches.',
    tags: ['l2-security', 'dai'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'l2-static',
    type: 'single',
    prompt: 'A server has a static IP address. Why might DAI drop its ARP traffic, and what’s the fix?',
    options: [
      {
        id: 'a',
        label: 'It won’t',
      },
      {
        id: 'b',
        label: 'It has no DHCP snooping binding; add an ARP ACL (ip arp inspection filter)',
      },
      {
        id: 'c',
        label: 'Static IPs can’t use ARP',
      },
      {
        id: 'd',
        label: 'Disable DAI on the VLAN',
      },
    ],
    answer: 'b',
    explanation: 'Or a static binding, depending on platform.',
    tags: ['l2-security', 'dai'],
    objectives: ['ccna2:4.7'],
    difficulty: 'stretch',
  },
  {
    id: 'l2-binding',
    type: 'single',
    prompt: 'Where does the DHCP snooping binding table come from?',
    options: [
      {
        id: 'a',
        label: 'The router’s ARP table',
      },
      {
        id: 'b',
        label: 'The DHCP Acks the switch sees arriving on trusted ports',
      },
      {
        id: 'c',
        label: 'Manual entry only',
      },
      {
        id: 'd',
        label: 'The DNS server',
      },
    ],
    answer: 'b',
    explanation: 'MAC, IP, VLAN, port and lease.',
    tags: ['l2-security', 'dhcp'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'l2-storm',
    type: 'single',
    prompt: 'What does storm control do?',
    options: [
      {
        id: 'a',
        label: 'Prevents loops',
      },
      {
        id: 'b',
        label:
          'Drops (or shuts the port on) broadcast, multicast or unknown-unicast traffic above a threshold',
      },
      {
        id: 'c',
        label: 'Encrypts broadcasts',
      },
      {
        id: 'd',
        label: 'Blocks BPDUs',
      },
    ],
    answer: 'b',
    explanation: 'It limits damage; STP still prevents loops.',
    tags: ['l2-security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'l2-flood',
    type: 'single',
    prompt: 'Which feature limits MAC flooding attacks?',
    options: [
      {
        id: 'a',
        label: 'DAI',
      },
      {
        id: 'b',
        label: 'Port security (a maximum number of MACs per port)',
      },
      {
        id: 'c',
        label: 'RA Guard',
      },
      {
        id: 'd',
        label: 'Storm control',
      },
    ],
    answer: 'b',
    explanation: 'Module 07.',
    tags: ['l2-security', 'port-security'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
  {
    id: 'l2-match',
    type: 'single',
    prompt: 'Which feature stops a rogue IPv6 router advertising itself as the default gateway?',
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
        label: 'DAI',
      },
      {
        id: 'd',
        label: 'BPDU guard',
      },
    ],
    answer: 'b',
    explanation: 'It drops Router Advertisements on host-facing ports.',
    tags: ['l2-security', 'ipv6'],
    objectives: ['ccna2:4.7'],
    difficulty: 'core',
  },
];
