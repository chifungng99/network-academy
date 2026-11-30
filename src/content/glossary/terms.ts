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
  {
    id: 'apipa',
    term: 'APIPA',
    expansion: 'Automatic Private IP Addressing',
    definition:
      'An address in 169.254.0.0/16 that a device gives itself when it cannot reach a DHCP server (RFC 3927 “link-local”). Seeing one almost always means DHCP failed.',
    seeAlso: ['private-address'],
  },
  {
    id: 'broadcast-address',
    term: 'Broadcast address',
    definition:
      'The last address in a subnet (all host bits set to 1), used to reach every host on that subnet. It cannot be assigned to a host. Example: 192.168.10.127 in 192.168.10.64/26.',
    seeAlso: ['network-address'],
  },
  {
    id: 'cgnat',
    term: 'CGNAT',
    expansion: 'Carrier-Grade NAT',
    definition:
      'NAT performed by an ISP so many customers share public addresses. Uses the shared range 100.64.0.0/10 (RFC 6598) between the customer and the ISP.',
    seeAlso: ['nat', 'private-address'],
  },
  {
    id: 'cidr',
    term: 'CIDR',
    expansion: 'Classless Inter-Domain Routing',
    definition:
      'Writing a mask as a prefix length (/24) and allocating addresses in blocks of any power-of-two size, instead of the old fixed Class A/B/C sizes. Introduced in 1993; current specification RFC 4632.',
    seeAlso: ['subnet-mask'],
  },
  {
    id: 'loopback',
    term: 'Loopback address',
    definition:
      'An address that refers to the device itself. 127.0.0.1 (in 127.0.0.0/8) in IPv4 and ::1 in IPv6. Traffic to it never leaves the host. On routers, a “loopback interface” is a virtual interface that is always up.',
  },
  {
    id: 'nat',
    term: 'NAT',
    expansion: 'Network Address Translation',
    definition:
      'Rewriting IP addresses (and usually ports) as packets pass through a router or firewall — typically so many devices with private addresses can share one public address. Covered in Module 14.',
    seeAlso: ['private-address'],
  },
  {
    id: 'network-address',
    term: 'Network address',
    definition:
      'The first address in a subnet (all host bits set to 0). It identifies the subnet itself — it appears in routing tables — and cannot be assigned to a host. Example: 192.168.10.64 in 192.168.10.64/26.',
    seeAlso: ['broadcast-address', 'subnet-mask'],
  },
  {
    id: 'octet',
    term: 'Octet',
    definition:
      'A group of 8 bits (one byte), holding values 0–255. An IPv4 address is four octets written in decimal and separated by dots.',
  },
  {
    id: 'private-address',
    term: 'Private address',
    definition:
      'An address from the RFC 1918 ranges — 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16 — which anyone may use internally but which are not routed on the public internet.',
    seeAlso: ['nat'],
  },
  {
    id: 'route-summarisation',
    term: 'Route summarisation',
    definition:
      'Advertising one shorter prefix that covers several longer ones (e.g. 172.16.4.0/22 instead of four /24s), to shrink routing tables and hide changes. Also called route aggregation or supernetting.',
    seeAlso: ['longest-prefix-match'],
  },
  {
    id: 'vlsm',
    term: 'VLSM',
    expansion: 'Variable-Length Subnet Masking',
    definition:
      'Dividing an address block into subnets of different sizes, each sized to its need, instead of equal subnets. Requires routing protocols that carry the mask with each route.',
    seeAlso: ['cidr'],
  },
  {
    id: 'wildcard-mask',
    term: 'Wildcard mask',
    definition:
      'The inverse of a subnet mask (0 = must match, 1 = ignore), e.g. 0.0.0.63 for /26. Used in Cisco ACLs and OSPF network statements.',
    seeAlso: ['subnet-mask'],
  },
  {
    id: 'dns',
    term: 'DNS',
    expansion: 'Domain Name System',
    definition:
      'The distributed directory that translates names such as www.example.com into IP addresses. Clients ask a recursive resolver, which follows referrals from the root, through the top-level domain, to the domain’s authoritative servers. Mostly UDP port 53.',
    seeAlso: ['dns-resolver', 'ttl'],
  },
  {
    id: 'dns-resolver',
    term: 'Recursive resolver',
    definition:
      'A DNS server that answers clients’ questions by doing the whole lookup on their behalf, and caches the answers for their TTL. Run by ISPs, organisations, or public services.',
    seeAlso: ['dns'],
  },
  {
    id: 'port',
    term: 'Port (TCP/UDP)',
    definition:
      'A 16-bit number that identifies an application on a host. Servers listen on well-known ports (HTTPS 443, DNS 53); clients use a random ephemeral port. Source IP, source port, destination IP and destination port identify a conversation.',
    seeAlso: ['tcp', 'udp'],
  },
  {
    id: 'tcp',
    term: 'TCP',
    expansion: 'Transmission Control Protocol',
    definition:
      'The connection-oriented transport protocol: a three-way handshake (SYN, SYN-ACK, ACK), sequence numbers and acknowledgements, retransmission and flow control give applications a reliable, ordered byte stream.',
    seeAlso: ['udp', 'port'],
  },
  {
    id: 'udp',
    term: 'UDP',
    expansion: 'User Datagram Protocol',
    definition:
      'The connectionless transport protocol: just ports, a length and a checksum. No handshake and no delivery guarantee, so it is fast and simple. Used by DNS, DHCP, VoIP and QUIC.',
    seeAlso: ['tcp', 'quic'],
  },
  {
    id: 'tls',
    term: 'TLS',
    expansion: 'Transport Layer Security',
    definition:
      'The protocol that encrypts and authenticates application traffic, most visibly HTTPS. TLS 1.3 agrees keys in one round trip; the server proves its identity with a certificate that chains to a trusted certificate authority.',
    seeAlso: ['https', 'sni', 'certificate'],
  },
  {
    id: 'https',
    term: 'HTTPS',
    definition: 'HTTP carried inside TLS, normally on TCP port 443 (or over QUIC for HTTP/3).',
    seeAlso: ['tls'],
  },
  {
    id: 'sni',
    term: 'SNI',
    expansion: 'Server Name Indication',
    definition:
      'The site name a client puts in the TLS ClientHello so a server hosting many sites can choose the right certificate. Sent in clear text unless Encrypted Client Hello (ECH) is used, so it reveals which site is being visited.',
    seeAlso: ['tls'],
  },
  {
    id: 'certificate',
    term: 'Certificate (X.509)',
    definition:
      'A signed document binding a public key to names such as www.example.com. Browsers accept it only if it is in date, matches the name, and chains to a root certificate authority they trust.',
    seeAlso: ['tls'],
  },
  {
    id: 'quic',
    term: 'QUIC',
    definition:
      'A transport protocol over UDP with TLS 1.3 built in. It sets up transport and encryption in one round trip, encrypts almost all of its headers, and carries independent streams. HTTP/3 runs over QUIC.',
    seeAlso: ['udp', 'tls'],
  },
  {
    id: 'tcp-ip-model',
    term: 'TCP/IP model',
    definition:
      'The layer model the internet is actually built on (RFC 1122): Link, Internet, Transport and Application. Often taught as five layers, splitting Link into Physical and Data link.',
    seeAlso: ['osi-model'],
  },
  {
    id: 'pdu',
    term: 'PDU',
    expansion: 'Protocol Data Unit',
    definition:
      'The unit of data at a given layer, made of that layer’s header (and trailer) plus its payload: data at the application layer, a segment (TCP) or datagram (UDP) at transport, a packet at network, a frame at data link, bits at physical.',
    seeAlso: ['encapsulation'],
  },
  {
    id: 'mtu',
    term: 'MTU',
    expansion: 'Maximum Transmission Unit',
    definition:
      'The largest packet a link can carry in one frame, not counting the frame’s own header. 1500 bytes on standard Ethernet, so a full-size frame is 1518 bytes (1522 with an 802.1Q tag).',
    seeAlso: ['pdu'],
  },
  {
    id: 'lan',
    term: 'LAN',
    expansion: 'Local Area Network',
    definition:
      'A network covering one building or site, owned and run by the organisation that uses it — usually Ethernet and Wi-Fi.',
    seeAlso: ['wan'],
  },
  {
    id: 'wan',
    term: 'WAN',
    expansion: 'Wide Area Network',
    definition:
      'A network connecting sites over long distances, usually over links leased from a service provider. The internet is the largest WAN.',
    seeAlso: ['lan'],
  },
  {
    id: 'bandwidth',
    term: 'Bandwidth',
    definition:
      'The maximum rate a link can carry, in bits per second (e.g. 1 Gb/s). It is capacity, not speed of travel.',
    seeAlso: ['throughput', 'latency'],
  },
  {
    id: 'throughput',
    term: 'Throughput',
    definition:
      'The rate actually achieved for a transfer, after protocol overhead, congestion, loss and window limits. Always at most the bandwidth.',
    seeAlso: ['bandwidth'],
  },
  {
    id: 'latency',
    term: 'Latency',
    definition:
      'How long data takes to get from one end to the other (one-way), or there and back (round-trip time, RTT). Set mostly by distance and queueing, not by bandwidth.',
    seeAlso: ['jitter', 'bandwidth'],
  },
  {
    id: 'jitter',
    term: 'Jitter',
    definition:
      'Variation in delay from one packet to the next. Real-time voice and video suffer most; they use buffers to smooth it out.',
    seeAlso: ['latency'],
  },
  {
    id: 'multicast',
    term: 'Multicast',
    definition:
      'Delivery from one sender to a group of interested receivers. IPv4 multicast addresses are 224.0.0.0/4; hosts join groups with IGMP.',
    seeAlso: ['broadcast', 'anycast', 'unicast'],
  },
  {
    id: 'anycast',
    term: 'Anycast',
    definition:
      'One address configured on several servers in different places; routing delivers each packet to the nearest one. Used by DNS and CDNs.',
    seeAlso: ['multicast', 'unicast'],
  },
  {
    id: 'firewall',
    term: 'Firewall',
    definition:
      'A device or software that allows or blocks traffic according to rules — by address and port, by connection state, or by application.',
    seeAlso: ['router'],
  },
  {
    id: 'access-point',
    term: 'Access point (AP)',
    definition:
      'A device that connects Wi-Fi clients to the wired network, bridging 802.11 frames onto Ethernet.',
    seeAlso: ['switch'],
  },
  {
    id: 'topology',
    term: 'Topology',
    definition:
      'The shape of a network. The physical topology is how devices are cabled; the logical topology is how data actually flows between them.',
    seeAlso: ['lan'],
  },
  {
    id: 'twisted-pair',
    term: 'Twisted pair',
    definition:
      'Copper cable of four twisted wire pairs (Cat5e, Cat6, Cat6a…). Twisting cancels interference. Unshielded (UTP) is standard; shielded variants (F/UTP, S/FTP) resist interference better. 100 m maximum channel for BASE-T Ethernet.',
    seeAlso: ['fibre-optic'],
  },
  {
    id: 'fibre-optic',
    term: 'Fibre-optic cable',
    definition:
      'Glass fibre that carries light. Multimode (50 µm core, OM3/OM4) is cheaper and for shorter runs inside buildings; single-mode (9 µm core, OS2) reaches kilometres. Immune to electrical interference.',
    seeAlso: ['twisted-pair', 'transceiver'],
  },
  {
    id: 'transceiver',
    term: 'Transceiver (SFP)',
    definition:
      'A plug-in module that turns a switch port into a specific medium and reach: SFP (1G), SFP+ (10G), SFP28 (25G), QSFP+ (40G), QSFP28 (100G). The optics at both ends of a fibre must match.',
    seeAlso: ['fibre-optic'],
  },
  {
    id: 'poe',
    term: 'PoE',
    expansion: 'Power over Ethernet',
    definition:
      'Delivering DC power to devices such as phones, access points and cameras over the same twisted-pair cable as data: 802.3af (15.4 W), 802.3at PoE+ (30 W), 802.3bt (60 W and 90 W at the switch).',
    seeAlso: ['twisted-pair'],
  },
  {
    id: 'auto-negotiation',
    term: 'Auto-negotiation',
    definition:
      'How two Ethernet ports agree on the best common speed and duplex. If one side is forced and the other negotiates, the negotiating side can detect the speed but must assume half duplex — the usual cause of duplex mismatches.',
    seeAlso: ['duplex'],
  },
  {
    id: 'duplex',
    term: 'Duplex',
    definition:
      'Whether a link can send and receive at the same time (full duplex) or must take turns, detecting collisions (half duplex). Switched Ethernet is full duplex; half duplex survives in mismatches and legacy hubs.',
    seeAlso: ['auto-negotiation'],
  },
  {
    id: 'crc',
    term: 'CRC error',
    definition:
      'A frame whose Frame Check Sequence doesn’t match its contents — it was damaged in transit. Climbing CRC errors point to a bad cable, connector, transceiver or interference, or to a duplex mismatch (on the full-duplex side).',
    seeAlso: ['fcs'],
  },
  {
    id: 'ipv6',
    term: 'IPv6',
    expansion: 'Internet Protocol version 6',
    definition:
      'The successor to IPv4, with 128-bit addresses written in hexadecimal (e.g. 2001:db8::1). Subnets are normally /64. No broadcast; Neighbor Discovery replaces ARP; hosts can configure themselves with SLAAC.',
    seeAlso: ['slaac', 'ndp'],
  },
  {
    id: 'link-local',
    term: 'Link-local address',
    definition:
      'An IPv6 address in fe80::/10 that every interface creates for itself. It works only on the local link and is never routed; routers use theirs as the default-gateway address.',
    seeAlso: ['ipv6'],
  },
  {
    id: 'slaac',
    term: 'SLAAC',
    expansion: 'Stateless Address Autoconfiguration',
    definition:
      'IPv6 hosts building their own address from the /64 prefix in a Router Advertisement plus an interface ID they choose, then checking it with Duplicate Address Detection. No server keeps a record.',
    seeAlso: ['ndp', 'dad'],
  },
  {
    id: 'ndp',
    term: 'NDP',
    expansion: 'Neighbor Discovery Protocol',
    definition:
      'The ICMPv6 messages that replace ARP and router discovery in IPv6: Router Solicitation/Advertisement, Neighbor Solicitation/Advertisement and Redirect.',
    seeAlso: ['slaac', 'solicited-node'],
  },
  {
    id: 'dad',
    term: 'DAD',
    expansion: 'Duplicate Address Detection',
    definition:
      'Before using a new IPv6 address, a host sends a Neighbor Solicitation for it from :: — if anyone answers, the address is already taken and is not used.',
    seeAlso: ['ndp'],
  },
  {
    id: 'solicited-node',
    term: 'Solicited-node multicast',
    definition:
      'The IPv6 multicast group ff02::1:ffXX:XXXX built from the last 24 bits of an address. Neighbor Solicitations go to it, so only the target (and rare look-alikes) process them — unlike an ARP broadcast.',
    seeAlso: ['ndp'],
  },
  {
    id: 'eui-64',
    term: 'Modified EUI-64',
    definition:
      'Forming a 64-bit IPv6 interface ID from a 48-bit MAC: insert ff:fe in the middle and flip the seventh bit. Predictable and trackable, so most clients now use random interface IDs instead.',
    seeAlso: ['slaac'],
  },
  {
    id: 'ra-guard',
    term: 'RA Guard',
    definition:
      'A switch feature (RFC 6105) that drops Router Advertisements arriving on ports where no router should be, blocking rogue-RA attacks.',
    seeAlso: ['ndp'],
  },
  {
    id: 'access-port',
    term: 'Access port',
    definition:
      'A switch port that belongs to one VLAN and sends and receives untagged frames — the normal port for a PC, printer or phone.',
    seeAlso: ['trunk', 'vlan'],
  },
  {
    id: 'trunk',
    term: 'Trunk',
    definition:
      'A switch link that carries many VLANs at once, marking each frame with an 802.1Q tag (except the native VLAN). Used between switches, and to routers and servers that understand tags.',
    seeAlso: ['access-port', 'native-vlan'],
  },
  {
    id: 'native-vlan',
    term: 'Native VLAN',
    definition:
      'The VLAN whose frames cross an 802.1Q trunk untagged (VLAN 1 by default). Both ends must agree; best practice is an unused VLAN with no hosts, to block double-tagging attacks.',
    seeAlso: ['trunk'],
  },
  {
    id: 'router-on-a-stick',
    term: 'Router-on-a-stick',
    definition:
      'Inter-VLAN routing over a single trunk to a router, using one subinterface per VLAN (encapsulation dot1q <vlan>). Simple, but all routed traffic shares one link.',
    seeAlso: ['svi', 'trunk'],
  },
  {
    id: 'svi',
    term: 'SVI',
    expansion: 'Switch Virtual Interface',
    definition:
      'A virtual Layer 3 interface for a VLAN on a multilayer switch (interface vlan 10), used as the VLAN’s default gateway for fast inter-VLAN routing.',
    seeAlso: ['router-on-a-stick'],
  },
  {
    id: 'port-security',
    term: 'Port security',
    definition:
      'A switch feature that limits which, and how many, MAC addresses may use a port, with a violation action of shutdown (err-disable), restrict or protect.',
    seeAlso: ['err-disabled'],
  },
  {
    id: 'err-disabled',
    term: 'Err-disabled',
    definition:
      'A port state in which a Cisco switch has shut a port down because of an error or policy violation (port security, BPDU guard…). It stays down until re-enabled or automatic recovery is configured.',
    seeAlso: ['port-security'],
  },
  {
    id: 'cdp-lldp',
    term: 'CDP / LLDP',
    expansion: 'Cisco Discovery Protocol / Link Layer Discovery Protocol',
    definition:
      'Layer 2 protocols in which devices announce their name, model, port, addresses and capabilities to directly connected neighbours. CDP is Cisco’s; LLDP (IEEE 802.1AB) is the vendor-neutral standard.',
    seeAlso: ['switch'],
  },
  {
    id: 'voice-vlan',
    term: 'Voice VLAN',
    definition:
      'A second VLAN on an access port for an IP phone: the phone tags its voice traffic for the voice VLAN, while the PC plugged into the phone sends untagged frames in the data VLAN.',
    seeAlso: ['vlan'],
  },
  {
    id: 'stp',
    term: 'STP',
    expansion: 'Spanning Tree Protocol',
    definition:
      'IEEE 802.1D: switches exchange BPDUs, elect a root bridge and block redundant ports so that a Layer 2 network with redundant links has no loops. Cisco runs one instance per VLAN (PVST+).',
    seeAlso: ['bpdu', 'root-bridge', 'rstp', 'broadcast-storm'],
  },
  {
    id: 'bpdu',
    term: 'BPDU',
    expansion: 'Bridge Protocol Data Unit',
    definition:
      'Bridge Protocol Data Unit: the spanning-tree message, sent to the bridge group address 01:80:c2:00:00:00. It carries the root bridge ID, the sender’s cost to the root, its bridge ID and port ID.',
    seeAlso: ['stp'],
  },
  {
    id: 'root-bridge',
    term: 'Root bridge',
    definition:
      'The switch at the centre of a spanning tree: the one with the lowest bridge ID (priority, then MAC address). All its ports are designated; every other switch has one root port, its best path to the root.',
    seeAlso: ['stp', 'bridge-id'],
  },
  {
    id: 'bridge-id',
    term: 'Bridge ID',
    definition:
      'A switch’s spanning-tree identity: a priority (a multiple of 4096, default 32768, plus the VLAN number on Cisco switches) followed by its MAC address. Lower is better.',
    seeAlso: ['root-bridge'],
  },
  {
    id: 'rstp',
    term: 'RSTP',
    expansion: 'Rapid Spanning Tree Protocol',
    definition:
      'IEEE 802.1w, now part of 802.1D-2004: spanning tree that converges in about a second using a proposal/agreement handshake instead of timers, with alternate and backup port roles. Cisco runs it per VLAN as Rapid PVST+.',
    seeAlso: ['stp', 'portfast'],
  },
  {
    id: 'portfast',
    term: 'PortFast',
    definition:
      'Marks a switch port as an edge port (to an end device) so it skips the spanning-tree listening and learning states and forwards immediately. Usually combined with BPDU guard.',
    seeAlso: ['bpdu-guard', 'stp'],
  },
  {
    id: 'bpdu-guard',
    term: 'BPDU guard',
    definition:
      'Err-disables an edge port as soon as a BPDU arrives on it — stops anyone plugging a switch into a port meant for a PC.',
    seeAlso: ['portfast', 'root-guard', 'err-disabled'],
  },
  {
    id: 'root-guard',
    term: 'Root guard',
    definition:
      'Prevents a port from becoming a root port: if superior BPDUs arrive, the port is blocked (root-inconsistent) until they stop. Protects the choice of root bridge.',
    seeAlso: ['bpdu-guard', 'root-bridge'],
  },
  {
    id: 'broadcast-storm',
    term: 'Broadcast storm',
    definition:
      'Broadcast frames circulating endlessly — and multiplying — around a Layer 2 loop. Ethernet has no TTL, so a storm continues until the loop is broken, saturating links and switch CPUs.',
    seeAlso: ['stp'],
  },
  {
    id: 'etherchannel',
    term: 'EtherChannel (link aggregation)',
    definition:
      'Several parallel physical links bundled into one logical link (a port-channel) for more bandwidth and redundancy. Spanning tree sees one port; traffic is spread per flow by a hash. Negotiated with LACP or PAgP, or forced on.',
    seeAlso: ['lacp'],
  },
  {
    id: 'lacp',
    term: 'LACP',
    expansion: 'Link Aggregation Control Protocol',
    definition:
      'Link Aggregation Control Protocol (IEEE 802.3ad, now 802.1AX): negotiates EtherChannel bundles between devices from any vendor. Modes active (initiates) and passive (responds).',
    seeAlso: ['etherchannel'],
  },
  {
    id: 'static-route',
    term: 'Static route',
    definition:
      'A route configured by hand (ip route / ipv6 route), with a next hop, an exit interface or both. Administrative distance 1 by default; it never adapts to failures unless its next hop or interface disappears.',
    seeAlso: ['floating-static-route', 'default-route', 'administrative-distance'],
  },
  {
    id: 'floating-static-route',
    term: 'Floating static route',
    definition:
      'A backup static route configured with a higher administrative distance than the primary route to the same prefix. It stays out of the routing table until the primary route disappears.',
    seeAlso: ['static-route', 'administrative-distance'],
  },
  {
    id: 'metric',
    term: 'Metric',
    definition:
      'A routing protocol’s measure of how good a path is (OSPF cost, RIP hop count…). It only compares routes learned by the same protocol; administrative distance compares different sources.',
    seeAlso: ['administrative-distance', 'routing-table'],
  },
  {
    id: 'routing-loop',
    term: 'Routing loop',
    definition:
      'Routers forwarding a packet round in a circle because their routes point at each other — often two default routes. The IP TTL ends each looping packet, but the loop wastes bandwidth until it is fixed.',
    seeAlso: ['ttl', 'default-route'],
  },
  {
    id: 'ospf',
    term: 'OSPF',
    expansion: 'Open Shortest Path First',
    definition:
      'A link-state interior routing protocol (OSPFv2 for IPv4, OSPFv3 for IPv6). Routers flood descriptions of their links (LSAs), so each holds the same map of the area and runs SPF on it. Administrative distance 110; metric = cost.',
    seeAlso: ['lsa', 'spf', 'designated-router', 'router-id'],
  },
  {
    id: 'lsa',
    term: 'LSA',
    expansion: 'Link-State Advertisement',
    definition:
      'A piece of OSPF’s map: a Router-LSA describes one router’s links and their costs; a Network-LSA (from a DR) lists the routers on a multi-access segment. LSAs are flooded reliably and stored in the link-state database.',
    seeAlso: ['ospf', 'spf'],
  },
  {
    id: 'spf',
    term: 'SPF',
    expansion: 'Shortest Path First',
    definition:
      'Dijkstra’s algorithm, run by each OSPF router over its link-state database to build a tree of lowest-cost paths with itself at the root.',
    seeAlso: ['ospf', 'lsa'],
  },
  {
    id: 'designated-router',
    term: 'Designated router (DR)',
    definition:
      'On an OSPF multi-access segment (e.g. Ethernet), the router elected (highest priority, then router ID) to form adjacencies with everyone and originate the Network-LSA, so the others don’t need a full mesh of adjacencies. A BDR stands by.',
    seeAlso: ['ospf'],
  },
  {
    id: 'router-id',
    term: 'Router ID',
    definition:
      'A 32-bit identifier written like an IPv4 address that names an OSPF (or BGP) router: configured, or else taken from the highest loopback address, or else the highest active interface address.',
    seeAlso: ['ospf'],
  },
  {
    id: 'convergence',
    term: 'Convergence',
    definition:
      'The point at which every router has the same view of the network after a change and has finished updating its routing table. Faster convergence means shorter outages.',
    seeAlso: ['ospf', 'stp'],
  },
  {
    id: 'fhrp',
    term: 'FHRP',
    expansion: 'First-Hop Redundancy Protocol',
    definition:
      'Lets two or more routers share a virtual IP (and virtual MAC) that hosts use as their default gateway, so a router can fail without the hosts noticing. HSRP and GLBP (Cisco) and VRRP (standard).',
    seeAlso: ['hsrp', 'default-gateway'],
  },
  {
    id: 'hsrp',
    term: 'HSRP',
    expansion: 'Hot Standby Router Protocol',
    definition:
      'Cisco’s FHRP: one Active router answers for the virtual IP with virtual MAC 0000.0c07.acXX; a Standby takes over if the Active’s Hellos stop for the hold time (10 s by default). Not pre-emptive unless configured.',
    seeAlso: ['fhrp'],
  },
  {
    id: 'bgp',
    term: 'BGP',
    expansion: 'Border Gateway Protocol',
    definition:
      'The path-vector routing protocol between autonomous systems — the routing protocol of the internet. Runs over TCP port 179 between configured neighbours; chooses paths by attributes such as AS path length. eBGP AD 20, iBGP 200.',
    seeAlso: ['autonomous-system'],
  },
  {
    id: 'autonomous-system',
    term: 'Autonomous system (AS)',
    definition:
      'A network (or group of networks) under one administration with one routing policy, identified by an AS number (ASN). BGP routes between ASes. Private ASNs: 64512–65534; documentation: 64496–64511.',
    seeAlso: ['bgp'],
  },
  {
    id: 'dhcp',
    term: 'DHCP',
    expansion: 'Dynamic Host Configuration Protocol',
    definition:
      'Gives devices their IP address, mask, default gateway, DNS servers and other settings automatically, on lease, using four messages: Discover, Offer, Request, Ack (UDP 67/68). Relay agents carry it across routers.',
    seeAlso: ['apipa', 'dhcp-snooping'],
  },
  {
    id: 'dhcp-snooping',
    term: 'DHCP snooping',
    definition:
      'A switch feature that only accepts DHCP server messages on trusted ports, stopping rogue DHCP servers, and builds a binding table (MAC, IP, port, VLAN) used by Dynamic ARP Inspection and IP Source Guard.',
    seeAlso: ['dhcp', 'dai'],
  },
  {
    id: 'http',
    term: 'HTTP',
    expansion: 'Hypertext Transfer Protocol',
    definition:
      'The request–response protocol of the web: methods (GET, POST…), status codes (200, 404…) and headers. HTTP/1.1 and HTTP/2 run over TCP (80, or 443 with TLS); HTTP/3 runs over QUIC on UDP 443.',
    seeAlso: ['https', 'quic'],
  },
  {
    id: 'ssh',
    term: 'SSH',
    expansion: 'Secure Shell',
    definition:
      'Encrypted, authenticated remote command-line access on TCP 22. The server proves its identity with a host key; users log in with a password or a public key. Also carries SFTP and SCP.',
    seeAlso: ['telnet', 'sftp'],
  },
  {
    id: 'telnet',
    term: 'Telnet',
    definition:
      'Remote command-line access on TCP 23 with no encryption: usernames, passwords and everything typed cross the network in clear text. Replaced by SSH.',
    seeAlso: ['ssh'],
  },
  {
    id: 'ftp',
    term: 'FTP',
    expansion: 'File Transfer Protocol',
    definition:
      'File transfer with a control connection on TCP 21 and a separate data connection per transfer (active mode from port 20, or passive mode). No encryption; FTPS adds TLS.',
    seeAlso: ['sftp', 'tftp'],
  },
  {
    id: 'sftp',
    term: 'SFTP',
    expansion: 'SSH File Transfer Protocol',
    definition:
      'File transfer and management as a subsystem of SSH, on TCP 22. Not to be confused with FTPS (FTP over TLS).',
    seeAlso: ['ssh', 'ftp'],
  },
  {
    id: 'tftp',
    term: 'TFTP',
    expansion: 'Trivial File Transfer Protocol',
    definition:
      'A minimal file transfer protocol on UDP 69 with no authentication or directory listing. Used for PXE boot and device provisioning.',
    seeAlso: ['ftp'],
  },
  {
    id: 'smtp',
    term: 'SMTP',
    expansion: 'Simple Mail Transfer Protocol',
    definition:
      'Sends and relays email: server to server on TCP 25, client submission on 587 (STARTTLS) or 465 (implicit TLS). Reading mail uses IMAP or POP3.',
    seeAlso: ['imap'],
  },
  {
    id: 'imap',
    term: 'IMAP',
    expansion: 'Internet Message Access Protocol',
    definition:
      'Reads email kept on the server and syncs folders across devices: TCP 143, or 993 with TLS. POP3 (110/995) downloads mail instead.',
    seeAlso: ['smtp'],
  },
  {
    id: 'snmp',
    term: 'SNMP',
    expansion: 'Simple Network Management Protocol',
    definition:
      'Lets a management station read (and set) values on devices — the agent listens on UDP 161 — and receive traps and informs on UDP 162. v1/v2c use clear-text community strings; v3 adds authentication and encryption.',
    seeAlso: ['mib', 'syslog'],
  },
  {
    id: 'mib',
    term: 'MIB',
    expansion: 'Management Information Base',
    definition:
      'The tree of objects an SNMP agent exposes, each named by an OID (e.g. 1.3.6.1.2.1.2.2.1.8, ifOperStatus in the IF-MIB).',
    seeAlso: ['snmp'],
  },
  {
    id: 'syslog',
    term: 'Syslog',
    definition:
      'The standard way devices report events: messages with a facility and a severity (0 emergencies to 7 debugging), kept locally and/or sent to a server on UDP 514. Lower numbers are more severe.',
    seeAlso: ['snmp'],
  },
  {
    id: 'traceroute',
    term: 'Traceroute',
    definition:
      'Discovers the routers on a path by sending probes with TTL 1, 2, 3…: each router that drops one replies with ICMP Time Exceeded. Windows tracert uses ICMP Echo; Linux and IOS use UDP probes.',
    seeAlso: ['icmp', 'ttl'],
  },
  {
    id: 'pat',
    term: 'PAT',
    expansion: 'Port Address Translation',
    definition:
      'NAT “overload”: many inside hosts share one public address, each conversation told apart by its translated source port. What almost every home and office router does.',
    seeAlso: ['nat', 'port-forwarding'],
  },
  {
    id: 'port-forwarding',
    term: 'Port forwarding',
    definition:
      'A static PAT entry (destination NAT) that sends connections arriving on one public address and port to an inside host and port, publishing that service to the outside.',
    seeAlso: ['pat', 'nat'],
  },
  {
    id: 'inside-local-global',
    term: 'Inside local / inside global',
    definition:
      'Cisco NAT terms. Inside local: an inside host’s real (usually private) address. Inside global: the address the outside world sees for it. Outside local and outside global describe an outside host the same way.',
    seeAlso: ['nat'],
  },
  {
    id: 'acl',
    term: 'ACL',
    expansion: 'Access control list',
    definition:
      'An ordered list of permit and deny statements applied to an interface in one direction. Each packet is checked top-down; the first matching line decides, and anything unmatched hits the implicit deny. Standard ACLs match the source only; extended ACLs match protocol, addresses and ports.',
    seeAlso: ['wildcard-mask', 'implicit-deny', 'firewall'],
  },
  {
    id: 'implicit-deny',
    term: 'Implicit deny',
    definition:
      'The invisible “deny any” at the end of every ACL (and the default of most firewall policies): a packet that matches no rule is dropped. It isn’t shown and doesn’t count matches.',
    seeAlso: ['acl'],
  },
  {
    id: 'stateful-firewall',
    term: 'Stateful firewall',
    definition:
      'A firewall that tracks connections in a session table, so replies to traffic it allowed out are let back in automatically and nothing else is. Contrast a stateless ACL, which judges every packet on its own.',
    seeAlso: ['firewall', 'acl', 'ngfw'],
  },
  {
    id: 'ngfw',
    term: 'NGFW',
    expansion: 'Next-generation firewall',
    definition:
      'A stateful firewall that also identifies applications and users, and adds intrusion prevention, URL filtering and often TLS inspection.',
    seeAlso: ['stateful-firewall', 'firewall'],
  },
  {
    id: 'dmz',
    term: 'DMZ',
    expansion: 'Demilitarised zone (perimeter network)',
    definition:
      'A separate network zone for servers that accept connections from the internet, with firewall policy that lets the internet reach only the published services and stops the DMZ reaching the internal network.',
    seeAlso: ['stateful-firewall', 'segmentation'],
  },
  {
    id: 'segmentation',
    term: 'Network segmentation',
    definition:
      'Dividing a network into zones with controlled traffic between them, so a compromise in one part can’t spread freely. Microsegmentation applies the same idea to individual workloads.',
    seeAlso: ['vlan', 'acl', 'dmz'],
  },
  {
    id: 'dot1x',
    term: '802.1X',
    definition:
      'Port-based network access control: a switch port or Wi-Fi association passes only authentication (EAP) traffic until the device proves its identity to a RADIUS server. Roles: supplicant, authenticator, authentication server.',
    seeAlso: ['eap', 'radius', 'aaa'],
  },
  {
    id: 'eap',
    term: 'EAP',
    expansion: 'Extensible Authentication Protocol',
    definition:
      'The authentication framework 802.1X carries: EAP-TLS (certificates on both sides), PEAP (a password inside a TLS tunnel) and others. Carried as EAPoL between device and switch, and inside RADIUS from switch to server.',
    seeAlso: ['dot1x', 'radius'],
  },
  {
    id: 'aaa',
    term: 'AAA',
    expansion: 'Authentication, authorisation and accounting',
    definition:
      'Central control of who can access a network or device (authentication), what they may do (authorisation) and a record of what they did (accounting), usually with RADIUS or TACACS+ servers.',
    seeAlso: ['radius', 'tacacs'],
  },
  {
    id: 'radius',
    term: 'RADIUS',
    expansion: 'Remote Authentication Dial-In User Service',
    definition:
      'An AAA protocol on UDP 1812/1813 that encrypts only the password and combines authentication with authorisation. The usual choice for network access: 802.1X, Wi-Fi and VPNs.',
    seeAlso: ['aaa', 'tacacs', 'dot1x'],
  },
  {
    id: 'tacacs',
    term: 'TACACS+',
    expansion: 'Terminal Access Controller Access-Control System Plus',
    definition:
      'A Cisco-originated AAA protocol on TCP 49 that encrypts the whole message and separates authentication, authorisation and accounting — so it can authorise individual commands. The usual choice for device administration.',
    seeAlso: ['aaa', 'radius'],
  },
  {
    id: 'vpn',
    term: 'VPN',
    expansion: 'Virtual private network',
    definition:
      'An encrypted tunnel that carries private traffic across an untrusted network such as the internet. Site-to-site VPNs join networks through gateways; remote-access VPNs connect individual devices.',
    seeAlso: ['ipsec', 'tls', 'ztna'],
  },
  {
    id: 'ipsec',
    term: 'IPsec',
    definition:
      'A suite that protects IP packets: IKE negotiates keys and authenticates the peers; ESP encrypts and authenticates the traffic. Tunnel mode wraps the whole original packet in a new header between the gateways.',
    seeAlso: ['ike', 'esp', 'vpn'],
  },
  {
    id: 'ike',
    term: 'IKE',
    expansion: 'Internet Key Exchange',
    definition:
      'IPsec’s control protocol on UDP 500 (4500 with NAT traversal). IKEv2 uses two exchanges: IKE_SA_INIT (algorithms and Diffie-Hellman) and IKE_AUTH (authentication and the first IPsec SA).',
    seeAlso: ['ipsec', 'esp'],
  },
  {
    id: 'esp',
    term: 'ESP',
    expansion: 'Encapsulating Security Payload',
    definition:
      'The IPsec protocol (IP protocol 50) that encrypts and authenticates packets. Each packet carries an SPI identifying its security association and a sequence number for replay protection.',
    seeAlso: ['ipsec', 'ike'],
  },
  {
    id: 'zero-trust',
    term: 'Zero Trust',
    definition:
      'A security model (NIST SP 800-207) with no implicit trust from network location: every access request is verified on identity, device and context, and granted with least privilege.',
    seeAlso: ['ztna', 'segmentation'],
  },
  {
    id: 'ztna',
    term: 'ZTNA',
    expansion: 'Zero Trust Network Access',
    definition:
      'Remote access to specific applications rather than the whole network, decided per session on identity and device posture, usually through a cloud broker with connectors that dial out from beside the applications.',
    seeAlso: ['zero-trust', 'vpn', 'sase'],
  },
  {
    id: 'sase',
    term: 'SASE',
    expansion: 'Secure access service edge',
    definition:
      'Networking and security delivered together from the cloud: SD-WAN plus ZTNA, secure web gateway, CASB and firewall as a service. SSE is the security part without SD-WAN.',
    seeAlso: ['ztna', 'zero-trust'],
  },
  {
    id: 'port-scan',
    term: 'Port scan',
    definition:
      'Probing a host’s ports to find which services are listening. A SYN scan sends one SYN per port: SYN-ACK means open, RST closed, no answer filtered. Usually an early step of an attack.',
    seeAlso: ['ids', 'netflow'],
  },
  {
    id: 'ddos',
    term: 'DoS / DDoS',
    expansion: 'Denial of service / distributed denial of service',
    definition:
      'Exhausting a finite resource — bandwidth, connection tables, CPU — so legitimate users can’t be served. Distributed attacks use many machines (often a botnet); amplification attacks abuse open servers that send large replies to spoofed requests.',
    seeAlso: ['ids'],
  },
  {
    id: 'ids',
    term: 'IDS',
    expansion: 'Intrusion detection system',
    definition:
      'Watches a copy of network (or host) traffic and alerts on known attack signatures or anomalous behaviour. Out of band: it can’t block. Fed by a SPAN session or a network TAP.',
    seeAlso: ['ips', 'span', 'siem'],
  },
  {
    id: 'ips',
    term: 'IPS',
    expansion: 'Intrusion prevention system',
    definition:
      'An IDS placed inline, so traffic passes through it and malicious packets can be dropped or connections reset. Must keep up with line rate, and a false positive blocks real traffic.',
    seeAlso: ['ids', 'ngfw'],
  },
  {
    id: 'span',
    term: 'SPAN',
    expansion: 'Switched Port Analyzer (port mirroring)',
    definition:
      'A switch feature that copies traffic from source ports or VLANs to a destination port, where an IDS or packet analyser listens. Configured as a monitor session.',
    seeAlso: ['ids'],
  },
  {
    id: 'netflow',
    term: 'NetFlow / IPFIX',
    definition:
      'Flow records exported by routers and switches: for each conversation (addresses, protocol, ports, ingress interface), packet and byte counts, times and TCP flags — but no payload. Sent to a collector over UDP; IPFIX is the IETF standard.',
    seeAlso: ['siem', 'ids'],
  },
  {
    id: 'siem',
    term: 'SIEM',
    expansion: 'Security information and event management',
    definition:
      'A platform that collects logs, alerts and flows from across the network, normalises and correlates them, alerts analysts, and retains them for investigation.',
    seeAlso: ['syslog', 'netflow', 'ids'],
  },
  {
    id: 'baseline',
    term: 'Baseline',
    definition:
      'A record of normal behaviour — utilisation, errors, CPU, traffic patterns by time of day — or of a standard configuration, used to recognise what is abnormal.',
    seeAlso: ['telemetry', 'config-drift'],
  },
  {
    id: 'config-drift',
    term: 'Configuration drift',
    definition:
      'Devices slowly diverging from their standard configuration through manual changes, quick fixes and forgotten tests. Found by comparing running configurations with the standard.',
    seeAlso: ['idempotence', 'baseline'],
  },
  {
    id: 'idempotence',
    term: 'Idempotence',
    definition:
      'The property that applying the same automation again changes nothing once the target already matches the desired state — so it is safe to run repeatedly.',
    seeAlso: ['config-drift', 'iac'],
  },
  {
    id: 'telemetry',
    term: 'Streaming telemetry',
    definition:
      'Devices pushing chosen data (often defined by YANG models) at short intervals or on change, over gRPC/gNMI or NETCONF — instead of being polled by SNMP.',
    seeAlso: ['snmp', 'yang'],
  },
  {
    id: 'rpo-rto',
    term: 'RPO and RTO',
    expansion: 'Recovery point objective / recovery time objective',
    definition:
      'RPO: how much data (in time) you can afford to lose. RTO: how long you can afford to be down. They drive backup frequency and the choice of hot, warm or cold recovery sites.',
  },
  {
    id: 'sdn',
    term: 'SDN',
    expansion: 'Software-defined networking',
    definition:
      'Separating network control into a central controller that programs devices through southbound APIs (NETCONF, RESTCONF, OpenFlow) and offers northbound APIs (usually REST) to applications.',
    seeAlso: ['yang', 'rest-api'],
  },
  {
    id: 'iac',
    term: 'Infrastructure as code',
    definition:
      'Managing configuration as files in version control — reviewed, tested and applied by automation — so the repository is the source of truth and drift can be detected against it.',
    seeAlso: ['idempotence', 'config-drift'],
  },
  {
    id: 'yang',
    term: 'YANG',
    definition:
      'A data modelling language that describes what can be configured and read on a device. NETCONF (XML over SSH, port 830) and RESTCONF (JSON or XML over HTTPS) carry YANG-modelled data.',
    seeAlso: ['sdn', 'telemetry'],
  },
  {
    id: 'rest-api',
    term: 'REST API',
    definition:
      'An HTTP-based interface where resources live at URLs and are read and changed with GET, POST, PUT, PATCH and DELETE, usually exchanging JSON.',
    seeAlso: ['json', 'sdn'],
  },
  {
    id: 'json',
    term: 'JSON',
    expansion: 'JavaScript Object Notation',
    definition:
      'A text data format of objects ({"key": value}) and arrays ([...]) holding strings, numbers, booleans and null. The usual format for REST API data.',
    seeAlso: ['rest-api'],
  },
  {
    id: 'llm',
    term: 'LLM',
    expansion: 'Large language model',
    definition:
      'A generative AI model that produces text — explanations, configurations, scripts — from a prompt. Useful, but its output can be confidently wrong and must be checked.',
    seeAlso: ['agentic-ai'],
  },
  {
    id: 'agentic-ai',
    term: 'Agentic AI',
    definition:
      'AI that pursues a goal by planning steps, calling tools (show commands, APIs, monitoring) and acting on the results in a loop. In network operations it needs least privilege, logging and human approval for changes.',
    seeAlso: ['llm'],
  },
  {
    id: 'dbm',
    term: 'dBm',
    definition:
      'Power relative to 1 milliwatt on a logarithmic scale: 0 dBm = 1 mW, +3 dB doubles, +10 dB multiplies by ten. Received Wi-Fi signals are negative — around −67 dBm is a common design minimum.',
    seeAlso: ['snr'],
  },
  {
    id: 'snr',
    term: 'SNR',
    expansion: 'Signal-to-noise ratio',
    definition:
      'How far a signal stands above the background noise, in dB (signal dBm − noise floor dBm). Higher SNR allows faster, more reliable data rates.',
    seeAlso: ['dbm'],
  },
  {
    id: 'ssid',
    term: 'SSID',
    expansion: 'Service set identifier',
    definition:
      'The name of a wireless network. One AP radio and its clients form a BSS (identified by the BSSID, a MAC address); several APs sharing an SSID form an ESS.',
    seeAlso: ['wlc'],
  },
  {
    id: 'co-channel-interference',
    term: 'Co-channel and adjacent-channel interference',
    definition:
      'Neighbouring APs on the same channel must share the airtime (co-channel contention); on overlapping channels they corrupt each other’s frames (adjacent-channel interference), which is worse. In 2.4 GHz, use channels 1, 6 and 11.',
    seeAlso: ['dfs'],
  },
  {
    id: 'dfs',
    term: 'DFS',
    expansion: 'Dynamic frequency selection',
    definition:
      'A requirement on many 5 GHz channels: APs must detect radar and move off the channel, which can briefly disconnect clients.',
    seeAlso: ['co-channel-interference'],
  },
  {
    id: 'mimo',
    term: 'MIMO',
    expansion: 'Multiple input, multiple output',
    definition:
      'Using several antennas to send several spatial streams at once (Wi-Fi 4 onwards). MU-MIMO serves several clients simultaneously.',
    seeAlso: ['ofdma'],
  },
  {
    id: 'ofdma',
    term: 'OFDMA',
    expansion: 'Orthogonal frequency-division multiple access',
    definition:
      'Wi-Fi 6’s way of dividing a channel’s subcarriers among several clients in one transmission — a large efficiency gain in busy networks.',
    seeAlso: ['mimo'],
  },
  {
    id: 'wlc',
    term: 'WLC',
    expansion: 'Wireless LAN controller',
    definition:
      'Centrally manages lightweight APs: configuration, authentication, roaming and RF management. In local mode, client traffic is tunnelled from the APs to the WLC over CAPWAP.',
    seeAlso: ['capwap', 'ssid'],
  },
  {
    id: 'capwap',
    term: 'CAPWAP',
    expansion: 'Control and Provisioning of Wireless Access Points',
    definition:
      'The tunnel protocol between lightweight APs and a WLC: UDP 5246 for (DTLS-encrypted) control and UDP 5247 for client data.',
    seeAlso: ['wlc'],
  },
  {
    id: 'wpa',
    term: 'WPA2 / WPA3',
    expansion: 'Wi-Fi Protected Access',
    definition:
      'Wi-Fi security standards. WPA2 uses AES (CCMP) with a shared passphrase (Personal) or 802.1X (Enterprise); WPA3 adds SAE, mandatory PMF and stronger options. WEP and WPA/TKIP are obsolete.',
    seeAlso: ['sae', 'pmf'],
  },
  {
    id: 'sae',
    term: 'SAE',
    expansion: 'Simultaneous Authentication of Equals',
    definition:
      'WPA3-Personal’s password-authenticated key exchange. A captured exchange can’t be used to test passphrase guesses offline, and it gives forward secrecy.',
    seeAlso: ['wpa'],
  },
  {
    id: 'pmf',
    term: 'PMF',
    expansion: 'Protected Management Frames (802.11w)',
    definition:
      'Integrity protection for management frames such as deauthentication, so they can’t be forged to disconnect clients. Optional in WPA2, mandatory in WPA3.',
    seeAlso: ['wpa'],
  },
  {
    id: 'roaming',
    term: 'Roaming',
    definition:
      'A client moving from one AP to another in the same ESS. 802.11r (fast transition), 802.11k (neighbour reports) and 802.11v (network suggestions) make it quick enough for voice.',
    seeAlso: ['site-survey'],
  },
  {
    id: 'site-survey',
    term: 'Site survey',
    definition:
      'Planning or verifying wireless coverage and capacity: predictive (modelled from floor plans), passive (listening) or active (connected testing).',
    seeAlso: ['roaming'],
  },
  {
    id: 'evil-twin',
    term: 'Evil twin',
    definition:
      'An attacker’s access point broadcasting a legitimate SSID to lure clients; with PEAP and no server-certificate validation, it can capture credentials.',
    seeAlso: ['rogue-ap'],
  },
  {
    id: 'rogue-ap',
    term: 'Rogue AP',
    definition:
      'An unauthorised access point connected to the wired network, often by a staff member, opening a back door around the network’s controls.',
    seeAlso: ['evil-twin'],
  },
  {
    id: 'three-tier',
    term: 'Three-tier design',
    definition:
      'A hierarchical campus network of access switches (where devices connect), distribution switches (which aggregate them and route between VLANs) and a core (which joins distribution blocks at high speed).',
    seeAlso: ['collapsed-core', 'spine-leaf'],
  },
  {
    id: 'collapsed-core',
    term: 'Collapsed core',
    definition:
      'A two-tier campus design in which one pair of switches performs both the distribution and core roles — common in a single building.',
    seeAlso: ['three-tier'],
  },
  {
    id: 'spine-leaf',
    term: 'Spine-leaf',
    definition:
      'A data-centre fabric in which every leaf switch (connecting servers) links to every spine switch, so any two servers on different leaves are three switches apart with one equal-cost path per spine. Also called a Clos fabric.',
    seeAlso: ['ecmp', 'oversubscription', 'east-west'],
  },
  {
    id: 'ecmp',
    term: 'ECMP',
    expansion: 'Equal-cost multipath',
    definition:
      'Spreading traffic across several routes to the same destination that have the same cost. Each flow is hashed onto one path so its packets stay in order.',
    seeAlso: ['spine-leaf'],
  },
  {
    id: 'oversubscription',
    term: 'Oversubscription',
    definition:
      'The ratio of the bandwidth a switch’s ports can receive to the bandwidth of its uplinks — for example 3:1. A ratio of 1:1 is non-blocking.',
    seeAlso: ['spine-leaf', 'bandwidth'],
  },
  {
    id: 'east-west',
    term: 'East-west traffic',
    definition:
      'Traffic between servers inside a data centre, as opposed to north-south traffic between the data centre and its users or the internet.',
    seeAlso: ['spine-leaf'],
  },
  {
    id: 'mpls',
    term: 'MPLS',
    expansion: 'Multiprotocol Label Switching',
    definition:
      'A provider technology that forwards packets by short labels added at the network edge; MPLS VPNs carry many customers’ private networks, kept apart with VRFs, over one provider network. Defined in RFC 3031.',
    seeAlso: ['vrf', 'wan'],
  },
  {
    id: 'sd-wan',
    term: 'SD-WAN',
    expansion: 'Software-defined wide area network',
    definition:
      'A WAN that builds encrypted tunnels over several transports (MPLS, broadband, 5G) and steers each application over the best path according to central policy and continuous measurements of loss, latency and jitter.',
    seeAlso: ['wan', 'mpls', 'sase'],
  },
  {
    id: 'load-balancer',
    term: 'Load balancer',
    definition:
      'A device or service that presents one virtual IP for a pool of servers and spreads client connections or requests across the healthy ones.',
    seeAlso: ['vip', 'reverse-proxy'],
  },
  {
    id: 'vip',
    term: 'VIP',
    expansion: 'Virtual IP address',
    definition:
      'An IP address not tied to one physical device — for example a load balancer’s service address, or the shared gateway address of an FHRP group.',
    seeAlso: ['load-balancer', 'fhrp'],
  },
  {
    id: 'forward-proxy',
    term: 'Forward proxy',
    definition:
      'A proxy that makes requests on behalf of clients — used for web filtering, caching and TLS inspection, and hiding clients’ addresses from the sites they visit.',
    seeAlso: ['reverse-proxy'],
  },
  {
    id: 'reverse-proxy',
    term: 'Reverse proxy',
    definition:
      'A proxy in front of servers that receives clients’ requests on their behalf — used for TLS termination, load balancing, caching and web application firewalls, and hiding the servers.',
    seeAlso: ['forward-proxy', 'load-balancer'],
  },
  {
    id: 'high-availability',
    term: 'High availability',
    definition:
      'Designing a service to keep running when components fail, by removing single points of failure and making failover to redundant components automatic.',
    seeAlso: ['single-point-of-failure', 'fhrp'],
  },
  {
    id: 'single-point-of-failure',
    term: 'Single point of failure',
    definition:
      'Any one component — a device, link, power feed or site — whose failure on its own stops the service.',
    seeAlso: ['high-availability'],
  },
  {
    id: 'hypervisor',
    term: 'Hypervisor',
    definition:
      'Software that divides a physical computer’s CPU, memory, storage and network among virtual machines. Type 1 runs directly on the hardware; type 2 runs as an application on a desktop operating system.',
    seeAlso: ['virtual-machine', 'container'],
  },
  {
    id: 'virtual-machine',
    term: 'Virtual machine',
    expansion: 'VM',
    definition:
      'A software computer with its own virtual hardware and a complete operating system, running on a hypervisor alongside other VMs on the same physical server.',
    seeAlso: ['hypervisor', 'container'],
  },
  {
    id: 'container',
    term: 'Container',
    definition:
      'An application packaged with its libraries that shares the host operating system’s kernel rather than running its own — much lighter than a virtual machine, with weaker isolation.',
    seeAlso: ['virtual-machine', 'hypervisor'],
  },
  {
    id: 'vrf',
    term: 'VRF',
    expansion: 'Virtual routing and forwarding',
    definition:
      'A separate routing table on a router; interfaces in different VRFs are routed independently and can’t reach each other unless routes are deliberately leaked between them.',
    seeAlso: ['mpls', 'vlan'],
  },
  {
    id: 'qos',
    term: 'QoS',
    expansion: 'Quality of Service',
    definition:
      'Mechanisms that decide which traffic waits and which is dropped when a link is congested: classifying and marking, queuing and scheduling, dropping, and policing or shaping.',
    seeAlso: ['dscp', 'llq'],
  },
  {
    id: 'dscp',
    term: 'DSCP',
    expansion: 'Differentiated Services Code Point',
    definition:
      'A 6-bit value in the IP header marking a packet’s traffic class, such as EF (46) for voice. Defined in RFC 2474.',
    seeAlso: ['qos'],
  },
  {
    id: 'llq',
    term: 'LLQ',
    expansion: 'Low-latency queuing',
    definition:
      'A queuing method that serves a strict-priority queue (for voice) first, policed to a limit, and gives other classes guaranteed minimum shares of the link.',
    seeAlso: ['qos', 'dscp'],
  },
  {
    id: 'vpc',
    term: 'VPC',
    expansion: 'Virtual private cloud',
    definition:
      'A private, isolated network you define inside a public cloud, with your own address range divided into subnets. Azure calls it a VNet (virtual network).',
    seeAlso: ['security-group', 'internet-gateway'],
  },
  {
    id: 'multitenancy',
    term: 'Multitenancy',
    definition:
      'Many customers (tenants) sharing the same provider hardware and infrastructure, each isolated from the others.',
    seeAlso: ['vpc'],
  },
  {
    id: 'elasticity',
    term: 'Elasticity',
    definition:
      'Cloud capacity growing and shrinking automatically with demand — for example adding servers behind a load balancer when load rises and removing them when it falls.',
    seeAlso: ['multitenancy', 'load-balancer'],
  },
  {
    id: 'iaas-paas-saas',
    term: 'IaaS, PaaS, SaaS',
    expansion: 'Infrastructure, Platform and Software as a Service',
    definition:
      'The cloud service models. IaaS provides virtual machines and networks you configure; PaaS adds the operating system and runtime; SaaS delivers a finished application.',
    seeAlso: ['vpc'],
  },
  {
    id: 'security-group',
    term: 'Security group',
    definition:
      'A stateful, allow-only firewall attached to a cloud instance’s network interface. Replies to allowed connections are permitted automatically; rules can reference other security groups.',
    seeAlso: ['nacl', 'stateful-firewall'],
  },
  {
    id: 'nacl',
    term: 'Network ACL',
    expansion: 'Network access control list',
    definition:
      'A stateless filter on a cloud subnet with numbered allow and deny rules, evaluated in order. Because it is stateless, replies must be allowed explicitly, including ephemeral ports.',
    seeAlso: ['security-group', 'acl'],
  },
  {
    id: 'internet-gateway',
    term: 'Internet gateway',
    definition:
      'The cloud component that connects a VPC to the internet and translates each instance’s private address to its public IP one-to-one. A subnet whose default route points to it is a public subnet.',
    seeAlso: ['nat-gateway', 'vpc'],
  },
  {
    id: 'nat-gateway',
    term: 'NAT gateway',
    definition:
      'A managed cloud service in a public subnet that lets instances in private subnets start connections to the internet, translating them to its own public IP, while nothing on the internet can start a connection inwards.',
    seeAlso: ['internet-gateway', 'pat'],
  },
  {
    id: 'vpc-peering',
    term: 'VPC peering',
    definition:
      'A private connection between two VPCs or VNets over the provider’s backbone. Ranges must not overlap, routes are needed on both sides (in AWS), and peering is not transitive.',
    seeAlso: ['transit-gateway', 'vpc'],
  },
  {
    id: 'transit-gateway',
    term: 'Transit gateway',
    definition:
      'A cloud router service that connects many VPCs, VPNs and dedicated connections in a hub-and-spoke design, with route tables controlling who can reach whom. Azure’s equivalents are hub VNets and Virtual WAN.',
    seeAlso: ['vpc-peering'],
  },
  {
    id: 'private-endpoint',
    term: 'Private endpoint',
    definition:
      'A network interface with a private IP in your subnet that leads to a cloud service such as storage or a database, so traffic to it never crosses the internet. Needs private DNS so the service’s name resolves to the private address.',
    seeAlso: ['dns', 'nat-gateway'],
  },
  {
    id: 'direct-connect',
    term: 'Dedicated cloud connection',
    definition:
      'A private circuit between an organisation’s network and a cloud provider — AWS Direct Connect, Azure ExpressRoute — with predictable bandwidth and latency, unlike a VPN over the internet. Not encrypted by default.',
    seeAlso: ['vpn', 'bgp'],
  },
  {
    id: 'health-check',
    term: 'Health check',
    definition:
      'A regular test — a TCP connection or a request for a status page — that a load balancer or DNS service makes to decide whether a server or site is fit to receive traffic.',
    seeAlso: ['load-balancer'],
  },
  {
    id: 'root-cause',
    term: 'Root cause',
    definition:
      'The underlying fault that, once fixed, stops a problem recurring — as opposed to the symptom the user reports, which usually appears at a higher layer than the fault.',
    seeAlso: ['baseline'],
  },
  {
    id: 'socket',
    term: 'Socket',
    definition:
      'One end of a network conversation: an IP address, a transport protocol and a port. A server listens on a socket; each connection is identified by the two endpoints’ sockets.',
    seeAlso: ['port', 'tcp'],
  },
  {
    id: 'packet-capture',
    term: 'Packet capture',
    definition:
      'A recording of the frames that crossed an interface, taken with tools such as tcpdump or Wireshark (often saved as a .pcap file) — the evidence of what actually happened on the wire.',
    seeAlso: ['span'],
  },
  {
    id: 'risk',
    term: 'Risk',
    definition:
      'The chance that a threat exploits a weakness, combined with the harm that would cause — often rated as likelihood × impact to decide what to fix first.',
    seeAlso: ['defence-in-depth'],
  },
  {
    id: 'defence-in-depth',
    term: 'Defence in depth',
    definition:
      'Layering independent controls — segmentation, ACLs and firewalls, authentication, monitoring, backups — so that one failing control doesn’t expose everything.',
    seeAlso: ['segmentation', 'least-privilege'],
  },
  {
    id: 'least-privilege',
    term: 'Least privilege',
    definition:
      'Giving each user, device or network segment only the access it needs and nothing more — for example, guests permitted to reach the internet but no internal network.',
    seeAlso: ['segmentation', 'zero-trust'],
  },
];
