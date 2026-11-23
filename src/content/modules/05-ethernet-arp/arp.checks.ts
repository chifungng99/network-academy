import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 05-ethernet-arp/arp. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'arp-why',
    type: 'single',
    prompt: 'PC-A knows PC-B’s IP address. Why can’t it send an Ethernet frame to PC-B straight away?',
    options: [
      {
        id: 'a',
        label: 'The frame needs PC-B’s MAC address as its destination, and PC-A doesn’t know it yet',
        why: 'Correct. NICs accept frames by MAC address; the IP address alone isn’t enough on Ethernet.',
      },
      {
        id: 'b',
        label: 'PC-B must first accept a TCP connection',
        why: 'Ping uses ICMP, not TCP — and nothing at Layer 4 can happen before a frame can be delivered.',
      },
      {
        id: 'c',
        label: 'The switch must assign PC-B a MAC address',
        why: 'MAC addresses are built into the NIC; switches only learn them.',
      },
      {
        id: 'd',
        label: 'PC-A must ask the DNS server for PC-B’s address',
        why: 'DNS maps names to IP addresses. PC-A already has the IP address.',
      },
    ],
    answer: 'a',
    explanation:
      'Every Ethernet frame needs a destination MAC address. ARP finds the MAC that belongs to an IPv4 address on the local network.',
    tags: ['arp'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'arp-request-dst',
    type: 'single',
    prompt: 'What is the destination MAC address of an ARP request frame?',
    options: [
      { id: 'a', label: '00:00:00:00:00:00' },
      { id: 'b', label: 'ff:ff:ff:ff:ff:ff', why: 'Correct — the broadcast address.' },
      { id: 'c', label: 'The target device’s MAC address' },
      { id: 'd', label: 'The default gateway’s MAC address' },
    ],
    answer: 'b',
    explanation:
      'The sender doesn’t know which device owns the target IP, so it broadcasts. The all-zeros address appears in the ARP message’s *Target MAC* field (the unknown being asked about), not as the Ethernet destination.',
    tags: ['arp', 'ethernet'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'arp-reply-cast',
    type: 'single',
    prompt: 'How is the ARP reply delivered?',
    options: [
      { id: 'a', label: 'Broadcast, so every host can update its cache' },
      { id: 'b', label: 'Unicast, directly to the MAC address of the device that asked' },
      { id: 'c', label: 'Multicast to all routers' },
      { id: 'd', label: 'Via the default gateway' },
    ],
    answer: 'b',
    explanation:
      'The request carried the asker’s MAC address in its sender fields, so the reply can go straight back to it as unicast.',
    tags: ['arp'],
    difficulty: 'foundation',
  },
  {
    id: 'arp-next-hop',
    type: 'single',
    prompt:
      'A laptop is configured 10.1.1.50/24 with default gateway 10.1.1.1. Its ARP cache is empty. The user opens a website hosted at 203.0.113.80. Which IP address does the laptop send an ARP request for?',
    options: [
      { id: 'a', label: '203.0.113.80' },
      { id: 'b', label: '10.1.1.1' },
      { id: 'c', label: '10.1.1.255' },
      { id: 'd', label: 'It doesn’t need ARP for a remote destination' },
    ],
    answer: 'b',
    explanation:
      '203.0.113.80 is not in 10.1.1.0/24, so the next hop is the default gateway. A host only ever ARPs for its next hop. The packet’s IP destination remains 203.0.113.80; only the frame is addressed to the gateway’s MAC.',
    tags: ['arp', 'local-vs-remote'],
    objectives: ['ccna2:1.6', 'np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'arp-true-statements',
    type: 'multi',
    prompt: 'Which statements about ARP are true? Select all that apply.',
    options: [
      { id: 'a', label: 'ARP messages are carried directly inside Ethernet frames, with no IP header' },
      { id: 'b', label: 'Routers forward ARP requests to other subnets when the target is remote' },
      { id: 'c', label: 'The target of an ARP request normally caches the requester’s IP-to-MAC mapping' },
      { id: 'd', label: 'ARP uses UDP port 67' },
      { id: 'e', label: 'ARP replies are not authenticated, so a host can be tricked by forged replies' },
    ],
    answer: ['a', 'c', 'e'],
    explanation:
      'ARP has its own EtherType (0x0806) and no IP header, so it cannot be routed. The target learns the requester’s mapping from the request’s sender fields. ARP has no authentication — the basis of ARP spoofing. UDP 67 is DHCP.',
    tags: ['arp', 'arp-security'],
    objectives: ['np009:1.1', 'np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'arp-ethertype',
    type: 'input',
    prompt: 'What EtherType value (in hexadecimal) tells a receiver that a frame contains an ARP message?',
    placeholder: 'e.g. 0x1234',
    accept: ['0x0806', '0806', '0x806', '806'],
    format: 'text',
    explanation: '0x0806 is ARP. Compare 0x0800 for IPv4 and 0x86DD for IPv6.',
    tags: ['ethernet', 'arp'],
    difficulty: 'stretch',
  },
  {
    id: 'arp-order',
    type: 'order',
    prompt: 'PC-A pings PC-B on the same subnet with all caches empty. Put these events in order.',
    items: [
      { id: 'cache', label: 'PC-A checks its ARP cache and finds no entry for PC-B' },
      { id: 'request', label: 'PC-A sends an ARP request to ff:ff:ff:ff:ff:ff' },
      { id: 'flood', label: 'The switch learns PC-A’s MAC and floods the request' },
      { id: 'reply', label: 'PC-B sends a unicast ARP reply' },
      { id: 'echo', label: 'PC-A sends the ICMP Echo Request to PC-B’s MAC' },
    ],
    answer: ['cache', 'request', 'flood', 'reply', 'echo'],
    explanation:
      'Cache miss → broadcast request → switch learns and floods → target replies unicast → the held packet is released.',
    tags: ['arp', 'switching'],
    difficulty: 'foundation',
  },
  {
    id: 'arp-pc-c',
    type: 'single',
    prompt:
      'After PC-A successfully pings PC-B (all caches empty at the start), which device has learned nothing new?',
    options: [
      { id: 'a', label: 'SW1 — switches don’t keep tables' },
      { id: 'b', label: 'PC-B' },
      {
        id: 'c',
        label: 'PC-C — it received the ARP request but was not the target and had no entry for PC-A',
      },
      { id: 'd', label: 'PC-A' },
    ],
    answer: 'c',
    explanation:
      'SW1 learned two MAC addresses; PC-A and PC-B each learned the other’s mapping. PC-C processed the broadcast and discarded it.',
    tags: ['arp', 'switching'],
    difficulty: 'core',
  },
  {
    id: 'arp-unreachable',
    type: 'single',
    prompt:
      'On a Windows PC (192.168.10.10/24), `ping 192.168.10.50` prints “Reply from 192.168.10.10: Destination host unreachable.” What does this most likely tell you?',
    options: [
      { id: 'a', label: 'A router between the two hosts has no route to 192.168.10.50' },
      {
        id: 'b',
        label:
          'The PC sent ARP requests for 192.168.10.50 and nothing answered, so the PC generated the message itself',
      },
      { id: 'c', label: 'A firewall on 192.168.10.50 blocked the ping' },
      { id: 'd', label: 'DNS could not resolve the name' },
    ],
    answer: 'b',
    explanation:
      'The “Reply from” address is the PC’s own address, and the target is on its own subnet, so no router is involved. Windows reports this when ARP for a local target fails: the target is off, disconnected, in a different VLAN, or the address is wrong. A firewall dropping pings would usually give “Request timed out”, because ARP would still succeed.',
    tags: ['arp', 'troubleshooting'],
    objectives: ['ccna2:1.6', 'np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'arp-wrong-mask',
    type: 'single',
    prompt:
      'PC-A should be 192.168.10.10/24 but was mistakenly configured as 192.168.10.10/28. PC-B is 192.168.10.20/24 on the same switch. What happens when PC-A pings PC-B?',
    options: [
      { id: 'a', label: 'It works — they are on the same switch' },
      { id: 'b', label: 'PC-A treats PC-B as remote and ARPs for its default gateway instead' },
      { id: 'c', label: 'PC-A ARPs for PC-B but PC-B refuses to reply because their masks differ' },
      { id: 'd', label: 'The switch drops the traffic because of the mask mismatch' },
    ],
    answer: 'b',
    explanation:
      'With /28, PC-A’s network is 192.168.10.0–15, so .20 appears to be on another network. PC-A hands the packet to its gateway — ARPing for the gateway, not for PC-B. Switches never see masks at all.',
    tags: ['local-vs-remote', 'troubleshooting'],
    objectives: ['ccna2:1.3', 'np009:1.7'],
    difficulty: 'core',
  },
  {
    id: 'arp-spoofing-control',
    type: 'single',
    prompt:
      'During an assessment you learn that any device plugged into a user port could send forged ARP replies claiming to be the default gateway. Which switch feature most directly prevents this?',
    options: [
      { id: 'a', label: 'BPDU guard', why: 'BPDU guard protects Spanning Tree, not ARP.' },
      { id: 'b', label: 'Dynamic ARP Inspection, backed by DHCP snooping', why: 'Correct.' },
      {
        id: 'c',
        label: 'An extended ACL on the router',
        why: 'Router ACLs filter routed IP traffic; ARP never reaches them.',
      },
      { id: 'd', label: 'Changing the native VLAN', why: 'Unrelated to ARP validation.' },
    ],
    answer: 'b',
    explanation:
      'DAI checks ARP messages on untrusted ports against the DHCP snooping binding table (which IP was leased to which MAC on which port) and drops mismatches. Port security alone limits *how many* MACs a port may use, not which IP a device may claim.',
    tags: ['arp-security'],
    objectives: ['ccna2:4.7', 'np009:4.2'],
    difficulty: 'core',
  },
];
