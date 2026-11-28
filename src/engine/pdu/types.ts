/**
 * Protocol Data Units as structured, nested objects. A frame contains a packet, which contains
 * a segment/message — exactly mirroring encapsulation. PDUs are plain data (no classes) so they
 * can be snapshotted, compared and serialised freely.
 */
import type { Ipv4 } from '../addressing/ipv4';
import type { Ipv6 } from '../addressing/ipv6';
import type { MacAddr } from '../addressing/mac';

export const ETHERTYPE_IPV4 = 0x0800;
export const ETHERTYPE_ARP = 0x0806;
export const ETHERTYPE_VLAN = 0x8100;
export const ETHERTYPE_IPV6 = 0x86dd;
export const IP_PROTO_ICMPV6 = 58;
export const IP_PROTO_ICMP = 1;
export const IP_PROTO_TCP = 6;
export const IP_PROTO_UDP = 17;

export interface Dot1QTag {
  /** VLAN ID, 12 bits (1–4094 usable). */
  vid: number;
  /** Priority Code Point (802.1p class of service), 3 bits. */
  pcp: number;
  /** Drop Eligible Indicator, 1 bit. */
  dei: 0 | 1;
}

export interface EthernetFrame {
  kind: 'ethernet';
  dst: MacAddr;
  src: MacAddr;
  /** Present only on 802.1Q trunk links. */
  dot1q?: Dot1QTag;
  /** A second (inner) tag — only in double-tagged frames, e.g. a VLAN-hopping attack or Q-in-Q. */
  dot1qInner?: Dot1QTag;
  /** EtherType (≥ 0x0600), or — for 802.3 frames with an LLC header, like BPDUs — the payload length. */
  etherType: number;
  payload: ArpPacket | Ipv4Packet | Ipv6Packet | BpduPacket;
}

/** IEEE 802.1D "all bridges" group address: BPDUs are sent here and never forwarded by a bridge. */
export const STP_MAC = '01:80:c2:00:00:00';

/** Spanning-tree BPDU (802.1D configuration BPDU, or 802.1w RST BPDU), carried in LLC (DSAP/SSAP 0x42). */
export interface BpduPacket {
  kind: 'bpdu';
  /** 0 = STP (802.1D), 2 = RSTP (802.1w). */
  version: 0 | 2;
  /** Topology change flag. */
  tc: boolean;
  /** RSTP only: the sending port's role. */
  role?: 'root' | 'designated' | 'alternate' | 'backup';
  /** RSTP only: proposal and agreement flags, learning/forwarding state flags. */
  proposal?: boolean;
  agreement?: boolean;
  learning?: boolean;
  forwarding?: boolean;
  rootId: import('../core/types').BridgeId;
  rootCost: number;
  bridgeId: import('../core/types').BridgeId;
  portId: number;
  /** Timers in seconds, as carried in the BPDU. */
  messageAge: number;
  maxAge: number;
  helloTime: number;
  forwardDelay: number;
}

export interface ArpPacket {
  kind: 'arp';
  /** 1 = request, 2 = reply. */
  op: 1 | 2;
  senderMac: MacAddr;
  senderIp: Ipv4;
  targetMac: MacAddr;
  targetIp: Ipv4;
}

export interface Ipv4Packet {
  kind: 'ipv4';
  dscp: number;
  ecn: number;
  identification: number;
  dontFragment: boolean;
  moreFragments: boolean;
  fragmentOffset: number;
  ttl: number;
  protocol: number;
  src: Ipv4;
  dst: Ipv4;
  payload: IcmpMessage | UdpDatagram | TcpSegment | OspfPacket | EspPacket;
}

export const NETFLOW_PORT = 2055;

/** One flow: packets sharing source, destination, protocol and ports, as a router counted them. */
export interface FlowRecord {
  src: Ipv4;
  dst: Ipv4;
  protocol: number;
  srcPort: number;
  dstPort: number;
  packets: number;
  bytes: number;
  /** Ingress interface (SNMP ifIndex). */
  inputIf: number;
  /** ms since the router started: first and last packet. */
  first: number;
  last: number;
  /** TCP flags seen (OR of all packets): 0x02 SYN, 0x10 ACK, 0x04 RST, 0x01 FIN. */
  tcpFlags: number;
}

