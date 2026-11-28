/**
 * Serialises structured PDUs to real wire bytes and produces a field-by-field dissection
 * (offsets, lengths, display values, plain-English meanings) for the Packet Inspector.
 *
 * Accuracy notes:
 * - Checksums (IPv4 header, ICMP, UDP) and the Ethernet FCS are computed, not invented.
 * - Frames shorter than the 64-byte Ethernet minimum are padded, as a real NIC does.
 * - The preamble and Start Frame Delimiter (8 bytes) are not shown: they are consumed by the
 *   receiving NIC and never appear in a capture.
 * - The FCS is shown for completeness, but most captures (including typical Wireshark captures
 *   on a laptop) do not include it, because the NIC checks and strips it.
 */
import { writeIpv6 } from './dissect-ipv6';
import { ospfBytes, writeOspf } from './dissect-ospf';
import { ipToBytes } from '../addressing/ipv4';
import { isBroadcastMac, isGroupMac, macToBytes } from '../addressing/mac';
import { crc32, internetChecksum } from './checksum';
import type { BridgeId } from '../core/types';
import {
  ETHERTYPE_ARP,
  ETHERTYPE_IPV4,
  ETHERTYPE_VLAN,
  IP_PROTO_ICMP,
  IP_PROTO_UDP,
  hsrpBytes,
  dhcpBytes,
  snmpBytes,
  syslogText,
  SYSLOG_SEVERITY,
  type DhcpMessage,
  type SnmpMessage,
  type SyslogMessage,
  type HsrpMessage,
  type ArpPacket,
  type BpduPacket,
  type EspPacket,
  type EthernetFrame,
  type IkeMessage,
  ikeBytes,
  netflowBytes,
  type NetflowMessage,
  pseudoBytes,
  dnsBytes,
  encodeName,
  httpText,
  type AppMessage,
  type DnsMessage,
  type DnsRecord,
  type HttpMessage,
  type IcmpMessage,
  type QuicDatagram,
  type QuicPacket,
  type TlsContentType,
  type TlsMessage,
  type TlsRecord,
  type Ipv4Packet,
  type TcpFlags,
  type TcpSegment,
  type UdpDatagram,
} from './types';

export type OsiLayer = 1 | 2 | 3 | 4 | 7;

export interface DissectedField {
  id: string;
  name: string;
  value: string;
  /** Byte offset from the start of the frame (destination MAC = 0). */
  offset: number;
  length: number;
  /** For fields smaller than a byte, which bits of the covered bytes, e.g. "0100 .... ". */
  bits?: string;
  meaning: string;
  /** True when the value would differ in any real capture (random IDs, checksums depending on them…). */
  illustrative?: boolean;
}

export type LayerId =
  | 'eth'
  | 'dot1q'
  | 'llc'
  | 'stp'
  | 'ospf'
  | 'esp'
  | 'ikev2'
  | 'netflow'
  | 'hsrp'
  | 'dhcp'
  | 'syslog'
  | 'snmp'
  | 'arp'
  | 'ipv4'
  | 'icmp'
  | 'udp'
  | 'tcp'
  | 'dns'
  | 'http'
  | 'tls'
  | 'quic'
  | 'ipv6'
  | 'icmpv6'
  | 'data'
  | 'pad'
  | 'fcs';

export interface DissectedLayer {
  id: LayerId;
  osi: OsiLayer;
  name: string;
  summary: string;
  offset: number;
  length: number;
  fields: DissectedField[];
}

export interface Dissection {
  bytes: number[];
  layers: DissectedLayer[];
  /** Bytes a typical capture would show (no FCS). */
  captureLength: number;
  /** Bytes on the wire after the preamble, including padding and FCS. */
  wireLength: number;
}

const hex = (n: number, width: number) => '0x' + n.toString(16).padStart(width, '0');

class Writer {
  bytes: number[] = [];
  layers: DissectedLayer[] = [];
  private current: DissectedLayer | null = null;

  begin(id: LayerId, osi: OsiLayer, name: string, summary: string) {
    this.current = { id, osi, name, summary, offset: this.bytes.length, length: 0, fields: [] };
    this.layers.push(this.current);
  }
  end() {
    if (this.current) this.current.length = this.bytes.length - this.current.offset;
    this.current = null;
  }
  field(f: Omit<DissectedField, 'offset' | 'length'>, data: number[]) {
    this.current!.fields.push({ ...f, offset: this.bytes.length, length: data.length });
    this.bytes.push(...data.map((b) => b & 0xff));
  }
  /** Adds a field that describes bits inside bytes already written or about to be written. */
  bitField(f: Omit<DissectedField, 'length'>, length: number) {
    this.current!.fields.push({ ...f, length });
  }
  raw(data: number[]) {
    this.bytes.push(...data.map((b) => b & 0xff));
  }
  u16(n: number): number[] {
    return [(n >>> 8) & 0xff, n & 0xff];
  }
}

function etherTypeName(t: number): string {
  if (t === ETHERTYPE_IPV4) return 'IPv4';
  if (t === ETHERTYPE_ARP) return 'ARP';
  if (t === 0x86dd) return 'IPv6';
  if (t === ETHERTYPE_VLAN) return '802.1Q VLAN tag';
  return 'Unknown';
}

function describeDstMac(mac: string): string {
  if (isBroadcastMac(mac))
    return 'Broadcast: every device in this Layer 2 domain (VLAN) must receive and process the frame.';
  if (mac.startsWith('33:33:'))
    return 'IPv6 multicast: 33:33 followed by the last 32 bits of the IPv6 group address (RFC 2464). Switches flood it, but only NICs that joined the group pass it up.';
  if (mac === '01:80:c2:00:00:00')
    return 'The IEEE 802.1D bridge group address. Switches running spanning tree consume BPDUs sent here and never forward them; end stations ignore them.';
  if (isGroupMac(mac)) return 'Multicast group address: delivered to devices that have joined the group.';
  return 'Unicast: the one NIC this frame is for. Every other NIC that sees it will discard it.';
}

export function dissectFrame(frame: EthernetFrame): Dissection {
  const w = new Writer();

  // ── Ethernet II header ──────────────────────────────────────────────────
  w.begin('eth', 2, 'Ethernet II', `${frame.src} → ${frame.dst}`);
  w.field(
    { id: 'eth.dst', name: 'Destination', value: frame.dst, meaning: describeDstMac(frame.dst) },
    macToBytes(frame.dst),
  );
  w.field(
    {
      id: 'eth.src',
      name: 'Source',
      value: frame.src,
      meaning:
        'The MAC address of the NIC that sent this frame on this link. Switches learn from this field.',
    },
    macToBytes(frame.src),
  );
  const tags = [frame.dot1q, frame.dot1qInner].filter((t): t is NonNullable<typeof t> => Boolean(t));
  tags.forEach((tag, n) => {
    const inner = n === 1;
    w.end();
    w.begin('dot1q', 2, inner ? '802.1Q VLAN tag (inner)' : '802.1Q VLAN tag', `VLAN ${tag.vid}`);
    w.field(
      {
        id: inner ? 'vlan2.tpid' : 'vlan.tpid',
        name: 'Tag protocol identifier',
        value: hex(ETHERTYPE_VLAN, 4),
        meaning: inner
          ? 'A second tag directly after the first: a double-tagged frame. Legitimate in provider Q-in-Q networks — but on an enterprise access port it is the signature of a VLAN-hopping attempt.'
          : 'Says "a VLAN tag follows" (0x8100).',
      },
      w.u16(ETHERTYPE_VLAN),
    );
    const tci = (tag.pcp << 13) | (tag.dei << 12) | tag.vid;
    w.bitField(
      {
        id: inner ? 'vlan2.pcp' : 'vlan.pcp',
        name: 'Priority (PCP)',
        value: String(tag.pcp),
        offset: w.bytes.length,
        bits: 'xxx. ....',
        meaning: '802.1p class of service, used by QoS.',
      },
      2,
    );
    w.bitField(
      {
        id: inner ? 'vlan2.dei' : 'vlan.dei',
        name: 'Drop eligible (DEI)',
        value: String(tag.dei),
        offset: w.bytes.length,
        bits: '...x ....',
        meaning: 'May be dropped first under congestion.',
      },
      2,
    );
    w.field(
      {
        id: inner ? 'vlan2.vid' : 'vlan.vid',
        name: 'VLAN ID',
        value: String(tag.vid),
        meaning: 'The VLAN this frame belongs to (12 bits, 1–4094).',
      },
      w.u16(tci),
    );
  });
  if (frame.etherType <= 1500)
    w.field(
      {
        id: 'eth.len',
        name: 'Length',
        value: String(frame.etherType),
        meaning:
          'IEEE 802.3 format: a value of 1500 or less is a length, not an EtherType. The protocol is identified by the LLC header that follows instead. Spanning-tree BPDUs use this older format.',
      },
      w.u16(frame.etherType),
    );
  else
    w.field(
      {
        id: 'eth.type',
        name: 'Type',
        value: `${etherTypeName(frame.etherType)} (${hex(frame.etherType, 4)})`,
        meaning:
          'EtherType: tells the receiver which protocol is inside, so it hands the payload to the right handler.',
      },
      w.u16(frame.etherType),
    );
  w.end();

  // ── Payload ─────────────────────────────────────────────────────────────
  const p = frame.payload;
  if (p.kind === 'bpdu') writeBpdu(w, p);
  else if (p.kind === 'arp') writeArp(w, p);
  else if (p.kind === 'ipv6') writeIpv6(w, p);
  else writeIpv4(w, p);

  // ── Padding to the 60-byte minimum (64 with FCS) ────────────────────────
  const captureLength = w.bytes.length;
  if (w.bytes.length < 60) {
    const padLen = 60 - w.bytes.length;
    w.begin('pad', 2, 'Padding', `${padLen} bytes`);
    w.field(
      {
        id: 'eth.padding',
        name: 'Padding',
        value: `${padLen} zero bytes`,
        meaning:
          'Ethernet frames must be at least 64 bytes (including the 4-byte FCS) so collisions can be detected on shared media. Short payloads are padded with zeros.',
      },
      new Array(padLen).fill(0),
    );
    w.end();
  }

  // ── Frame Check Sequence ────────────────────────────────────────────────
  const fcs = crc32(w.bytes);
  w.begin('fcs', 2, 'Frame Check Sequence', hex(fcs, 8));
  w.field(
    {
      id: 'eth.fcs',
      name: 'FCS (CRC-32)',
      value: hex(fcs, 8),
      meaning:
        'A CRC computed over the whole frame. The receiver recomputes it; if it differs, the frame was corrupted and is silently discarded (counted as a CRC error). Usually stripped by the NIC before capture software sees the frame.',
    },
    [fcs & 0xff, (fcs >>> 8) & 0xff, (fcs >>> 16) & 0xff, (fcs >>> 24) & 0xff],
  );
  w.end();

  return {
    bytes: w.bytes,
    layers: w.layers,
    captureLength: Math.max(captureLength, 60),
    wireLength: w.bytes.length,
  };
}

