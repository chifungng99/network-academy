import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 05-ethernet-arp/local-vs-remote. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'lvr-remote-next-hop',
    type: 'single',
    prompt:
      'A host is configured 172.16.5.20/24 with default gateway 172.16.5.1. It sends a packet to 172.16.6.9. What is the packet’s next hop?',
    options: [
      { id: 'a', label: '172.16.6.9, directly' },
      { id: 'b', label: '172.16.5.1, the default gateway' },
      { id: 'c', label: '172.16.6.1' },
      { id: 'd', label: 'The packet is broadcast to 172.16.5.255' },
    ],
    answer: 'b',
    explanation:
      '172.16.6.9 AND 255.255.255.0 = 172.16.6.0, which is not the host’s network (172.16.5.0), so the packet goes to the default gateway.',
    tags: ['local-vs-remote'],
    objectives: ['ccna2:1.3', 'np009:1.7'],
    difficulty: 'foundation',
  },
  {
    id: 'lvr-local-next-hop',
    type: 'single',
    prompt: 'The same host (172.16.5.20/24) sends a packet to 172.16.5.200. What does it ARP for?',
    options: [
      { id: 'a', label: '172.16.5.200' },
      { id: 'b', label: '172.16.5.1' },
      { id: 'c', label: 'Nothing — local traffic does not need ARP' },
    ],
    answer: 'a',
    explanation:
      'Same network, so the destination itself is the next hop. Local delivery still needs the destination’s MAC address, so it needs ARP.',
    tags: ['local-vs-remote', 'arp'],
    difficulty: 'foundation',
  },
  {
    id: 'lvr-gateway-subnet',
    type: 'single',
    prompt: 'Which statement about a host’s default gateway is true?',
    options: [
      {
        id: 'a',
        label: 'It must be an address in the host’s own subnet',
        why: 'Correct — the host must reach it directly with a frame.',
      },
      {
        id: 'b',
        label: 'It must be the first usable address of the subnet (.1)',
        why: 'Common convention, not a requirement.',
      },
      { id: 'c', label: 'It can be any reachable router on the internet' },
      { id: 'd', label: 'It is only used for traffic to the internet, not to other internal subnets' },
    ],
    answer: 'a',
    explanation:
      'The gateway is the router interface on the host’s own subnet. Any off-subnet destination — internal or internet — is sent to it.',
    tags: ['local-vs-remote'],
    objectives: ['ccna2:1.6'],
    difficulty: 'foundation',
  },
  {
    id: 'lvr-fields-change',
    type: 'multi',
    prompt:
      'A router forwards a packet from one Ethernet link to another (no NAT). Which fields are different in the outgoing frame? Select all that apply.',
    options: [
      { id: 'smac', label: 'Source MAC address' },
      { id: 'dmac', label: 'Destination MAC address' },
      { id: 'sip', label: 'Source IP address' },
      { id: 'dip', label: 'Destination IP address' },
      { id: 'ttl', label: 'TTL' },
      { id: 'csum', label: 'IP header checksum' },
    ],
    answer: ['smac', 'dmac', 'ttl', 'csum'],
    explanation:
      'The router builds a new frame (its exit interface MAC → next hop’s MAC) and decrements the TTL, which forces the header checksum to be recalculated. The IP addresses are end-to-end and do not change.',
    tags: ['routing', 'ethernet'],
    objectives: ['ccna2:3.1', 'np009:2.1'],
    difficulty: 'core',
  },
  {
    id: 'lvr-ttl-input',
    type: 'input',
    prompt:
      'A router receives a packet with TTL 64 for a directly connected destination and forwards it. What is the TTL in the forwarded packet?',
    placeholder: 'number',
    accept: ['63'],
    format: 'number',
    explanation: 'Each router decrements TTL by exactly 1 when forwarding.',
    tags: ['routing'],
    difficulty: 'foundation',
  },
  {
    id: 'lvr-ttl-hops',
    type: 'single',
    prompt:
      'You ping a Linux server and get “Reply from 10.20.30.40: bytes=32 time=3ms TTL=61”. Roughly how many routers are on the path back to you?',
    options: [
      { id: 'a', label: '1' },
      { id: 'b', label: '3' },
      { id: 'c', label: '67' },
      { id: 'd', label: 'It cannot be estimated' },
    ],
    answer: 'b',
    explanation:
      'Linux starts at TTL 64; 64 − 61 = 3 routers decremented it on the way back. (An estimate: the return path can differ from the outbound one, and some systems use other defaults.)',
    tags: ['troubleshooting', 'routing'],
    objectives: ['np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'lvr-net-unreachable',
    type: 'single',
    prompt:
      'A user pastes: “Reply from 10.1.1.1: Destination net unreachable.” They were pinging 10.200.5.5. What is the most accurate interpretation?',
    options: [
      { id: 'a', label: '10.200.5.5 is switched off' },
      { id: 'b', label: 'The router at 10.1.1.1 has no route to 10.200.5.5’s network' },
      { id: 'c', label: 'The user’s PC has no default gateway' },
      { id: 'd', label: 'A firewall on 10.200.5.5 blocked the ping' },
    ],
    answer: 'b',
    explanation:
      'The message came from 10.1.1.1, not from the destination: that router could not find a route and said so with ICMP Destination Unreachable (net unreachable). Start with that router’s routing table.',
    tags: ['troubleshooting', 'routing'],
    objectives: ['ccna2:3.1', 'np009:5.5'],
    difficulty: 'core',
  },
  {
    id: 'lvr-asymmetric',
    type: 'single',
    prompt:
      'Pings from a workstation to a newly built server time out. A packet capture on the server shows the echo requests arriving, but no replies leaving the network interface. Which is the most likely cause?',
    options: [
      { id: 'a', label: 'The workstation’s default gateway is wrong' },
      {
        id: 'b',
        label: 'The server has no default gateway (or a wrong one), so it cannot send replies off its subnet',
      },
      { id: 'c', label: 'The switch is dropping broadcasts' },
      { id: 'd', label: 'The workstation’s ARP cache is full' },
    ],
    answer: 'b',
    explanation:
      'The requests arrive, so the outbound path (including the workstation’s gateway) works. The server builds replies but cannot send them off-subnet: a missing or wrong default gateway (or a missing return route) is the classic cause. A host firewall blocking ICMP is the other common possibility.',
    tags: ['troubleshooting', 'local-vs-remote'],
    objectives: ['ccna2:1.6', 'np009:5.3'],
    difficulty: 'core',
  },
  {
    id: 'lvr-router-order',
    type: 'order',
    prompt: 'Put the router’s forwarding steps in order.',
    items: [
      { id: 'accept', label: 'Accept the frame addressed to the ingress interface’s MAC' },
      { id: 'decap', label: 'Remove the Ethernet header and read the destination IP' },
      { id: 'lookup', label: 'Find the longest matching route and decrement the TTL' },
      { id: 'arp', label: 'Resolve the next hop’s MAC on the exit interface (ARP if needed)' },
      { id: 'send', label: 'Build a new frame and send it out of the exit interface' },
    ],
    answer: ['accept', 'decap', 'lookup', 'arp', 'send'],
    explanation:
      'Layer 2 in, up to Layer 3 for the decision, then back down to Layer 2 with new addressing for the next link.',
    tags: ['routing'],
    difficulty: 'foundation',
  },
  {
    id: 'lvr-lpm-preview',
    type: 'single',
    prompt:
      'A router’s table contains: C 10.1.1.0/24 (Gi0/0), S 10.1.0.0/16 via 10.2.2.2, S* 0.0.0.0/0 via 203.0.113.1. Which route does it use for a packet to 10.1.1.77?',
    options: [
      { id: 'a', label: 'C 10.1.1.0/24 — the longest (most specific) match' },
      { id: 'b', label: 'S 10.1.0.0/16 — static routes are preferred' },
      { id: 'c', label: 'S* 0.0.0.0/0 — the default route' },
      { id: 'd', label: 'All three, load-balanced' },
    ],
    answer: 'a',
    explanation:
      'All three contain 10.1.1.77, and the most specific prefix (/24) wins. Administrative distance only breaks ties between routes to the same prefix (covered fully in Module 09).',
    tags: ['routing'],
    objectives: ['ccna2:3.1'],
    difficulty: 'stretch',
  },
  {
    id: 'lvr-consultant-segmentation',
    type: 'single',
    prompt:
      'A client says its user network (10.10.0.0/16) and server network (10.20.0.0/16) are “segmented because they are different subnets”. The core switch routes between them with no ACLs. What is the most accurate assessment?',
    options: [
      { id: 'a', label: 'Segmented — routers block traffic between subnets by default' },
      {
        id: 'b',
        label:
          'Not meaningfully segmented — the routing device forwards everything; segmentation needs filtering at that boundary',
      },
      { id: 'c', label: 'Segmented, because broadcast traffic cannot cross between them' },
      { id: 'd', label: 'Cannot be assessed without knowing the VLAN numbers' },
    ],
    answer: 'b',
    explanation:
      'Separate subnets contain broadcasts, but a router forwards any routable traffic by default. Security segmentation requires a policy enforced at the routed boundary: ACLs or a firewall permitting only required flows.',
    tags: ['segmentation', 'routing'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
];
