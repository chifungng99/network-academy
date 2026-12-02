/**
 * Core engine types: topology definitions (static config), runtime device state (changes as the
 * simulation runs), and the trace (the ordered record of everything that happened).
 */
import type { Ipv4 } from '../addressing/ipv4';
import type { MacAddr } from '../addressing/mac';
import type { OsiLayer } from '../pdu/dissect';
import type { DnsRecord, DnsType, EthernetFrame, FlowRecord, IpsecProposal } from '../pdu/types';

export type DeviceId = string;
export type InterfaceId = string;
export type LinkId = string;

export type DeviceKind = 'host' | 'server' | 'switch' | 'router';

export interface InterfaceSpec {
  id: InterfaceId;
  mac: MacAddr;
  /** "192.168.10.10/24" for Layer 3 interfaces. */
  ip?: string;
  /** Switch access ports: the access VLAN (default 1). Router subinterfaces: the 802.1Q VLAN they use. */
  vlan?: number;
  /** Switch ports: access (one VLAN, untagged) or trunk (many VLANs, 802.1Q-tagged). Default access. */
  mode?: 'access' | 'trunk';
  /** Trunk ports: VLANs allowed on the trunk (default: all). */
  allowedVlans?: number[];
  /** Trunk ports: the native VLAN, sent untagged (default 1). Router subinterfaces: true if this subinterface is the native VLAN. */
  nativeVlan?: number;
  /** Router subinterfaces (e.g. "Gi0/0.10"): the physical interface they live on. */
  parent?: InterfaceId;
  /** Switch access ports: port security. */
  portSecurity?: PortSecurityConfig;
  /** Administrative state (default up). */
  up?: boolean;
  /** Link speed in Mb/s (default 1000). Sets the spanning-tree port cost. */
  speedMbps?: number;
  /**
   * Duplex (default full). Both ends of a link should agree; a mismatch only matters when frames
   * are lost on the link (see LinkSpec.dropTcpData), which it then explains in the error counters.
   */
  duplex?: 'full' | 'half';
  /** Switch ports: spanning-tree port settings. */
  stp?: StpPortConfig;
  /** Router interfaces: OSPF enabled on this interface (ip ospf 1 area 0). */
  ospf?: OspfIfConfig;
  /** Router LAN interfaces: HSRP (standby <group> ip <vip>). */
  hsrp?: HsrpConfig;
  /** Hosts: get the address, gateway and DNS server from DHCP (leave `ip` unset). */
  dhcp?: boolean;
  /** Router interfaces: DHCP relay (ip helper-address) — forward DHCP broadcasts to this server. */
  helperAddress?: Ipv4;
  /** Router interfaces: IPv4 access lists applied here (ip access-group <name> in|out). */
  accessGroup?: { in?: string; out?: string };
  /** IPv6 configuration (absent = IPv6 disabled on this interface). */
  ipv6?: Ipv6IfConfig;
}

export interface PortSecurityConfig {
  /** Maximum secure MAC addresses (default 1). */
  maximum?: number;
  /** What happens on a violation (default shutdown → err-disabled). */
  violation?: 'shutdown' | 'restrict' | 'protect';
  /** Learned addresses are saved into the configuration. */
  sticky?: boolean;
}

/** A DHCP scope (pool) for one subnet. */
export interface DhcpScope {
  /** The subnet, e.g. "192.168.10.0/24". Chosen by the relay's giaddr, or the server's own subnet. */
  network: string;
  /** First and last address to lease. */
  start: Ipv4;
  end: Ipv4;
  gateway: Ipv4;
  dns: Ipv4;
  leaseSeconds?: number;
  /** MAC → fixed address. */
  reservations?: { mac: MacAddr; ip: Ipv4 }[];
}

/** HSRP version 1 on an interface. */
export interface HsrpConfig {
  group: number;
  /** The virtual IP the hosts use as their default gateway. */
  vip: Ipv4;
  /** standby <group> priority (default 100). */
  priority?: number;
  /** standby <group> preempt (default off). */
  preempt?: boolean;
  /** When HSRP starts on this interface (default 0), e.g. a router that boots later. */
  startAtMs?: number;
}

export type HsrpState = 'Init' | 'Speak' | 'Standby' | 'Active';

export interface HsrpPeer {
  ip: Ipv4;
  priority: number;
  state: 'speak' | 'standby' | 'active';
  lastHeard: number;
}

export interface HsrpIfState {
  state: HsrpState;
  /** Other routers heard in this group. */
  peers: HsrpPeer[];
  /** Simulation time the current hold timer was armed (to ignore stale timers). */
  holdSince: number;
}

