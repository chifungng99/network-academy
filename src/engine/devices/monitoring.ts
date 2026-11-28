/**
 * Attack and detection, for Module 17:
 *   - A TCP SYN ("half-open") port scan: one SYN per port; SYN-ACK means open, RST closed, silence
 *     filtered. The scanner prints an nmap-style report.
 *   - A network IDS sensor (a host with the `ids` service, usually on a SPAN destination port): it
 *     sees every mirrored frame, keeps per-source SYN counts and an ARP baseline, and alerts — on its
 *     console and, if configured, to a SIEM as syslog.
 *   - NetFlow v9 on routers: every routed packet updates a flow record (5-tuple + ingress); the cache
 *     is exported to a collector over UDP 2055 on a timer.
 *   - SPAN on switches: frames received on source ports are copied to the destination port.
 */
import { isBroadcastMac } from '../addressing/mac';
import type { Ipv4 } from '../addressing/ipv4';
import { ipOf, nextIpId } from '../behaviours/ip-node';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, HostState, InterfaceSpec, RouterState } from '../core/types';
import {
  IP_PROTO_TCP,
  IP_PROTO_UDP,
  NETFLOW_PORT,
  SYSLOG_PORT,
  type EthernetFrame,
  type FlowRecord,
  type Ipv4Packet,
  type NetflowMessage,
  type SyslogMessage,
  type TcpSegment,
} from '../pdu/types';
import { buildIp, primaryIface, printLine, sendIp, setHost } from './host-ip';
import { iosTimestamp, sourceFor } from './logging';

const SERVICE: Record<number, string> = {
  21: 'ftp',
  22: 'ssh',
  23: 'telnet',
  25: 'smtp',
  53: 'domain',
  80: 'http',
  110: 'pop3',
  143: 'imap',
  443: 'https',
  445: 'microsoft-ds',
  3389: 'ms-wbt-server',
  8080: 'http-proxy',
};

const hs = (ctx: SimContext, d: DeviceSpec) => ctx.state<HostState>(d.id);

// ── The scanner ─────────────────────────────────────────────────────────

export function startScan(ctx: SimContext, d: DeviceSpec, to: Ipv4, ports: number[], intervalMs: number) {
  setHost(ctx, d, { scan: { to, ports, srcPort: 45123, results: {} } });
  printLine(ctx, d, `Starting SYN scan of ${to} (${ports.length} ports)`);
  ctx.step({
    device: d.id,
    kind: 'attack',
    layer: 4,
    summary: `${d.label} starts a SYN scan of ${ports.length} TCP ports on ${to}`,
    decision: {
      rule: 'scan-start',
      detail: `A port scan maps what a target offers before an attack. A SYN (“half-open”) scan sends one SYN per port and never completes the handshake: SYN-ACK back means something is listening (open), RST means nothing is (closed), and no answer means a firewall dropped it (filtered). Tools like nmap do this for thousands of ports in seconds.`,
    },
  });
  scanNext(ctx, d, 0, intervalMs);
}

export function scanNext(ctx: SimContext, d: DeviceSpec, i: number, intervalMs: number) {
  const scan = hs(ctx, d).scan;
  if (!scan) return;
  const port = scan.ports[i]!;
  const me = ipOf(primaryIface(d))!;
  const syn: TcpSegment = {
    kind: 'tcp',
    srcPort: scan.srcPort,
    dstPort: port,
    seq: ctx.rng.int(1, 0x7fffffff),
    ack: 0,
    flags: { syn: true },
    window: 1024,
    mss: 1460,
  };
  sendIp(ctx, d, buildIp(ctx, d, me, scan.to, syn), i > 0);
  if (i + 1 < scan.ports.length) ctx.schedule(intervalMs, d.id, { type: 'scan-next', i: i + 1, intervalMs });
  else ctx.schedule(1500, d.id, { type: 'scan-report' });
}