/** A NetFlow version 9 export packet (RFC 3954), data records only (the template is implied). */
export interface NetflowMessage {
  kind: 'netflow';
  version: 9;
  sysUptime: number;
  sequence: number;
  sourceId: number;
  records: FlowRecord[];
}

export const IP_PROTO_ESP = 50;
export const IKE_PORT = 500;

/** One IKE/IPsec proposal: the algorithms both peers must agree on. */
export interface IpsecProposal {
  /** e.g. "aes-gcm-256" (an AEAD cipher: no separate integrity algorithm) or "aes-cbc-256". */
  encryption: string;
  integrity?: string;
  prf: string;
  /** Diffie-Hellman group, e.g. 19 (256-bit ECP) or 14 (2048-bit MODP). */
  dh: number;
}

/**
 * ESP (RFC 4303) in tunnel mode: the whole original packet travels encrypted inside. Modelled
 * structurally — the bytes on the wire are deterministic pseudo-random "ciphertext", not real
 * encryption — like TLS elsewhere in the simulator.
 */
export interface EspPacket {
  kind: 'esp';
  spi: number;
  seq: number;
  /** The protected packet (only the peers can see it). */
  inner: Ipv4Packet;
}

/** IKEv2 (RFC 7296) message, carried in UDP 500. */
export interface IkeMessage {
  kind: 'ikev2';
  exchange: 'IKE_SA_INIT' | 'IKE_AUTH';
  /** Sent by the original initiator of the IKE SA. */
  fromInitiator: boolean;
  response: boolean;
  initiatorSpi: string;
  responderSpi: string;
  messageId: number;
  /** Payload names in order, e.g. ["SA", "KE", "Ni"] or ["SK {IDi, AUTH, SA, TSi, TSr}"]. */
  payloads: string[];
  /** IKE_SA_INIT request: the proposals offered; response: the one chosen. */
  proposals?: IpsecProposal[];
  /** IKE_AUTH: the AUTH value, derived from the pre-shared key (illustrative). */
  auth?: string;
  /** IKE_AUTH: the SPI the sender wants for ESP packets sent TO it. */
  childSpi?: number;
  /** IKE_AUTH: traffic selectors (the protected networks), from the sender's point of view. */
  trafficSelectors?: { local: string; remote: string };
  notify?: 'NO_PROPOSAL_CHOSEN' | 'AUTHENTICATION_FAILED';
}

export const IP_PROTO_OSPF = 89;
export const OSPF_ALL_ROUTERS = '224.0.0.5';
export const OSPF_ALL_DR = '224.0.0.6';

/** Identifies one LSA instance in the link-state database. */
export interface LsaHeader {
  /** 1 = Router LSA, 2 = Network LSA. */
  type: 1 | 2;
  /** Router LSA: the originating router ID. Network LSA: the DR's interface address. */
  lsId: Ipv4;
  advRouter: Ipv4;
  /** Sequence number, starting at 0x80000001. */
  seq: number;
  /** Seconds since origination (illustrative in this model). */
  age: number;
  /** Filled in when a header is summarised from a full LSA (DBD, LSAck). */
  checksum?: number;
  length?: number;
}

export interface RouterLink {
  /** p2p: neighbour router ID; transit: DR interface address; stub: network address. */
  type: 'p2p' | 'transit' | 'stub';
  linkId: Ipv4;
  /** p2p and transit: this router's interface address. stub: the network mask. */
  linkData: Ipv4;
  metric: number;
}

export interface RouterLsa extends LsaHeader {
  type: 1;
  links: RouterLink[];
}

export interface NetworkLsa extends LsaHeader {
  type: 2;
  mask: Ipv4;
  /** Router IDs of the routers on the segment that are fully adjacent to the DR (and the DR itself). */
  attached: Ipv4[];
}

export type Lsa = RouterLsa | NetworkLsa;

/** OSPFv2 packet (RFC 2328 §A.3), IP protocol 89. */
export type OspfPacket =
  | (OspfCommon & {
      type: 1;
      hello: {
        mask: Ipv4;
        helloInterval: number;
        deadInterval: number;
        priority: number;
        dr: Ipv4;
        bdr: Ipv4;
        neighbors: Ipv4[];
      };
    })
  | (OspfCommon & {
      type: 2;
      dbd: { mtu: number; init: boolean; more: boolean; master: boolean; seq: number; headers: LsaHeader[] };
    })
  | (OspfCommon & { type: 3; requests: Pick<LsaHeader, 'type' | 'lsId' | 'advRouter'>[] })
  | (OspfCommon & { type: 4; lsas: Lsa[] })
  | (OspfCommon & { type: 5; acks: LsaHeader[] });

