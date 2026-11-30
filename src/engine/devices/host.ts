/**
 * End host (PC, laptop, server) with a single NIC — modelled on Windows 11 defaults:
 *   - IPv4 TTL 128; ping sends 32 bytes of data, identifier 1, sequence numbers from 1, and waits
 *     4 seconds for each reply before printing "Request timed out."
 *   - ARP: 1 s per attempt, 3 attempts, then "Destination host unreachable" (from the host itself).
 *   - ICMP errors from routers are reported like Windows does ("TTL expired in transit.",
 *     "Destination net unreachable.").
 *
 * The host does not forward packets (IP forwarding disabled), as is normal for end systems.
 */
import { appRead, flowInput, rtoExpired, startTransfer } from './tcp-transfer';
import { dhcpHostInput, dhcpRetry, dhcpStart } from './dhcp';
import { nmsInput } from './logging';
import { arpSpoof, mitmForward } from './l2-security';
import { ansibleRun } from './automation';
import { idsSee, scanInput, scanNext, scanReport, startScan } from './monitoring';
import { startTraceroute, traceInput, traceTimeout } from './traceroute';
import { parseCidr, type Ipv4 } from '../addressing/ipv4';
import { BROADCAST_MAC } from '../addressing/mac';
import { handleArp, handleArpTimeout, ipOf, nicAccepts, transmit } from '../behaviours/ip-node';
import type { DeviceBehaviour, SimContext } from '../core/simulator';
import type { DeviceSpec, InterfaceSpec, PendingPacket } from '../core/types';
import { isIcmpError } from '../pdu/dissect';
import {
  ETHERTYPE_IPV4,
  WINDOWS_PING_DATA,
  type EthernetFrame,
  type IcmpMessage,
  type Ipv4Packet,
} from '../pdu/types';
import {
  handleTcp,
  handleUdp,
  startDnsLookup,
  startHttpGet,
  startTcpConnect,
  tcpIcmpError,
} from './host-apps';
import { buildIp, hostState, primaryIface, printLine, sendIp } from './host-ip';
import {
  hostIpv6Input,
  ipv6Up,
  onDadDone,
  onNdTimeout,
  onPing6Timeout,
  sendRouterAdvertisement,
  startPing6,
} from './host-ipv6';

export { ARP_MAX_ATTEMPTS, ARP_TIMEOUT_MS } from '../behaviours/ip-node';
export { HOST_TTL } from './host-ip';
export const PING_INTERVAL_MS = 1000;
export const PING_TIMEOUT_MS = 4000;
const PING_IDENTIFIER = 1;

/** The echo sequence number carried by a pending ping, if the packet is one. */
function echoSeq(p: PendingPacket): number | null {
  const ip = p.frame.payload;
  return ip.kind === 'ipv4' && ip.payload.kind === 'icmp' && ip.payload.type === 8
    ? ip.payload.sequence
    : null;
}