/** Replies to the scan's probes. Returns true if handled. */
export function scanInput(ctx: SimContext, d: DeviceSpec, ip: Ipv4Packet, tcp: TcpSegment): boolean {
  const scan = hs(ctx, d).scan;
  if (!scan || ip.src !== scan.to || tcp.dstPort !== scan.srcPort) return false;
  const state = tcp.flags.syn && tcp.flags.ack ? 'open' : tcp.flags.rst ? 'closed' : null;
  if (!state) return true;
  setHost(ctx, d, { scan: { ...scan, results: { ...scan.results, [tcp.srcPort]: state } } });
  return true;
}

export function scanReport(ctx: SimContext, d: DeviceSpec) {
  const scan = hs(ctx, d).scan;
  if (!scan) return;
  const rows = scan.ports.map((p) => {
    const state = scan.results[p] ?? 'filtered';
    return { p, state };
  });
  const open = rows.filter((r) => r.state === 'open');
  printLine(ctx, d, 'PORT       STATE     SERVICE');
  for (const r of rows)
    printLine(ctx, d, `${`${r.p}/tcp`.padEnd(10)} ${r.state.padEnd(9)} ${SERVICE[r.p] ?? 'unknown'}`);
  ctx.step({
    device: d.id,
    kind: 'attack',
    layer: 4,
    summary: `${d.label}’s scan finds ${open.length} open port${open.length === 1 ? '' : 's'} on ${scan.to}: ${open.map((r) => `${r.p}/${SERVICE[r.p] ?? 'tcp'}`).join(', ') || 'none'}`,
    decision: {
      rule: 'scan-report',
      detail: `${rows.filter((r) => r.state === 'closed').length} ports answered RST (closed): the host is there but nothing listens. ${rows.filter((r) => r.state === 'filtered').length ? `${rows.filter((r) => r.state === 'filtered').length} never answered (filtered). ` : ''}The open ports are the attack surface — the services the attacker will now try to identify and exploit.`,
    },
  });
}

// ── The IDS sensor ──────────────────────────────────────────────────────

type IdsService = Extract<NonNullable<DeviceSpec['services']>[number], { type: 'ids' }>;
const idsOf = (d: DeviceSpec) => d.services?.find((s): s is IdsService => s.type === 'ids');

/**
 * Called for every frame a host receives. For an IDS sensor, inspects it; returns true if the frame
 * was only mirrored to the sensor (not addressed to it) and should go no further.
 */