interface OspfCommon {
  kind: 'ospf';
  routerId: Ipv4;
  area: Ipv4;
}

export interface Ipv6Packet {
  kind: 'ipv6';
  trafficClass: number;
  flowLabel: number;
  /** Next Header: 58 = ICMPv6 (the only upper layer modelled for IPv6 so far). */
  nextHeader: number;
  hopLimit: number;
  src: Ipv6;
  dst: Ipv6;
  payload: Icmpv6Message;
}

/** Neighbor Discovery options (RFC 4861 §4.6). */
export interface NdPrefixInfo {
  prefix: Ipv6;
  prefixLength: number;
  /** On-link flag: addresses with this prefix are reachable directly. */
  onLink: boolean;
  /** Autonomous flag: hosts may form addresses from it with SLAAC. */
  autonomous: boolean;
  validLifetime: number;
  preferredLifetime: number;
}

export interface NdOptions {
  /** Source link-layer address (type 1). */
  sourceMac?: MacAddr;
  /** Target link-layer address (type 2). */
  targetMac?: MacAddr;
  prefixes?: NdPrefixInfo[];
  mtu?: number;
}

export type Icmpv6Body =
  | { type: 128 | 129; identifier: number; sequence: number; data: number[] }
  | { type: 133; options: NdOptions }
  | {
      type: 134;
      curHopLimit: number;
      /** M flag: get addresses from DHCPv6. */
      managed: boolean;
      /** O flag: get other settings (e.g. DNS) from DHCPv6. */
      other: boolean;
      routerLifetime: number;
      reachableTime: number;
      retransTimer: number;
      options: NdOptions;
    }
  | { type: 135; target: Ipv6; options: NdOptions }
  | { type: 136; target: Ipv6; router: boolean; solicited: boolean; override: boolean; options: NdOptions };

export type Icmpv6Message = { kind: 'icmpv6'; code: number } & Icmpv6Body;

export interface IcmpMessage {
  kind: 'icmp';
  /** 8 = echo request, 0 = echo reply, 3 = destination unreachable, 11 = time exceeded. */
  type: number;
  code: number;
  identifier: number;
  sequence: number;
  data: number[];
}

export interface UdpDatagram {
  kind: 'udp';
  srcPort: number;
  dstPort: number;
  /** Raw payload bytes, used when there is no structured application message. */
  data: number[];
  app?: AppMessage;
}

export interface TcpFlags {
  syn?: boolean;
  ack?: boolean;
  fin?: boolean;
  rst?: boolean;
  psh?: boolean;
}

export interface TcpSegment {
  kind: 'tcp';
  srcPort: number;
  dstPort: number;
  /** Absolute 32-bit sequence number (Wireshark shows these relative to the first SYN). */
  seq: number;
  ack: number;
  flags: TcpFlags;
  window: number;
  /** Maximum Segment Size option, sent only on SYN segments. */
  mss?: number;
  app?: AppMessage;
  /** Opaque payload length in bytes (bulk data with no application structure, e.g. a file transfer). */
  data?: number;
}

// ── Application messages ─────────────────────────────────────────────────

export type DnsType = 'A' | 'NS' | 'CNAME' | 'AAAA';

export interface DnsRecord {
  name: string;
  type: DnsType;
  ttl: number;
  /** IPv4 address for A, a host name for NS/CNAME. */
  data: string;
}

export interface DnsMessage {
  kind: 'dns';
  id: number;
  /** false = query, true = response. */
  qr: boolean;
  /** Authoritative Answer. */
  aa: boolean;
  /** Recursion Desired (set by clients asking a resolver to do the work). */
  rd: boolean;
  /** Recursion Available (set by resolvers in responses). */
  ra: boolean;
  /** 0 = NOERROR, 2 = SERVFAIL, 3 = NXDOMAIN. */
  rcode: 0 | 2 | 3;
  questions: { name: string; type: DnsType }[];
  answers: DnsRecord[];
  authority: DnsRecord[];
  additional: DnsRecord[];
}

