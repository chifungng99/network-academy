/**
 * Derived views of a trace: Wireshark-style packet rows, protocol labels, info strings.
 * Pure functions — the UI renders these.
 */
import type { Trace, TraceStep, Transmission } from './core/types';
import { dissectFrame } from './pdu/dissect';
import type { EthernetFrame } from './pdu/types';

export interface PacketRow {
  no: number;
  stepIndex: number;
  time: number;
  /** Where the frame was "seen": the link and direction. */
  where: string;
  transmission: Transmission;
  source: string;
  destination: string;
  protocol: string;
  info: string;
  length: number;
}

export function protocolOf(frame: EthernetFrame): string {
  const p = frame.payload;
  if (p.kind === 'arp') return 'ARP';
  if (p.payload.kind === 'icmp') return 'ICMP';
  if (p.payload.kind === 'udp') return 'UDP';
  return 'IPv4';
}

export function infoOf(frame: EthernetFrame): string {
  const p = frame.payload;
  if (p.kind === 'arp')
    return p.op === 1 ? `Who has ${p.targetIp}? Tell ${p.senderIp}` : `${p.senderIp} is at ${p.senderMac}`;
  const l4 = p.payload;
  if (l4.kind === 'icmp') {
    const name =
      l4.type === 8 ? 'Echo (ping) request' : l4.type === 0 ? 'Echo (ping) reply' : `Type ${l4.type}`;
    return `${name}  id=0x${l4.identifier.toString(16).padStart(4, '0')}, seq=${l4.sequence}, ttl=${p.ttl}`;
  }
  return `${l4.srcPort} → ${l4.dstPort} Len=${l4.data.length}`;
}

/** Wireshark shows IP addresses for IP traffic, and MAC addresses for non-IP (e.g. ARP). */
export function endpointsOf(frame: EthernetFrame): { source: string; destination: string } {
  const p = frame.payload;
  if (p.kind === 'arp')
    return { source: frame.src, destination: frame.dst === 'ff:ff:ff:ff:ff:ff' ? 'Broadcast' : frame.dst };
  return { source: p.src, destination: p.dst };
}

export function packetRows(trace: Trace): PacketRow[] {
  const rows: PacketRow[] = [];
  const label = (id: string) => trace.topology.devices.find((d) => d.id === id)?.label ?? id;
  for (const step of trace.steps) {
    for (const t of step.transmissions ?? []) {
      const { source, destination } = endpointsOf(t.frame);
      rows.push({
        no: rows.length + 1,
        stepIndex: step.index,
        time: step.time,
        where: `${label(t.from.device)} ${t.from.iface} → ${label(t.to.device)}`,
        transmission: t,
        source,
        destination,
        protocol: protocolOf(t.frame),
        info: infoOf(t.frame),
        length: dissectFrame(t.frame).captureLength,
      });
    }
  }
  return rows;
}

/** Steps up to and including `index` — what has "happened so far". */
export function stepsUpTo(trace: Trace, index: number): TraceStep[] {
  return trace.steps.slice(0, index + 1);
}

export function formatSimTime(ms: number): string {
  return (ms / 1000).toFixed(6);
}