export function idsSee(ctx: SimContext, d: DeviceSpec, ifc: InterfaceSpec, frame: EthernetFrame): boolean {
  const ids = idsOf(d);
  if (!ids) return false;
  const s = hs(ctx, d);
  const state = s.ids ?? { syns: {}, alerts: [], alerted: [] };
  const p = frame.payload;
  const alert = (key: string, severity: number, line: string, rule: string, detail: string) => {
    if (state.alerted.includes(key)) return;
    state.alerted = [...state.alerted, key];
    state.alerts = [...state.alerts, line];
    setHost(ctx, d, { ids: { ...state } });
    printLine(ctx, d, line);
    ctx.step({
      device: d.id,
      kind: 'monitoring',
      layer: 7,
      ingress: ifc.id,
      frame,
      summary: `${d.label} raises an alert: ${line.replace(/^\[\*\*\] \[[^\]]+\] /, '').replace(/ \[\*\*\].*$/, '')}`,
      decision: {
        rule,
        detail: `${detail}${ids.siem ? ` The alert goes to the SIEM, ${ids.siem}, as a syslog message, where it can be correlated with logs and flows from everything else.` : ' No SIEM is configured: the alert stays on the sensor, where nobody may ever look.'}`,
      },
    });
    if (ids.siem) {
      const me = ipOf(primaryIface(d))!;
      const msg: SyslogMessage = {
        kind: 'syslog',
        facility: 4,
        severity,
        seq: state.alerts.length,
        timestamp: iosTimestamp(ctx.now),
        text: `IDS: ${line.replace(/^\[\*\*\] /, '').replace(/ \[\*\*\]/, '')}`,
      };
      sendIp(
        ctx,
        d,
        {
          ...buildIp(ctx, d, me, ids.siem, { kind: 'udp', srcPort: 49999, dstPort: SYSLOG_PORT, data: [] }),
          payload: { kind: 'udp', srcPort: 49999, dstPort: SYSLOG_PORT, data: [], app: msg },
        },
        true,
      );
    }
  };

  if (p.kind === 'arp' && p.op === 2) {
    const known = ids.watch?.[p.senderIp];
    if (known && known !== p.senderMac)
      alert(
        `arp:${p.senderIp}:${p.senderMac}`,
        2,
        `[**] [1:1000002:1] ARP spoofing: ${p.senderIp} claimed by ${p.senderMac} (baseline ${known}) [**]`,
        'ids-alert-arp',
        `${d.label} keeps a baseline of which MAC each important IP belongs to (here the gateway ${p.senderIp} → ${known}). An ARP reply claiming ${p.senderIp} is at ${p.senderMac} contradicts it — the signature of ARP poisoning. Detection, not prevention: the forged reply still reached the hosts.`,
      );
  } else if (p.kind === 'ipv4' && p.payload.kind === 'tcp' && p.payload.flags.syn && !p.payload.flags.ack) {
    const key = `${p.src}>${p.dst}`;
    const now = ctx.now;
    const prev = state.syns[key];
    const fresh = !prev || now - prev.first > 10_000;
    const ports = fresh ? [p.payload.dstPort] : [...new Set([...prev.ports, p.payload.dstPort])];
    state.syns = { ...state.syns, [key]: { ports, first: fresh ? now : prev.first } };
    setHost(ctx, d, { ids: { ...state } });
    const threshold = ids.scanThreshold ?? 5;
    if (ports.length >= threshold)
      alert(
        `scan:${key}`,
        4,
        `[**] [1:1000001:1] TCP port scan: ${p.src} → ${p.dst}, ${ports.length} ports in ${Math.round(now - (fresh ? now : prev!.first))} ms [**]`,
        'ids-alert-scan',
        `Normal clients open connections to one or two ports on a server. ${p.src} has sent SYNs to ${ports.length} different ports on ${p.dst} within seconds (${ports.join(', ')}) — a port scan. ${d.label} matches on behaviour (a threshold rule), not on any single packet: each SYN on its own is perfectly normal.`,
      );
  }

  const mine = frame.dst === ifc.mac || isBroadcastMac(frame.dst);
  return !mine;
}

// ── NetFlow (routers) ───────────────────────────────────────────────────

/** Count a routed packet in the flow cache (ip flow ingress). */
export function flowCount(ctx: SimContext, d: DeviceSpec, ingress: InterfaceSpec, ip: Ipv4Packet) {
  if (!d.netflow) return;
  const s = ctx.state<RouterState>(d.id);
  const l4 = ip.payload;
  const ports =
    l4.kind === 'tcp' || l4.kind === 'udp'
      ? [l4.srcPort, l4.dstPort]
      : [0, l4.kind === 'icmp' ? l4.type * 256 + l4.code : 0];
  const flags =
    l4.kind === 'tcp'
      ? (l4.flags.fin ? 1 : 0) | (l4.flags.syn ? 2 : 0) | (l4.flags.rst ? 4 : 0) | (l4.flags.ack ? 16 : 0)
      : 0;
  const inputIf = d.interfaces.findIndex((i) => i.id === ingress.id) + 1;
  const len = 20 + (l4.kind === 'tcp' ? 20 : 8);
  const flows = s.flows ?? [];
  const idx = flows.findIndex(
    (f) =>
      f.src === ip.src &&
      f.dst === ip.dst &&
      f.protocol === ip.protocol &&
      f.srcPort === ports[0] &&
      f.dstPort === ports[1] &&
      f.inputIf === inputIf,
  );
  const next: FlowRecord[] =
    idx >= 0
      ? flows.map((f, i) =>
          i === idx
            ? {
                ...f,
                packets: f.packets + 1,
                bytes: f.bytes + len,
                last: ctx.now,
                tcpFlags: f.tcpFlags | flags,
              }
            : f,
        )
      : [
          ...flows,
          {
            src: ip.src,
            dst: ip.dst,
            protocol: ip.protocol,
            srcPort: ports[0]!,
            dstPort: ports[1]!,
            packets: 1,
            bytes: len,
            inputIf,
            first: ctx.now,
            last: ctx.now,
            tcpFlags: flags,
          },
        ];
  const schedule = !s.flowExportPending;
  ctx.setState(d.id, { ...s, flows: next, flowExportPending: true });
  if (schedule) ctx.schedule(d.netflow.exportIntervalMs ?? 5000, d.id, { type: 'netflow-export' });
}