export interface HttpMessage {
  kind: 'http';
  /** "GET / HTTP/1.1" or "HTTP/1.1 200 OK". */
  startLine: string;
  headers: [string, string][];
  body: string;
}

export type TlsContentType = 'handshake' | 'change_cipher_spec' | 'application_data' | 'alert';

/**
 * One TLS record. TLS 1.3 is modelled structurally: record types, lengths and what is (and is not)
 * visible on the wire. Encrypted records carry their real content in `inner`/`label` so the
 * inspector can show "what the endpoints see"; the bytes on the wire are opaque.
 */
export interface TlsRecord {
  contentType: TlsContentType;
  /** What the record carries, e.g. "ClientHello" or "EncryptedExtensions, Certificate, CertificateVerify, Finished". */
  label: string;
  /** Payload length in bytes (illustrative for encrypted records). */
  length: number;
  encrypted: boolean;
  /** Server Name Indication — sent in clear text in the ClientHello. */
  sni?: string;
  /** Application-Layer Protocol Negotiation: offered (client) or chosen (server). */
  alpn?: string[];
  /** Decrypted application data (endpoints only). */
  inner?: HttpMessage;
}

export interface TlsMessage {
  kind: 'tls';
  records: TlsRecord[];
}

export interface QuicPacket {
  type: 'Initial' | 'Handshake' | '1-RTT';
  /** Frames inside the (protected) payload, e.g. "CRYPTO (ClientHello)", "ACK", "STREAM 0 (HTTP/3 HEADERS)". */
  frames: string[];
  /** Total packet length in bytes (illustrative). */
  length: number;
  sni?: string;
  alpn?: string[];
  inner?: HttpMessage;
}

/** One UDP datagram of QUIC (RFC 9000), possibly carrying several coalesced packets. */
export interface QuicDatagram {
  kind: 'quic';
  /** Destination Connection ID (hex). */
  dcid: string;
  packets: QuicPacket[];
}

export type AppMessage =
  | DnsMessage
  | HttpMessage
  | TlsMessage
  | QuicDatagram
  | HsrpMessage
  | DhcpMessage
  | SyslogMessage
  | SnmpMessage
  | IkeMessage
  | NetflowMessage;

export const SYSLOG_PORT = 514;
export const SNMP_TRAP_PORT = 162;

export const SYSLOG_SEVERITY = [
  'emergencies',
  'alerts',
  'critical',
  'errors',
  'warnings',
  'notifications',
  'informational',
  'debugging',
] as const;

/** A BSD syslog message (RFC 3164 style, as Cisco IOS sends it). */
export interface SyslogMessage {
  kind: 'syslog';
  /** Facility number (Cisco default local7 = 23). */
  facility: number;
  severity: number;
  /** Sequence number and timestamp as IOS prints them. */
  seq: number;
  timestamp: string;
  /** e.g. "%LINK-3-UPDOWN: Interface GigabitEthernet0/1, changed state to down". */
  text: string;
}

export function syslogText(m: SyslogMessage): string {
  return `<${m.facility * 8 + m.severity}>${m.seq}: ${m.timestamp}: ${m.text}`;
}

/** An SNMPv2c trap (RFC 3416). */
export interface SnmpMessage {
  kind: 'snmp';
  version: 'v2c';
  community: string;
  pdu: 'trap';
  requestId: number;
  /** Variable bindings: OID and a typed value. */
  varbinds: {
    oid: string;
    name: string;
    type: 'timeticks' | 'oid' | 'integer' | 'string';
    value: string | number;
  }[];
}

// ── Minimal BER (ASN.1) encoding for SNMP ──
function berLen(n: number): number[] {
  if (n < 0x80) return [n];
  const b: number[] = [];
  for (let x = n; x > 0; x >>= 8) b.unshift(x & 0xff);
  return [0x80 | b.length, ...b];
}
const tlv = (tag: number, body: number[]) => [tag, ...berLen(body.length), ...body];
function berInt(n: number): number[] {
  const b: number[] = [];
  let x = n;
  do {
    b.unshift(x & 0xff);
    x >>= 8;
  } while (x > 0);
  if (b[0]! & 0x80) b.unshift(0);
  return b;
}
function berOid(oid: string): number[] {
  const p = oid.split('.').map(Number);
  const out = [p[0]! * 40 + p[1]!];
  for (const n of p.slice(2)) {
    const b = [n & 0x7f];
    for (let x = n >> 7; x > 0; x >>= 7) b.unshift((x & 0x7f) | 0x80);
    out.push(...b);
  }
  return out;
}