export const hostBehaviour: DeviceBehaviour = {
  onAction(ctx, device, action) {
    if (action.type === 'ping') startPing(ctx, device, action.to, 1, action.count ?? 1);
    else if (action.type === 'http-get') startHttpGet(ctx, device, action.url, action.srcPort, action.http3);
    else if (action.type === 'dns-lookup') startDnsLookup(ctx, device, action.name);
    else if (action.type === 'tcp-connect')
      startTcpConnect(ctx, device, action.to, action.port, action.srcPort);
    else if (action.type === 'ipv6-up') ipv6Up(ctx, device);
    else if (action.type === 'ping6') startPing6(ctx, device, action.to, 1, action.count ?? 1);
    else if (action.type === 'send-double-tagged')
      sendDoubleTagged(ctx, device, action.to, action.outerVlan, action.innerVlan);
    else if (action.type === 'tcp-transfer') startTransfer(ctx, device, action);
    else if (action.type === 'dhcp-start') dhcpStart(ctx, device);
    else if (action.type === 'traceroute') startTraceroute(ctx, device, action.to, action.maxHops);
    else if (action.type === 'ansible-run')
      ansibleRun(ctx, device, action.playbook, action.targets, action.desired, action.check ?? false);
    else if (action.type === 'port-scan')
      startScan(ctx, device, action.to, action.ports, action.intervalMs ?? 20);
    else if (action.type === 'arp-spoof')
      arpSpoof(ctx, device, action.impersonate, action.count ?? 1, action.intervalMs ?? 2000, 1);
    else if (action.type === 'send-ra') {
      const ifc = device.interfaces.find((i) => i.ipv6);
      if (ifc) sendRouterAdvertisement(ctx, device, ifc, undefined, true);
    }
  },

  onTimer(ctx, device, timer) {
    if (timer.type === 'tcp-rto') return rtoExpired(ctx, device, timer.localPort, timer.since);
    if (timer.type === 'dhcp-retry') return dhcpRetry(ctx, device, timer.xid, timer.attempt);
    if (timer.type === 'trace-timeout') return traceTimeout(ctx, device, timer.hop);
    if (timer.type === 'scan-next') return scanNext(ctx, device, timer.i, timer.intervalMs);
    if (timer.type === 'scan-report') return scanReport(ctx, device);
    if (timer.type === 'arp-spoof-next')
      return arpSpoof(ctx, device, timer.impersonate, timer.left, timer.intervalMs, timer.n);
    if (timer.type === 'tcp-app-read')
      return appRead(ctx, device, timer.localPort, timer.remoteIp, timer.remotePort);
    if (timer.type === 'dad-done') return onDadDone(ctx, device, timer.address);
    if (timer.type === 'nd-timeout') return onNdTimeout(ctx, device, timer.target, timer.attempt);
    if (timer.type === 'ping6-next') return startPing6(ctx, device, timer.to, timer.seq, timer.count);
    if (timer.type === 'ping6-timeout') return onPing6Timeout(ctx, device, timer.seq);
    if (timer.type === 'ping-next') {
      startPing(ctx, device, timer.to, timer.seq, timer.count);
      return;
    }
    if (timer.type === 'ping-timeout') {
      const s = hostState(ctx, device);
      if (!s.awaiting.some((a) => a.seq === timer.seq)) return; // answered in time
      printLine(ctx, device, 'Request timed out.', {
        awaiting: s.awaiting.filter((a) => a.seq !== timer.seq),
      });
      ctx.step({
        device: device.id,
        kind: 'ping-timeout',
        layer: 7,
        summary: `${device.label}: Request timed out (no reply to echo ${timer.seq} within ${PING_TIMEOUT_MS / 1000} s)`,
        decision: {
          rule: 'ping-timeout',
          detail:
            'Nothing came back — no reply and no ICMP error. Something on the path silently discarded the request or the reply: a missing route on the way back, a firewall, or a host that could not answer. Ping alone cannot tell you which direction failed.',
        },
      });
      return;
    }
    if (timer.type !== 'arp-timeout') return;
    handleArpTimeout(ctx, device, timer.target, timer.attempt, (dropped) => {
      const me = parseCidr(primaryIface(device).ip).address;
      const seqs = dropped.map(echoSeq).filter((x): x is number => x !== null);
      const s = hostState(ctx, device);
      return {
        detail: `Nothing answered for ${timer.target}. The queued packet(s) are discarded and ping reports "Destination host unreachable" — generated locally by ${device.label}, not by a router.`,
        patch: {
          console: [...s.console, ...seqs.map(() => `Reply from ${me}: Destination host unreachable.`)],
          awaiting: s.awaiting.filter((a) => !seqs.includes(a.seq)),
        },
      };
    });
  },

  onFrame(ctx, device, ingress, frame) {
    const ifc = ctx.iface(device.id, ingress);
    if (idsSee(ctx, device, ifc, frame)) return; // a frame mirrored to an IDS sensor: inspected, not for it
    if (!nicAccepts(ctx, device, ifc, frame)) return;
    const p = frame.payload;
    if (p.kind === 'bpdu') return;
    if (p.kind === 'arp') handleArp(ctx, device, ifc, frame, p);
    else if (p.kind === 'ipv6') hostIpv6Input(ctx, device, ifc, frame, p);
    else handleIpv4(ctx, device, ifc, frame, p);
  },
};

// ── VLAN hopping (double tagging) ────────────────────────────────────────