export function netflowExport(ctx: SimContext, d: DeviceSpec, send: (p: Ipv4Packet) => boolean) {
  const cfg = d.netflow;
  const s = ctx.state<RouterState>(d.id);
  const flows = s.flows ?? [];
  ctx.setState(d.id, { ...s, flows: [], flowExportPending: false, flowSeq: (s.flowSeq ?? 0) + 1 });
  if (!cfg || !flows.length) return;
  const src = sourceFor(ctx, d, cfg.collector);
  const msg: NetflowMessage = {
    kind: 'netflow',
    version: 9,
    sysUptime: Math.round(ctx.now),
    sequence: s.flowSeq ?? 0,
    sourceId: 0,
    records: flows,
  };
  const synOnly = flows.filter((f) => f.protocol === IP_PROTO_TCP && f.packets === 1 && f.tcpFlags === 2);
  ctx.step({
    device: d.id,
    kind: 'monitoring',
    layer: 7,
    summary: `${d.label} exports ${flows.length} flow record${flows.length === 1 ? '' : 's'} to the NetFlow collector ${cfg.collector}`,
    decision: {
      rule: 'netflow-export',
      detail: `Every packet ${d.label} routed updated a flow record (source, destination, protocol, ports, ingress interface — packet and byte counts, first and last seen). Now the cache goes to the collector over UDP ${NETFLOW_PORT}. ${synOnly.length >= 3 ? `${synOnly.length} of the flows are a single SYN from the same source to different ports — the classic shape of a port scan, visible without any packet capture.` : 'No contents are exported — just who talked to whom, how much and when.'}`,
      data: { flows: flows.length },
    },
  });
  if (!src) return;
  const pkt: Ipv4Packet = {
    kind: 'ipv4',
    dscp: 0,
    ecn: 0,
    identification: nextIpId(ctx, d),
    dontFragment: false,
    moreFragments: false,
    fragmentOffset: 0,
    ttl: 255,
    protocol: IP_PROTO_UDP,
    src,
    dst: cfg.collector,
    payload: { kind: 'udp', srcPort: 50001, dstPort: NETFLOW_PORT, data: [], app: msg },
  };
  send(pkt);
}

// ── SPAN (switches) ─────────────────────────────────────────────────────

/** Copy a frame received on a SPAN source port to the destination port. */
export function spanCopy(ctx: SimContext, d: DeviceSpec, ingress: string, frame: EthernetFrame) {
  const span = d.span;
  if (!span || !span.sources.includes(ingress) || span.destination === ingress) return;
  const tx = ctx.send({ device: d.id, iface: span.destination }, frame);
  ctx.step({
    device: d.id,
    kind: 'monitoring',
    layer: 2,
    ingress,
    frame,
    transmissions: tx ? [tx] : [],
    summary: `${d.label} mirrors the frame from ${ingress} to the SPAN port ${span.destination}`,
    decision: {
      rule: 'span-copy',
      detail: `monitor session 1 source interface ${span.sources.join(', ')} rx · destination ${span.destination}: every frame received on a source port is copied, untouched, to the analysis port where the IDS sensor listens. The original is switched normally.`,
    },
  });
}