export function snmpBytes(m: SnmpMessage): number[] {
  const vb = m.varbinds.map((v) => {
    const value =
      v.type === 'timeticks'
        ? tlv(0x43, berInt(Number(v.value)))
        : v.type === 'oid'
          ? tlv(0x06, berOid(String(v.value)))
          : v.type === 'integer'
            ? tlv(0x02, berInt(Number(v.value)))
            : tlv(
                0x04,
                Array.from(String(v.value), (c) => c.charCodeAt(0)),
              );
    return tlv(0x30, [...tlv(0x06, berOid(v.oid)), ...value]);
  });
  const pdu = tlv(0xa7, [
    ...tlv(0x02, berInt(m.requestId)),
    ...tlv(0x02, [0]),
    ...tlv(0x02, [0]),
    ...tlv(0x30, vb.flat()),
  ]);
  return tlv(0x30, [
    ...tlv(0x02, [1]),
    ...tlv(
      0x04,
      Array.from(m.community, (c) => c.charCodeAt(0)),
    ),
    ...pdu,
  ]);
}

export const DHCP_SERVER_PORT = 67;
export const DHCP_CLIENT_PORT = 68;

export type DhcpType = 'DISCOVER' | 'OFFER' | 'REQUEST' | 'ACK' | 'NAK' | 'RELEASE';

/** DHCP message (RFC 2131): a BOOTP header plus options (RFC 2132). */
export interface DhcpMessage {
  kind: 'dhcp';
  /** 1 = BOOTREQUEST (client → server), 2 = BOOTREPLY. */
  op: 1 | 2;
  type: DhcpType;
  xid: number;
  /** Relay agents that have handled the message. */
  hops: number;
  /** Ask the server to broadcast its reply (the client can't receive unicast yet). */
  broadcast: boolean;
  ciaddr: Ipv4;
  yiaddr: Ipv4;
  siaddr: Ipv4;
  /** Relay agent address: the router interface that relayed the request. */
  giaddr: Ipv4;
  chaddr: MacAddr;
  options: {
    serverId?: Ipv4;
    requestedIp?: Ipv4;
    subnetMask?: Ipv4;
    router?: Ipv4;
    dns?: Ipv4;
    leaseSeconds?: number;
    hostname?: string;
  };
}

const DHCP_TYPE_CODE: Record<DhcpType, number> = {
  DISCOVER: 1,
  OFFER: 2,
  REQUEST: 3,
  ACK: 5,
  NAK: 6,
  RELEASE: 7,
};

/** DHCP bytes: 236-byte BOOTP header, magic cookie, options, padded to the 300-byte BOOTP minimum. */
export function dhcpBytes(m: DhcpMessage): number[] {
  const ip = (a: Ipv4) => a.split('.').map(Number);
  const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
  const mac = m.chaddr.split(':').map((h) => parseInt(h, 16));
  const head = [
    m.op,
    1,
    6,
    m.hops,
    ...u32(m.xid),
    0,
    0,
    m.broadcast ? 0x80 : 0,
    0,
    ...ip(m.ciaddr),
    ...ip(m.yiaddr),
    ...ip(m.siaddr),
    ...ip(m.giaddr),
    ...mac,
    ...new Array(10).fill(0),
    ...new Array(64 + 128).fill(0),
  ];
  const o = m.options;
  const opt = [99, 130, 83, 99, 53, 1, DHCP_TYPE_CODE[m.type]];
  if (o.serverId) opt.push(54, 4, ...ip(o.serverId));
  if (o.requestedIp) opt.push(50, 4, ...ip(o.requestedIp));
  if (o.leaseSeconds !== undefined) opt.push(51, 4, ...u32(o.leaseSeconds));
  if (o.subnetMask) opt.push(1, 4, ...ip(o.subnetMask));
  if (o.router) opt.push(3, 4, ...ip(o.router));
  if (o.dns) opt.push(6, 4, ...ip(o.dns));
  if (o.hostname) opt.push(12, o.hostname.length, ...Array.from(o.hostname, (c) => c.charCodeAt(0)));
  if (m.op === 1) opt.push(55, 4, 1, 3, 6, 15); // parameter request list: mask, router, DNS, domain
  opt.push(255);
  const all = [...head, ...opt];
  while (all.length < 300) all.push(0);
  return all;
}