/** OSPFv2 on a router (router ospf 1). Only interfaces with `ospf` set take part. */
export interface OspfConfig {
  /** router-id; default: highest loopback address, else highest interface address. */
  routerId?: Ipv4;
  /** When OSPF starts (default 0). */
  startAtMs?: number;
  /** auto-cost reference-bandwidth in Mb/s (default 100). */
  referenceBandwidthMbps?: number;
}

export interface OspfIfConfig {
  /** Area (default 0.0.0.0, the backbone). Only area 0 is modelled. */
  area?: string;
  /** ip ospf cost (default: reference bandwidth ÷ interface speed, minimum 1). */
  cost?: number;
  /** ip ospf priority (default 1; 0 = never DR/BDR). */
  priority?: number;
  /** ip ospf network (default broadcast on Ethernet). */
  network?: 'broadcast' | 'point-to-point';
  /** passive-interface: advertise the subnet, send no Hellos. */
  passive?: boolean;
  /** ip ospf hello-interval / dead-interval in seconds (defaults 10 / 40). */
  helloInterval?: number;
  deadInterval?: number;
}

/** Spanning tree on a switch (one instance, shown as VLAN 1). Absent = spanning tree disabled. */
export interface StpConfig {
  /** pvst = classic 802.1D timers (Cisco PVST+); rapid-pvst = RSTP (802.1w). Default pvst. */
  mode?: 'pvst' | 'rapid-pvst';
  /** Bridge priority, a multiple of 4096 (default 32768). The VLAN number is added (extended system ID). */
  priority?: number;
  /** Forward delay in ms (default 15 000). */
  forwardDelayMs?: number;
  /** When the switch is powered on and starts spanning tree (default 0). */
  startAtMs?: number;
}

export interface StpPortConfig {
  /** Port cost (default from speed: 10 Mb/s → 100, 100 → 19, 1000 → 4, 10 000 → 2). */
  cost?: number;
  /** Port priority, a multiple of 16 (default 128). */
  portPriority?: number;
  /** spanning-tree portfast: an edge port that goes straight to forwarding. */
  portfast?: boolean;
  /** spanning-tree bpduguard enable: err-disable the port if a BPDU arrives. */
  bpduGuard?: boolean;
  /** spanning-tree guard root: refuse superior BPDUs (root-inconsistent). */
  rootGuard?: boolean;
}

export interface Ipv6IfConfig {
  /** Static global/unique-local addresses, e.g. "2001:db8:10::1/64". Active from the start. */
  addresses?: string[];
  /** Explicit link-local address (e.g. "fe80::1"); otherwise formed from the interface ID. */
  linkLocal?: string;
  /** Hosts with static addresses: a static default gateway, usually the router's link-local (e.g. "fe80::1"). */
  defaultRouter?: string;
  /** Hosts: form addresses with SLAAC from Router Advertisements. */
  slaac?: boolean;
  /** How the interface ID is formed: modified EUI-64 from the MAC (default) or random. */
  iid?: 'eui64' | 'random';
  /** Routers: send Router Advertisements for the /64s of `addresses`. */
  advertise?: boolean;
  /** RA M flag (addresses from DHCPv6). */
  managed?: boolean;
  /** RA O flag (other settings from DHCPv6). */
  other?: boolean;
}

export interface DeviceSpec {
  id: DeviceId;
  kind: DeviceKind;
  label: string;
  /** Descriptive caption, e.g. "Windows 11 laptop" or "Cisco Catalyst access switch". */
  model?: string;
  interfaces: InterfaceSpec[];
  /** Default gateway for hosts. */
  gateway?: Ipv4;
  /** Static routes for routers. */
  routes?: StaticRouteSpec[];
  /** IPv6 static routes for routers. */
  routes6?: Ipv6StaticRouteSpec[];
  /** DNS server a host's stub resolver asks. */
  dns?: Ipv4;
  /** Network services the device runs (servers). */
  services?: ServiceSpec[];
  /** NAT/PAT configuration (routers). */
  nat?: NatConfig;
  /** IPv4 access lists (routers), applied to interfaces with `accessGroup`. */
  acls?: AclSpec[];
  /** A stateful zone-based firewall (routers). */
  firewall?: FirewallConfig;
  /** Routers: management-plane settings with no packet-level effect here (shown in show running-config). */
  mgmt?: { ntpServer?: Ipv4; transportInput?: 'ssh' | 'telnet ssh' | 'telnet' | 'all' };
  /** NetFlow (routers): count flows on every routed packet and export them to a collector (UDP 2055). */
  netflow?: { collector: Ipv4; exportIntervalMs?: number };
  /** SPAN (switches): copy every frame received on `sources` out of `destination` (monitor session, rx). */
  span?: { sources: InterfaceId[]; destination: InterfaceId };
  /** A site-to-site IPsec VPN (routers): IKEv2 plus ESP tunnel mode. */
  ipsec?: IpsecConfig;
  /** Spanning tree (switches). */
  stp?: StpConfig;
  /** OSPF (routers). */
  ospf?: OspfConfig;
  /** Routers: logging host (syslog over UDP 514) and the trap level (default 6, informational). */
  logging?: { host?: Ipv4; trapLevel?: number };
  /** Routers: SNMP traps (snmp-server host <ip> version 2c <community>). */
  snmp?: { trapHost: Ipv4; community: string };
  /** Routers: an ACL/policy stops the router sending ICMP Time Exceeded (traceroute shows *). */
  suppressTimeExceeded?: boolean;
  /** DHCP snooping (switches): DHCP server messages are only accepted on trusted ports. */
  dhcpSnooping?: { trusted: InterfaceId[] };
  /** Dynamic ARP Inspection (switches): ARP on untrusted ports must match the DHCP snooping bindings. */
  dai?: { trusted: InterfaceId[] };
  /** Hosts: forward IP packets not addressed to them (as an attacker in the middle would). */
  ipForward?: boolean;
  /** Diagram position (ignored by the engine). */
  position: { x: number; y: number };
}

