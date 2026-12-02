/**
 * The curriculum registry: parts → modules → topics. This is the single source of truth for
 * navigation, the dashboard and progress. A topic becomes "available" when its lesson file exists
 * at src/content/modules/<module.id>/<topic.id>.mdx (see lessons.ts).
 */

export type Pathway = 'core' | 'ccna' | 'netplus' | 'consultant';

export interface TopicDef {
  id: string;
  title: string;
}

export interface ModuleDef {
  id: string;
  number: number;
  title: string;
  summary: string;
  part: string;
  topics: TopicDef[];
  /** Flagship simulations planned for this module (ids exist once built). */
  flagships: string[];
  prerequisites: string[];
}

export interface PartDef {
  id: string;
  letter: string;
  title: string;
}

export const parts: PartDef[] = [
  { id: 'foundations', letter: 'A', title: 'Foundations' },
  { id: 'local', letter: 'B', title: 'The local network' },
  { id: 'routing', letter: 'C', title: 'Routing' },
  { id: 'services', letter: 'D', title: 'Services & protocols' },
  { id: 'security', letter: 'E', title: 'Security' },
  { id: 'enterprise', letter: 'F', title: 'Enterprise, wireless, operations & cloud' },
  { id: 'mastery', letter: 'G', title: 'Mastery' },
];

const t = (id: string, title: string): TopicDef => ({ id, title });