export const HSRP_PORT = 1985;
export const HSRP_GROUP_ADDR = '224.0.0.2';

/** HSRP version 1 message (RFC 2281), UDP port 1985 to 224.0.0.2. */
export interface HsrpMessage {
  kind: 'hsrp';
  opcode: 'hello' | 'coup' | 'resign';
  state: 'speak' | 'standby' | 'active';
  /** Seconds. */
  hellotime: number;
  holdtime: number;
  priority: number;
  group: number;
  /** Plain-text authentication string (default "cisco"). */
  auth: string;
  /** The virtual IP address. */
  vip: Ipv4;
}

const HSRP_STATE_CODE = { speak: 4, standby: 8, active: 16 } as const;

export function hsrpBytes(m: HsrpMessage): number[] {
  const auth = Array.from({ length: 8 }, (_, i) => m.auth.charCodeAt(i) || 0);
  return [
    0,
    { hello: 0, coup: 1, resign: 2 }[m.opcode],
    HSRP_STATE_CODE[m.state],
    m.hellotime,
    m.holdtime,
    m.priority,
    m.group,
    0,
    ...auth,
    ...m.vip.split('.').map(Number),
  ];
}

export type Pdu =
  | EthernetFrame
  | ArpPacket
  | Ipv4Packet
  | Ipv6Packet
  | Icmpv6Message
  | IcmpMessage
  | UdpDatagram
  | TcpSegment;

/** Short machine label used by narration matchers and the packet list. */
export type PduLabel =
  | 'arp-request'
  | 'arp-reply'
  | 'icmp-echo-request'
  | 'icmp-echo-reply'
  | 'icmp-unreachable'
  | 'icmp-time-exceeded'
  | 'icmp-other'
  | 'udp'
  | 'dns-query'
  | 'dns-response'
  | 'tcp-syn'
  | 'tcp-syn-ack'
  | 'tcp-ack'
  | 'tcp-fin'
  | 'tcp-rst'
  | 'http-request'
  | 'http-response'
  | 'tcp-data'
  | 'tls-client-hello'
  | 'tls-server-hello'
  | 'tls-data'
  | 'quic'
  | 'ipv4-other'
  | 'icmpv6-echo-request'
  | 'icmpv6-echo-reply'
  | 'ndp-rs'
  | 'ndp-ra'
  | 'ndp-ns'
  | 'ndp-na'
  | 'ipv6-other'
  | 'bpdu'
  | 'ospf-hello'
  | 'ospf-dbd'
  | 'ospf-lsr'
  | 'ospf-lsu'
  | 'ospf-lsack'
  | 'hsrp'
  | 'dhcp-discover'
  | 'dhcp-offer'
  | 'dhcp-request'
  | 'dhcp-ack'
  | 'dhcp-nak'
  | 'dhcp-release'
  | 'syslog'
  | 'snmp-trap'
  | 'esp'
  | 'ikev2'
  | 'netflow';

export const OSPF_TYPE_NAME: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Hello',
  2: 'Database Description',
  3: 'Link State Request',
  4: 'Link State Update',
  5: 'Link State Acknowledgment',
};

