import { isBroadcastMac, pduLabel, type EthernetFrame } from '@/engine';

/**
 * Visual grammar for PDUs on the diagram (docs/DESIGN_SYSTEM.md):
 * colour = highest layer carried; label = what it is; outline = how it is addressed.
 */
export interface PduVisual {
  label: string;
  colour: string;
  /** 'broadcast' → double dashed outline; 'flooded' → dashed outline (unknown unicast); 'unicast' → solid. */
  delivery: 'unicast' | 'broadcast' | 'flooded';
}

const LABELS: Record<ReturnType<typeof pduLabel>, string> = {
  'arp-request': 'ARP req',
  'arp-reply': 'ARP reply',
  'icmp-echo-request': 'ICMP echo',
  'icmp-echo-reply': 'ICMP reply',
  'icmp-unreachable': 'ICMP unreach',
  'icmp-time-exceeded': 'ICMP TTL',
  'icmp-other': 'ICMP',
  udp: 'UDP',
  'dns-query': 'DNS query',
  'dns-response': 'DNS reply',
  'tcp-syn': 'TCP SYN',
  'tcp-syn-ack': 'SYN-ACK',
  'tcp-ack': 'TCP ACK',
  'tcp-fin': 'TCP FIN',
  'tcp-rst': 'TCP RST',
  'http-request': 'HTTP GET',
  'http-response': 'HTTP 200',
  'tcp-data': 'TCP data',
  'tls-client-hello': 'TLS Hello',
  'tls-server-hello': 'TLS Hello',
  'tls-data': 'TLS data',
  quic: 'QUIC',
  'ipv4-other': 'IPv4',
  'icmpv6-echo-request': 'ICMPv6 echo',
  'icmpv6-echo-reply': 'ICMPv6 reply',
  'ndp-rs': 'NDP RS',
  'ndp-ra': 'NDP RA',
  'ndp-ns': 'NDP NS',
  'ndp-na': 'NDP NA',
  'ipv6-other': 'IPv6',
  bpdu: 'BPDU',
  'ospf-hello': 'OSPF Hello',
  'ospf-dbd': 'OSPF DBD',
  'ospf-lsr': 'OSPF LSR',
  'ospf-lsu': 'OSPF LSU',
  'ospf-lsack': 'OSPF LSAck',
  hsrp: 'HSRP',
  'dhcp-discover': 'DHCP Discover',
  'dhcp-offer': 'DHCP Offer',
  'dhcp-request': 'DHCP Request',
  'dhcp-ack': 'DHCP ACK',
  'dhcp-nak': 'DHCP NAK',
  'dhcp-release': 'DHCP Release',
  syslog: 'Syslog',
  'snmp-trap': 'SNMP trap',
  esp: 'ESP',
  ikev2: 'IKEv2',
  netflow: 'NetFlow',
};

export function pduVisual(frame: EthernetFrame, flooded = false): PduVisual {
  const label = LABELS[pduLabel(frame)];
  // ARP lives at Layer 2 (no IP header) → amber; anything inside IP → blue (L3) or higher.
  const p = frame.payload;
  // Colour = the highest layer carried: L2 (ARP), L3 (ICMP), L4 (bare TCP/UDP), L7 (DNS, HTTP).
  const colour =
    p.kind === 'arp' || p.kind === 'bpdu'
      ? 'var(--l2)'
      : p.kind === 'ipv6' || p.payload.kind === 'icmp' || p.payload.kind === 'ospf'
        ? 'var(--l3)'
        : p.payload.kind === 'esp'
          ? 'var(--sec)'
          : p.payload.app?.kind === 'tls' || p.payload.app?.kind === 'quic' || p.payload.app?.kind === 'ikev2'
            ? 'var(--sec)'
            : p.payload.app
              ? 'var(--l7)'
              : p.payload.kind === 'tcp' && p.payload.flags.rst
                ? 'var(--bad)'
                : 'var(--l4)';
  const delivery = isBroadcastMac(frame.dst) ? 'broadcast' : flooded ? 'flooded' : 'unicast';
  return { label, colour, delivery };
}

export const layerColour: Record<number, string> = {
  1: 'var(--l1)',
  2: 'var(--l2)',
  3: 'var(--l3)',
  4: 'var(--l4)',
  7: 'var(--l7)',
};
