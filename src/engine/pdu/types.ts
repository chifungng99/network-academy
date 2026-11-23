/**
 * Protocol Data Units as structured, nested objects. A frame contains a packet, which contains
 * a segment/message — exactly mirroring encapsulation. PDUs are plain data (no classes) so they
 * can be snapshotted, compared and serialised freely.
 */
import type { Ipv4 } from '../addressing/ipv4';
import type { MacAddr } from '../addressing/mac';

export const ETHERTYPE_IPV4 = 0x0800;
export const ETHERTYPE_ARP = 0x0806;
export const ETHERTYPE_VLAN = 0x8100;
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
  etherType: number;
  payload: ArpPacket | Ipv4Packet;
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
  payload: IcmpMessage | UdpDatagram;
}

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
  data: number[];
}

export type Pdu = EthernetFrame | ArpPacket | Ipv4Packet | IcmpMessage | UdpDatagram;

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
  | 'ipv4-other';

export function pduLabel(frame: EthernetFrame): PduLabel {
  const p = frame.payload;
  if (p.kind === 'arp') return p.op === 1 ? 'arp-request' : 'arp-reply';
  const l4 = p.payload;
  if (l4.kind === 'icmp') {
    if (l4.type === 8) return 'icmp-echo-request';
    if (l4.type === 0) return 'icmp-echo-reply';
    if (l4.type === 3) return 'icmp-unreachable';
    if (l4.type === 11) return 'icmp-time-exceeded';
    return 'icmp-other';
  }
  if (l4.kind === 'udp') return 'udp';
  return 'ipv4-other';
}

/** Windows ping payload: 32 bytes of the alphabet "abcdefghijklmnopqrstuvwabcdefghi". */
export const WINDOWS_PING_DATA: number[] = Array.from('abcdefghijklmnopqrstuvwabcdefghi', (c) =>
  c.charCodeAt(0),
);