export interface StaticRouteSpec {
  /** Destination prefix, e.g. "10.20.0.0/16" or "0.0.0.0/0" for a default route. */
  to: string;
  /** Next-hop address. It need not be on a connected subnet: IOS resolves it recursively. */
  via?: Ipv4;
  /** Exit interface (ip route … GigabitEthernet0/1 [next-hop]). Without `via`, the destination is treated as on-link. */
  iface?: InterfaceId;
  /** Administrative distance (default 1 for static; set higher for a floating static route). */
  ad?: number;
  /**
   * A route shown as already learned from a dynamic routing protocol, for teaching route
   * selection before the protocol itself is simulated. Default: a configured static route.
   */
  learned?: { protocol: 'ospf' | 'eigrp' | 'rip' | 'bgp'; metric: number };
}

/** IPv6 static route (ipv6 route <prefix> [interface] <next-hop>). */
export interface Ipv6StaticRouteSpec {
  /** e.g. "2001:db8:30::/64" or "::/0". */
  to: string;
  /** Next hop: a global address on a connected prefix, or a link-local address (then `iface` is required). */
  via: string;
  iface?: InterfaceId;
  ad?: number;
}

export type ServiceSpec =
  | { type: 'http'; port: number; site?: string }
  /** HTTPS (TLS 1.3 over TCP); with `http3`, also HTTP/3 over QUIC on UDP 443. */
  | { type: 'https'; port: number; site: string; http3?: boolean }
  | { type: 'tcp-listener'; port: number; name: string }
  /**
   * Accepts bulk TCP transfers (like a file upload) into a receive buffer of `bufferBytes`. The
   * application reads `readBytes` every `readEveryMs`; without them it reads everything at once.
   */
  | { type: 'tcp-sink'; port: number; bufferBytes?: number; readBytes?: number; readEveryMs?: number }
  /** A DHCP server (UDP 67) with one or more scopes. */
  | { type: 'dhcp-server'; scopes: DhcpScope[] }
  /** Network management station: receives syslog (UDP 514) and SNMP traps (UDP 162). */
  | { type: 'nms' }
  /**
   * A network IDS sensor (on a SPAN destination port): inspects every frame it sees, alerts on port
   * scans and on ARP replies that contradict its baseline (`watch`: IP → known MAC), and sends
   * alerts to a SIEM as syslog.
   */
  | { type: 'ids'; siem?: Ipv4; watch?: Record<Ipv4, MacAddr>; scanThreshold?: number }
  | { type: 'dns-recursive'; rootHints: Ipv4[] }
  | { type: 'dns-authoritative'; zone: string; records: DnsRecord[] };

/**
 * An IOS access-list address, written as on the command line: "any", "host 192.0.2.1", or an
 * address and wildcard mask, "192.168.20.0 0.0.0.255".
 */
export type AclAddress = string;

export type AclPort =
  { op: 'eq' | 'neq' | 'gt' | 'lt'; port: number } | { op: 'range'; from: number; to: number };

/** One access-control entry. Standard ACLs use only `action` and `src`. */
export interface AclEntry {
  /** Sequence number (default 10, 20, 30… in order). */
  seq?: number;
  action: 'permit' | 'deny';
  /** Extended ACLs: the protocol matched (default ip = any IPv4 packet). */
  protocol?: 'ip' | 'tcp' | 'udp' | 'icmp';
  src: AclAddress;
  srcPort?: AclPort;
  /** Extended ACLs: destination (default any). */
  dst?: AclAddress;
  dstPort?: AclPort;
  /** Extended ACLs, ICMP: match one message type. */
  icmpType?: 'echo' | 'echo-reply' | 'unreachable' | 'time-exceeded';
  /** Extended ACLs, TCP: match only segments with ACK or RST set (replies to connections opened from the other side). */
  established?: boolean;
}

