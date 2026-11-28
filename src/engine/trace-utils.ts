/**
 * Derived views of a trace: Wireshark-style packet rows, protocol labels, info strings.
 * Pure functions — the UI renders these.
 */
import type { Trace, TraceStep, Transmission } from './core/types';
import { dissectFrame, tcpFlagString } from './pdu/dissect';
import {
  type Icmpv6Message,
  appLength,
  type DnsMessage,
  type EthernetFrame,
  type OspfPacket,
  SYSLOG_SEVERITY,
  type TcpSegment,
} from './pdu/types';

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
  if (p.kind === 'bpdu') return p.version === 2 ? 'RSTP' : 'STP';
  if (p.kind === 'arp') return 'ARP';
  if (p.kind === 'ipv6') return 'ICMPv6';
  if (p.payload.kind === 'icmp') return 'ICMP';
  if (p.payload.kind === 'ospf') return 'OSPF';
  if (p.payload.kind === 'esp') return 'ESP';
  const l4 = p.payload;
  if (l4.kind === 'udp' && l4.app?.kind === 'ikev2') return 'ISAKMP';
  if (l4.kind === 'udp' && l4.app?.kind === 'netflow') return 'CFLOW';
  if (l4.kind === 'udp')
    return l4.app?.kind === 'dns'
      ? 'DNS'
      : l4.app?.kind === 'quic'
        ? 'QUIC'
        : l4.app?.kind === 'hsrp'
          ? 'HSRP'
          : l4.app?.kind === 'dhcp'
            ? 'DHCP'
            : l4.app?.kind === 'syslog'
              ? 'Syslog'
              : l4.app?.kind === 'snmp'
                ? 'SNMP'
                : 'UDP';
  if (l4.kind === 'tcp') return l4.app?.kind === 'http' ? 'HTTP' : l4.app?.kind === 'tls' ? 'TLSv1.3' : 'TCP';
  return 'IPv4';
}

/** Bridge ID as Wireshark shows it: priority / VLAN (extended system ID) / MAC. */
export function wiresharkBridgeId(b: { priority: number; mac: string }): string {
  const vlan = b.priority % 4096;
  return `${b.priority - vlan}/${vlan}/${b.mac}`;
}

/** Relative sequence/acknowledgement numbers, as Wireshark displays them by default. */
export interface RelativeTcp {
  seq: number;
  ack: number;
}

function dnsInfo(m: DnsMessage): string {
  const q = m.questions[0];
  const head = `Standard query${m.qr ? ' response' : ''} 0x${m.id.toString(16).padStart(4, '0')} ${q ? `${q.type} ${q.name}` : ''}`;
  if (!m.qr) return head;
  if (m.rcode === 3) return `${head} No such name`;
  if (m.answers.length) return `${head} ${m.answers.map((a) => `${a.type} ${a.data}`).join(' ')}`;
  if (m.authority.length) return `${head} NS ${m.authority[0]!.data} (referral)`;
  return head;
}

function tcpInfo(t: TcpSegment, rel?: RelativeTcp): string {
  const len = appLength(t.app) || (t.data ?? 0);
  if (t.app?.kind === 'http')
    return t.app.startLine.startsWith('HTTP/') ? `${t.app.startLine} (text/html)` : t.app.startLine;
  if (t.app?.kind === 'tls')
    return t.app.records
      .map((r) =>
        r.label === 'ClientHello'
          ? `Client Hello (SNI=${r.sni})`
          : r.label === 'ServerHello'
            ? 'Server Hello'
            : r.contentType === 'change_cipher_spec'
              ? 'Change Cipher Spec'
              : 'Application Data',
      )
      .join(', ');
  const seq = rel ? rel.seq : t.seq >>> 0;
  const ack = rel ? rel.ack : t.ack >>> 0;
  return `${t.srcPort} → ${t.dstPort} [${tcpFlagString(t.flags)}] Seq=${seq}${t.flags.ack ? ` Ack=${ack}` : ''} Win=${t.window} Len=${len}${t.mss ? ` MSS=${t.mss}` : ''}`;
}

