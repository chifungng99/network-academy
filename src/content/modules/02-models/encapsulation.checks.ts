import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 02-models/encapsulation. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'enc-order',
    type: 'order',
    prompt: 'A host sends an HTTP request. Order the headers as they are added.',
    items: [
      {
        id: 'ip',
        label: 'IP header',
      },
      {
        id: 'eth',
        label: 'Ethernet header and FCS',
      },
      {
        id: 'tcp',
        label: 'TCP header',
      },
      {
        id: 'http',
        label: 'HTTP data',
      },
    ],
    answer: ['http', 'tcp', 'ip', 'eth'],
    explanation:
      'Encapsulation starts at the top: the application’s data gets a TCP header, then an IP header, then the Ethernet header and FCS.',
    tags: ['encapsulation'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'enc-outer',
    type: 'single',
    prompt: 'Which header does a receiving device read first?',
    options: [
      {
        id: 'a',
        label: 'The application header',
      },
      {
        id: 'b',
        label: 'The TCP header',
      },
      {
        id: 'c',
        label: 'The IP header',
      },
      {
        id: 'd',
        label: 'The Ethernet header',
      },
    ],
    answer: 'd',
    explanation: 'The last header added is the outermost, so it is read first on the way up.',
    tags: ['encapsulation'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'enc-switch',
    type: 'single',
    prompt: 'How far up the stack does a Layer 2 switch go to forward a frame?',
    options: [
      {
        id: 'a',
        label: 'Layer 1',
      },
      {
        id: 'b',
        label: 'Layer 2',
      },
      {
        id: 'c',
        label: 'Layer 3',
      },
      {
        id: 'd',
        label: 'Layer 4',
      },
    ],
    answer: 'b',
    explanation: 'It reads the destination MAC address in the Ethernet header and nothing above.',
    tags: ['encapsulation', 'switching'],
    objectives: ['np009:1.1'],
    difficulty: 'foundation',
  },
  {
    id: 'enc-router-changes',
    type: 'multi',
    prompt:
      'A router forwards a packet between two Ethernet networks (no NAT). Which change? Select all that apply.',
    options: [
      {
        id: 'eth',
        label: 'The whole Ethernet header and FCS',
      },
      {
        id: 'ttl',
        label: 'The IP TTL',
      },
      {
        id: 'ipcs',
        label: 'The IP header checksum',
      },
      {
        id: 'ips',
        label: 'The IP source and destination addresses',
      },
      {
        id: 'tcp',
        label: 'The TCP header',
      },
    ],
    answer: ['eth', 'ttl', 'ipcs'],
    explanation:
      'The router builds a new frame and decrements the TTL (so the checksum changes). Addresses and the TCP header are untouched.',
    tags: ['encapsulation', 'routing'],
    objectives: ['ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'enc-ethertype',
    type: 'single',
    prompt: 'An Ethernet frame has EtherType 0x0806. What is inside?',
    options: [
      {
        id: 'a',
        label: 'An IPv4 packet',
      },
      {
        id: 'b',
        label: 'An ARP message',
      },
      {
        id: 'c',
        label: 'An IPv6 packet',
      },
      {
        id: 'd',
        label: 'A VLAN tag',
      },
    ],
    answer: 'b',
    explanation: '0x0806 is ARP. 0x0800 is IPv4, 0x86DD is IPv6 and 0x8100 marks an 802.1Q tag.',
    tags: ['encapsulation', 'ethernet'],
    difficulty: 'core',
  },
  {
    id: 'enc-protocol',
    type: 'single',
    prompt: 'The IPv4 Protocol field is 17. Which header comes next?',
    options: [
      {
        id: 'a',
        label: 'TCP',
      },
      {
        id: 'b',
        label: 'UDP',
      },
      {
        id: 'c',
        label: 'ICMP',
      },
      {
        id: 'd',
        label: 'Ethernet',
      },
    ],
    answer: 'b',
    explanation: 'Protocol numbers: 1 = ICMP, 6 = TCP, 17 = UDP.',
    tags: ['encapsulation', 'ip'],
    difficulty: 'core',
  },
  {
    id: 'enc-demux',
    type: 'single',
    prompt: 'What do the EtherType, the IP Protocol field and port numbers have in common?',
    options: [
      {
        id: 'a',
        label: 'They are all encrypted',
      },
      {
        id: 'b',
        label: 'Each tells the receiver which protocol or application gets the payload next',
      },
      {
        id: 'c',
        label: 'They are all addresses of routers',
      },
      {
        id: 'd',
        label: 'They are only used by switches',
      },
    ],
    answer: 'b',
    explanation:
      'They let one interface carry many protocols and applications — demultiplexing on the way up the stack.',
    tags: ['encapsulation'],
    difficulty: 'core',
  },
  {
    id: 'enc-hop',
    type: 'single',
    prompt: 'Why are MAC addresses described as “hop by hop” and IP addresses as “end to end”?',
    options: [
      {
        id: 'a',
        label: 'MAC addresses are longer',
      },
      {
        id: 'b',
        label:
          'Each router builds a new Ethernet header for the next link, but leaves the IP addresses as they are',
      },
      {
        id: 'c',
        label: 'IP addresses change at each switch',
      },
      {
        id: 'd',
        label: 'MAC addresses are only used on the internet',
      },
    ],
    answer: 'b',
    explanation:
      'Data link delivery covers one link at a time; the network layer’s addresses identify the two ends of the whole journey.',
    tags: ['encapsulation'],
    objectives: ['np009:1.1', 'ccna2:3.1'],
    difficulty: 'core',
  },
  {
    id: 'enc-ping',
    type: 'single',
    prompt: 'Why does a ping only go up to Layer 3 at the destination?',
    options: [
      {
        id: 'a',
        label: 'ICMP is carried directly in IP, with no transport header',
      },
      {
        id: 'b',
        label: 'Ping is blocked above Layer 3',
      },
      {
        id: 'c',
        label: 'Routers remove the higher layers',
      },
      {
        id: 'd',
        label: 'Ping uses UDP port 7',
      },
    ],
    answer: 'a',
    explanation:
      'ICMP is part of the network layer and has no ports. The destination’s IP layer hands it straight to ICMP.',
    tags: ['encapsulation', 'icmp'],
    difficulty: 'core',
  },
];