function sendDoubleTagged(
  ctx: SimContext,
  device: DeviceSpec,
  to: Ipv4,
  outerVlan: number,
  innerVlan: number,
) {
  const ifc = primaryIface(device);
  const me = parseCidr(ifc.ip!).address;
  const echo: IcmpMessage = {
    kind: 'icmp',
    type: 8,
    code: 0,
    identifier: 0x6666,
    sequence: 1,
    data: WINDOWS_PING_DATA,
  };
  const frame: EthernetFrame = {
    kind: 'ethernet',
    dst: BROADCAST_MAC,
    src: ifc.mac,
    dot1q: { vid: outerVlan, pcp: 0, dei: 0 },
    dot1qInner: { vid: innerVlan, pcp: 0, dei: 0 },
    etherType: ETHERTYPE_IPV4,
    payload: buildIp(ctx, device, me, to, echo),
  };
  ctx.step({
    device: device.id,
    kind: 'app',
    layer: 2,
    summary: `${device.label} crafts a double-tagged frame: outer tag VLAN ${outerVlan}, inner tag VLAN ${innerVlan}`,
    decision: {
      rule: 'double-tag',
      detail: `A hand-made frame (attack tools build these easily). The outer tag matches ${device.label}'s own access VLAN ${outerVlan} — which is also the trunk's native VLAN — and hides a second tag for VLAN ${innerVlan}, a VLAN ${device.label} is not allowed into. It is addressed to the broadcast MAC and carries an ICMP Echo Request for ${to}.`,
    },
  });
  transmit(ctx, device, ifc, frame);
}

// ── Ping ────────────────────────────────────────────────────────────────

function startPing(ctx: SimContext, device: DeviceSpec, to: Ipv4, seq: number, count: number) {
  if (!device.interfaces.some((i) => i.ip)) {
    printLine(ctx, device, 'PING: transmit failed. General failure.');
    ctx.step({
      device: device.id,
      kind: 'ping-timeout',
      layer: 7,
      summary: `${device.label} can't ping: it has no IP address`,
      decision: {
        rule: 'no-address',
        detail:
          'The network adapter has no IPv4 address (DHCP hasn\'t completed), so the operating system can\'t build an IP packet at all. Windows reports "General failure".',
      },
    });
    return;
  }
  const me = parseCidr(primaryIface(device).ip).address;
  ctx.step({
    device: device.id,
    kind: 'app',
    layer: 7,
    summary: `${device.label} runs "ping ${to}" (echo ${seq} of ${count})`,
    decision: {
      rule: 'ping',
      detail: `The ping utility asks the operating system to send an ICMP Echo Request from ${me} to ${to}. ICMP travels directly inside IP — there is no TCP or UDP, so no ports.`,
    },
  });
  const s = hostState(ctx, device);
  ctx.setState(device.id, { ...s, awaiting: [...s.awaiting, { seq, to }] });
  ctx.schedule(PING_TIMEOUT_MS, device.id, { type: 'ping-timeout', to, seq });
  const echo: IcmpMessage = {
    kind: 'icmp',
    type: 8,
    code: 0,
    identifier: PING_IDENTIFIER,
    sequence: seq,
    data: WINDOWS_PING_DATA,
  };
  sendIp(ctx, device, buildIp(ctx, device, me, to, echo));
  if (seq < count) ctx.schedule(PING_INTERVAL_MS, device.id, { type: 'ping-next', to, seq: seq + 1, count });
}

// ── IPv4 input ───────────────────────────────────────────────────────────

const ICMP_ERROR_TEXT: Record<string, string> = {
  '11:0': 'TTL expired in transit.',
  '3:0': 'Destination net unreachable.',
  '3:1': 'Destination host unreachable.',
  '3:3': 'Destination port unreachable.',
  '3:13': 'Communication administratively prohibited.',
};

