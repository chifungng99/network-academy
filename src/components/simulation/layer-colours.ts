/** Colour token for each dissected layer — shared by the packet inspector and the Layers view. */
export const layerVar: Record<string, string> = {
  eth: 'var(--l2)',
  dot1q: 'var(--l2)',
  arp: 'var(--l2)',
  pad: 'var(--l1)',
  fcs: 'var(--l2)',
  ipv4: 'var(--l3)',
  icmp: 'var(--l3)',
  ipv6: 'var(--l3)',
  icmpv6: 'var(--l3)',
  udp: 'var(--l4)',
  tcp: 'var(--l4)',
  dns: 'var(--l7)',
  http: 'var(--l7)',
  tls: 'var(--sec)',
  quic: 'var(--sec)',
  data: 'var(--l7)',
};

/** Colour token for an OSI layer number. */
export const osiVar: Record<number, string> = {
  1: 'var(--l1)',
  2: 'var(--l2)',
  3: 'var(--l3)',
  4: 'var(--l4)',
  5: 'var(--l7)',
  6: 'var(--l7)',
  7: 'var(--l7)',
};