function bridgeIdBytes(b: BridgeId): number[] {
  return [(b.priority >>> 8) & 0xff, b.priority & 0xff, ...macToBytes(b.mac)];
}

function bridgeIdText(b: BridgeId): string {
  const vlan = b.priority % 4096;
  return `${b.priority - vlan} / ${vlan} / ${b.mac}`;
}

function writeBpdu(w: Writer, b: BpduPacket) {
  w.begin('llc', 2, 'Logical-Link Control', 'DSAP STP (0x42), SSAP STP (0x42), UI');
  w.field(
    {
      id: 'llc.dsap',
      name: 'DSAP / SSAP',
      value: '0x42 / 0x42 (Spanning Tree BPDU)',
      meaning: 'IEEE 802.2 service access points: 0x42 identifies the spanning-tree protocol.',
    },
    [0x42, 0x42],
  );
  w.field(
    {
      id: 'llc.ctrl',
      name: 'Control',
      value: '0x03 (Unnumbered Information)',
      meaning: 'Connectionless delivery.',
    },
    [0x03],
  );
  w.end();
  const rstp = b.version === 2;
  w.begin(
    'stp',
    2,
    'Spanning Tree Protocol',
    `${rstp ? 'RST' : 'Configuration'} BPDU, root ${bridgeIdText(b.rootId)}, cost ${b.rootCost}`,
  );
  w.field(
    { id: 'stp.proto', name: 'Protocol identifier', value: '0x0000', meaning: 'Always 0 for spanning tree.' },
    [0, 0],
  );
  w.field(
    {
      id: 'stp.version',
      name: 'Protocol version',
      value: rstp ? 'Rapid Spanning Tree (2)' : 'Spanning Tree (0)',
      meaning: rstp
        ? 'RSTP (802.1w), used by Cisco Rapid PVST+. It converges in about a second using a proposal/agreement handshake instead of timers.'
        : 'Classic 802.1D spanning tree, used by Cisco PVST+. Ports wait through listening and learning (forward delay ×2) before forwarding.',
    },
    [b.version],
  );
  w.field(
    {
      id: 'stp.type',
      name: 'BPDU type',
      value: rstp ? 'Rapid/Multiple Spanning Tree (0x02)' : 'Configuration (0x00)',
      meaning:
        'Configuration BPDUs carry the sender’s view of the tree. (Topology Change Notification BPDUs are type 0x80.)',
    },
    [rstp ? 2 : 0],
  );
  const roleBits = { alternate: 1, backup: 1, root: 2, designated: 3 }[b.role ?? 'designated'];
  const flags =
    (b.tc ? 0x01 : 0) |
    (b.proposal ? 0x02 : 0) |
    (rstp ? roleBits << 2 : 0) |
    (b.learning ? 0x10 : 0) |
    (b.forwarding ? 0x20 : 0) |
    (b.agreement ? 0x40 : 0);
  w.field(
    {
      id: 'stp.flags',
      name: 'Flags',
      value:
        hex(flags, 2) +
        (rstp
          ? ` (port role ${b.role ?? 'designated'}${b.forwarding ? ', forwarding' : ''}${b.learning ? ', learning' : ''}${b.proposal ? ', proposal' : ''}${b.agreement ? ', agreement' : ''})`
          : '') +
        (b.tc ? ', topology change' : ''),
      meaning: rstp
        ? 'RSTP uses the flags for the sender’s port role and state, the proposal/agreement handshake, and topology change.'
        : 'In 802.1D only two bits are used: topology change, and topology change acknowledgement.',
    },
    [flags],
  );
  w.field(
    {
      id: 'stp.root',
      name: 'Root bridge ID',
      value: bridgeIdText(b.rootId),
      meaning:
        'The bridge the sender currently believes is the root: priority (a multiple of 4096) plus the VLAN number (the extended system ID), then the MAC address. Lowest wins.',
    },
    bridgeIdBytes(b.rootId),
  );
  w.field(
    {
      id: 'stp.cost',
      name: 'Root path cost',
      value: String(b.rootCost),
      meaning:
        'The sender’s total cost to reach the root. The receiver adds the cost of the port the BPDU arrived on.',
    },
    [(b.rootCost >>> 24) & 0xff, (b.rootCost >>> 16) & 0xff, (b.rootCost >>> 8) & 0xff, b.rootCost & 0xff],
  );
  w.field(
    {
      id: 'stp.bridge',
      name: 'Bridge ID',
      value: bridgeIdText(b.bridgeId),
      meaning: 'The switch that sent this BPDU. Used as a tie-breaker when costs are equal.',
    },
    bridgeIdBytes(b.bridgeId),
  );
  w.field(
    {
      id: 'stp.port',
      name: 'Port identifier',
      value: `${hex(b.portId, 4)} (${b.portId >> 8}.${b.portId & 0xff})`,
      meaning: 'Port priority (default 128) and port number of the sending port: the last tie-breaker.',
    },
    w.u16(b.portId),
  );
  const secs = (s: number) => w.u16(s * 256);
  w.field(
    {
      id: 'stp.msgage',
      name: 'Message age',
      value: `${b.messageAge} s`,
      meaning: 'How far this information has travelled from the root (roughly one per hop).',
    },
    secs(b.messageAge),
  );
  w.field(
    {
      id: 'stp.maxage',
      name: 'Max age',
      value: `${b.maxAge} s`,
      meaning: 'Information is discarded if not refreshed within this time (default 20 s).',
    },
    secs(b.maxAge),
  );
  w.field(
    {
      id: 'stp.hello',
      name: 'Hello time',
      value: `${b.helloTime} s`,
      meaning: 'How often the root sends BPDUs (default 2 s).',
    },
    secs(b.helloTime),
  );
  w.field(
    {
      id: 'stp.fwddelay',
      name: 'Forward delay',
      value: `${b.forwardDelay} s`,
      meaning: 'Time spent in each of the listening and learning states (default 15 s).',
    },
    secs(b.forwardDelay),
  );
  if (rstp)
    w.field(
      { id: 'stp.v1len', name: 'Version 1 length', value: '0', meaning: 'Always 0 in RST BPDUs.' },
      [0],
    );
  w.end();
}