export function pduLabel(frame: EthernetFrame): PduLabel {
  const p = frame.payload;
  if (p.kind === 'bpdu') return 'bpdu';
  if (p.kind === 'arp') return p.op === 1 ? 'arp-request' : 'arp-reply';
  if (p.kind === 'ipv6') {
    const m = p.payload;
    const byType: Record<number, PduLabel> = {
      128: 'icmpv6-echo-request',
      129: 'icmpv6-echo-reply',
      133: 'ndp-rs',
      134: 'ndp-ra',
      135: 'ndp-ns',
      136: 'ndp-na',
    };
    return byType[m.type] ?? 'ipv6-other';
  }
  const l4 = p.payload;
  if (l4.kind === 'esp') return 'esp';
  if (l4.kind === 'ospf')
    return (['ospf-hello', 'ospf-dbd', 'ospf-lsr', 'ospf-lsu', 'ospf-lsack'] as const)[l4.type - 1]!;
  if (l4.kind === 'icmp') {
    if (l4.type === 8) return 'icmp-echo-request';
    if (l4.type === 0) return 'icmp-echo-reply';
    if (l4.type === 3) return 'icmp-unreachable';
    if (l4.type === 11) return 'icmp-time-exceeded';
    return 'icmp-other';
  }
  if (l4.kind === 'udp') {
    if (l4.app?.kind === 'dns') return l4.app.qr ? 'dns-response' : 'dns-query';
    if (l4.app?.kind === 'quic') return 'quic';
    if (l4.app?.kind === 'hsrp') return 'hsrp';
    if (l4.app?.kind === 'dhcp') return `dhcp-${l4.app.type.toLowerCase()}` as PduLabel;
    if (l4.app?.kind === 'syslog') return 'syslog';
    if (l4.app?.kind === 'snmp') return 'snmp-trap';
    if (l4.app?.kind === 'ikev2') return 'ikev2';
    if (l4.app?.kind === 'netflow') return 'netflow';
    return 'udp';
  }
  if (l4.kind === 'tcp') {
    const f = l4.flags;
    if (f.rst) return 'tcp-rst';
    if (f.syn) return f.ack ? 'tcp-syn-ack' : 'tcp-syn';
    if (l4.app?.kind === 'http')
      return l4.app.startLine.startsWith('HTTP/') ? 'http-response' : 'http-request';
    if (l4.app?.kind === 'tls') {
      const labels = l4.app.records.map((r) => r.label);
      if (labels.includes('ClientHello')) return 'tls-client-hello';
      if (labels.includes('ServerHello')) return 'tls-server-hello';
      return 'tls-data';
    }
    if (f.fin) return 'tcp-fin';
    return 'tcp-ack';
  }
  return 'ipv4-other';
}

/** Bytes an application message occupies (TCP sequence numbers advance by this). */
export function appLength(app: AppMessage | undefined): number {
  if (!app) return 0;
  if (app.kind === 'http') return httpText(app).length;
  if (app.kind === 'dns') return dnsBytes(app).length;
  if (app.kind === 'tls') return app.records.reduce((n, r) => n + 5 + r.length, 0);
  if (app.kind === 'hsrp') return 20;
  if (app.kind === 'dhcp') return dhcpBytes(app).length;
  if (app.kind === 'syslog') return syslogText(app).length;
  if (app.kind === 'snmp') return snmpBytes(app).length;
  if (app.kind === 'ikev2') return ikeBytes(app).length;
  if (app.kind === 'netflow') return netflowBytes(app).length;
  return app.packets.reduce((n, p) => n + p.length, 0);
}

export function httpText(m: HttpMessage): string {
  return `${m.startLine}\r\n${m.headers.map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n${m.body}`;
}

const DNS_TYPE_CODES: Record<DnsType, number> = { A: 1, NS: 2, CNAME: 5, AAAA: 28 };

export function dnsTypeCode(t: DnsType): number {
  return DNS_TYPE_CODES[t];
}

export function encodeName(name: string): number[] {
  const out: number[] = [];
  for (const label of name.replace(/\.$/, '').split('.').filter(Boolean)) {
    out.push(label.length, ...Array.from(label, (c) => c.charCodeAt(0)));
  }
  out.push(0);
  return out;
}

/** DNS wire format (RFC 1035), without name compression (valid, just slightly larger). */
export function dnsBytes(m: DnsMessage): number[] {
  const u16 = (n: number) => [(n >>> 8) & 0xff, n & 0xff];
  const flags =
    (m.qr ? 0x8000 : 0) | (m.aa ? 0x0400 : 0) | (m.rd ? 0x0100 : 0) | (m.ra ? 0x0080 : 0) | m.rcode;
  const out = [
    ...u16(m.id),
    ...u16(flags),
    ...u16(m.questions.length),
    ...u16(m.answers.length),
    ...u16(m.authority.length),
    ...u16(m.additional.length),
  ];
  for (const q of m.questions) out.push(...encodeName(q.name), ...u16(dnsTypeCode(q.type)), ...u16(1));
  for (const r of [...m.answers, ...m.authority, ...m.additional]) {
    const rdata = r.type === 'A' ? r.data.split('.').map(Number) : encodeName(r.data);
    out.push(
      ...encodeName(r.name),
      ...u16(dnsTypeCode(r.type)),
      ...u16(1),
      (r.ttl >>> 24) & 0xff,
      (r.ttl >>> 16) & 0xff,
      (r.ttl >>> 8) & 0xff,
      r.ttl & 0xff,
      ...u16(rdata.length),
      ...rdata,
    );
  }
  return out;
}

