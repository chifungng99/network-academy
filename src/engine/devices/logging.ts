/**
 * Router logging: messages go to the local buffer (show logging) and, if a logging host is
 * configured and the severity is at or below the trap level, to a syslog server over UDP 514.
 * SNMPv2c traps (UDP 162) report interface failures to a network management station.
 * A management station (`nms` service) records what arrives.
 */
import type { Ipv4 } from '../addressing/ipv4';
import { lookupRoute } from '../behaviours/routing';
import { ipOf, nextIpId } from '../behaviours/ip-node';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, HostState, InterfaceSpec, RouterState } from '../core/types';
import {
  IP_PROTO_UDP,
  SNMP_TRAP_PORT,
  SYSLOG_PORT,
  SYSLOG_SEVERITY,
  type EthernetFrame,
  type Ipv4Packet,
  type SnmpMessage,
  type SyslogMessage,
} from '../pdu/types';
import { printLine } from './host-ip';

const IFNAME: Record<string, string> = {
  Gi: 'GigabitEthernet',
  Fa: 'FastEthernet',
  Lo: 'Loopback',
  Se: 'Serial',
};
export const longIfName = (id: string) => id.replace(/^([A-Za-z]+)/, (m) => IFNAME[m] ?? m);

/** IOS-style timestamp for a simulation time, on a fixed illustrative date. */
export function iosTimestamp(ms: number): string {
  const t = 9 * 3600_000 + ms;
  const p = (n: number, w = 2) => String(Math.floor(n)).padStart(w, '0');
  return `Nov 28 ${p(t / 3600_000)}:${p((t / 60_000) % 60)}:${p((t / 1000) % 60)}.${p(t % 1000, 3)}`;
}

function udp(
  ctx: SimContext,
  d: DeviceSpec,
  src: Ipv4,
  dst: Ipv4,
  port: number,
  app: SyslogMessage | SnmpMessage,
): Ipv4Packet {
  return {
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
    dst,
    payload: { kind: 'udp', srcPort: ctx.rng.int(49152, 65535), dstPort: port, data: [], app },
  };
}

/** The source address a router uses towards `dst`: its exit interface (no source-interface configured). */
export function sourceFor(ctx: SimContext, d: DeviceSpec, dst: Ipv4): Ipv4 | null {
  const best = lookupRoute(ctx.state<RouterState>(d.id).routes, dst).best;
  if (!best) return null;
  const ifc = d.interfaces.find((i) => i.id === best.iface);
  return ifc ? ipOf(ifc) : null;
}

export interface LogEvent {
  severity: number;
  text: string;
}

/**
 * Logs events on a router (buffer, syslog server, SNMP trap) and records one step explaining it.
 * `send` routes a packet the router builds.
 */
export function routerLog(
  ctx: SimContext,
  d: DeviceSpec,
  events: LogEvent[],
  send: (p: Ipv4Packet) => boolean,
  trap?: { ifIndex: number; iface: string },
) {
  if (!events.length) return;
  const s = ctx.state<RouterState>(d.id);
  const level = d.logging?.trapLevel ?? 6;
  let seq = (s.log ?? []).length;
  const msgs: SyslogMessage[] = events.map((e) => ({
    kind: 'syslog',
    facility: 23,
    severity: e.severity,
    seq: ++seq,
    timestamp: iosTimestamp(ctx.now),
    text: e.text,
  }));
  ctx.setState(d.id, {
    ...s,
    log: [...(s.log ?? []), ...msgs.map((m) => `${m.seq}: ${m.timestamp}: ${m.text}`)],
  });
  const host = d.logging?.host;
  const toSend = host ? msgs.filter((m) => m.severity <= level) : [];
  const held = host ? msgs.filter((m) => m.severity > level) : [];
  const src = host ? sourceFor(ctx, d, host) : null;
  const trapHost = d.snmp?.trapHost;
  const trapSrc = trapHost ? sourceFor(ctx, d, trapHost) : null;
  ctx.step({
    device: d.id,
    kind: 'app',
    layer: 7,
    summary: `${d.label} logs ${msgs.map((m) => m.text.split(':')[0]).join(', ')}${toSend.length && src ? ` and sends ${toSend.length === msgs.length ? 'them' : `${toSend.length} of them`} to syslog server ${host}` : ''}${trapHost && trapSrc ? `, plus an SNMP linkDown trap to ${trapHost}` : ''}`,
    decision: {
      rule: host ? (src ? 'syslog-sent' : 'syslog-unreachable') : 'syslog-local',
      detail: `${msgs
        .map((m) => `${m.text.split(':')[0]} is severity ${m.severity} (${SYSLOG_SEVERITY[m.severity]})`)
        .join('; ')}. Every message goes into the local log buffer (show logging).${
        host
          ? src
            ? ` logging trap ${SYSLOG_SEVERITY[level]} sends severities 0–${level} to ${host} over UDP 514${held.length ? `; ${held.map((m) => m.text.split(':')[0]).join(', ')} ${held.length > 1 ? 'are' : 'is'} less severe than that and stay${held.length > 1 ? '' : 's'} local` : ''}.`
            : ` ${d.label} has no route to its syslog server ${host} any more${trapHost && !trapSrc ? ' (nor to its SNMP trap receiver)' : ''} — the failure it is reporting cut it off. The messages stay in its buffer, unseen until someone logs in.`
          : ' No logging host is configured, so nobody is told: the messages wait in the buffer until someone runs show logging.'
      }${trapHost && trapSrc ? ` SNMP: a linkDown trap goes to the management station ${trapHost} (UDP 162).` : ''}`,
      data: { sent: toSend.length, held: held.length },
    },
  });
  if (src) for (const m of toSend) send(udp(ctx, d, src, host!, SYSLOG_PORT, m));
  if (trapHost && trapSrc && trap) {
    const t: SnmpMessage = {
      kind: 'snmp',
      version: 'v2c',
      community: d.snmp!.community,
      pdu: 'trap',
      requestId: ctx.rng.int(1000, 99999),
      varbinds: [
        {
          oid: '1.3.6.1.2.1.1.3.0',
          name: 'sysUpTime.0',
          type: 'timeticks',
          value: Math.round(ctx.now / 10) + 360000,
        },
        { oid: '1.3.6.1.6.3.1.1.4.1.0', name: 'snmpTrapOID.0', type: 'oid', value: '1.3.6.1.6.3.1.1.5.3' },
        {
          oid: `1.3.6.1.2.1.2.2.1.1.${trap.ifIndex}`,
          name: `ifIndex.${trap.ifIndex}`,
          type: 'integer',
          value: trap.ifIndex,
        },
        {
          oid: `1.3.6.1.2.1.2.2.1.2.${trap.ifIndex}`,
          name: `ifDescr.${trap.ifIndex}`,
          type: 'string',
          value: longIfName(trap.iface),
        },
        {
          oid: `1.3.6.1.2.1.2.2.1.7.${trap.ifIndex}`,
          name: `ifAdminStatus.${trap.ifIndex}`,
          type: 'integer',
          value: 1,
        },
        {
          oid: `1.3.6.1.2.1.2.2.1.8.${trap.ifIndex}`,
          name: `ifOperStatus.${trap.ifIndex}`,
          type: 'integer',
          value: 2,
        },
      ],
    };
    send(udp(ctx, d, trapSrc, trapHost, SNMP_TRAP_PORT, t));
  }
}