function writeArp(w: Writer, a: ArpPacket) {
  w.begin(
    'arp',
    2,
    'Address Resolution Protocol',
    a.op === 1 ? `Who has ${a.targetIp}? Tell ${a.senderIp}` : `${a.senderIp} is at ${a.senderMac}`,
  );
  w.field(
    {
      id: 'arp.htype',
      name: 'Hardware type',
      value: 'Ethernet (1)',
      meaning: 'The Layer 2 technology whose addresses are being resolved.',
    },
    w.u16(1),
  );
  w.field(
    {
      id: 'arp.ptype',
      name: 'Protocol type',
      value: 'IPv4 (0x0800)',
      meaning: 'The Layer 3 protocol whose addresses are being resolved.',
    },
    w.u16(ETHERTYPE_IPV4),
  );
  w.field({ id: 'arp.hlen', name: 'Hardware size', value: '6', meaning: 'MAC addresses are 6 bytes.' }, [6]);
  w.field({ id: 'arp.plen', name: 'Protocol size', value: '4', meaning: 'IPv4 addresses are 4 bytes.' }, [4]);
  w.field(
    {
      id: 'arp.op',
      name: 'Opcode',
      value: a.op === 1 ? 'request (1)' : 'reply (2)',
      meaning:
        a.op === 1
          ? 'A question: "who has this IP address?"'
          : 'An answer: "that IP address is at this MAC address."',
    },
    w.u16(a.op),
  );
  w.field(
    {
      id: 'arp.smac',
      name: 'Sender MAC address',
      value: a.senderMac,
      meaning: "The asker's (or answerer's) own MAC. Receivers can cache it.",
    },
    macToBytes(a.senderMac),
  );
  w.field(
    {
      id: 'arp.sip',
      name: 'Sender IP address',
      value: a.senderIp,
      meaning: "The sender's own IP address, paired with the sender MAC above.",
    },
    ipToBytes(a.senderIp),
  );
  w.field(
    {
      id: 'arp.tmac',
      name: 'Target MAC address',
      value: a.targetMac,
      meaning:
        a.op === 1
          ? 'All zeros: this is the unknown the request is asking for.'
          : 'The MAC of the device that asked.',
    },
    macToBytes(a.targetMac),
  );
  w.field(
    {
      id: 'arp.tip',
      name: 'Target IP address',
      value: a.targetIp,
      meaning:
        a.op === 1
          ? 'The IP address being looked up. Only the device that owns it replies.'
          : 'The IP of the device that asked.',
    },
    ipToBytes(a.targetIp),
  );
  w.end();
}

function writeIpv4(w: Writer, ip: Ipv4Packet) {
  const l4 = ip.payload;
  const l4Bytes = l4BytesOf(ip);
  const totalLength = 20 + l4Bytes.length;
  const flagsFrag =
    (ip.dontFragment ? 0x4000 : 0) | (ip.moreFragments ? 0x2000 : 0) | (ip.fragmentOffset & 0x1fff);
  const header = [
    0x45,
    (ip.dscp << 2) | ip.ecn,
    ...w.u16(totalLength),
    ...w.u16(ip.identification),
    ...w.u16(flagsFrag),
    ip.ttl,
    ip.protocol,
    0,
    0,
    ...ipToBytes(ip.src),
    ...ipToBytes(ip.dst),
  ];
  const checksum = internetChecksum(header);

  w.begin('ipv4', 3, 'Internet Protocol version 4', `${ip.src} → ${ip.dst}`);
  const start = w.bytes.length;
  w.bitField(
    {
      id: 'ip.version',
      name: 'Version',
      value: '4',
      offset: start,
      bits: '0100 ....',
      meaning: 'IP version 4.',
    },
    1,
  );
  w.bitField(
    {
      id: 'ip.ihl',
      name: 'Header length',
      value: '20 bytes (5)',
      offset: start,
      bits: '.... 0101',
      meaning: 'Header length in 32-bit words. 5 means no options.',
    },
    1,
  );
  w.raw([0x45]);
  w.field(
    {
      id: 'ip.dsfield',
      name: 'DSCP / ECN',
      value: `DSCP ${ip.dscp}, ECN ${ip.ecn}`,
      meaning: 'Differentiated Services (QoS marking) and congestion notification. 0 = best effort.',
    },
    [(ip.dscp << 2) | ip.ecn],
  );
  w.field(
    {
      id: 'ip.len',
      name: 'Total length',
      value: `${totalLength} bytes`,
      meaning: 'This header plus everything it carries.',
    },
    w.u16(totalLength),
  );
  w.field(
    {
      id: 'ip.id',
      name: 'Identification',
      value: hex(ip.identification, 4),
      meaning: 'Lets the receiver reassemble fragments of the same packet.',
      illustrative: true,
    },
    w.u16(ip.identification),
  );
  w.bitField(
    {
      id: 'ip.flags',
      name: 'Flags',
      value: ip.dontFragment ? "Don't fragment" : 'none',
      offset: w.bytes.length,
      bits: `.${ip.dontFragment ? 1 : 0}${ip.moreFragments ? 1 : 0}. ....`,
      meaning: 'DF = routers must not split this packet; MF = more fragments follow.',
    },
    2,
  );
  w.field(
    {
      id: 'ip.frag',
      name: 'Fragment offset',
      value: String(ip.fragmentOffset),
      meaning: 'Where this fragment sits in the original packet (0 = not fragmented).',
    },
    w.u16(flagsFrag),
  );
  w.field(
    {
      id: 'ip.ttl',
      name: 'Time to live',
      value: String(ip.ttl),
      meaning:
        'Every router decrements this by 1 and discards the packet at 0, so packets cannot loop forever. Windows starts at 128, Linux and macOS at 64.',
    },
    [ip.ttl],
  );
  w.field(
    {
      id: 'ip.proto',
      name: 'Protocol',
      value: `${protoName(ip.protocol)} (${ip.protocol})`,
      meaning: 'Which protocol the payload belongs to, like EtherType one layer up.',
    },
    [ip.protocol],
  );
  w.field(
    {
      id: 'ip.checksum',
      name: 'Header checksum',
      value: hex(checksum, 4),
      meaning: 'Covers this header only. Every router recomputes it after decrementing the TTL.',
      illustrative: true,
    },
    w.u16(checksum),
  );
  w.field(
    {
      id: 'ip.src',
      name: 'Source address',
      value: ip.src,
      meaning:
        'The original sender. Unlike MAC addresses, this normally stays the same end to end (NAT is the exception).',
    },
    ipToBytes(ip.src),
  );
  w.field(
    {
      id: 'ip.dst',
      name: 'Destination address',
      value: ip.dst,
      meaning: 'The final destination. Routers use this to choose the next hop.',
    },
    ipToBytes(ip.dst),
  );
  w.end();

  if (l4.kind === 'icmp') writeIcmp(w, l4, l4Bytes);
  else if (l4.kind === 'udp') writeUdp(w, l4, l4Bytes);
  else if (l4.kind === 'ospf') writeOspf(w, l4, l4Bytes);
  else if (l4.kind === 'esp') writeEsp(w, l4, l4Bytes);
  else writeTcp(w, l4, l4Bytes);
}

function l4BytesOf(ip: Ipv4Packet): number[] {
  const l4 = ip.payload;
  if (l4.kind === 'icmp') return icmpBytes(l4);
  if (l4.kind === 'udp') return udpBytes(l4, ip);
  if (l4.kind === 'ospf') return ospfBytes(l4);
  if (l4.kind === 'esp') return espBytes(l4);
  return tcpBytes(l4, ip);
}

function protoName(p: number): string {
  if (p === IP_PROTO_ICMP) return 'ICMP';
  if (p === IP_PROTO_UDP) return 'UDP';
  if (p === 6) return 'TCP';
  if (p === 89) return 'OSPF';
  if (p === 50) return 'ESP';
  return 'Unknown';
}

function icmpBytes(m: IcmpMessage): number[] {
  const b = [
    m.type,
    m.code,
    0,
    0,
    (m.identifier >>> 8) & 0xff,
    m.identifier & 0xff,
    (m.sequence >>> 8) & 0xff,
    m.sequence & 0xff,
    ...m.data,
  ];
  const c = internetChecksum(b);
  b[2] = (c >>> 8) & 0xff;
  b[3] = c & 0xff;
  return b;
}

function icmpTypeName(t: number): string {
  return (
    (
      { 0: 'Echo reply', 3: 'Destination unreachable', 8: 'Echo request', 11: 'Time exceeded' } as Record<
        number,
        string
      >
    )[t] ?? 'Other'
  );
}

/** ICMP error messages (types 3 and 11) carry the start of the packet that caused the error. */
export function isIcmpError(type: number): boolean {
  return type === 3 || type === 11;
}

const UNREACHABLE_CODES: Record<number, string> = {
  0: 'Net unreachable',
  1: 'Host unreachable',
  3: 'Port unreachable',
  4: 'Fragmentation needed',
  13: 'Administratively prohibited',
};

function icmpCodeName(type: number, code: number): string {
  if (type === 3) return UNREACHABLE_CODES[code] ?? `Code ${code}`;
  if (type === 11) return code === 0 ? 'TTL exceeded in transit' : 'Fragment reassembly time exceeded';
  return String(code);
}