/** Windows ping payload: 32 bytes of the alphabet "abcdefghijklmnopqrstuvwabcdefghi". */
export const WINDOWS_PING_DATA: number[] = Array.from('abcdefghijklmnopqrstuvwabcdefghi', (c) =>
  c.charCodeAt(0),
);

// ── IPsec bytes (structural) ─────────────────────────────────────────────

const IKE_EXCHANGE_TYPE = { IKE_SA_INIT: 34, IKE_AUTH: 35 } as const;

/** Deterministic pseudo-random bytes, standing in for ciphertext, nonces and keys. */
export function pseudoBytes(seed: number, n: number): number[] {
  let x = (seed ^ 0x9e3779b9) >>> 0 || 1;
  return Array.from({ length: n }, () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x & 0xff;
  });
}

const hexBytes = (h: string) =>
  Array.from({ length: h.length / 2 }, (_, i) => parseInt(h.slice(i * 2, i * 2 + 2), 16));
const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];

/** Approximate body sizes of IKEv2 payloads (generic payload header included). */
export function ikePayloadBytes(m: IkeMessage): number[] {
  if (m.exchange === 'IKE_SA_INIT') {
    const sizes: Record<string, number> = {
      SA: 8 + 36 * Math.max(1, m.proposals?.length ?? 1),
      KE: 8 + 64,
      Ni: 4 + 32,
      Nr: 4 + 32,
    };
    if (m.notify) return [0, 0, 0, 8, 0, 0, 0, 14];
    return m.payloads.flatMap((p, i) => pseudoBytes(m.messageId * 131 + i * 17 + p.length, sizes[p] ?? 28));
  }
  // IKE_AUTH: everything sits inside the encrypted SK payload.
  return pseudoBytes(parseInt(m.initiatorSpi.slice(0, 8), 16) + (m.response ? 7 : 3), m.notify ? 48 : 192);
}

export function ikeBytes(m: IkeMessage): number[] {
  const body = ikePayloadBytes(m);
  const len = 28 + body.length;
  const flags = (m.fromInitiator ? 0x08 : 0) | (m.response ? 0x20 : 0);
  return [
    ...hexBytes(m.initiatorSpi),
    ...hexBytes(m.responderSpi),
    m.exchange === 'IKE_SA_INIT' ? (m.notify ? 41 : 33) : 46,
    0x20,
    IKE_EXCHANGE_TYPE[m.exchange],
    flags,
    ...u32(m.messageId),
    ...u32(len),
    ...body,
  ];
}

// ── NetFlow v9 bytes ─────────────────────────────────────────────────────

const ipb = (ip: Ipv4) => ip.split('.').map(Number);
const u16 = (n: number) => [(n >>> 8) & 0xff, n & 0xff];

/** 24 bytes per record: addresses, ports, protocol, flags, counters, ifIndex, timestamps. */
export function flowRecordBytes(r: FlowRecord): number[] {
  return [
    ...ipb(r.src),
    ...ipb(r.dst),
    ...u16(r.srcPort),
    ...u16(r.dstPort),
    r.protocol,
    r.tcpFlags & 0xff,
    ...u16(r.inputIf),
    ...u32(r.packets),
    ...u32(r.bytes),
    ...u16(Math.round(r.first) & 0xffff),
    ...u16(Math.round(r.last) & 0xffff),
  ];
}

export function netflowBytes(m: NetflowMessage): number[] {
  const records = m.records.flatMap(flowRecordBytes);
  const pad = (4 - ((4 + records.length) % 4)) % 4;
  return [
    ...u16(9),
    ...u16(m.records.length),
    ...u32(m.sysUptime),
    ...u32(Math.floor(m.sysUptime / 1000) + 1795000000),
    ...u32(m.sequence),
    ...u32(m.sourceId),
    ...u16(256),
    ...u16(4 + records.length + pad),
    ...records,
    ...new Array(pad).fill(0),
  ];
}