/** An IPv4 access list: numbered (1–99 standard, 100–199 extended) or named. */
export interface AclSpec {
  name: string;
  type: 'standard' | 'extended';
  entries: AclEntry[];
}

/** Site-to-site IPsec: protect traffic between two networks through a tunnel to `peer`. */
export interface IpsecConfig {
  /** The other gateway's public address. */
  peer: Ipv4;
  /** The outside interface the tunnel runs over (where the crypto map is applied). */
  iface: InterfaceId;
  /** Protected traffic: from `local` to `remote` (CIDR), mirrored at the peer. */
  local: string;
  remote: string;
  /** IKE/IPsec proposals this router offers or accepts, in order of preference. */
  proposals: IpsecProposal[];
  /** Which pre-shared key this router has (an illustrative label — peers must have the same one). */
  pskId: string;
}

/** IKE and IPsec SA state on one router (show crypto ikev2 sa / show crypto ipsec sa). */
export interface IpsecState {
  state: 'idle' | 'init-sent' | 'init-received' | 'auth-sent' | 'established' | 'failed';
  role?: 'initiator' | 'responder';
  initiatorSpi?: string;
  responderSpi?: string;
  proposal?: IpsecProposal;
  /** ESP SPI this router uses for packets it sends, and the one it expects to receive. */
  spiOut?: number;
  spiIn?: number;
  seq: number;
  encaps: number;
  decaps: number;
  failure?: string;
}

/** One rule of a zone-pair policy. The first rule whose match covers the packet decides. */
export interface ZoneRule {
  /** Source and destination zones (the zone pair). */
  from: string;
  to: string;
  /** inspect = allow and track (replies come back automatically); pass = allow one way, stateless; drop. */
  action: 'inspect' | 'pass' | 'drop';
  /** What the rule matches (as in an extended ACL); omitted = any traffic. */
  match?: {
    protocol?: 'ip' | 'tcp' | 'udp' | 'icmp';
    src?: AclAddress;
    dst?: AclAddress;
    dstPort?: AclPort;
    icmpType?: AclEntry['icmpType'];
  };
  /** A label, like a class-map name. */
  name?: string;
}

/** Zone-based firewall: interface → zone, plus zone-pair rules. Unmatched inter-zone traffic is dropped. */
export interface FirewallConfig {
  zones: Record<InterfaceId, string>;
  rules: ZoneRule[];
}

/** A connection the firewall is tracking ("ip:port" endpoints; plain ip for non-TCP/UDP/ICMP). */
export interface FwSession {
  proto: 'tcp' | 'udp' | 'icmp' | 'ip';
  initiator: string;
  responder: string;
  /** "INSIDE → OUTSIDE" */
  zones: string;
  state: 'open' | 'closing';
  packets: number;
}

export interface NatConfig {
  inside: InterfaceId[];
  outside: InterfaceId;
  /** Static port forwards: outside TCP port → inside host and port. */
  staticTcp?: { globalPort: number; insideIp: Ipv4; insidePort: number }[];
  /** Static one-to-one NAT (ip nat inside source static <local> <global>). */
  staticNat?: { insideIp: Ipv4; globalIp: Ipv4 }[];
  /**
   * A pool of inside global addresses (ip nat pool … / ip nat inside source list … pool …).
   * Without `overload`, each inside host takes a whole address (dynamic NAT); with it, hosts share
   * the first address, told apart by port (PAT). No pool: PAT on the outside interface address.
   */
  pool?: { name: string; addresses: Ipv4[]; overload?: boolean };
}

export interface PortRef {
  device: DeviceId;
  iface: InterfaceId;
}

export interface LinkSpec {
  id: LinkId;
  a: PortRef;
  b: PortRef;
  /** Loss injection: drop the nth TCP segments carrying data that cross this link (1-based, either direction). */
  dropTcpData?: number[];
  medium?: 'copper' | 'fibre' | 'wireless';
  /** One-way propagation + serialisation delay in ms (illustrative). */
  delayMs?: number;
}

export interface Topology {
  id: string;
  name: string;
  devices: DeviceSpec[];
  links: LinkSpec[];
}

// ── Runtime state ────────────────────────────────────────────────────────

export interface ArpEntry {
  ip: Ipv4;
  mac: MacAddr;
  iface: InterfaceId;
  type: 'dynamic' | 'static';
  /** Simulation time (ms) the entry was created or last refreshed. */
  updatedAt: number;
}

export interface MacEntry {
  mac: MacAddr;
  vlan: number;
  port: InterfaceId;
  type: 'dynamic' | 'static';
  updatedAt: number;
}

