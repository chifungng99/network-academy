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
import { ipToBytes } from '../addressing/ipv4';
import { isBroadcastMac, isGroupMac, macToBytes } from '../addressing/mac';
import { crc32, internetChecksum } from './checksum';
import {
  ETHERTYPE_ARP,
  ETHERTYPE_IPV4,
  ETHERTYPE_VLAN,
  IP_PROTO_ICMP,
  IP_PROTO_UDP,
  type ArpPacket,
  type EthernetFrame,
  type IcmpMessage,
  type Ipv4Packet,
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

export type LayerId = 'eth' | 'dot1q' | 'arp' | 'ipv4' | 'icmp' | 'udp' | 'data' | 'pad' | 'fcs';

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
  if (t === ETHERTYPE_VLAN) return '802.1Q VLAN tag';
  return 'Unknown';
}

function describeDstMac(mac: string): string {
  if (isBroadcastMac(mac))
    return 'Broadcast: every device in this Layer 2 domain (VLAN) must receive and process the frame.';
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
  if (frame.dot1q) {
    w.end();
    w.begin('dot1q', 2, '802.1Q VLAN tag', `VLAN ${frame.dot1q.vid}`);
    w.field(
      {
        id: 'vlan.tpid',
        name: 'Tag protocol identifier',
        value: hex(ETHERTYPE_VLAN, 4),
        meaning: 'Says "a VLAN tag follows" (0x8100).',
      },
      w.u16(ETHERTYPE_VLAN),
    );
    const tci = (frame.dot1q.pcp << 13) | (frame.dot1q.dei << 12) | frame.dot1q.vid;
    w.bitField(
      {
        id: 'vlan.pcp',
        name: 'Priority (PCP)',
        value: String(frame.dot1q.pcp),
        offset: w.bytes.length,
        bits: 'xxx. ....',
        meaning: '802.1p class of service, used by QoS.',
      },
      2,
    );
    w.bitField(
      {
        id: 'vlan.dei',
        name: 'Drop eligible (DEI)',
        value: String(frame.dot1q.dei),
        offset: w.bytes.length,
        bits: '...x ....',
        meaning: 'May be dropped first under congestion.',
      },
      2,
    );
    w.field(
      {
        id: 'vlan.vid',
        name: 'VLAN ID',
        value: String(frame.dot1q.vid),
        meaning: 'The VLAN this frame belongs to (12 bits, 1–4094).',
      },
      w.u16(tci),
    );
  }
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
  if (p.kind === 'arp') writeArp(w, p);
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
  const l4Bytes = l4.kind === 'icmp' ? icmpBytes(l4) : udpBytes(l4, ip);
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
  else writeUdp(w, l4, l4Bytes);
}

function protoName(p: number): string {
  if (p === IP_PROTO_ICMP) return 'ICMP';
  if (p === IP_PROTO_UDP) return 'UDP';
  if (p === 6) return 'TCP';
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
  const l4 = ip.payload.kind === 'icmp' ? icmpBytes(ip.payload) : udpBytes(ip.payload, ip);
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

function udpBytes(u: UdpDatagram, ip: Ipv4Packet): number[] {
  const len = 8 + u.data.length;
  const b = [
    (u.srcPort >>> 8) & 0xff,
    u.srcPort & 0xff,
    (u.dstPort >>> 8) & 0xff,
    u.dstPort & 0xff,
    (len >>> 8) & 0xff,
    len & 0xff,
    0,
    0,
    ...u.data,
  ];
  const pseudo = [
    ...ipToBytes(ip.src),
    ...ipToBytes(ip.dst),
    0,
    IP_PROTO_UDP,
    (len >>> 8) & 0xff,
    len & 0xff,
  ];
  const c = internetChecksum([...pseudo, ...b]) || 0xffff;
  b[6] = (c >>> 8) & 0xff;
  b[7] = c & 0xff;
  return b;
}

function writeUdp(w: Writer, u: UdpDatagram, bytes: number[]) {
  w.begin('udp', 4, 'User Datagram Protocol', `${u.srcPort} → ${u.dstPort}`);
  w.field(
    {
      id: 'udp.srcport',
      name: 'Source port',
      value: String(u.srcPort),
      meaning: "Identifies the sending application's socket.",
    },
    bytes.slice(0, 2),
  );
  w.field(
    {
      id: 'udp.dstport',
      name: 'Destination port',
      value: String(u.dstPort),
      meaning: 'Identifies the receiving application (e.g. 53 = DNS).',
    },
    bytes.slice(2, 4),
  );
  w.field(
    { id: 'udp.length', name: 'Length', value: `${bytes.length} bytes`, meaning: 'UDP header plus data.' },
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
  if (u.data.length) {
    w.begin('data', 7, 'Data', `${u.data.length} bytes`);
    w.field(
      { id: 'udp.data', name: 'Payload', value: `${u.data.length} bytes`, meaning: 'Application data.' },
      bytes.slice(8),
    );
    w.end();
  }
}