/** A management station receiving syslog or a trap. Returns true if it handled the packet. */
export function nmsInput(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
): boolean {
  const u = ip.payload;
  if (u.kind !== 'udp' || (u.app?.kind !== 'syslog' && u.app?.kind !== 'snmp' && u.app?.kind !== 'netflow'))
    return false;
  if (!d.services?.some((s) => s.type === 'nms')) return false;
  const s = ctx.state<HostState>(d.id);
  if (u.app.kind === 'netflow') {
    const st0 = ctx.state<HostState>(d.id);
    const fl = u.app.records;
    const nline = `netflow ${ip.src}: ${fl.length} flows (${fl.reduce((n, f) => n + f.packets, 0)} packets)`;
    ctx.setState(d.id, { ...st0, nmsLog: [...(st0.nmsLog ?? []), nline] });
    printLine(ctx, d, nline);
    ctx.step({
      device: d.id,
      kind: 'app',
      layer: 7,
      ingress: ifc.id,
      frame,
      summary: `${d.label} stores ${fl.length} flow records from ${ip.src}`,
      decision: {
        rule: 'netflow-received',
        detail: `The collector keeps flow records for weeks or months — far longer than full packet captures could be kept. Analysts query them later: who talked to this server, which host sent the most data out, which source touched dozens of ports.`,
      },
    });
    return true;
  }
  const line =
    u.app.kind === 'syslog'
      ? `syslog ${ip.src} ${SYSLOG_SEVERITY[u.app.severity]}: ${u.app.text}`
      : `trap ${ip.src} (community "${u.app.community}"): linkDown ${u.app.varbinds.find((v) => v.name.startsWith('ifDescr'))?.value ?? ''}`;
  ctx.setState(d.id, { ...s, nmsLog: [...(s.nmsLog ?? []), line] });
  printLine(ctx, d, line);
  ctx.step({
    device: d.id,
    kind: 'app',
    layer: 7,
    ingress: ifc.id,
    frame,
    summary: `${d.label} receives ${u.app.kind === 'syslog' ? 'a syslog message' : 'an SNMP trap'} from ${ip.src}`,
    decision: {
      rule: u.app.kind === 'syslog' ? 'syslog-received' : 'snmp-trap-received',
      detail:
        u.app.kind === 'syslog'
          ? `The syslog server stores it with everything else it receives, so messages from every device can be searched and correlated in one place — and kept even if the router reboots and loses its buffer. Nothing is acknowledged: a message lost on the way is simply gone.`
          : `The management station decodes the trap with the IF-MIB: interface ${u.app.varbinds.find((v) => v.name.startsWith('ifDescr'))?.value} is administratively up (1) but operationally down (2). A monitoring dashboard would turn it red and alert someone.`,
    },
  });
  return true;
}