function handleIpv4(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
) {
  // DHCP works before the host has an address (and with broadcasts), so it comes first.
  if (dhcpHostInput(ctx, device, ifc, frame, ip)) return;
  const me = ipOf(ifc);
  if (ip.dst !== me && mitmForward(ctx, device, ifc, frame, ip)) return;
  if (ip.dst !== me) {
    ctx.step({
      device: device.id,
      kind: 'nic-drop',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} discards the packet: ${ip.dst} is not its IP address, and hosts do not route`,
      decision: {
        rule: 'not-my-ip',
        detail: 'End hosts have IP forwarding disabled, so a packet for another IP address is dropped.',
      },
    });
    return;
  }
  const icmp = ip.payload;
  if (icmp.kind === 'ospf' || icmp.kind === 'esp') return; // hosts don't run OSPF or terminate IPsec here: discarded
  const first = Number(ip.dst.split('.')[0]);
  if (first >= 224 && first <= 239) return; // multicast group the host hasn't joined (e.g. HSRP 224.0.0.2)
  if (nmsInput(ctx, device, ifc, frame, ip)) return;
  if (icmp.kind === 'udp') return handleUdp(ctx, device, ifc, frame, ip, icmp);
  if (icmp.kind === 'tcp') {
    if (scanInput(ctx, device, ip, icmp)) return;
    if (flowInput(ctx, device, ifc, frame, ip, icmp)) return;
    return handleTcp(ctx, device, ifc, frame, ip, icmp);
  }

  if (icmp.type === 8) {
    ctx.step({
      device: device.id,
      kind: 'icmp-reply',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} accepts the Echo Request from ${ip.src} and prepares an Echo Reply`,
      decision: {
        rule: 'echo-request',
        detail: `Decapsulation: the destination MAC matched (${frame.dst}), EtherType 0x0800 → IPv4; destination IP ${ip.dst} is mine; protocol 1 → ICMP; type 8 = Echo Request. The reply copies the identifier, sequence number and data, and is addressed back to ${ip.src}.`,
      },
    });
    sendIp(ctx, device, buildIp(ctx, device, me, ip.src, { ...icmp, type: 0 }));
    return;
  }

  if (traceInput(ctx, device, ifc, frame, ip, icmp)) return;
  const s = hostState(ctx, device);
  if (icmp.type === 0) {
    if (!s.awaiting.some((a) => a.seq === icmp.sequence)) return; // late or unexpected reply
    const line = `Reply from ${ip.src}: bytes=${icmp.data.length} time<1ms TTL=${ip.ttl}`;
    printLine(ctx, device, line, { awaiting: s.awaiting.filter((a) => a.seq !== icmp.sequence) });
    const hops = guessHops(ip.ttl);
    ctx.step({
      device: device.id,
      kind: 'complete',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} receives the Echo Reply: ${line}`,
      decision: {
        rule: 'echo-reply',
        detail: `The identifier and sequence number match the request that was sent, so ping reports success. ${
          hops === 0
            ? `TTL=${ip.ttl}: no router decremented it, which confirms the two hosts are on the same network.`
            : hops !== null
              ? `TTL=${ip.ttl}: the reply most likely started at ${ip.ttl + hops} (a typical OS default) and crossed ${hops} router${hops > 1 ? 's' : ''}, each subtracting 1.`
              : `TTL=${ip.ttl}.`
        }`,
      },
    });
    return;
  }

  if (isIcmpError(icmp.type)) {
    const text = ICMP_ERROR_TEXT[`${icmp.type}:${icmp.code}`] ?? `ICMP type ${icmp.type} code ${icmp.code}.`;
    // An error about one of our TCP connection attempts (an ACL, or no route on the way).
    if (icmp.type === 3 && tcpIcmpError(ctx, device, ifc, frame, ip, icmp.data, text)) return;
    // The error carries the original IP header + 8 bytes: bytes 26–27 are our echo sequence number.
    const seq = icmp.data.length >= 28 && icmp.data[20] === 8 ? (icmp.data[26]! << 8) | icmp.data[27]! : null;
    if (seq === null || !s.awaiting.some((a) => a.seq === seq)) return;
    const line = `Reply from ${ip.src}: ${text}`;
    printLine(ctx, device, line, { awaiting: s.awaiting.filter((a) => a.seq !== seq) });
    ctx.step({
      device: device.id,
      kind: 'complete',
      layer: 3,
      ingress: ifc.id,
      frame,
      summary: `${device.label} receives an ICMP error from ${ip.src}: ${text}`,
      decision: {
        rule: 'icmp-error-received',
        detail: `The message embeds the start of ${device.label}'s original Echo Request (sequence ${seq}), so ping can match it and print the error instead of waiting for a timeout. Note who sent it: ${ip.src} — the router that gave up, not the destination.`,
      },
    });
  }
}

/** Common initial TTLs are 64, 128 and 255; the hop count is the distance to the next one up. */
function guessHops(ttl: number): number | null {
  for (const start of [64, 128, 255]) if (ttl <= start && start - ttl < 32) return start - ttl;
  return null;
}
