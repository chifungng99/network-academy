/**
 * EtherChannel: whether a bundle forms for a given pair of channel-group modes, and which member
 * link a flow is hashed onto. Pure functions for the EtherChannel explainer.
 *
 * Negotiation follows Cisco IOS behaviour: LACP (IEEE 802.3ad / 802.1AX) modes active and passive,
 * Cisco PAgP modes desirable and auto, and static "on" (no negotiation at all).
 *
 * The load-balancing hash is illustrative: like Catalyst switches, it XORs the low-order 3 bits of
 * the chosen fields into one of 8 buckets and spreads the buckets over the member links. Real
 * platforms use different (and often more fields in their) hashes; the behaviour that matters —
 * one flow always uses one link, and the field choice decides how evenly flows spread — holds.
 */

export type ChannelMode = 'on' | 'active' | 'passive' | 'desirable' | 'auto';

export const MODES: { id: ChannelMode; protocol: 'static' | 'LACP' | 'PAgP'; label: string }[] = [
  { id: 'on', protocol: 'static', label: 'on (no negotiation)' },
  { id: 'active', protocol: 'LACP', label: 'active (LACP, initiates)' },
  { id: 'passive', protocol: 'LACP', label: 'passive (LACP, waits)' },
  { id: 'desirable', protocol: 'PAgP', label: 'desirable (PAgP, initiates)' },
  { id: 'auto', protocol: 'PAgP', label: 'auto (PAgP, waits)' },
];

export interface Negotiation {
  forms: boolean;
  protocol: 'static' | 'LACP' | 'PAgP' | null;
  reason: string;
}

const proto = (m: ChannelMode) => MODES.find((x) => x.id === m)!.protocol;

export function negotiate(a: ChannelMode, b: ChannelMode): Negotiation {
  const pa = proto(a);
  const pb = proto(b);
  if (pa === 'static' || pb === 'static') {
    if (pa === pb)
      return {
        forms: true,
        protocol: 'static',
        reason:
          'Both ends are forced on: the bundle forms without any negotiation. It works, but nothing checks that the far end really is bundled — a cabling or configuration mistake can create a loop or black-hole traffic.',
      };
    return {
      forms: false,
      protocol: null,
      reason: `"on" sends no negotiation messages, and ${pa === 'static' ? b : a} only bundles when it hears ${pa === 'static' ? pb : pa}. The bundle doesn't form. On Cisco switches the "on" side bundles anyway, which can cause a loop; EtherChannel misconfiguration guard err-disables it.`,
    };
  }
  if (pa !== pb)
    return {
      forms: false,
      protocol: null,
      reason: `One end speaks ${pa}, the other ${pb}. They are different protocols, so they never agree; the links stay separate (and spanning tree blocks all but one).`,
    };
  const initiator = pa === 'LACP' ? 'active' : 'desirable';
  if (a !== initiator && b !== initiator)
    return {
      forms: false,
      protocol: null,
      reason: `Both ends are ${a}: each waits for the other to start, so no ${pa} negotiation ever happens. At least one end must be ${initiator}.`,
    };
  return {
    forms: true,
    protocol: pa,
    reason:
      pa === 'LACP'
        ? `LACP (IEEE 802.3ad, now 802.1AX) negotiates the bundle: the ${a === b ? 'two active ends' : 'active end'} send LACPDUs, both sides check speed, duplex and settings match, and only compatible links join. This is the open standard — use it between different vendors.`
        : `PAgP, Cisco’s own protocol, negotiates the bundle. It only works between Cisco devices; LACP is the usual choice today.`,
  };
}

export type HashMethod = 'src-mac' | 'dst-mac' | 'src-dst-mac' | 'src-ip' | 'dst-ip' | 'src-dst-ip';

export const METHODS: { id: HashMethod; label: string }[] = [
  { id: 'src-mac', label: 'src-mac' },
  { id: 'dst-mac', label: 'dst-mac' },
  { id: 'src-dst-mac', label: 'src-dst-mac' },
  { id: 'src-ip', label: 'src-ip' },
  { id: 'dst-ip', label: 'dst-ip' },
  { id: 'src-dst-ip', label: 'src-dst-ip' },
];

export interface Flow {
  name: string;
  srcMac: string;
  dstMac: string;
  srcIp: string;
  dstIp: string;
}

const lowMac = (mac: string) => parseInt(mac.split(':').at(-1)!, 16) & 7;
const lowIp = (ip: string) => Number(ip.split('.').at(-1)) & 7;

/** The hash bucket (0–7) for a flow. */
export function bucketOf(f: Flow, m: HashMethod): number {
  switch (m) {
    case 'src-mac':
      return lowMac(f.srcMac);
    case 'dst-mac':
      return lowMac(f.dstMac);
    case 'src-dst-mac':
      return lowMac(f.srcMac) ^ lowMac(f.dstMac);
    case 'src-ip':
      return lowIp(f.srcIp);
    case 'dst-ip':
      return lowIp(f.dstIp);
    case 'src-dst-ip':
      return lowIp(f.srcIp) ^ lowIp(f.dstIp);
  }
}

/** Member link (0-based) for a flow: the 8 buckets are dealt out to the links in turn. */
export function memberOf(f: Flow, m: HashMethod, links: number): number {
  return bucketOf(f, m) % links;
}

/** Ten PCs in VLAN 10 sending to one server through the default gateway (upstream direction). */
export const SAMPLE_FLOWS: Flow[] = Array.from({ length: 10 }, (_, i) => ({
  name: `PC-${String.fromCharCode(65 + i)}`,
  srcMac: `00:1a:a0:10:00:${(0x11 + i).toString(16)}`,
  dstMac: '00:1e:7a:a1:00:00',
  srcIp: `192.168.10.${11 + i}`,
  dstIp: '192.168.20.10',
}));

/** Flows per member link. */
export function distribution(flows: Flow[], m: HashMethod, links: number): number[] {
  const counts = new Array<number>(links).fill(0);
  for (const f of flows) counts[memberOf(f, m, links)]! += 1;
  return counts;
}
