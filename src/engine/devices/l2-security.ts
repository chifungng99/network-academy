/**
 * Layer 2 attacks and defences:
 *   - ARP spoofing: a host broadcasts forged ARP replies ("the gateway's IP is at MY MAC"). Hosts
 *     that already have an entry for that IP update it (RFC 826 merge), and from then on send their
 *     off-subnet traffic to the attacker.
 *   - An attacker with IP forwarding passes the traffic on to the real gateway after reading it —
 *     a man in the middle. Without forwarding, the victim's traffic simply disappears.
 *   - DHCP snooping's binding table: a switch records MAC, IP, VLAN and port from each DHCP Ack it
 *     lets through from a trusted port.
 *   - Dynamic ARP Inspection: on untrusted ports, an ARP message whose sender MAC/IP pair doesn't
 *     match a binding for that port is dropped.
 */
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, DhcpBinding, InterfaceSpec, SwitchState } from '../core/types';
import type { ArpPacket, EthernetFrame, Ipv4Packet } from '../pdu/types';
import { ipOf, transmit } from '../behaviours/ip-node';
import { primaryIface, sendIp } from './host-ip';

// ── The attacker ────────────────────────────────────────────────────────

export function arpSpoof(
  ctx: SimContext,
  d: DeviceSpec,
  impersonate: string,
  left: number,
  intervalMs: number,
  n: number,
) {
  const ifc = primaryIface(d);
  const arp: ArpPacket = {
    kind: 'arp',
    op: 2,
    senderMac: ifc.mac,
    senderIp: impersonate,
    targetMac: 'ff:ff:ff:ff:ff:ff',
    targetIp: impersonate,
  };
  const frame: EthernetFrame = {
    kind: 'ethernet',
    dst: 'ff:ff:ff:ff:ff:ff',
    src: ifc.mac,
    etherType: 0x0806,
    payload: arp,
  };
  ctx.step({
    device: d.id,
    kind: 'attack',
    layer: 2,
    summary: `${d.label} broadcasts a forged ARP reply: “${impersonate} is at ${ifc.mac}”${n > 1 ? ` (again — #${n})` : ''}`,
    decision: {
      rule: 'arp-spoof',
      detail: `ARP has no authentication: anyone can claim any IP address. ${d.label} (really ${ipOf(ifc) ?? 'no address'}) sends an unsolicited ARP reply saying ${impersonate} — the default gateway — is at its own MAC. Every host that already has an ARP entry for ${impersonate} overwrites it. Attackers repeat this every few seconds so the real gateway's own ARP traffic doesn't undo it.`,
    },
  });
  transmit(
    ctx,
    d,
    ifc,
    frame,
    `A gratuitous-style ARP reply, broadcast so every host in the VLAN receives it.`,
  );
  if (left > 1)
    ctx.schedule(intervalMs, d.id, {
      type: 'arp-spoof-next',
      impersonate,
      left: left - 1,
      intervalMs,
      n: n + 1,
    });
}

/** A host with IP forwarding receives a packet that isn't for it: read it, then pass it on. Returns true if handled. */
export function mitmForward(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
): boolean {
  if (!d.ipForward) return false;
  const l4 = ip.payload;
  const app = (l4.kind === 'tcp' || l4.kind === 'udp') && l4.app ? l4.app : undefined;
  const seen =
    app?.kind === 'http'
      ? `the HTTP request “${app.startLine}” — its headers, cookies and anything typed into a form, all in clear text`
      : l4.kind === 'tcp'
        ? `TCP ${l4.srcPort} → ${l4.dstPort}${l4.flags.syn ? ' (a new connection)' : ''}`
        : l4.kind === 'icmp'
          ? 'an ICMP message'
          : 'the packet';
  ctx.step({
    device: d.id,
    kind: 'attack',
    layer: 3,
    ingress: ifc.id,
    frame,
    summary: `${d.label} intercepts ${ip.src} → ${ip.dst} and forwards it on`,
    decision: {
      rule: 'mitm-forward',
      detail: `This frame came to ${d.label}'s MAC because the victim's ARP cache was poisoned. The packet is addressed to ${ip.dst}, so a normal host would drop it — but the attacker has IP forwarding on. It reads ${seen}, then sends the packet on to the real gateway, so the victim notices nothing. (Replies come back straight from the router, which wasn't poisoned: only one direction is intercepted.)`,
    },
  });
  sendIp(ctx, d, { ...ip, ttl: ip.ttl - 1 }, true);
  return true;
}

// ── The switch ──────────────────────────────────────────────────────────

/** DHCP snooping: record a binding when an Ack passes through from a trusted port. */
export function snoopingLearn(
  ctx: SimContext,
  d: DeviceSpec,
  ingress: string,
  frame: EthernetFrame,
  vlan: number,
) {
  if (!d.dhcpSnooping || !d.dhcpSnooping.trusted.includes(ingress)) return;
  const ip = frame.payload;
  if (ip.kind !== 'ipv4' || ip.payload.kind !== 'udp' || ip.payload.app?.kind !== 'dhcp') return;
  const m = ip.payload.app;
  if (m.type !== 'ACK') return;
  const s = ctx.state<SwitchState>(d.id);
  const port = s.macTable.find((e) => e.mac === m.chaddr && e.vlan === vlan)?.port;
  if (!port) return;
  const b: DhcpBinding = {
    mac: m.chaddr,
    ip: m.yiaddr,
    vlan,
    port,
    leaseSeconds: m.options.leaseSeconds ?? 86400,
  };
  const rest = (s.dhcpBindings ?? []).filter((x) => x.mac !== b.mac);
  ctx.setState(d.id, { ...s, dhcpBindings: [...rest, b] });
  ctx.step({
    device: d.id,
    kind: 'l2-security',
    layer: 2,
    ingress,
    frame,
    summary: `DHCP snooping: ${d.label} records the binding ${b.ip} ↔ ${b.mac} on ${b.port}`,
    decision: {
      rule: 'snooping-binding',
      detail: `The Ack came from the trusted uplink, so it's genuine. Snooping notes what it says — ${b.mac} has leased ${b.ip}, in VLAN ${vlan}, and that MAC lives on port ${b.port} — in the binding table (show ip dhcp snooping binding). Dynamic ARP Inspection and IP Source Guard use this table to tell real addresses from forged ones.`,
    },
    changes: [{ device: d.id, table: 'binding', op: 'add', key: b.mac, after: b }],
  });
}

/** Dynamic ARP Inspection: true if the switch must drop this ARP frame. */
export function daiBlocks(
  ctx: SimContext,
  d: DeviceSpec,
  ingress: string,
  frame: EthernetFrame,
  vlan: number,
): boolean {
  if (!d.dai || frame.payload.kind !== 'arp' || d.dai.trusted.includes(ingress)) return false;
  const arp = frame.payload;
  const bindings = ctx.state<SwitchState>(d.id).dhcpBindings ?? [];
  const ok = bindings.some(
    (b) => b.ip === arp.senderIp && b.mac === arp.senderMac && b.port === ingress && b.vlan === vlan,
  );
  if (ok) return false;
  const mine = bindings.find((b) => b.mac === arp.senderMac && b.port === ingress);
  ctx.step({
    device: d.id,
    kind: 'l2-security',
    layer: 2,
    ingress,
    frame,
    summary: `Dynamic ARP Inspection: ${d.label} drops an ARP ${arp.op === 2 ? 'reply' : 'request'} on ${ingress} claiming ${arp.senderIp} is at ${arp.senderMac}`,
    decision: {
      rule: 'dai-drop',
      detail: `ip arp inspection is on for VLAN ${vlan}, and ${ingress} is untrusted. ${d.label} checks the sender's IP and MAC against the DHCP snooping binding table: ${
        mine
          ? `${arp.senderMac} on ${ingress} leased ${mine.ip}, not ${arp.senderIp}.`
          : `there is no binding for ${arp.senderMac} with ${arp.senderIp} on ${ingress}.`
      } The ARP message is a forgery, so it's dropped and logged (%SW_DAI-4-DHCP_SNOOPING_DENY). No host ever sees it.`,
    },
  });
  return true;
}