/** A packet waiting for ARP to resolve its next hop. */
export interface PendingPacket {
  nextHop: Ipv4;
  iface: InterfaceId;
  frame: EthernetFrame;
  /** Explanation to show when the packet is finally sent. */
  note?: string;
}

/** State shared by every device that has an IP stack (hosts, servers, routers). */
export type V6AddrState = 'tentative' | 'preferred' | 'duplicate';

export interface V6Address {
  iface: InterfaceId;
  address: string;
  prefix: number;
  state: V6AddrState;
  origin: 'link-local' | 'slaac' | 'static';
}

export type NdState = 'INCOMPLETE' | 'REACHABLE' | 'STALE';

export interface NdEntry {
  ip: string;
  mac?: MacAddr;
  iface: InterfaceId;
  state: NdState;
  isRouter: boolean;
}

export interface V6Router {
  address: string;
  iface: InterfaceId;
  lifetime: number;
}

export interface V6Prefix {
  network: string;
  prefix: number;
  iface: InterfaceId;
}

export interface PendingPacket6 {
  nextHop: string;
  iface: InterfaceId;
  packet: import('../pdu/types').Ipv6Packet;
}

/** IPv6 runtime state of an IP node (empty when IPv6 is not configured). */
export interface Ipv6State {
  addresses: V6Address[];
  neighbors: NdEntry[];
  routers: V6Router[];
  onLink: V6Prefix[];
  pending: PendingPacket6[];
  ndAttempts: Record<string, number>;
  /** Hop limit for packets this node originates (learned from RAs). */
  hopLimit: number;
  awaiting: { seq: number; to: string }[];
}

export interface IpNodeState {
  ipv6: Ipv6State;
  arp: ArpEntry[];
  pending: PendingPacket[];
  /** Outstanding ARP resolutions: next-hop IP → requests sent so far. */
  arpAttempts: Record<Ipv4, number>;
  ipId: number;
  /** Human-readable console output (e.g. ping results). */
  console: string[];
  /** Interface error counters (absent until an error happens). */
  ifErrors?: Record<InterfaceId, IfErrorCounters>;
}

/** The error counters `show interfaces` reports, for the faults the engine models. */
export interface IfErrorCounters {
  /** Frames received with a bad FCS (input errors, CRC). */
  crc: number;
  /** Collisions detected after the first 64 bytes: the signature of a half-duplex port facing full duplex. */
  lateCollisions: number;
}

export type TcpState =
  | 'SYN-SENT'
  | 'SYN-RECEIVED'
  | 'ESTABLISHED'
  | 'FIN-WAIT-1'
  | 'FIN-WAIT-2'
  | 'CLOSE-WAIT'
  | 'LAST-ACK'
  | 'TIME-WAIT';

export interface TcpConn {
  localPort: number;
  remoteIp: Ipv4;
  remotePort: number;
  state: TcpState;
  role: 'client' | 'server';
  /** Initial sequence numbers (ours, and the peer's once known). */
  iss: number;
  irs?: number;
  /** Next sequence number we will send / we expect to receive. */
  sndNxt: number;
  rcvNxt: number;
  taskId?: number;
  /** TLS progress on this connection, if it carries HTTPS. */
  tls?: 'hello-sent' | 'established';
}

/** A QUIC connection (HTTP/3), tracked per remote endpoint. */
export interface QuicConn {
  localPort: number;
  remoteIp: Ipv4;
  remotePort: number;
  role: 'client' | 'server';
  stage: 'initial-sent' | 'handshake' | 'established';
  dcid: string;
  taskId?: number;
}

export interface DnsCacheEntry {
  name: string;
  type: DnsType;
  data: string;
  ttl: number;
  cachedAt: number;
}

/** A user-level job a host is working on (e.g. fetching a web page). */
export interface AppTask {
  id: number;
  kind: 'http-get' | 'dns-lookup' | 'tcp-connect';
  name?: string;
  ip?: Ipv4;
  port: number;
  path?: string;
  srcPort?: number;
  /** https → TLS on top of TCP (or QUIC when `http3`). */
  tls?: boolean;
  http3?: boolean;
  state: 'resolving' | 'connecting' | 'requesting' | 'done' | 'failed';
  /** Outstanding DNS query (id and source port). */
  dnsQuery?: { id: number; port: number };
}

/** A recursive resolver's in-progress lookup on behalf of a client. */
export interface Resolution {
  qname: string;
  qtype: DnsType;
  client: { ip: Ipv4; port: number; id: number };
  /** The query currently outstanding to an upstream server. */
  upstream: { id: number; port: number; server: Ipv4; zone: string };
  hops: number;
}