export function infoOf(frame: EthernetFrame, rel?: RelativeTcp): string {
  const p = frame.payload;
  if (p.kind === 'bpdu')
    return `${p.version === 2 ? 'RST' : 'Conf'}. Root = ${wiresharkBridgeId(p.rootId)}  Cost = ${p.rootCost}  Port = 0x${p.portId.toString(16)}${p.tc ? '  TC' : ''}`;
  if (p.kind === 'arp')
    return p.op === 1 ? `Who has ${p.targetIp}? Tell ${p.senderIp}` : `${p.senderIp} is at ${p.senderMac}`;
  if (p.kind === 'ipv6') return icmpv6Info(p.payload, p.hopLimit);
  const l4 = p.payload;
  if (l4.kind === 'icmp') {
    if (l4.type === 11) return 'Time-to-live exceeded (Time to live exceeded in transit)';
    if (l4.type === 3)
      return `Destination unreachable (${['Network unreachable', 'Host unreachable', 'Protocol unreachable', 'Port unreachable'][l4.code] ?? `code ${l4.code}`})`;
    const name =
      l4.type === 8 ? 'Echo (ping) request' : l4.type === 0 ? 'Echo (ping) reply' : `Type ${l4.type}`;
    return `${name}  id=0x${l4.identifier.toString(16).padStart(4, '0')}, seq=${l4.sequence}, ttl=${p.ttl}`;
  }
  if (l4.kind === 'tcp') return tcpInfo(l4, rel);
  if (l4.kind === 'ospf') return ospfInfo(l4);
  if (l4.kind === 'esp') return `ESP (SPI=0x${l4.spi.toString(16).padStart(8, '0')}), seq=${l4.seq}`;
  if (l4.app?.kind === 'netflow') return `total: ${l4.app.records.length} (v9) records`;
  if (l4.app?.kind === 'ikev2')
    return `${l4.app.exchange} MID=${String(l4.app.messageId).padStart(2, '0')} ${l4.app.fromInitiator ? 'Initiator' : 'Responder'} ${l4.app.response ? 'Response' : 'Request'}${l4.app.notify ? ` (${l4.app.notify})` : ''}`;
  if (l4.app?.kind === 'dns') return dnsInfo(l4.app);
  if (l4.app?.kind === 'syslog')
    return `LOCAL7.${SYSLOG_SEVERITY[l4.app.severity]!.toUpperCase()}: ${l4.app.text}`;
  if (l4.app?.kind === 'snmp')
    return `snmpV2-trap ${l4.app.varbinds
      .map((v) => (v.type === 'oid' ? v.value : ''))
      .filter(Boolean)
      .join(' ')}`;
  if (l4.app?.kind === 'dhcp')
    return `DHCP ${l4.app.type[0]}${l4.app.type.slice(1).toLowerCase()}  - Transaction ID 0x${l4.app.xid.toString(16)}${l4.app.yiaddr !== '0.0.0.0' ? `, your address ${l4.app.yiaddr}` : ''}`;
  if (l4.app?.kind === 'hsrp')
    return `${l4.app.opcode === 'hello' ? 'Hello' : l4.app.opcode === 'coup' ? 'Coup' : 'Resign'} (state ${l4.app.state[0]!.toUpperCase()}${l4.app.state.slice(1)}, priority ${l4.app.priority}, group ${l4.app.group}, VIP ${l4.app.vip})`;
  if (l4.app?.kind === 'quic') {
    const q = l4.app;
    return q.packets
      .map(
        (pk) =>
          `${pk.type === '1-RTT' ? 'Protected Payload (KP0)' : pk.type}${pk.type === '1-RTT' ? '' : `, DCID=${q.dcid}`}${pk.sni ? `, CRYPTO (Client Hello, SNI=${pk.sni})` : ''}`,
      )
      .join(' · ');
  }
  return `${l4.srcPort} → ${l4.dstPort} Len=${l4.data.length}`;
}

