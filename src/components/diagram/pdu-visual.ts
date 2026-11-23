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
  'ipv4-other': 'IPv4',
};

export function pduVisual(frame: EthernetFrame, flooded = false): PduVisual {
  const label = LABELS[pduLabel(frame)];
  // ARP lives at Layer 2 (no IP header) → amber; anything inside IP → blue (L3) or higher.
  const colour =
    frame.payload.kind === 'arp'
      ? 'var(--l2)'
      : frame.payload.payload.kind === 'udp'
        ? 'var(--l4)'
        : 'var(--l3)';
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