function writeIcmp(w: Writer, m: IcmpMessage, bytes: number[]) {
  const error = isIcmpError(m.type);
  w.begin(
    'icmp',
    3,
    'Internet Control Message Protocol',
    error
      ? `${icmpTypeName(m.type)} (${icmpCodeName(m.type, m.code)})`
      : `${icmpTypeName(m.type)} id=${m.identifier} seq=${m.sequence}`,
  );
  w.field(
    {
      id: 'icmp.type',
      name: 'Type',
      value: `${m.type} (${icmpTypeName(m.type)})`,
      meaning:
        m.type === 8
          ? 'A ping: "are you there?"'
          : m.type === 0
            ? 'The answer to a ping.'
            : m.type === 11
              ? 'A router discarded the original packet because its TTL reached zero. Traceroute relies on exactly this message.'
              : m.type === 3
                ? 'The original packet could not be delivered; the code says why.'
                : 'ICMP message type.',
    },
    [bytes[0]!],
  );
  w.field(
    {
      id: 'icmp.code',
      name: 'Code',
      value: error ? `${m.code} (${icmpCodeName(m.type, m.code)})` : String(m.code),
      meaning: error ? 'The specific reason for the error.' : 'Sub-type. Always 0 for echo messages.',
    },
    [bytes[1]!],
  );
  w.field(
    {
      id: 'icmp.checksum',
      name: 'Checksum',
      value: hex((bytes[2]! << 8) | bytes[3]!, 4),
      meaning: 'Covers the ICMP header and data.',
      illustrative: true,
    },
    bytes.slice(2, 4),
  );
  if (error) {
    w.field(
      {
        id: 'icmp.unused',
        name: 'Unused',
        value: '0',
        meaning: 'Error messages have no identifier or sequence number; these 4 bytes are zero.',
      },
      bytes.slice(4, 8),
    );
  } else {
    w.field(
      {
        id: 'icmp.ident',
        name: 'Identifier',
        value: String(m.identifier),
        meaning: 'Matches replies to the ping process that sent the request.',
        illustrative: true,
      },
      bytes.slice(4, 6),
    );
    w.field(
      {
        id: 'icmp.seq',
        name: 'Sequence number',
        value: String(m.sequence),
        meaning: 'Counts the pings: 1, 2, 3… so lost replies can be spotted.',
      },
      bytes.slice(6, 8),
    );
  }
  w.end();
  if (m.data.length) {
    w.begin('data', error ? 3 : 7, error ? 'Original datagram' : 'Data', `${m.data.length} bytes`);
    w.field(
      error
        ? {
            id: 'icmp.original',
            name: 'Original IP header + 8 bytes',
            value: `${m.data.length} bytes`,
            meaning:
              'The start of the packet that caused the error (its IP header and first 8 bytes of payload), so the sender can tell which of its packets failed — here, which ping sequence number.',
          }
        : {
            id: 'icmp.data',
            name: 'Payload',
            value: `"${String.fromCharCode(...m.data)}"`,
            meaning:
              'Filler data. Windows sends 32 bytes of the alphabet; Linux and macOS send 56 bytes including a timestamp. The reply echoes it back unchanged.',
          },
      bytes.slice(8),
    );
    w.end();
  }
}

/** The complete IPv4 packet as bytes (header with checksum + payload). */
export function ipv4Bytes(ip: Ipv4Packet): number[] {
  const l4 = l4BytesOf(ip);
  const flagsFrag =
    (ip.dontFragment ? 0x4000 : 0) | (ip.moreFragments ? 0x2000 : 0) | (ip.fragmentOffset & 0x1fff);
  const total = 20 + l4.length;
  const header = [
    0x45,
    (ip.dscp << 2) | ip.ecn,
    (total >>> 8) & 0xff,
    total & 0xff,
    (ip.identification >>> 8) & 0xff,
    ip.identification & 0xff,
    (flagsFrag >>> 8) & 0xff,
    flagsFrag & 0xff,
    ip.ttl,
    ip.protocol,
    0,
    0,
    ...ipToBytes(ip.src),
    ...ipToBytes(ip.dst),
  ];
  const c = internetChecksum(header);
  header[10] = (c >>> 8) & 0xff;
  header[11] = c & 0xff;
  return [...header, ...l4];
}

/** Deterministic stand-in bytes for content that is random or encrypted on a real wire. */
function opaqueBytes(seed: string, length: number): number[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const out: number[] = [];
  for (let i = 0; i < length; i++) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    out.push((h >>> 16) & 0xff);
  }
  return out;
}

/** Writes `text` as ASCII into `bytes` at `offset` (used to make clear-text SNI visible in the hex dump). */
function embed(bytes: number[], offset: number, text: string) {
  for (let i = 0; i < text.length && offset + i < bytes.length; i++)
    bytes[offset + i] = text.charCodeAt(i) & 0xff;
}

const TLS_TYPE: Record<TlsContentType, number> = {
  change_cipher_spec: 20,
  alert: 21,
  handshake: 22,
  application_data: 23,
};

function tlsRecordBytes(r: TlsRecord, i: number): number[] {
  const payload = r.encrypted
    ? opaqueBytes(`${r.label}${i}${r.inner?.startLine ?? ''}`, r.length)
    : opaqueBytes(r.label, r.length);
  if (!r.encrypted && r.contentType === 'handshake') {
    payload[0] = r.label === 'ClientHello' ? 1 : 2; // handshake type
    payload[1] = 0;
    payload[2] = ((r.length - 4) >>> 8) & 0xff;
    payload[3] = (r.length - 4) & 0xff;
    payload[4] = 3; // legacy_version 0x0303 ("TLS 1.2" for compatibility)
    payload[5] = 3;
    if (r.sni) embed(payload, Math.min(120, r.length - r.sni.length - 1), r.sni);
  }
  if (r.contentType === 'change_cipher_spec') payload.fill(1);
  return [TLS_TYPE[r.contentType], 3, 3, (r.length >>> 8) & 0xff, r.length & 0xff, ...payload];
}

function quicPacketBytes(p: QuicPacket, dcid: string, i: number): number[] {
  const b = opaqueBytes(`${p.type}${i}${p.frames.join()}${p.inner?.startLine ?? ''}`, p.length);
  const dcidBytes = dcid.match(/../g)!.map((h) => parseInt(h, 16));
  if (p.type === '1-RTT') {
    b[0] = 0x40 | (b[0]! & 0x1f); // short header: form 0, fixed bit 1
    dcidBytes.forEach((x, j) => (b[1 + j] = x));
  } else {
    b[0] = 0xc0 | ((p.type === 'Initial' ? 0 : 2) << 4) | (b[0]! & 0x0f); // long header + type
    b[1] = 0;
    b[2] = 0;
    b[3] = 0;
    b[4] = 1; // version 1
    b[5] = dcidBytes.length;
    dcidBytes.forEach((x, j) => (b[6 + j] = x));
    if (p.sni) embed(b, Math.min(200, p.length - p.sni.length - 1), p.sni);
  }
  return b;
}

function appBytes(app: AppMessage): number[] {
  if (app.kind === 'dns') return dnsBytes(app);
  if (app.kind === 'http') return Array.from(httpText(app), (c) => c.charCodeAt(0) & 0xff);
  if (app.kind === 'tls') return app.records.flatMap((r, i) => tlsRecordBytes(r, i));
  if (app.kind === 'hsrp') return hsrpBytes(app);
  if (app.kind === 'dhcp') return dhcpBytes(app);
  if (app.kind === 'syslog') return Array.from(syslogText(app), (c) => c.charCodeAt(0) & 0xff);
  if (app.kind === 'snmp') return snmpBytes(app);
  if (app.kind === 'ikev2') return ikeBytes(app);
  if (app.kind === 'netflow') return netflowBytes(app);
  return app.packets.flatMap((p, i) => quicPacketBytes(p, app.dcid, i));
}

function pseudoHeader(ip: Ipv4Packet, proto: number, len: number): number[] {
  return [...ipToBytes(ip.src), ...ipToBytes(ip.dst), 0, proto, (len >>> 8) & 0xff, len & 0xff];
}

function udpBytes(u: UdpDatagram, ip: Ipv4Packet): number[] {
  const data = u.app ? appBytes(u.app) : u.data;
  const len = 8 + data.length;
  const b = [
    (u.srcPort >>> 8) & 0xff,
    u.srcPort & 0xff,
    (u.dstPort >>> 8) & 0xff,
    u.dstPort & 0xff,
    (len >>> 8) & 0xff,
    len & 0xff,
    0,
    0,
    ...data,
  ];
  const c = internetChecksum([...pseudoHeader(ip, IP_PROTO_UDP, len), ...b]) || 0xffff;
  b[6] = (c >>> 8) & 0xff;
  b[7] = c & 0xff;
  return b;
}

const PORT_NAMES: Record<number, string> = {
  53: 'DNS',
  80: 'HTTP',
  443: 'HTTPS',
  22: 'SSH',
  3389: 'RDP',
  25: 'SMTP',
  123: 'NTP',
  67: 'DHCP server',
  68: 'DHCP client',
};