export interface HostState extends IpNodeState {
  kind: 'host';
  /** Echo requests sent and not yet answered (by a reply or an ICMP error). */
  awaiting: { seq: number; to: Ipv4 }[];
  tcp: TcpConn[];
  dnsCache: DnsCacheEntry[];
  tasks: AppTask[];
  resolutions: Resolution[];
  nextPort: number;
  quic: QuicConn[];
  /** Bulk TCP transfers (tcp-transfer action / tcp-sink service). */
  flows?: TcpFlow[];
  /** DHCP client state. */
  dhcp?: DhcpClientState;
  /** A traceroute in progress (or finished). */
  trace?: { to: Ipv4; hop: number; maxHops: number; done: boolean };
  /** Network management station: syslog messages and SNMP traps received. */
  nmsLog?: string[];
  /** DHCP server: leases handed out. */
  leases?: DhcpLease[];
  /** IDS sensor: per-source SYN tracking, alerts raised, and what has already been alerted. */
  ids?: { syns: Record<string, { ports: number[]; first: number }>; alerts: string[]; alerted: string[] };
  /** Port scan in progress: target, ports, results so far. */
  scan?: {
    to: Ipv4;
    ports: number[];
    srcPort: number;
    results: Record<number, 'open' | 'closed' | 'filtered'>;
  };
}

export interface DhcpLeaseInfo {
  ip: Ipv4;
  prefix: number;
  gateway: Ipv4;
  dns: Ipv4;
  server: Ipv4;
  leaseSeconds: number;
  obtainedAt: number;
}

export interface DhcpClientState {
  state: 'INIT' | 'SELECTING' | 'REQUESTING' | 'BOUND' | 'APIPA';
  xid: number;
  attempts: number;
  /** The offer being requested. */
  offer?: { ip: Ipv4; server: Ipv4 };
  lease?: DhcpLeaseInfo;
}

export interface DhcpLease {
  ip: Ipv4;
  mac: MacAddr;
  state: 'offered' | 'bound';
  /** Simulation time the lease was granted (ms). */
  since: number;
  leaseSeconds: number;
  reserved?: boolean;
}

/**
 * A bulk TCP transfer, from either end. Sequence numbers are kept relative (0 = first data byte);
 * on the wire they are offset by the initial sequence number.
 */
export interface TcpFlow {
  role: 'sender' | 'receiver';
  localPort: number;
  remoteIp: Ipv4;
  remotePort: number;
  state:
    | 'SYN-SENT'
    | 'SYN-RECEIVED'
    | 'ESTABLISHED'
    | 'FIN-WAIT-1'
    | 'FIN-WAIT-2'
    | 'LAST-ACK'
    | 'TIME-WAIT'
    | 'CLOSED';
  iss: number;
  irs: number;
  mss: number;
  // ── Sender ──
  total: number;
  /** Oldest unacknowledged byte, and next byte to send. */
  sndUna: number;
  sndNxt: number;
  /** Congestion window and slow-start threshold, in bytes. */
  cwnd: number;
  ssthresh: number;
  /** The receiver's advertised window, in bytes. */
  rwnd: number;
  dupAcks: number;
  /** Retransmission timeout (ms) and the time the current timer was armed (-1 = not armed). */
  rto: number;
  rtoSince: number;
  retransmissions: number;
  /** Sender is in fast recovery until this byte is acknowledged. */
  recover?: number;
  // ── Receiver ──
  rcvNxt: number;
  bufferSize: number;
  /** Bytes received in order but not yet read by the application. */
  buffered: number;
  /** Out-of-order segments held for reassembly: [start, end) in relative bytes. */
  ooo: [number, number][];
  delivered: number;
}

export type RouteSource = 'connected' | 'local' | 'static' | 'ospf' | 'eigrp' | 'rip' | 'bgp';

export interface Route {
  network: Ipv4;
  prefix: number;
  source: RouteSource;
  /** Administrative distance: 0 connected/local, 1 static by default. */
  ad: number;
  metric: number;
  /** The next hop as configured or learned (shown in `show ip route`). */
  nextHop?: Ipv4;
  /** Exit interface (resolved recursively for static routes). */
  iface: InterfaceId;
  /** The on-link address frames are actually sent to (differs from `nextHop` for recursive routes). */
  gateway?: Ipv4;
  /** Static route configured with an exit interface (IOS then shows the interface). */
  ifaceConfigured?: boolean;
}

export interface NatEntry {
  /** 'ip': an address-only translation (static or dynamic NAT), shown with --- for ports. */
  proto: 'tcp' | 'udp' | 'icmp' | 'ip';
  /** "ip:port" strings, as in `show ip nat translations`. */
  insideLocal: string;
  insideGlobal: string;
  outside: string;
  type: 'dynamic' | 'static';
}

