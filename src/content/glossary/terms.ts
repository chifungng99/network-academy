import type { z } from 'zod';
import type { glossaryTerm } from '../schema';

type Term = z.input<typeof glossaryTerm>;

/** Glossary. Definitions are written for a beginner; each spells out its acronym. Keep alphabetical by id. */
export const terms: Term[] = [
  {
    id: 'arp',
    term: 'ARP',
    expansion: 'Address Resolution Protocol',
    definition:
      'Finds the MAC address that belongs to an IPv4 address on the local network, by broadcasting a request and receiving a unicast reply. Defined in RFC 826.',
    seeAlso: ['mac-address', 'arp-spoofing'],
  },
  {
    id: 'arp-spoofing',
    term: 'ARP spoofing',
    definition:
      'An attack in which a device sends forged ARP replies so that others associate the attacker’s MAC address with someone else’s IP address — typically the default gateway — putting the attacker on-path. Also called ARP poisoning.',
    seeAlso: ['arp', 'dai'],
  },
  {
    id: 'broadcast',
    term: 'Broadcast',
    definition:
      'A message sent to every device in a broadcast domain. At Layer 2 the broadcast MAC address is ff:ff:ff:ff:ff:ff.',
    seeAlso: ['broadcast-domain', 'unicast'],
  },
  {
    id: 'broadcast-domain',
    term: 'Broadcast domain',
    definition:
      'The set of devices that receive each other’s Layer 2 broadcasts. Switches extend a broadcast domain; routers (and VLAN boundaries) end it. Usually one broadcast domain = one VLAN = one IP subnet.',
    seeAlso: ['broadcast', 'vlan'],
  },
  {
    id: 'dai',
    term: 'DAI',
    expansion: 'Dynamic ARP Inspection',
    definition:
      'A switch security feature that validates ARP messages on untrusted ports against the DHCP snooping binding table and drops forged ones.',
    seeAlso: ['arp-spoofing'],
  },
  {
    id: 'default-gateway',
    term: 'Default gateway',
    definition:
      'The router a host sends packets to when the destination is not on its own subnet. The host must be able to reach the gateway directly, so the gateway’s address is always on the host’s own subnet.',
    seeAlso: ['subnet-mask'],
  },
  {
    id: 'encapsulation',
    term: 'Encapsulation',
    definition:
      'Wrapping data in the header (and sometimes trailer) of each protocol layer on the way down the stack: data → segment → packet → frame → bits. The receiver reverses it (decapsulation).',
  },
  {
    id: 'ethertype',
    term: 'EtherType',
    definition:
      'A 2-byte field in an Ethernet frame that identifies the protocol carried inside: 0x0800 = IPv4, 0x0806 = ARP, 0x86DD = IPv6, 0x8100 = 802.1Q VLAN tag.',
  },
  {
    id: 'fcs',
    term: 'FCS',
    expansion: 'Frame Check Sequence',
    definition:
      'A 4-byte CRC-32 at the end of every Ethernet frame. The receiver recomputes it and silently discards frames that don’t match (counted as CRC errors).',
  },
  {
    id: 'flooding',
    term: 'Flooding',
    definition:
      'A switch sending a frame out of every port in the VLAN except the one it arrived on. Happens for broadcasts, multicasts (without snooping) and unknown unicast destinations.',
    seeAlso: ['mac-address-table'],
  },
  {
    id: 'icmp',
    term: 'ICMP',
    expansion: 'Internet Control Message Protocol',
    definition:
      'Carries control and error messages for IP — echo request/reply (ping), destination unreachable, time exceeded (traceroute). Runs directly inside IP (protocol 1); it has no ports.',
  },
  {
    id: 'ip-address',
    term: 'IP address',
    expansion: 'Internet Protocol address',
    definition:
      'A logical Layer 3 address identifying an interface on an IP network. IPv4 addresses are 32 bits, written as four decimal octets (e.g. 192.168.10.20). Combined with a subnet mask it identifies both the network and the host.',
  },
  {
    id: 'mac-address',
    term: 'MAC address',
    expansion: 'Media Access Control address',
    definition:
      'A 48-bit Layer 2 address assigned to a network interface by its manufacturer, written as six hex bytes (e.g. 00:1a:a0:10:00:14). Only meaningful on the local link — it is replaced at every router hop.',
    seeAlso: ['arp'],
  },
  {
    id: 'mac-address-table',
    term: 'MAC address table',
    definition:
      'A switch’s table of which MAC address was last seen on which port (and VLAN). Built by learning source addresses; used to forward frames by destination address. Also called the CAM table.',
    seeAlso: ['flooding'],
  },
  {
    id: 'nic',
    term: 'NIC',
    expansion: 'Network Interface Card',
    definition:
      'The hardware (or virtual) interface that connects a device to a network. It has the MAC address and, by default, only passes up frames addressed to that MAC, broadcast, or joined multicast groups.',
  },
  {
    id: 'osi-model',
    term: 'OSI model',
    expansion: 'Open Systems Interconnection model',
    definition:
      'A seven-layer reference model for describing network functions: Physical, Data link, Network, Transport, Session, Presentation, Application.',
  },
  {
    id: 'subnet-mask',
    term: 'Subnet mask',
    definition:
      'A 32-bit value marking which bits of an IPv4 address are the network portion (1s) and which are the host portion (0s), e.g. 255.255.255.0 = /24.',
    seeAlso: ['default-gateway'],
  },
  {
    id: 'switch',
    term: 'Switch',
    definition:
      'A Layer 2 device that forwards Ethernet frames between ports based on destination MAC address, learning addresses as frames arrive.',
    seeAlso: ['mac-address-table'],
  },
  {
    id: 'ttl',
    term: 'TTL',
    expansion: 'Time To Live',
    definition:
      'An IPv4 header field decremented by 1 at every router; the packet is discarded at 0. Prevents packets looping forever. Windows starts at 128; Linux and macOS at 64.',
  },
  {
    id: 'unicast',
    term: 'Unicast',
    definition: 'A message sent to exactly one destination.',
    seeAlso: ['broadcast'],
  },
  {
    id: 'vlan',
    term: 'VLAN',
    expansion: 'Virtual Local Area Network',
    definition:
      'A logically separate Layer 2 network (broadcast domain) created on switches, so one physical switch can host several isolated networks.',
    seeAlso: ['broadcast-domain'],
  },
  {
    id: 'administrative-distance',
    term: 'Administrative distance',
    definition:
      'A router’s measure of trust in a route’s source (lower is better): 0 connected, 1 static, 110 OSPF, 20 external BGP on Cisco. Only used to choose between routes to the same prefix.',
    seeAlso: ['longest-prefix-match', 'routing-table'],
  },
  {
    id: 'default-route',
    term: 'Default route',
    definition:
      'The route 0.0.0.0/0, which matches every destination and is used when nothing more specific does. Cisco calls it the gateway of last resort.',
    seeAlso: ['routing-table'],
  },
  {
    id: 'longest-prefix-match',
    term: 'Longest prefix match',
    definition:
      'The rule routers use to choose a route: of all routes containing the destination address, the one with the longest prefix (most specific, e.g. /24 over /16) wins.',
    seeAlso: ['routing-table', 'administrative-distance'],
  },
  {
    id: 'next-hop',
    term: 'Next hop',
    definition:
      'The next device a packet is handed to on its way to the destination: the destination itself if it is on a directly connected network, otherwise a router. Frames are addressed to the next hop’s MAC address.',
    seeAlso: ['default-gateway'],
  },
  {
    id: 'router',
    term: 'Router',
    definition:
      'A Layer 3 device that connects different IP networks. It forwards packets based on their destination IP address and its routing table, decrementing the TTL and building a new frame for each link.',
    seeAlso: ['routing-table', 'default-gateway'],
  },
  {
    id: 'routing-table',
    term: 'Routing table',
    definition:
      'A router’s (or host’s) list of known destination networks, each with how to reach it: directly connected, or via a next-hop router, plus administrative distance and metric.',
    seeAlso: ['longest-prefix-match', 'default-route'],
  },
];