/** Wireshark-style info for OSPF. */
function ospfInfo(o: OspfPacket): string {
  switch (o.type) {
    case 1:
      return `Hello Packet  DR ${o.hello.dr}, BDR ${o.hello.bdr}, ${o.hello.neighbors.length} neighbor${o.hello.neighbors.length === 1 ? '' : 's'}`;
    case 2:
      return `DB Description  ${[o.dbd.init && 'I', o.dbd.more && 'M', o.dbd.master && 'MS'].filter(Boolean).join(', ') || 'no flags'}, ${o.dbd.headers.length} LSA header${o.dbd.headers.length === 1 ? '' : 's'}`;
    case 3:
      return `LS Request  ${o.requests.map((r) => `${r.type === 1 ? 'Router' : 'Network'} ${r.lsId}`).join(', ')}`;
    case 4:
      return `LS Update  ${o.lsas.map((l) => `${l.type === 1 ? 'Router' : 'Network'}-LSA ${l.lsId}`).join(', ')}`;
    case 5:
      return `LS Acknowledge  ${o.acks.length} LSA${o.acks.length === 1 ? '' : 's'}`;
  }
}

/** Wireshark-style info for ICMPv6 and Neighbor Discovery. */
function icmpv6Info(m: Icmpv6Message, hopLimit: number): string {
  switch (m.type) {
    case 128:
    case 129:
      return `Echo (ping) ${m.type === 128 ? 'request' : 'reply'} id=0x${m.identifier.toString(16).padStart(4, '0')}, seq=${m.sequence}, hop limit=${hopLimit}`;
    case 133:
      return `Router Solicitation${m.options.sourceMac ? ` from ${m.options.sourceMac}` : ''}`;
    case 134:
      return `Router Advertisement${m.options.sourceMac ? ` from ${m.options.sourceMac}` : ''}${(m.options.prefixes ?? []).map((x) => `, prefix ${x.prefix}/${x.prefixLength}`).join('')}`;
    case 135:
      return `Neighbor Solicitation for ${m.target}${m.options.sourceMac ? ` from ${m.options.sourceMac}` : ''}`;
    case 136:
      return `Neighbor Advertisement ${m.target} (${[m.router && 'rtr', m.solicited && 'sol', m.override && 'ovr'].filter(Boolean).join(', ')})${m.options.targetMac ? ` is at ${m.options.targetMac}` : ''}`;
  }
}

/** Wireshark shows IP addresses for IP traffic, and MAC addresses for non-IP (e.g. ARP). */
export function endpointsOf(frame: EthernetFrame): { source: string; destination: string } {
  const p = frame.payload;
  if (p.kind === 'bpdu') return { source: frame.src, destination: 'Spanning-tree-(for-bridges)_00' };
  if (p.kind === 'arp')
    return { source: frame.src, destination: frame.dst === 'ff:ff:ff:ff:ff:ff' ? 'Broadcast' : frame.dst };
  return { source: p.src, destination: p.dst };
}

export function packetRows(trace: Trace): PacketRow[] {
  const rows: PacketRow[] = [];
  const label = (id: string) => trace.topology.devices.find((d) => d.id === id)?.label ?? id;
  // Initial sequence numbers per direction (src:port>dst:port), learned from the first segment seen.
  const isn = new Map<string, number>();
  const relFor = (frame: EthernetFrame): RelativeTcp | undefined => {
    const ip = frame.payload;
    if (ip.kind !== 'ipv4' || ip.payload.kind !== 'tcp') return undefined;
    const t = ip.payload;
    const fwd = `${ip.src}:${t.srcPort}>${ip.dst}:${t.dstPort}`;
    const rev = `${ip.dst}:${t.dstPort}>${ip.src}:${t.srcPort}`;
    if (!isn.has(fwd)) isn.set(fwd, t.seq >>> 0);
    const base = isn.get(fwd)!;
    const revBase = isn.get(rev);
    return {
      seq: ((t.seq >>> 0) - base) >>> 0,
      ack: revBase === undefined ? t.ack >>> 0 : ((t.ack >>> 0) - revBase) >>> 0,
    };
  };
  for (const step of trace.steps) {
    for (const t of step.transmissions ?? []) {
      const { source, destination } = endpointsOf(t.frame);
      const rel = relFor(t.frame);
      rows.push({
        no: rows.length + 1,
        stepIndex: step.index,
        time: step.time,
        where: `${label(t.from.device)} ${t.from.iface} → ${label(t.to.device)}`,
        transmission: t,
        source,
        destination,
        protocol: protocolOf(t.frame),
        info: infoOf(t.frame, rel),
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