export interface RouterState extends IpNodeState {
  kind: 'router';
  routes: Route[];
  nat: NatEntry[];
  /** IPsec VPN state. */
  ipsec?: IpsecState;
  /** Running-configuration facts after a change during the run (otherwise read from the spec). */
  runningConfig?: Record<string, string>;
  /** NetFlow cache (flows not yet exported), export sequence number, and whether an export is scheduled. */
  flows?: FlowRecord[];
  flowSeq?: number;
  flowExportPending?: boolean;
  /** Zone-based firewall session table. */
  fwSessions?: FwSession[];
  /** Access-list hit counts: ACL name → matches per entry (in entry order). */
  aclHits?: Record<string, number[]>;
  /** Interfaces whose link has failed during the scenario. */
  linkDown?: InterfaceId[];
  /** OSPF (absent until OSPF starts). */
  ospf?: OspfState;
  /** HSRP state per interface. */
  hsrp?: Record<InterfaceId, HsrpIfState>;
  /** Local log buffer (show logging). */
  log?: string[];
}

export type OspfIfState = 'Down' | 'Loopback' | 'Waiting' | 'P2P' | 'DR' | 'BDR' | 'DROTHER' | 'Passive';
export type OspfNbrState = 'Init' | '2-Way' | 'ExStart' | 'Exchange' | 'Loading' | 'Full';

export interface OspfIface {
  state: OspfIfState;
  network: 'broadcast' | 'point-to-point';
  cost: number;
  priority: number;
  /** DR and BDR interface addresses ('0.0.0.0' = none). */
  dr: Ipv4;
  bdr: Ipv4;
  helloInterval: number;
  deadInterval: number;
}

export interface OspfNeighbor {
  routerId: Ipv4;
  iface: InterfaceId;
  ip: Ipv4;
  mac: MacAddr;
  priority: number;
  state: OspfNbrState;
  /** The DR/BDR this neighbour declares in its Hellos. */
  dr: Ipv4;
  bdr: Ipv4;
  sentDbd?: boolean;
  /** LSAs requested from this neighbour and not yet received. */
  pending?: string[];
}

export interface OspfState {
  routerId: Ipv4;
  ifaces: Record<InterfaceId, OspfIface>;
  neighbors: OspfNeighbor[];
  lsdb: import('../pdu/types').Lsa[];
  spfPending: boolean;
  /** Routes from the last SPF run, before they compete with other sources in the routing table. */
  spfRoutes: StaticRouteSpec[];
  spfRuns: number;
}

export interface SwitchState {
  kind: 'switch';
  macTable: MacEntry[];
  /** Ports shut down by a port-security violation. */
  errDisabled: InterfaceId[];
  /** Port security: secure MAC addresses learned per port. */
  secureMacs: Record<InterfaceId, MacAddr[]>;
  /** Port security: violation counter per port. */
  violations: Record<InterfaceId, number>;
  /** Spanning tree (absent when disabled or not yet started). */
  stp?: StpState;
  /** DHCP snooping binding table, learned from the Acks that pass through a trusted port. */
  dhcpBindings?: DhcpBinding[];
  /** Interface error counters (absent until an error happens). */
  ifErrors?: Record<InterfaceId, IfErrorCounters>;
}

/** One row of show ip dhcp snooping binding. */
export interface DhcpBinding {
  mac: MacAddr;
  ip: Ipv4;
  vlan: number;
  port: InterfaceId;
  leaseSeconds: number;
}

/** Bridge ID: priority (including the VLAN, the extended system ID) and MAC address. */
export interface BridgeId {
  priority: number;
  mac: MacAddr;
}

/** The information a BPDU carries, used to compare paths to the root. */
export interface PriorityVector {
  rootId: BridgeId;
  rootCost: number;
  bridgeId: BridgeId;
  portId: number;
}

export type StpRole = 'root' | 'designated' | 'alternate' | 'backup';
export type StpPortState = 'blocking' | 'listening' | 'learning' | 'forwarding' | 'discarding';

export interface StpPort {
  role: StpRole;
  state: StpPortState;
  /** Port ID: port priority × 256 + port number (shown as 128.1 etc.). */
  portId: number;
  cost: number;
  /** PortFast edge port. */
  edge: boolean;
  /** Best information received on this port. */
  received?: PriorityVector;
  /** Message age of that information (hops from the root, roughly). */
  receivedAge?: number;
  /** Root guard has blocked the port. */
  rootInconsistent?: boolean;
  /** Simulation time the current state began (ignores stale forward-delay timers). */
  since: number;
}

export interface StpState {
  mode: 'pvst' | 'rapid-pvst';
  bridgeId: BridgeId;
  rootId: BridgeId;
  rootCost: number;
  rootPort?: InterfaceId;
  ports: Record<InterfaceId, StpPort>;
}