function portMeaning(port: number, side: 'source' | 'destination'): string {
  const known = PORT_NAMES[port];
  if (known)
    return `${port} is the well-known port for ${known}: it identifies the ${side === 'destination' ? 'service being contacted' : 'service replying'}.`;
  if (port >= 49152)
    return `An ephemeral (temporary) port chosen by the client's operating system for this conversation (49152–65535 on Windows).`;
  return `Identifies the ${side === 'source' ? 'sending' : 'receiving'} application's socket.`;
}

function writeUdp(w: Writer, u: UdpDatagram, bytes: number[]) {
  w.begin('udp', 4, 'User Datagram Protocol', `${u.srcPort} → ${u.dstPort}`);
  w.field(
    {
      id: 'udp.srcport',
      name: 'Source port',
      value: String(u.srcPort),
      meaning: portMeaning(u.srcPort, 'source'),
    },
    bytes.slice(0, 2),
  );
  w.field(
    {
      id: 'udp.dstport',
      name: 'Destination port',
      value: String(u.dstPort),
      meaning: portMeaning(u.dstPort, 'destination'),
    },
    bytes.slice(2, 4),
  );
  w.field(
    {
      id: 'udp.length',
      name: 'Length',
      value: `${bytes.length} bytes`,
      meaning:
        'UDP header (8 bytes) plus data. That is all of UDP: no handshake, no sequence numbers, no acknowledgements.',
    },
    bytes.slice(4, 6),
  );
  w.field(
    {
      id: 'udp.checksum',
      name: 'Checksum',
      value: hex((bytes[6]! << 8) | bytes[7]!, 4),
      meaning: 'Covers header, data and a pseudo-header of the IP addresses.',
      illustrative: true,
    },
    bytes.slice(6, 8),
  );
  w.end();
  if (u.app) writeApp(w, u.app, bytes.slice(8));
  else if (u.data.length) {
    w.begin('data', 7, 'Data', `${u.data.length} bytes`);
    w.field(
      { id: 'udp.data', name: 'Payload', value: `${u.data.length} bytes`, meaning: 'Application data.' },
      bytes.slice(8),
    );
    w.end();
  }
}

function tcpHeaderLength(t: TcpSegment): number {
  return t.mss ? 24 : 20;
}

function tcpBytes(t: TcpSegment, ip: Ipv4Packet): number[] {
  const data = t.app
    ? appBytes(t.app)
    : Array.from({ length: t.data ?? 0 }, (_, i) => (0x41 + (i % 26)) & 0xff);
  const hl = tcpHeaderLength(t);
  const f = t.flags;
  const flags =
    (f.fin ? 0x01 : 0) | (f.syn ? 0x02 : 0) | (f.rst ? 0x04 : 0) | (f.psh ? 0x08 : 0) | (f.ack ? 0x10 : 0);
  const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
  const b = [
    (t.srcPort >>> 8) & 0xff,
    t.srcPort & 0xff,
    (t.dstPort >>> 8) & 0xff,
    t.dstPort & 0xff,
    ...u32(t.seq >>> 0),
    ...u32(t.ack >>> 0),
    (hl / 4) << 4,
    flags,
    (t.window >>> 8) & 0xff,
    t.window & 0xff,
    0,
    0,
    0,
    0,
    ...(t.mss ? [2, 4, (t.mss >>> 8) & 0xff, t.mss & 0xff] : []),
    ...data,
  ];
  const c = internetChecksum([...pseudoHeader(ip, 6, b.length), ...b]);
  b[16] = (c >>> 8) & 0xff;
  b[17] = c & 0xff;
  return b;
}

export function tcpFlagString(f: TcpFlags): string {
  return [f.syn && 'SYN', f.fin && 'FIN', f.rst && 'RST', f.psh && 'PSH', f.ack && 'ACK']
    .filter(Boolean)
    .join(', ');
}

function writeTcp(w: Writer, t: TcpSegment, bytes: number[]) {
  const hl = tcpHeaderLength(t);
  const dataLen = bytes.length - hl;
  w.begin(
    'tcp',
    4,
    'Transmission Control Protocol',
    `${t.srcPort} → ${t.dstPort} [${tcpFlagString(t.flags)}] Len=${dataLen}`,
  );
  w.field(
    {
      id: 'tcp.srcport',
      name: 'Source port',
      value: String(t.srcPort),
      meaning: portMeaning(t.srcPort, 'source'),
    },
    bytes.slice(0, 2),
  );
  w.field(
    {
      id: 'tcp.dstport',
      name: 'Destination port',
      value: String(t.dstPort),
      meaning: portMeaning(t.dstPort, 'destination'),
    },
    bytes.slice(2, 4),
  );
  w.field(
    {
      id: 'tcp.seq',
      name: 'Sequence number',
      value: String(t.seq >>> 0),
      meaning:
        'The position of this segment’s first byte in the sender’s byte stream. It starts at a random initial value (ISN) for security; Wireshark shows it relative to the ISN by default, which is why captures show Seq=0 and Seq=1.',
      illustrative: true,
    },
    bytes.slice(4, 8),
  );
  w.field(
    {
      id: 'tcp.ack',
      name: 'Acknowledgement number',
      value: t.flags.ack ? String(t.ack >>> 0) : '0 (not used)',
      meaning: t.flags.ack
        ? 'The next byte the sender expects to receive from the other side — i.e. “I have everything before this”. Valid because the ACK flag is set.'
        : 'Ignored: the ACK flag is not set (only the very first SYN has no ACK).',
      illustrative: t.flags.ack,
    },
    bytes.slice(8, 12),
  );
  w.bitField(
    {
      id: 'tcp.hdrlen',
      name: 'Header length',
      value: `${hl} bytes (${hl / 4})`,
      offset: w.bytes.length,
      bits: `${(hl / 4).toString(2).padStart(4, '0')} ....`,
      meaning: 'In 32-bit words. 20 bytes without options; the SYN carries a 4-byte MSS option here.',
    },
    1,
  );
  w.field(
    {
      id: 'tcp.flags',
      name: 'Flags',
      value: tcpFlagString(t.flags) || 'none',
      meaning:
        'SYN = start a connection (synchronise sequence numbers). ACK = the acknowledgement number is valid. PSH = deliver to the application now. FIN = I have finished sending. RST = abort / refuse the connection.',
    },
    bytes.slice(12, 14),
  );
  w.field(
    {
      id: 'tcp.window',
      name: 'Window',
      value: String(t.window),
      meaning:
        'How many more bytes the sender can accept before the other side must wait for an acknowledgement (flow control).',
    },
    bytes.slice(14, 16),
  );
  w.field(
    {
      id: 'tcp.checksum',
      name: 'Checksum',
      value: hex((bytes[16]! << 8) | bytes[17]!, 4),
      meaning: 'Covers the TCP header, data and an IP pseudo-header.',
      illustrative: true,
    },
    bytes.slice(16, 18),
  );
  w.field(
    { id: 'tcp.urgent', name: 'Urgent pointer', value: '0', meaning: 'Legacy; almost never used.' },
    bytes.slice(18, 20),
  );
  if (t.mss) {
    w.field(
      {
        id: 'tcp.mss',
        name: 'Option: MSS',
        value: `${t.mss} bytes`,
        meaning:
          'Maximum Segment Size: the largest TCP payload this side wants to receive. 1460 = Ethernet MTU 1500 − 20 (IP) − 20 (TCP).',
      },
      bytes.slice(20, 24),
    );
  }
  w.end();
  if (t.app) writeApp(w, t.app, bytes.slice(hl));
  else if (dataLen > 0) {
    w.begin('data', 7, 'Data', `${dataLen} bytes`);
    w.field(
      {
        id: 'tcp.payload',
        name: 'Payload',
        value: `${dataLen} bytes of file data`,
        meaning:
          'Application bytes. TCP numbers every byte: this segment carries the bytes from its sequence number up to (but not including) sequence + length.',
      },
      bytes.slice(hl),
    );
    w.end();
  }
}

function writeApp(w: Writer, app: AppMessage, bytes: number[]) {
  if (app.kind === 'http') writeHttp(w, app, bytes);
  else if (app.kind === 'dns') writeDns(w, app, bytes);
  else if (app.kind === 'tls') writeTls(w, app, bytes);
  else if (app.kind === 'hsrp') writeHsrp(w, app, bytes);
  else if (app.kind === 'dhcp') writeDhcp(w, app, bytes);
  else if (app.kind === 'syslog') writeSyslog(w, app, bytes);
  else if (app.kind === 'snmp') writeSnmp(w, app, bytes);
  else if (app.kind === 'ikev2') writeIke(w, app, bytes);
  else if (app.kind === 'netflow') writeNetflow(w, app, bytes);
  else writeQuic(w, app, bytes);
}

// ── IPsec ────────────────────────────────────────────────────────────────

const ESP_IV = 8;
const ESP_ICV = 16;