export const modules: ModuleDef[] = [
  {
    id: '00-orientation',
    number: 0,
    part: 'foundations',
    title: 'Orientation: the journey of a web request',
    summary: 'What happens when you visit a website — a first look at everything the course will zoom into.',
    topics: [
      t('how-to-use', 'How to use Network Academy'),
      t('web-request-journey', 'The journey of a web request'),
    ],
    flagships: ['web-request-journey'],
    prerequisites: [],
  },
  {
    id: '01-fundamentals',
    number: 1,
    part: 'foundations',
    title: 'Networking fundamentals',
    summary: 'What a network is, the devices that build one, and how data is delivered.',
    topics: [
      t('what-is-a-network', 'What is a computer network?'),
      t('network-types', 'LAN, WAN, WLAN, MAN and PAN'),
      t('topologies', 'Physical and logical topologies'),
      t('client-server-p2p', 'Client-server and peer-to-peer'),
      t('devices', 'Network devices and their roles'),
      t('performance', 'Bandwidth, throughput, latency and jitter'),
      t('switching-methods', 'Packet switching vs circuit switching'),
      t('cast-types', 'Unicast, broadcast, multicast and anycast'),
      t('addresses-intro', 'MAC addresses and IP addresses: a first look'),
    ],
    flagships: ['packet-vs-circuit', 'cast-types'],
    prerequisites: ['00-orientation'],
  },
  {
    id: '02-models',
    number: 2,
    part: 'foundations',
    title: 'OSI & TCP/IP models',
    summary: 'Layers, PDUs, encapsulation — and how to use the models to troubleshoot.',
    topics: [
      t('why-layers', 'Why networks are built in layers'),
      t('osi', 'The seven OSI layers'),
      t('tcpip', 'The TCP/IP model'),
      t('pdus', 'PDUs: bits, frames, packets, segments'),
      t('encapsulation', 'Encapsulation and decapsulation'),
      t('layered-troubleshooting', 'Troubleshooting with the layers'),
    ],
    flagships: ['protocol-stack-elevator'],
    prerequisites: ['01-fundamentals'],
  },
  {
    id: '03-ipv4',
    number: 3,
    part: 'foundations',
    title: 'IPv4 addressing & subnetting',
    summary: 'Binary, masks, CIDR, subnetting and VLSM — until you can do it in your head.',
    topics: [
      t('binary', 'Binary for networking'),
      t('addresses-masks-cidr', 'IPv4 addresses, subnet masks and CIDR'),
      t('special-addresses', 'Private, public and special addresses'),
      t('subnetting', 'Subnetting step by step'),
      t('vlsm', 'VLSM design'),
      t('summarisation', 'Route summarisation'),
    ],
    // The default gateway is taught in 05-ethernet-arp/local-vs-remote, alongside the router.
    flagships: ['subnet-explorer', 'vlsm-planner'],
    prerequisites: ['02-models'],
  },
  {
    id: '04-physical',
    number: 4,
    part: 'local',
    title: 'Physical layer, media & interfaces',
    summary: 'Copper, fibre, transceivers, PoE, speed and duplex — and reading interface errors.',
    topics: [
      t('copper', 'Copper cabling'),
      t('fibre', 'Fibre optics'),
      t('transceivers', 'Connectors and transceivers'),
      t('poe', 'Power over Ethernet'),
      t('speed-duplex', 'Speed, duplex and auto-negotiation'),
      t('interface-errors', 'Reading interface errors'),
    ],
    flagships: ['duplex-mismatch'],
    prerequisites: ['02-models'],
  },
  {
    id: '05-ethernet-arp',
    number: 5,
    part: 'local',
    title: 'Ethernet, MAC & ARP',
    summary: 'How frames are built and addressed, and how a host finds the MAC address it needs.',
    topics: [
      t('ethernet-frame', 'The Ethernet frame'),
      t('mac-addresses', 'MAC addresses'),
      t('arp', 'ARP on a local network'),
      t('local-vs-remote', 'Local vs remote delivery'),
      t('domains', 'Broadcast and collision domains'),
      t('mtu', 'MTU and jumbo frames'),
    ],
    flagships: ['arp-local', 'local-vs-remote'],
    prerequisites: ['03-ipv4', '04-physical'],
  },
  {
    id: '06-ipv6',
    number: 6,
    part: 'local',
    title: 'IPv6',
    summary: 'Addressing, SLAAC and Neighbor Discovery — and what replaces ARP.',
    topics: [
      t('why-ipv6', 'Why IPv6'),
      t('notation', 'Notation and compression'),
      t('address-types', 'IPv6 address types'),
      t('eui64', 'Modified EUI-64'),
      t('slaac-dhcpv6', 'SLAAC and DHCPv6'),
      t('ndp', 'Neighbor Discovery Protocol'),
      t('ipv6-security', 'IPv6 security considerations'),
    ],
    flagships: ['slaac-ndp'],
    prerequisites: ['05-ethernet-arp'],
  },
  {
    id: '07-switching',
    number: 7,
    part: 'local',
    title: 'Switching & VLANs',
    summary: 'MAC learning, VLANs, trunks, 802.1Q and port security.',
    topics: [
      t('switch-logic', 'How a switch forwards frames'),
      t('mac-table', 'The MAC address table'),
      t('vlans', 'VLANs'),
      t('access-trunk', 'Access and trunk ports'),
      t('dot1q', '802.1Q tagging and the native VLAN'),
      t('voice-vlan', 'Voice VLANs'),
      t('cdp-lldp', 'CDP and LLDP'),
      t('port-security', 'Port security'),
    ],
    flagships: ['switch-lab', 'trunk-tagging'],
    prerequisites: ['05-ethernet-arp'],
  },
  {
    id: '08-stp-lag',
    number: 8,
    part: 'local',
    title: 'Spanning Tree & link aggregation',
    summary: 'Why Layer 2 loops are fatal, how STP prevents them, and bundling links with LACP.',
    topics: [
      t('loops', 'Layer 2 loops and broadcast storms'),
      t('stp', 'Spanning Tree: root election and port roles'),
      t('rstp', 'RSTP and Rapid PVST+'),
      t('stp-protection', 'PortFast, BPDU guard, root guard, loop guard'),
      t('etherchannel', 'EtherChannel and LACP'),
    ],
    flagships: ['broadcast-storm', 'root-election'],
    prerequisites: ['07-switching'],
  },
  {
    id: '09-routing',
    number: 9,
    part: 'routing',
    title: 'IP routing fundamentals',
    summary: 'Routing tables, longest prefix match, static routes and inter-VLAN routing.',
    topics: [
      t('what-routers-do', 'What a router does'),
      t('routing-table', 'Reading a routing table'),
      t('lpm', 'Longest prefix match, AD and metric'),
      t('static-routes', 'Static, default and floating static routes'),
      t('hop-by-hop', 'Hop by hop: MAC rewrite and TTL'),
      t('inter-vlan', 'Inter-VLAN routing'),
    ],
    flagships: ['router-decision', 'multi-subnet-journey', 'inter-vlan'],
    prerequisites: ['07-switching'],
  },
  {
    id: '10-dynamic-routing',
    number: 10,
    part: 'routing',
    title: 'Dynamic routing & gateway redundancy',
    summary: 'OSPF, BGP fundamentals and first-hop redundancy (HSRP/VRRP).',
    topics: [
      t('why-dynamic', 'Why dynamic routing'),
      t('ospf-neighbours', 'OSPF neighbours and adjacencies'),
      t('ospf-spf', 'LSAs and SPF'),
      t('ospf-dr', 'DR/BDR election'),
      t('ospfv3', 'OSPFv3 for IPv6'),
      t('bgp', 'BGP fundamentals'),
      t('fhrp', 'HSRP and VRRP'),
    ],
    flagships: ['ospf-spf', 'hsrp-failover'],
    prerequisites: ['09-routing'],
  },
  {
    id: '11-transport',
    number: 11,
    part: 'services',
    title: 'Transport layer',
    summary: 'Ports, sockets, UDP, TCP in depth, and QUIC.',
    topics: [
      t('ports-sockets', 'Ports and sockets'),
      t('udp', 'UDP'),
      t('tcp-handshake', 'The TCP three-way handshake'),
      t('seq-ack', 'Sequence and acknowledgement numbers'),
      t('windowing', 'Windowing, flow control and retransmission'),
      t('teardown', 'Connection termination'),
      t('quic', 'QUIC'),
    ],
    flagships: ['tcp-handshake', 'tcp-window'],
    prerequisites: ['09-routing'],
  },
  {
    id: '12-dns-dhcp',
    number: 12,
    part: 'services',
    title: 'DNS, DHCP & NTP',
    summary: 'Name resolution, automatic addressing and time — the services everything depends on.',
    topics: [
      t('dns-hierarchy', 'The DNS hierarchy'),
      t('dns-resolution', 'Recursive and iterative resolution'),
      t('dns-records', 'DNS record types'),
      t('dns-caching', 'Caching and TTLs'),
      t('dns-security', 'Encrypted DNS and DNS security'),
      t('dhcp-dora', 'DHCP: DORA'),
      t('dhcp-leases', 'Leases, scopes and reservations'),
      t('dhcp-relay', 'DHCP relay'),
      t('ntp', 'NTP'),
    ],
    flagships: ['dns-resolution', 'dhcp-dora', 'rogue-dhcp'],
    prerequisites: ['11-transport'],
  },
  {
    id: '13-app-protocols',
    number: 13,
    part: 'services',
    title: 'Application & management protocols',
    summary: 'HTTP, TLS, SSH, file transfer, email, SNMP, syslog and ICMP — purpose, ports, security.',
    topics: [
      t('http', 'HTTP/1.1, HTTP/2 and HTTP/3'),
      t('tls', 'TLS 1.3'),
      t('ssh', 'SSH (and why not Telnet)'),
      t('file-transfer', 'FTP, SFTP, SCP and TFTP'),
      t('email', 'SMTP, IMAP and POP3'),
      t('snmp-syslog', 'SNMP and syslog'),
      t('icmp', 'ICMP, ping and traceroute'),
      t('ports-reference', 'Well-known ports reference'),
    ],
    flagships: ['traceroute', 'syslog-snmp'],
    prerequisites: ['12-dns-dhcp'],
  },
  {
    id: '14-nat',
    number: 14,
    part: 'services',
    title: 'NAT & PAT',
    summary: 'Why NAT exists, how translation tables work, and what NAT is not.',
    topics: [
      t('why-nat', 'Why NAT exists'),
      t('nat-types', 'Static, dynamic and PAT'),
      t('nat-terms', 'Inside/outside, local/global'),
      t('port-forwarding', 'Destination NAT and port forwarding'),
      t('cgnat', 'CGNAT'),
      t('nat-security', 'NAT is not a firewall'),
    ],
    flagships: ['nat-types', 'nat-pat'],
    prerequisites: ['11-transport'],
  },
  {
    id: '15-firewalls',
    number: 15,
    part: 'security',
    title: 'Firewalls, ACLs & segmentation',
    summary: 'Stateless vs stateful filtering, rule design, DMZs and segmentation.',
    topics: [
      t('packet-filtering', 'Packet filtering and ACLs'),
      t('acl-config', 'Configuring and verifying IOS ACLs'),
      t('stateful', 'Stateful inspection'),
      t('ngfw', 'Next-generation firewalls'),
      t('rule-design', 'Rule order, shadowing and implicit deny'),
      t('allow-deny-drop', 'Allow, deny and drop'),
      t('dmz', 'DMZ architecture'),
      t('segmentation', 'Segmentation and microsegmentation'),
    ],
    flagships: ['acl-filtering', 'stateful-vs-stateless', 'segmentation-designer'],
    prerequisites: ['14-nat'],
  },
  {
    id: '16-secure-access',
    number: 16,
    part: 'security',
    title: 'Secure access: VPN, ZTNA, NAC & Layer 2 security',
    summary: 'IPsec and TLS VPNs, Zero Trust access, 802.1X, AAA and switch security features.',
    topics: [
      t('ipsec', 'IPsec'),
      t('vpn-types', 'Site-to-site and remote access VPNs'),
      t('ztna-sase', 'ZTNA and SASE'),
      t('dot1x', '802.1X and NAC'),
      t('aaa', 'AAA: RADIUS and TACACS+'),
      t('l2-security', 'DHCP snooping, DAI, storm control and RA Guard'),
    ],
    flagships: ['ipsec-tunnel', 'dot1x', 'arp-spoofing'],
    prerequisites: ['15-firewalls'],
  },
  {
    id: '17-threats-monitoring',
    number: 17,
    part: 'security',
    title: 'Threats, attacks & monitoring',
    summary: 'How attackers abuse networks, and how IDS/IPS, NetFlow and logging catch them.',
    topics: [
      t('attacks-by-layer', 'Attacks by layer'),
      t('misconfigurations', 'Common misconfigurations'),
      t('ids-ips', 'IDS and IPS'),
      t('netflow', 'NetFlow and IPFIX'),
      t('logging-siem', 'Syslog and SIEM'),
    ],
    flagships: ['attack-and-defend'],
    prerequisites: ['16-secure-access'],
  },
  {
    id: '18-wireless',
    number: 18,
    part: 'enterprise',
    title: 'Wireless networking',
    summary: 'RF, bands and channels, Wi-Fi standards, enterprise WLANs and wireless security.',
    topics: [
      t('rf', 'RF fundamentals'),
      t('bands-channels', 'Bands, channels and interference'),
      t('standards', 'Wi-Fi standards'),
      t('wlan-architecture', 'Autonomous, controller-based and cloud APs'),
      t('wpa', 'WPA2 and WPA3'),
      t('enterprise-wifi', 'Enterprise Wi-Fi and roaming'),
      t('wireless-attacks', 'Wireless attacks'),
    ],
    flagships: ['channel-planner', 'wpa-handshake'],
    prerequisites: ['07-switching', '16-secure-access'],
  },
  {
    id: '19-enterprise',
    number: 19,
    part: 'enterprise',
    title: 'Enterprise & data-centre architecture',
    summary: 'Three-tier and spine-leaf designs, WAN, load balancers, proxies, HA and QoS.',
    topics: [
      t('three-tier', 'Core, distribution and access'),
      t('spine-leaf', 'Spine-leaf'),
      t('wan', 'WAN and SD-WAN'),
      t('load-balancers', 'Load balancers'),
      t('proxies', 'Forward and reverse proxies'),
      t('high-availability', 'High availability and failover'),
      t('virtualisation', 'Virtualisation: hypervisors, containers, VRFs'),
      t('qos', 'Quality of Service'),
    ],
    flagships: ['failover'],
    prerequisites: ['10-dynamic-routing', '15-firewalls'],
  },
  {
    id: '20-operations',
    number: 20,
    part: 'enterprise',
    title: 'Network operations & automation',
    summary: 'Documentation, configuration and change management, monitoring, automation and AI.',
    topics: [
      t('documentation', 'Network documentation'),
      t('config-management', 'Configuration management'),
      t('monitoring', 'Monitoring: SNMP, NetFlow, syslog'),
      t('availability', 'Availability and DR metrics'),
      t('management-approaches', 'Management approaches and IaC'),
      t('ansible', 'APIs, JSON and Ansible'),
      t('ai-netops', 'AI in network operations'),
    ],
    flagships: ['config-drift'],
    prerequisites: ['17-threats-monitoring'],
  },
  {
    id: '21-cloud',
    number: 21,
    part: 'enterprise',
    title: 'Cloud networking (AWS & Azure)',
    summary: 'VPCs and VNets, routing, security groups, gateways, peering and hybrid connectivity.',
    topics: [
      t('vpc-vnet', 'VPCs and VNets'),
      t('cloud-routing', 'Subnets and route tables'),
      t('cloud-filtering', 'Security groups, NACLs and NSGs'),
      t('gateways', 'Internet and NAT gateways'),
      t('peering-transit', 'Peering and transit'),
      t('private-endpoints', 'Private endpoints'),
      t('hybrid', 'VPN gateways, Direct Connect and ExpressRoute'),
      t('cloud-lb-dns', 'Cloud load balancing and DNS'),
    ],
    flagships: ['onprem-cloud-map', 'vpc-packet-walk'],
    prerequisites: ['19-enterprise'],
  },
  {
    id: '22-troubleshooting',
    number: 22,
    part: 'mastery',
    title: 'Troubleshooting methodology & tools',
    summary: 'A systematic method, the command-line tools, and a catalogue of real faults.',
    topics: [
      t('method', 'The troubleshooting method'),
      t('host-tools', 'ipconfig, ip, arp, route'),
      t('reachability', 'ping and traceroute'),
      t('dns-tools', 'nslookup and dig'),
      t('sockets-tools', 'netstat, ss and curl'),
      t('capture', 'tcpdump and Wireshark'),
      t('fault-catalogue', 'Fault catalogue'),
    ],
    flagships: ['troubleshooting-tickets', 'troubleshooting-tickets-2'],
    prerequisites: ['17-threats-monitoring', '20-operations'],
  },
  {
    id: '23-capstone',
    number: 23,
    part: 'mastery',
    title: 'Capstone',
    summary: 'The full web request journey, an enterprise build, and a consulting case study.',
    topics: [
      t('journey-full', 'The journey of a web request — full depth'),
      t('enterprise-build', 'Build a segmented enterprise network'),
      t('consulting-case', 'Consulting case study'),
    ],
    flagships: ['web-request-journey', 'enterprise-reference'],
    prerequisites: ['22-troubleshooting', '21-cloud'],
  },
];

export function getModule(id: string): ModuleDef | undefined {
  return modules.find((m) => m.id === id);
}

export function allTopics(): { module: ModuleDef; topic: TopicDef }[] {
  return modules.flatMap((module) => module.topics.map((topic) => ({ module, topic })));
}