export type DeviceState = HostState | RouterState | SwitchState;

/** Snapshot of every device's runtime state. Immutable: each step produces a new object. */
export type WorldState = Record<DeviceId, DeviceState>;

// ── Trace ────────────────────────────────────────────────────────────────

export type StepKind =
  | 'app' // an application/user action starts something
  | 'route-decision' // host decides: deliver locally or via gateway
  | 'arp-lookup' // ARP cache hit or miss
  | 'arp-request-sent'
  | 'arp-retry'
  | 'arp-failed'
  | 'arp-learn' // ARP cache updated from a received ARP message
  | 'arp-ignore' // ARP not for us and nothing to update
  | 'transmit' // a host/server puts a frame on the wire
  | 'mac-learn' // switch learns/refreshes a source MAC
  | 'forward' // switch forwards a known unicast out one port
  | 'flood' // switch sends out all ports in the VLAN except ingress
  | 'filter' // switch drops: destination is on the ingress port
  | 'nic-drop' // NIC discards a frame not addressed to it
  | 'deliver' // payload accepted by the destination's IP stack
  | 'icmp-reply' // host answers an echo request
  | 'complete' // a conversation finished (e.g. ping reply received)
  | 'no-route' // no route / no gateway: the packet cannot be sent
  | 'route-lookup' // router consults its routing table (longest prefix match)
  | 'ttl-expired' // router discards a packet whose TTL reached zero
  | 'icmp-error' // router generates an ICMP error back to the source
  | 'ping-timeout' // no reply within the ping timeout
  | 'tcp' // a TCP state-machine event (connection opened, accepted, closed, refused)
  | 'app-data' // an application handles a message (HTTP request/response, DNS query/answer)
  | 'dns-cache' // a resolver or stub checks its cache
  | 'nat-translate' // a router rewrites addresses/ports (NAT/PAT)
  | 'ndp' // IPv6 Neighbor Discovery and SLAAC: NS/NA, RS/RA, DAD, address formation
  | 'stp' // spanning tree: BPDUs, root election, port roles and states
  | 'ospf' // OSPF: Hellos, neighbour states, DR/BDR, database exchange, flooding, SPF
  | 'link-down' // a link fails during the scenario
  | 'fhrp' // first-hop redundancy (HSRP): Hellos, election, failover
  | 'link-loss' // a frame is lost on a link (injected loss)
  | 'dhcp' // DHCP client, server, relay and snooping
  | 'acl' // a router checks a packet against an access list
  | 'firewall' // a zone-based firewall inspects, passes or drops traffic between zones
  | 'l2-security' // a switch security feature acts (DHCP snooping bindings, Dynamic ARP Inspection)
  | 'attack' // an attacker's action (spoofed messages, intercepted traffic)
  | 'ipsec' // IKE negotiation and ESP encryption/decryption on a VPN gateway
  | 'monitoring' // IDS alerts, SPAN copies, NetFlow exports
  | 'automation' // configuration management: an automation run or a manual change
  | 'sim-limit'; // the simulation was stopped at its step limit (e.g. a loop without STP)

export interface Transmission {
  link: LinkId;
  from: PortRef;
  to: PortRef;
  frame: EthernetFrame;
}

export interface StateChange {
  device: DeviceId;
  table:
    | 'arp'
    | 'mac'
    | 'pending'
    | 'tcp'
    | 'dns'
    | 'nat'
    | 'task'
    | 'ndp'
    | 'ipv6-addr'
    | 'ipv6-router'
    | 'port-security'
    | 'stp'
    | 'ospf'
    | 'route'
    | 'hsrp'
    | 'tcp-flow'
    | 'dhcp'
    | 'session'
    | 'binding'
    | 'config'
    | 'counters';
  op: 'add' | 'update' | 'refresh' | 'remove';
  key: string;
  before?: unknown;
  after?: unknown;
}

export interface Decision {
  /** Machine-readable rule name, e.g. "same-subnet", "known-unicast", "broadcast-flood". */
  rule: string;
  /** One-line human explanation generated by the engine (scenario narration can override). */
  detail: string;
  data?: Record<string, unknown>;
}

export interface TraceStep {
  index: number;
  /** Simulation time in ms. Illustrative, not real-world latency. */
  time: number;
  device: DeviceId;
  kind: StepKind;
  /** The highest OSI layer the device examined for this step. */
  layer: OsiLayer;
  summary: string;
  /** Interface the PDU arrived on (for receive-side steps). */
  ingress?: InterfaceId;
  frame?: EthernetFrame;
  transmissions?: Transmission[];
  decision?: Decision;
  changes?: StateChange[];
  /** Device state after this step. */
  state: WorldState;
}

export interface Trace {
  topology: Topology;
  initial: WorldState;
  steps: TraceStep[];
}