/** ESP with AES-GCM: SPI, sequence number, IV, ciphertext (inner packet + padding + trailer), ICV. */
export function espBytes(e: EspPacket): number[] {
  const inner = ipv4Bytes(e.inner);
  const pad = (4 - ((inner.length + 2) % 4)) % 4;
  const cipherLen = inner.length + pad + 2;
  const seed = (e.spi ^ (e.seq * 2654435761)) >>> 0;
  const iv = pseudoBytes(seed + 1, ESP_IV);
  return [
    (e.spi >>> 24) & 0xff,
    (e.spi >>> 16) & 0xff,
    (e.spi >>> 8) & 0xff,
    e.spi & 0xff,
    (e.seq >>> 24) & 0xff,
    (e.seq >>> 16) & 0xff,
    (e.seq >>> 8) & 0xff,
    e.seq & 0xff,
    ...iv,
    ...pseudoBytes(seed + 2, cipherLen),
    ...pseudoBytes(seed + 3, ESP_ICV),
  ];
}

function writeEsp(w: Writer, e: EspPacket, bytes: number[]) {
  const cipherLen = bytes.length - 8 - ESP_IV - ESP_ICV;
  w.begin(
    'esp',
    3,
    'Encapsulating Security Payload',
    `SPI 0x${e.spi.toString(16).padStart(8, '0')}, seq ${e.seq}`,
  );
  w.field(
    {
      id: 'esp.spi',
      name: 'Security Parameters Index',
      value: `0x${e.spi.toString(16).padStart(8, '0')}`,
      meaning:
        'Tells the receiving peer which IPsec security association (keys and algorithms) to decrypt this packet with. Each direction of a tunnel has its own SPI, chosen by the receiver during IKE.',
    },
    bytes.slice(0, 4),
  );
  w.field(
    {
      id: 'esp.seq',
      name: 'Sequence number',
      value: String(e.seq),
      meaning:
        'Counts packets on this SA. The receiver rejects numbers it has already seen — anti-replay protection.',
    },
    bytes.slice(4, 8),
  );
  w.field(
    {
      id: 'esp.iv',
      name: 'Initialisation vector',
      value: `${ESP_IV} bytes`,
      meaning: 'A per-packet value for AES-GCM, so the same plaintext never encrypts to the same ciphertext.',
    },
    bytes.slice(8, 8 + ESP_IV),
  );
  w.field(
    {
      id: 'esp.data',
      name: 'Encrypted payload',
      value: `${cipherLen} bytes — the original packet (${e.inner.src} → ${e.inner.dst}), padding and trailer`,
      meaning:
        'In tunnel mode the entire original IP packet — its private addresses, ports and data — is encrypted here. Anyone on the path sees only the two tunnel endpoints. (The simulator shows stand-in bytes, not real AES output.)',
    },
    bytes.slice(8 + ESP_IV, 8 + ESP_IV + cipherLen),
  );
  w.field(
    {
      id: 'esp.icv',
      name: 'Integrity check value',
      value: `${ESP_ICV} bytes`,
      meaning:
        'The GCM authentication tag: if one bit of the packet is changed on the way, the receiver detects it and drops the packet.',
    },
    bytes.slice(8 + ESP_IV + cipherLen),
  );
  w.end();
}

function writeIke(w: Writer, m: IkeMessage, bytes: number[]) {
  w.begin(
    'ikev2',
    7,
    'Internet Key Exchange version 2',
    `${m.exchange} ${m.response ? 'response' : 'request'}${m.notify ? ` — ${m.notify}` : ''}`,
  );
  w.field(
    {
      id: 'ike.spis',
      name: 'Initiator and responder SPIs',
      value: `${m.initiatorSpi} / ${m.responderSpi}`,
      meaning:
        'Identify this IKE security association at each end. The responder’s SPI is zero until it answers the first message.',
    },
    bytes.slice(0, 16),
  );
  w.field(
    {
      id: 'ike.exchange',
      name: 'Exchange type, flags, message ID',
      value: `${m.exchange} (${m.exchange === 'IKE_SA_INIT' ? 34 : 35}), ${m.fromInitiator ? 'Initiator' : 'Responder'}${m.response ? ', Response' : ''}, MID ${m.messageId}`,
      meaning:
        m.exchange === 'IKE_SA_INIT'
          ? 'The first exchange: agree algorithms (SA), swap Diffie-Hellman public values (KE) and nonces. Both sides can then compute shared keys without ever sending them.'
          : 'The second exchange, already encrypted with keys from IKE_SA_INIT: each side proves its identity (pre-shared key or certificate) and they set up the first IPsec SA for the actual traffic.',
    },
    bytes.slice(16, 28),
  );
  w.field(
    {
      id: 'ike.payloads',
      name: 'Payloads',
      value: m.notify
        ? `Notify: ${m.notify}`
        : `${m.payloads.join(', ')}${m.proposals ? ` — ${m.proposals.map((p) => `${p.encryption}${p.integrity ? `/${p.integrity}` : ''}/${p.prf}/DH ${p.dh}`).join('; ')}` : ''}`,
      meaning: m.notify
        ? m.notify === 'NO_PROPOSAL_CHOSEN'
          ? 'The responder accepts none of the offered algorithm sets — the two ends are configured differently. The tunnel can’t come up.'
          : 'The responder could not verify the initiator’s AUTH value: a different pre-shared key (or an untrusted certificate). The tunnel can’t come up.'
        : m.exchange === 'IKE_AUTH'
          ? 'Identities, authentication, the IPsec proposal and traffic selectors — all inside the encrypted SK payload, so an observer sees none of them.'
          : 'In the clear: the algorithm proposals, the Diffie-Hellman public value and a nonce. Safe to expose — the shared secret can’t be computed from them.',
    },
    bytes.slice(28),
  );
  w.end();
}

function writeSyslog(w: Writer, m: SyslogMessage, bytes: number[]) {
  const pri = m.facility * 8 + m.severity;
  const priLen = String(pri).length + 2;
  w.begin('syslog', 7, 'Syslog message', m.text);
  w.field(
    {
      id: 'syslog.pri',
      name: 'Priority',
      value: `<${pri}> = facility ${m.facility}${m.facility === 23 ? ' (local7)' : ''} × 8 + severity ${m.severity} (${SYSLOG_SEVERITY[m.severity]})`,
      meaning:
        'PRI encodes the facility (who logged it; Cisco devices use local7 by default) and the severity, 0 (emergencies) to 7 (debugging). Lower is more severe.',
    },
    bytes.slice(0, priLen),
  );
  w.field(
    {
      id: 'syslog.msg',
      name: 'Message',
      value: `${m.seq}: ${m.timestamp}: ${m.text}`,
      meaning:
        'Sequence number (service sequence-numbers), timestamp (service timestamps log datetime msec — it is only useful if the clock is synchronised by NTP), then %FACILITY-SEVERITY-MNEMONIC: description. Syslog over UDP 514 is unacknowledged and unencrypted.',
    },
    bytes.slice(priLen),
  );
  w.end();
}

function writeSnmp(w: Writer, m: SnmpMessage, bytes: number[]) {
  w.begin('snmp', 7, 'Simple Network Management Protocol', `${m.version} trap, community "${m.community}"`);
  w.field(
    {
      id: 'snmp.header',
      name: 'Version / community',
      value: `SNMPv2c, community "${m.community}"`,
      meaning:
        'SNMPv2c identifies the sender only by the community string, sent in clear text — effectively a shared password anyone capturing traffic can read. SNMPv3 adds authentication and encryption (authPriv).',
    },
    bytes.slice(0, 4 + m.community.length + 2),
  );
  w.field(
    {
      id: 'snmp.varbinds',
      name: 'SNMPv2-Trap PDU',
      value: m.varbinds.map((v) => `${v.name} = ${v.value}`).join('; '),
      meaning:
        'A trap is unsolicited: the agent tells the manager that something happened, without being asked. The variable bindings carry MIB objects as OIDs — here sysUpTime, the trap type (snmpTrapOID) and details from the IF-MIB about the interface.',
    },
    bytes.slice(4 + m.community.length + 2),
  );
  w.end();
}

