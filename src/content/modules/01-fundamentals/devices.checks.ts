import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 01-fundamentals/devices. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'dv-switch',
    type: 'single',
    prompt: 'Which device forwards frames between devices on the same network using MAC addresses?',
    options: [
      {
        id: 'a',
        label: 'Router',
      },
      {
        id: 'b',
        label: 'Switch',
      },
      {
        id: 'c',
        label: 'Firewall',
      },
      {
        id: 'd',
        label: 'Modem',
      },
    ],
    answer: 'b',
    explanation: 'Switches learn MAC addresses per port and forward frames within a network.',
    tags: ['devices'],
    objectives: ['np009:1.2'],
    difficulty: 'foundation',
  },
  {
    id: 'dv-router',
    type: 'single',
    prompt: 'Which device connects different networks and forwards packets by IP address?',
    options: [
      {
        id: 'a',
        label: 'Hub',
      },
      {
        id: 'b',
        label: 'Switch',
      },
      {
        id: 'c',
        label: 'Router',
      },
      {
        id: 'd',
        label: 'Access point',
      },
    ],
    answer: 'c',
    explanation: 'Routers forward between networks using the routing table.',
    tags: ['devices'],
    objectives: ['np009:1.2'],
    difficulty: 'foundation',
  },
  {
    id: 'dv-hub',
    type: 'single',
    prompt: 'Why have switches replaced hubs?',
    options: [
      {
        id: 'a',
        label: 'Hubs are wireless',
      },
      {
        id: 'b',
        label:
          'A hub repeats every frame out of every port, so all devices share the bandwidth and see each other’s traffic',
      },
      {
        id: 'c',
        label: 'Hubs need IP addresses',
      },
      {
        id: 'd',
        label: 'Hubs only work with fibre',
      },
    ],
    answer: 'b',
    explanation: 'A switch sends each frame only where it needs to go, which is faster and more private.',
    tags: ['devices'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'dv-lb',
    type: 'single',
    prompt:
      'A busy website runs on six identical servers. Which device spreads incoming connections across them?',
    options: [
      {
        id: 'a',
        label: 'Load balancer',
      },
      {
        id: 'b',
        label: 'Wireless LAN controller',
      },
      {
        id: 'c',
        label: 'Hub',
      },
      {
        id: 'd',
        label: 'Modem',
      },
    ],
    answer: 'a',
    explanation: 'Load balancers distribute connections and stop sending to servers that fail health checks.',
    tags: ['devices'],
    objectives: ['np009:1.2'],
    difficulty: 'foundation',
  },
  {
    id: 'dv-wlc',
    type: 'single',
    prompt: 'What does a wireless LAN controller do?',
    options: [
      {
        id: 'a',
        label: 'Encrypts hard drives',
      },
      {
        id: 'b',
        label: 'Centrally manages many access points: configuration, roaming and security',
      },
      {
        id: 'c',
        label: 'Routes between ISPs',
      },
      {
        id: 'd',
        label: 'Assigns MAC addresses',
      },
    ],
    answer: 'b',
    explanation: 'A WLC lets you manage hundreds of APs as one system.',
    tags: ['devices', 'wireless'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'dv-ids-ips',
    type: 'single',
    prompt: 'What is the difference between an IDS and an IPS?',
    options: [
      {
        id: 'a',
        label: 'An IDS detects and alerts; an IPS sits in the traffic path and can block',
      },
      {
        id: 'b',
        label: 'They are the same',
      },
      {
        id: 'c',
        label: 'An IPS only works on wireless',
      },
      {
        id: 'd',
        label: 'An IDS routes traffic',
      },
    ],
    answer: 'a',
    explanation:
      'An intrusion detection system watches a copy of traffic; an intrusion prevention system is inline and can drop malicious packets.',
    tags: ['devices', 'security'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'dv-home',
    type: 'single',
    prompt: 'What is a typical home “router”?',
    options: [
      {
        id: 'a',
        label: 'Only a router',
      },
      {
        id: 'b',
        label: 'A router, switch, wireless access point, firewall and DHCP server in one box',
      },
      {
        id: 'c',
        label: 'A modem only',
      },
      {
        id: 'd',
        label: 'A hub',
      },
    ],
    answer: 'b',
    explanation:
      'Home gateways combine several functions; in an enterprise each is usually a separate device.',
    tags: ['devices'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
  {
    id: 'dv-layer3switch',
    type: 'single',
    prompt: 'What can a Layer 3 (multilayer) switch do that a Layer 2 switch can’t?',
    options: [
      {
        id: 'a',
        label: 'Forward by MAC address',
      },
      {
        id: 'b',
        label: 'Route between VLANs or subnets',
      },
      {
        id: 'c',
        label: 'Use Ethernet',
      },
      {
        id: 'd',
        label: 'Connect Wi-Fi clients',
      },
    ],
    answer: 'b',
    explanation: 'A multilayer switch also routes, in hardware, typically between VLANs inside a campus.',
    tags: ['devices'],
    objectives: ['np009:1.2'],
    difficulty: 'core',
  },
];
