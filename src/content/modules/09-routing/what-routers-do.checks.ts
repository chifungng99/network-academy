import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 09-routing/what-routers-do. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'wr-between',
    type: 'single',
    prompt: 'What is the main job of a router?',
    options: [
      {
        id: 'a',
        label: 'Forwarding frames within a VLAN',
      },
      {
        id: 'b',
        label: 'Forwarding packets between IP networks',
      },
      {
        id: 'c',
        label: 'Assigning MAC addresses',
      },
      {
        id: 'd',
        label: 'Amplifying signals',
      },
    ],
    answer: 'b',
    explanation: 'Routers connect different networks and forward by destination IP.',
    tags: ['router'],
    objectives: ['np009:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'wr-bcast',
    type: 'single',
    prompt: 'A host sends a broadcast. What does the router do with it?',
    options: [
      {
        id: 'a',
        label: 'Forwards it out of every interface',
      },
      {
        id: 'b',
        label: 'Does not forward it — the router is the edge of the broadcast domain',
      },
      {
        id: 'c',
        label: 'Converts it to unicast',
      },
      {
        id: 'd',
        label: 'Sends it to the default route',
      },
    ],
    answer: 'b',
    explanation: 'Routers don’t forward broadcasts.',
    tags: ['router', 'broadcast'],
    objectives: ['np009:2.1'],
    difficulty: 'foundation',
  },
  {
    id: 'wr-order',
    type: 'order',
    prompt: 'Put the router’s forwarding steps in order.',
    items: [
      {
        id: 'a',
        label: 'Check the frame’s FCS and strip the Ethernet header',
      },
      {
        id: 'b',
        label: 'Look up the destination IP in the routing table',
      },
      {
        id: 'c',
        label: 'Decrement the TTL and recompute the checksum',
      },
      {
        id: 'd',
        label: 'Build a new frame for the next hop and transmit',
      },
    ],
    answer: ['a', 'b', 'c', 'd'],
    explanation: 'Receive and decapsulate, look up, update the header, re-encapsulate.',
    tags: ['router'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'wr-changes',
    type: 'multi',
    prompt:
      'Which fields does a router change when it forwards an IPv4 packet (no NAT)? (Choose all that apply.)',
    options: [
      {
        id: 'a',
        label: 'Source MAC',
      },
      {
        id: 'b',
        label: 'Destination MAC',
      },
      {
        id: 'c',
        label: 'TTL and header checksum',
      },
      {
        id: 'd',
        label: 'Destination IP address',
      },
    ],
    answer: ['a', 'b', 'c'],
    explanation: 'A new frame for each link, and a lower TTL; the IP addresses stay the same.',
    tags: ['router', 'ttl'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'wr-unknown',
    type: 'single',
    prompt: 'A router has no route to a destination and no default route. What happens?',
    options: [
      {
        id: 'a',
        label: 'It floods the packet',
      },
      {
        id: 'b',
        label: 'It drops the packet and sends ICMP Destination Unreachable',
      },
      {
        id: 'c',
        label: 'It sends it back to the source',
      },
      {
        id: 'd',
        label: 'It holds the packet until a route appears',
      },
    ],
    answer: 'b',
    explanation: 'Unlike a switch with an unknown MAC, a router never floods.',
    tags: ['router'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'wr-ttl1',
    type: 'single',
    prompt: 'A packet arrives with TTL 1 and must be forwarded. What does the router do?',
    options: [
      {
        id: 'a',
        label: 'Forwards it with TTL 0',
      },
      {
        id: 'b',
        label: 'Drops it and sends ICMP Time Exceeded',
      },
      {
        id: 'c',
        label: 'Resets the TTL to 64',
      },
      {
        id: 'd',
        label: 'Forwards it unchanged',
      },
    ],
    answer: 'b',
    explanation: 'The packet would leave with TTL 0, so it is discarded and the source told.',
    tags: ['ttl'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'wr-cef',
    type: 'single',
    prompt: 'What does Cisco Express Forwarding (CEF) do?',
    options: [
      {
        id: 'a',
        label: 'Encrypts routed traffic',
      },
      {
        id: 'b',
        label:
          'Pre-builds a forwarding table and ready-made Layer 2 headers so packets are forwarded quickly',
      },
      {
        id: 'c',
        label: 'Replaces routing protocols',
      },
      {
        id: 'd',
        label: 'Disables ARP',
      },
    ],
    answer: 'b',
    explanation: 'The FIB and adjacency table make lookups fast, usually in hardware.',
    tags: ['router'],
    objectives: ['np009:2.1'],
    difficulty: 'stretch',
  },
  {
    id: 'wr-own',
    type: 'single',
    prompt: 'A packet’s destination IP is the router’s own interface address. What happens?',
    options: [
      {
        id: 'a',
        label: 'The router forwards it',
      },
      {
        id: 'b',
        label: 'The router processes it itself (e.g. answers the ping)',
      },
      {
        id: 'c',
        label: 'The router drops it',
      },
      {
        id: 'd',
        label: 'The router floods it',
      },
    ],
    answer: 'b',
    explanation: 'Local (L) routes mark the router’s own addresses; such packets are delivered locally.',
    tags: ['router'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
];