function writeDhcp(w: Writer, m: DhcpMessage, bytes: number[]) {
  w.begin('dhcp', 7, 'Dynamic Host Configuration Protocol', `${m.type}, transaction 0x${m.xid.toString(16)}`);
  w.field(
    {
      id: 'dhcp.op',
      name: 'Message type (BOOTP op) / hops',
      value: `${m.op === 1 ? 'Boot Request (1)' : 'Boot Reply (2)'}, hops ${m.hops}`,
      meaning:
        'DHCP reuses the older BOOTP format. Requests come from clients, replies from servers. Hops counts the relay agents the message has passed through.',
    },
    [...bytes.slice(0, 2), bytes[2]!, bytes[3]!],
  );
  w.field(
    {
      id: 'dhcp.xid',
      name: 'Transaction ID',
      value: `0x${m.xid.toString(16).padStart(8, '0')}`,
      meaning:
        'Chosen by the client; every message in this exchange carries it, so the client can match replies to its request.',
      illustrative: true,
    },
    bytes.slice(4, 8),
  );
  w.field(
    {
      id: 'dhcp.flags',
      name: 'Seconds / flags',
      value: m.broadcast ? 'Broadcast flag set' : 'Unicast replies allowed',
      meaning:
        "A client that cannot accept unicast before it has an address sets the broadcast flag; otherwise the server may send the reply straight to the client's MAC address.",
    },
    bytes.slice(8, 12),
  );
  w.field(
    {
      id: 'dhcp.addrs',
      name: 'ciaddr / yiaddr / siaddr / giaddr',
      value: `${m.ciaddr} / ${m.yiaddr} / ${m.siaddr} / ${m.giaddr}`,
      meaning:
        'ciaddr: the client\'s current address (0.0.0.0 while it has none). yiaddr: "your" address — the one being offered or assigned. siaddr: next server (for network boot). giaddr: the relay agent — the router interface that relayed the request, which also tells the server which scope to use.',
    },
    bytes.slice(12, 28),
  );
  w.field(
    {
      id: 'dhcp.chaddr',
      name: 'Client hardware address',
      value: m.chaddr,
      meaning: "The client's MAC address: how the server identifies the client and matches reservations.",
    },
    bytes.slice(28, 236),
  );
  const o = m.options;
  const opts = [
    `Message type ${m.type}`,
    o.serverId && `server identifier ${o.serverId}`,
    o.requestedIp && `requested address ${o.requestedIp}`,
    o.leaseSeconds !== undefined && `lease ${o.leaseSeconds} s`,
    o.subnetMask && `mask ${o.subnetMask}`,
    o.router && `router ${o.router}`,
    o.dns && `DNS ${o.dns}`,
    o.hostname && `host name ${o.hostname}`,
  ].filter(Boolean);
  w.field(
    {
      id: 'dhcp.options',
      name: 'Magic cookie and options',
      value: opts.join('; '),
      meaning:
        'After the magic cookie (99.130.83.99), DHCP options: option 53 says which DHCP message this is; 54 the server; 50 the address the client wants; 51 the lease time; 1, 3 and 6 the subnet mask, default gateway and DNS server.',
    },
    bytes.slice(236),
  );
  w.end();
}

function writeHsrp(w: Writer, m: HsrpMessage, bytes: number[]) {
  w.begin(
    'hsrp',
    7,
    'Cisco Hot Standby Router Protocol',
    `${m.opcode === 'hello' ? 'Hello' : m.opcode === 'coup' ? 'Coup' : 'Resign'}, ${m.state}, group ${m.group}, priority ${m.priority}`,
  );
  w.field(
    {
      id: 'hsrp.version',
      name: 'Version',
      value: '0 (HSRPv1)',
      meaning: 'HSRP version 1 (RFC 2281). Version 2 uses 224.0.0.102 and supports more groups and IPv6.',
    },
    bytes.slice(0, 1),
  );
  w.field(
    {
      id: 'hsrp.opcode',
      name: 'Op code',
      value: `${m.opcode === 'hello' ? 'Hello (0)' : m.opcode === 'coup' ? 'Coup (1)' : 'Resign (2)'}`,
      meaning:
        'Hello: "I am here, in this state, with this priority". Coup: a higher-priority router with preempt takes over the active role. Resign: the active router is giving the role up.',
    },
    bytes.slice(1, 2),
  );
  w.field(
    {
      id: 'hsrp.state',
      name: 'State',
      value: `${m.state} (${bytes[2]})`,
      meaning:
        'Active forwards traffic for the virtual IP; Standby takes over if the Active falls silent; Speak means still taking part in the election.',
    },
    bytes.slice(2, 3),
  );
  w.field(
    {
      id: 'hsrp.timers',
      name: 'Hello time / hold time',
      value: `${m.hellotime} s / ${m.holdtime} s`,
      meaning:
        'Hellos every 3 s by default; if the Standby hears nothing from the Active for the hold time (10 s), it takes over.',
    },
    bytes.slice(3, 5),
  );
  w.field(
    {
      id: 'hsrp.priority',
      name: 'Priority',
      value: String(m.priority),
      meaning: 'Highest priority becomes Active (default 100; a tie goes to the highest interface IP).',
    },
    bytes.slice(5, 6),
  );
  w.field(
    {
      id: 'hsrp.group',
      name: 'Group',
      value: String(m.group),
      meaning: 'Routers sharing a virtual IP use the same group number.',
    },
    bytes.slice(6, 8),
  );
  w.field(
    {
      id: 'hsrp.auth',
      name: 'Authentication',
      value: `"${m.auth}"`,
      meaning:
        'HSRPv1 authentication is a plain-text string — "cisco" by default — visible to anyone who captures a Hello. Use MD5 authentication (standby 1 authentication md5) in production.',
    },
    bytes.slice(8, 16),
  );
  w.field(
    {
      id: 'hsrp.vip',
      name: 'Virtual IP address',
      value: m.vip,
      meaning: 'The default gateway address the hosts use. Whichever router is Active answers for it.',
    },
    bytes.slice(16, 20),
  );
  w.end();
}

const TLS_TYPE_NAME: Record<TlsContentType, string> = {
  handshake: 'Handshake (22)',
  change_cipher_spec: 'Change Cipher Spec (20)',
  application_data: 'Application Data (23)',
  alert: 'Alert (21)',
};

function writeTls(w: Writer, m: TlsMessage, bytes: number[]) {
  w.begin(
    'tls',
    7,
    'Transport Layer Security',
    m.records.map((r) => (r.encrypted ? 'Encrypted' : r.label)).join(', '),
  );
  let pos = 0;
  m.records.forEach((r, i) => {
    const total = 5 + r.length;
    const recBytes = bytes.slice(pos, pos + total);
    w.field(
      {
        id: `tls.${i}.header`,
        name: `Record ${i + 1}: ${TLS_TYPE_NAME[r.contentType]}`,
        value: `${r.length} bytes, version 0x0303`,
        meaning:
          r.contentType === 'change_cipher_spec'
            ? 'A meaningless one-byte record kept only so that old middleboxes that expect TLS 1.2 do not break the connection (“middlebox compatibility mode”).'
            : 'Every TLS record starts with a 5-byte header: content type, legacy version (always 0x0303, even for TLS 1.3, for compatibility), and length. These headers are never encrypted.',
      },
      recBytes.slice(0, 5),
    );
    const body = recBytes.slice(5);
    if (!r.encrypted && r.label === 'ClientHello') {
      w.field(
        {
          id: `tls.${i}.hello`,
          name: 'ClientHello',
          value: `SNI ${r.sni ?? '—'} · ALPN ${(r.alpn ?? []).join(', ')} · TLS 1.3 · key share x25519`,
          meaning: `The client's opening message, in clear text. It offers TLS versions and cipher suites, a key share for the Diffie–Hellman exchange, and — importantly — the Server Name Indication (${r.sni}): the site name, visible to anyone on the path. Look for it in the hex dump. (Encrypted Client Hello, ECH, hides it, but is not yet universal.)`,
        },
        body,
      );
    } else if (!r.encrypted && r.label === 'ServerHello') {
      w.field(
        {
          id: `tls.${i}.hello`,
          name: 'ServerHello',
          value: `TLS 1.3 · TLS_AES_128_GCM_SHA256 · key share x25519`,
          meaning:
            'The server picks the cipher suite and sends its own key share. From these two key shares both sides derive the same secret keys — the keys themselves never cross the network. Everything after this record is encrypted.',
        },
        body,
      );
    } else if (r.contentType === 'change_cipher_spec') {
      w.field(
        {
          id: `tls.${i}.ccs`,
          name: 'Change Cipher Spec',
          value: '1',
          meaning: 'Compatibility filler (see above).',
        },
        body,
      );
    } else {
      const encOffset = w.bytes.length;
      w.field(
        {
          id: `tls.${i}.enc`,
          name: 'Encrypted payload',
          value: `${r.length} bytes of ciphertext`,
          meaning:
            'Only the two endpoints hold the keys. An eavesdropper — or a firewall without TLS inspection — sees the IP addresses, ports, SNI, record sizes and timing, but not this content.',
          illustrative: true,
        },
        body,
      );
      w.bitField(
        {
          id: `tls.${i}.inner`,
          offset: encOffset,
          name: 'Decrypted (endpoints only)',
          value: r.inner ? r.inner.startLine : r.label,
          meaning: r.inner
            ? 'Shown here for learning: this is what the browser and server see after decryption. It is not visible on the wire.'
            : r.label.includes('Certificate')
              ? 'The rest of the server’s handshake, encrypted in TLS 1.3: its certificate chain (proving it owns the name), a signature over the handshake, and Finished (a MAC proving nothing was tampered with). The browser checks the certificate against its trusted root CAs.'
              : 'Shown here for learning: what this encrypted record contains.',
        },
        body.length,
      );
    }
    pos += total;
  });
  w.end();
}

