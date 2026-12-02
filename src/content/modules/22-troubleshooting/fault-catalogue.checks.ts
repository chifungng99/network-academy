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
  {
    id: 'fc-native-show',
    type: 'single',
    prompt:
      'Users on a floor switch get 169.254 addresses. `show interfaces trunk` on the floor switch lists Native vlan 10 for its uplink; the same command on the switch at the other end lists Native vlan 99. Users are in VLAN 10. What is happening to their DHCP Discovers?',
    options: [
      {
        id: 'a',
        label: 'They cross the trunk untagged and land in VLAN 99 on the far switch, away from the router',
        why: 'Right: the floor switch sends its native VLAN (10) untagged, and the far switch puts untagged frames in its own native VLAN (99).',
      },
      {
        id: 'b',
        label: 'They are tagged 99 by the floor switch and dropped',
        why: 'The floor switch never tags its native VLAN; and it has no reason to use VLAN 99 for users’ frames.',
      },
      {
        id: 'c',
        label: 'They are dropped because the trunk is down',
        why: 'The trunk is up and trunking; the two ends just disagree about which VLAN untagged frames belong to.',
      },
      {
        id: 'd',
        label: 'They reach the router, which refuses to relay them',
        why: 'They never reach the router: in VLAN 99 there is no path to it.',
      },
    ],
    answer: 'a',
    explanation:
      'A native VLAN mismatch joins two VLANs: untagged frames leave in one and arrive in the other. When the users’ VLAN is the native VLAN on one end, their traffic disappears. Compare `show interfaces trunk` on both ends (Ticket 7).',
    tags: ['troubleshooting', 'vlan', 'trunk', 'show-output'],
    objectives: ['ccna2:2.4', 'np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'fc-relay-pattern',
    type: 'single',
    prompt:
      'After a branch router is replaced, a few users who restarted their laptops get 169.254 addresses, while colleagues who didn’t restart work normally. The DHCP server is at head office. What should you check first on the new router?',
    options: [
      {
        id: 'a',
        label: 'ip helper-address on the users’ LAN interface',
        why: 'Right: without it the router drops the broadcast Discovers, and only clients whose leases have run out, or who restart, notice.',
      },
      {
        id: 'b',
        label: 'The NAT configuration',
        why: 'NAT doesn’t carry DHCP from a branch LAN to an internal server.',
      },
      {
        id: 'c',
        label: 'The duplex setting on the WAN interface',
        why: 'A duplex problem would slow everyone down, not stop only the restarted laptops getting an address.',
      },
      {
        id: 'd',
        label: 'The DNS server address in the DHCP scope',
        why: 'A wrong DNS server still gives clients a proper address, not 169.254.',
      },
    ],
    answer: 'a',
    explanation:
      'Clients keep a valid lease until it expires, so a broken relay surfaces gradually: first for whoever restarts. `show ip interface` shows “Helper address is not set” (Ticket 8).',
    tags: ['troubleshooting', 'dhcp', 'relay', 'apipa'],
    objectives: ['ccna2:1.7', 'np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'fc-route-show',
    type: 'single',
    prompt:
      'From a branch PC, `tracert 10.0.60.80` ends at the branch router, 192.168.10.1, with “Destination net unreachable”. Other HQ servers in 10.0.50.0/24 work. What will `show ip route` on the branch router most likely show?',
    options: [
      {
        id: 'a',
        label: 'A route to 10.0.50.0/24, but nothing covering 10.0.60.0/24 and no default route',
        why: 'Right: the router itself said the network is unreachable, so it has no route that matches 10.0.60.80.',
      },
      {
        id: 'b',
        label: 'A route to 10.0.60.0/24 via the HQ router',
        why: 'With a matching route, the router would have forwarded the packet rather than answer “net unreachable”.',
      },
      {
        id: 'c',
        label: 'No connected routes at all',
        why: 'The PC reached its gateway and 10.0.50.0/24 works, so the router’s interfaces and some routes are fine.',
      },
      {
        id: 'd',
        label: 'Two default routes with different administrative distances',
        why: 'Any default route would have matched 10.0.60.80, so the router wouldn’t answer “net unreachable”.',
      },
    ],
    answer: 'a',
    explanation:
      'An ICMP “net unreachable” from a router means its routing table has no entry, not even a default, for the destination. The fix is a static route for the missing prefix, or a default route (Ticket 9).',
    tags: ['troubleshooting', 'routing', 'static-routes', 'show-output'],
    objectives: ['ccna2:3.1', 'ccna2:3.2'],
    difficulty: 'core',
  },
];
