import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 22-troubleshooting/fault-catalogue. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'fc-duplex',
    type: 'single',
    prompt:
      'A link works but is very slow under load; one side shows late collisions, the other CRC errors. Cause?',
    options: [
      {
        id: 'a',
        label: 'A duplex mismatch',
      },
      {
        id: 'b',
        label: 'A wrong VLAN',
      },
      {
        id: 'c',
        label: 'A missing route',
      },
      {
        id: 'd',
        label: 'A DNS problem',
      },
    ],
    answer: 'a',
    explanation: 'Set both ends to auto-negotiate (or both to the same fixed values).',
    tags: ['troubleshooting', 'physical'],
    objectives: ['ccna2:1.1', 'np009:5.2'],
    difficulty: 'core',
  },
  {
    id: 'fc-vlan',
    type: 'single',
    prompt:
      'One PC gets an address from the guest DHCP scope instead of the staff scope. What is the likely cause?',
    options: [
      {
        id: 'a',
        label: 'Its switch port is in the wrong access VLAN',
      },
      {
        id: 'b',
        label: 'A duplex mismatch',
      },
      {
        id: 'c',
        label: 'A wrong DNS server',
      },
      {
        id: 'd',
        label: 'An expired certificate',
      },
    ],
    answer: 'a',
    explanation: 'Check `show interfaces switchport` for the port.',
    tags: ['troubleshooting', 'vlan'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'fc-errdis',
    type: 'single',
    prompt:
      'A port went down after someone plugged in a small switch, and syslog mentions BPDU guard. How do you recover it?',
    options: [
      {
        id: 'a',
        label: 'Remove the switch, then shutdown / no shutdown on the port',
      },
      {
        id: 'b',
        label: 'Reload the core',
      },
      {
        id: 'c',
        label: 'Disable STP',
      },
      {
        id: 'd',
        label: 'Change the native VLAN',
      },
    ],
    answer: 'a',
    explanation: 'err-disabled ports need the cause removed and the port re-enabled.',
    tags: ['troubleshooting', 'stp'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'fc-trunk',
    type: 'single',
    prompt: 'Everything in VLAN 30 fails between two switches; other VLANs work. Check first?',
    options: [
      {
        id: 'a',
        label: 'Whether VLAN 30 is allowed on the trunk (show interfaces trunk)',
      },
      {
        id: 'b',
        label: 'DNS',
      },
      {
        id: 'c',
        label: 'The default gateway of one PC',
      },
      {
        id: 'd',
        label: 'The internet link',
      },
    ],
    answer: 'a',
    explanation:
      'A VLAN missing from the allowed list, or not created on one switch, isolates just that VLAN.',
    tags: ['troubleshooting', 'vlan'],
    objectives: ['ccna2:2.4'],
    difficulty: 'core',
  },
  {
    id: 'fc-ntp',
    type: 'single',
    prompt:
      'Logins and TLS connections fail on one server; its logs are hours out of step with others. Cause?',
    options: [
      {
        id: 'a',
        label: 'Its clock is wrong — NTP isn’t working',
      },
      {
        id: 'b',
        label: 'A duplex mismatch',
      },
      {
        id: 'c',
        label: 'A missing route',
      },
      {
        id: 'd',
        label: 'The MTU',
      },
    ],
    answer: 'a',
    explanation: 'Kerberos and certificate checks depend on correct time.',
    tags: ['troubleshooting', 'ntp'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'fc-nat',
    type: 'single',
    prompt:
      'Inside users can’t reach the internet after a router change; `show ip nat translations` is empty. Likely cause?',
    options: [
      {
        id: 'a',
        label: 'NAT inside/outside or the NAT ACL is misconfigured',
      },
      {
        id: 'b',
        label: 'DNS records',
      },
      {
        id: 'c',
        label: 'A VLAN mismatch',
      },
      {
        id: 'd',
        label: 'A certificate',
      },
    ],
    answer: 'a',
    explanation: 'No translations means NAT isn’t matching the traffic.',
    tags: ['troubleshooting', 'nat'],
    objectives: ['np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'fc-l2',
    type: 'multi',
    prompt: 'Which are physical or data-link faults? (Choose three.)',
    options: [
      {
        id: 'a',
        label: 'Rising CRC errors from a damaged cable',
      },
      {
        id: 'b',
        label: 'A native-VLAN mismatch',
      },
      {
        id: 'c',
        label: 'A port in err-disabled',
      },
      {
        id: 'd',
        label: 'A missing DNS record',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'DNS is an application-layer service.',
    tags: ['troubleshooting'],
    objectives: ['ccna2:1.1', 'np009:5.2'],
    difficulty: 'core',
  },
  {
    id: 'fc-perf',
    type: 'single',
    prompt: 'Calls break up only at busy times on a WAN link. Where should you look?',
    options: [
      {
        id: 'a',
        label: 'Interface utilisation, drops and QoS policy on the link',
      },
      {
        id: 'b',
        label: 'The users’ DNS servers',
      },
      {
        id: 'c',
        label: 'APIPA addresses',
      },
      {
        id: 'd',
        label: 'The hosts file',
      },
    ],
    answer: 'a',
    explanation: 'Congestion without QoS hurts voice first (Module 19).',
    tags: ['troubleshooting', 'performance', 'qos'],
    objectives: ['np009:5.4'],
    difficulty: 'core',
  },
];