function writeQuic(w: Writer, m: QuicDatagram, bytes: number[]) {
  w.begin('quic', 7, 'QUIC (HTTP/3)', m.packets.map((p) => p.type).join(' + '));
  let pos = 0;
  m.packets.forEach((p, i) => {
    const pb = bytes.slice(pos, pos + p.length);
    const long = p.type !== '1-RTT';
    w.field(
      {
        id: `quic.${i}.header`,
        name: `Packet ${i + 1}: ${p.type} (${long ? 'long' : 'short'} header)`,
        value: `${p.length} bytes, DCID ${m.dcid}`,
        meaning: long
          ? `Long-header packets are used during the handshake. ${p.type === 'Initial' ? 'Initial packets are encrypted with keys anyone can derive from the connection ID, so they protect against tampering but not observation: the ClientHello (and its SNI) can still be read. QUIC requires the client’s first datagram to be at least 1200 bytes (padding) to prevent amplification attacks.' : 'Handshake packets use keys from the TLS key exchange.'}`
          : 'Short-header (1-RTT) packets carry application data, fully encrypted. Even most of the header is protected.',
      },
      pb.slice(0, long ? 6 + m.dcid.length / 2 : 1 + m.dcid.length / 2),
    );
    w.field(
      {
        id: `quic.${i}.frames`,
        name: 'Frames (protected)',
        value: p.frames.join(', '),
        meaning: p.inner
          ? `Decrypted for learning: ${p.inner.startLine}. QUIC builds TLS 1.3 in: the handshake travels in CRYPTO frames and HTTP/3 data in STREAM frames.`
          : p.sni
            ? `CRYPTO frame with the TLS ClientHello (SNI ${p.sni}, ALPN ${(p.alpn ?? []).join(', ')}). QUIC has no separate TCP or TLS handshake: transport and encryption are set up together, in one round trip.`
            : 'QUIC frames: CRYPTO carries TLS handshake messages, ACK acknowledges packets, STREAM carries application data, PADDING fills the datagram.',
        illustrative: true,
      },
      pb.slice(long ? 6 + m.dcid.length / 2 : 1 + m.dcid.length / 2),
    );
    pos += p.length;
  });
  w.end();
}

function writeHttp(w: Writer, m: HttpMessage, bytes: number[]) {
  w.begin('http', 7, 'Hypertext Transfer Protocol', m.startLine);
  const text = httpText(m);
  let pos = 0;
  const line = (id: string, name: string, value: string, meaning: string, len: number) => {
    w.field({ id, name, value, meaning }, bytes.slice(pos, pos + len));
    pos += len;
  };
  const isResponse = m.startLine.startsWith('HTTP/');
  line(
    'http.start',
    isResponse ? 'Status line' : 'Request line',
    m.startLine,
    isResponse
      ? 'Protocol version, status code and reason. 200 = OK; 3xx redirect; 4xx client error; 5xx server error.'
      : 'Method (GET = fetch), the path being requested, and the protocol version.',
    m.startLine.length + 2,
  );
  m.headers.forEach(([k, v], i) => {
    const meanings: Record<string, string> = {
      Host: 'Which website is being requested. One IP address can host many sites; this header tells the server which one.',
      'User-Agent': 'Identifies the client software.',
      Connection: '“close” asks for the TCP connection to be closed after this exchange.',
      'Content-Type': 'What kind of data the body contains.',
      'Content-Length': 'The size of the body in bytes.',
      Server: 'Identifies the server software (often hidden or generic for security).',
      Accept: 'Which content types the client can handle.',
    };
    line(`http.h${i}`, `Header: ${k}`, v, meanings[k] ?? 'An HTTP header.', `${k}: ${v}`.length + 2);
  });
  line('http.blank', 'End of headers', '\\r\\n', 'An empty line separates the headers from the body.', 2);
  if (m.body)
    line(
      'http.body',
      'Body',
      m.body.length > 60 ? `${m.body.slice(0, 60)}…` : m.body,
      'The content itself: here, a small HTML page.',
      text.length - pos,
    );
  w.end();
}

function writeDns(w: Writer, m: DnsMessage, bytes: number[]) {
  const q = m.questions[0];
  w.begin(
    'dns',
    7,
    'Domain Name System',
    `${m.qr ? 'Response' : 'Query'} 0x${m.id.toString(16).padStart(4, '0')}${q ? ` ${q.type} ${q.name}` : ''}`,
  );
  w.field(
    {
      id: 'dns.id',
      name: 'Transaction ID',
      value: hex(m.id, 4),
      meaning:
        'Random number chosen by the asker; the response must carry the same ID. Unpredictable IDs (and source ports) defend against DNS spoofing.',
      illustrative: true,
    },
    bytes.slice(0, 2),
  );
  const flagParts = [
    m.qr ? 'response' : 'query',
    m.aa && 'authoritative',
    m.rd && 'recursion desired',
    m.ra && 'recursion available',
    m.rcode === 3 ? 'NXDOMAIN (no such name)' : m.rcode === 2 ? 'SERVFAIL' : m.qr ? 'no error' : null,
  ].filter(Boolean);
  w.field(
    {
      id: 'dns.flags',
      name: 'Flags',
      value: flagParts.join(', '),
      meaning:
        'RD (recursion desired): “please do the whole lookup for me” — set by clients asking a resolver. RA: the server offers recursion. AA: the answer comes from a server authoritative for the zone.',
    },
    bytes.slice(2, 4),
  );
  w.field(
    {
      id: 'dns.counts',
      name: 'Counts',
      value: `Q ${m.questions.length} · Ans ${m.answers.length} · Auth ${m.authority.length} · Add ${m.additional.length}`,
      meaning: 'How many questions, answers, authority (referral) records and additional records follow.',
    },
    bytes.slice(4, 12),
  );
  let pos = 12;
  for (const qq of m.questions) {
    const len = encodeName(qq.name).length + 4;
    w.field(
      {
        id: `dns.q.${qq.name}`,
        name: 'Question',
        value: `${qq.name}  type ${qq.type}, class IN`,
        meaning: 'What is being asked: the name and the record type (A = IPv4 address).',
      },
      bytes.slice(pos, pos + len),
    );
    pos += len;
  }
  const rrLen = (r: DnsRecord) =>
    encodeName(r.name).length + 10 + (r.type === 'A' ? 4 : encodeName(r.data).length);
  const section = (records: DnsRecord[], label: string, meaning: string) =>
    records.forEach((r, i) => {
      const len = rrLen(r);
      w.field(
        {
          id: `dns.${label}.${i}`,
          name: label,
          value: `${r.name}  ${r.type}  ${r.data}  (TTL ${r.ttl}s)`,
          meaning,
        },
        bytes.slice(pos, pos + len),
      );
      pos += len;
    });
  section(m.answers, 'Answer', 'The answer to the question. TTL says how long it may be cached.');
  section(
    m.authority,
    'Authority',
    'A referral: “I don’t know, but these name servers are responsible for that part of the name.”',
  );
  section(
    m.additional,
    'Additional',
    'Helpful extras — here the IP addresses of the referred name servers (“glue”), so the resolver doesn’t need another lookup to reach them.',
  );
  w.end();
}

const PROTO_SHORT: Record<number, string> = { 1: 'ICMP', 6: 'TCP', 17: 'UDP', 50: 'ESP', 89: 'OSPF' };

function writeNetflow(w: Writer, m: NetflowMessage, bytes: number[]) {
  w.begin(
    'netflow',
    7,
    'Cisco NetFlow v9',
    `${m.records.length} flow record${m.records.length === 1 ? '' : 's'}, sequence ${m.sequence}`,
  );
  w.field(
    {
      id: 'netflow.header',
      name: 'Header',
      value: `version 9, ${m.records.length} records, uptime ${m.sysUptime} ms, sequence ${m.sequence}, source ID ${m.sourceId}`,
      meaning:
        'The sequence number counts export packets, so the collector can spot lost exports (NetFlow runs over UDP and is not retransmitted).',
    },
    bytes.slice(0, 20),
  );
  m.records.forEach((r, i) => {
    w.field(
      {
        id: `netflow.record.${i}`,
        name: `Flow ${i + 1}`,
        value: `${PROTO_SHORT[r.protocol] ?? r.protocol} ${r.src}${r.srcPort ? `:${r.srcPort}` : ''} → ${r.dst}${r.dstPort ? `:${r.dstPort}` : ''} — ${r.packets} packet${r.packets === 1 ? '' : 's'}, ${r.bytes} bytes${r.protocol === 6 ? `, flags ${[r.tcpFlags & 2 && 'SYN', r.tcpFlags & 16 && 'ACK', r.tcpFlags & 1 && 'FIN', r.tcpFlags & 4 && 'RST'].filter(Boolean).join('/') || '—'}` : ''}`,
        meaning:
          'Who talked to whom, with what protocol and ports, how much, and when — but not what was said. Flow records are metadata: cheap to keep for months, and enough to spot scans, beaconing and large transfers.',
      },
      bytes.slice(24 + i * 24, 24 + (i + 1) * 24),
    );
  });
  w.end();
}
