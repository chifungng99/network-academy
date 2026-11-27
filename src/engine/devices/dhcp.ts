/**
 * DHCP (RFC 2131/2132): clients, servers, relay agents (ip helper-address) and DHCP snooping.
 *
 *   CLIENT — DISCOVER (broadcast, from 0.0.0.0) → OFFER → REQUEST (broadcast, naming the chosen
 *            server) → ACK; then it configures address, mask, gateway and DNS. With no answer it
 *            retries, then falls back to a link-local 169.254.x.x address (APIPA, as Windows does).
 *   SERVER — picks the scope from the relay's giaddr (or its own subnet), honours reservations,
 *            remembers offers and leases; a REQUEST for another server withdraws its offer.
 *   RELAY  — a router interface with a helper address turns the client's broadcast into a unicast
 *            to the server, filling in giaddr; the server's reply comes back to the router, which
 *            delivers it on the client's segment. Other broadcasts are never forwarded.
 *   SNOOPING — a switch drops DHCP server messages (OFFER/ACK/NAK) arriving on untrusted ports.
 *
 * Simplifications (scenario assumptions and ACCURACY.md): no ARP probe before using the address,
 * no renewal (T1/T2) or release within a scenario, no option 82, one scope per subnet, replies
 * unicast to the client's MAC (broadcast flag off) — as most clients ask.
 */
import {
  inSubnet,
  ipToInt,
  intToIp,
  parseCidr,
  prefixToMask,
  maskToPrefix,
  type Ipv4,
} from '../addressing/ipv4';
import { ipOf, nextIpId } from '../behaviours/ip-node';
import type { SimContext } from '../core/simulator';
import type { DeviceSpec, DhcpLease, DhcpScope, HostState, InterfaceSpec, Transmission } from '../core/types';
import {
  DHCP_CLIENT_PORT,
  DHCP_SERVER_PORT,
  ETHERTYPE_IPV4,
  IP_PROTO_UDP,
  type DhcpMessage,
  type EthernetFrame,
  type Ipv4Packet,
} from '../pdu/types';
import { sendIp, setHost } from './host-ip';

const BCAST_IP = '255.255.255.255';
const BCAST_MAC = 'ff:ff:ff:ff:ff:ff';
const NONE = '0.0.0.0';
const RETRY_MS = 4000;
const MAX_ATTEMPTS = 3;

const host = (ctx: SimContext, d: DeviceSpec) => ctx.state<HostState>(d.id);
const dhcpIface = (d: DeviceSpec) => d.interfaces.find((i) => i.dhcp);
const serverOf = (d: DeviceSpec) => {
  const s = d.services?.find((x) => x.type === 'dhcp-server');
  return s?.type === 'dhcp-server' ? s : undefined;
};

function packet(
  ctx: SimContext,
  d: DeviceSpec,
  src: Ipv4,
  dst: Ipv4,
  sport: number,
  dport: number,
  m: DhcpMessage,
): Ipv4Packet {
  return {
    kind: 'ipv4',
    dscp: 0,
    ecn: 0,
    identification: nextIpId(ctx, d),
    dontFragment: false,
    moreFragments: false,
    fragmentOffset: 0,
    ttl: d.kind === 'router' ? 255 : 128,
    protocol: IP_PROTO_UDP,
    src,
    dst,
    payload: { kind: 'udp', srcPort: sport, dstPort: dport, data: [], app: m },
  };
}

function sendFrame(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  dstMac: string,
  ip: Ipv4Packet,
): Transmission | null {
  const frame: EthernetFrame = {
    kind: 'ethernet',
    dst: dstMac,
    src: ifc.mac,
    etherType: ETHERTYPE_IPV4,
    payload: ip,
  };
  return ctx.send({ device: d.id, iface: ifc.id }, frame);
}

const typeName = (t: string) => t[0] + t.slice(1).toLowerCase();

// ── Client ──────────────────────────────────────────────────────────────

function discover(ctx: SimContext, d: DeviceSpec, ifc: InterfaceSpec, xid: number): Transmission | null {
  const m: DhcpMessage = {
    kind: 'dhcp',
    op: 1,
    type: 'DISCOVER',
    xid,
    hops: 0,
    broadcast: false,
    ciaddr: NONE,
    yiaddr: NONE,
    siaddr: NONE,
    giaddr: NONE,
    chaddr: ifc.mac,
    options: { hostname: d.label },
  };
  return sendFrame(
    ctx,
    d,
    ifc,
    BCAST_MAC,
    packet(ctx, d, NONE, BCAST_IP, DHCP_CLIENT_PORT, DHCP_SERVER_PORT, m),
  );
}

export function dhcpStart(ctx: SimContext, d: DeviceSpec) {
  const ifc = dhcpIface(d);
  if (!ifc) return;
  const xid = ctx.rng.int(0x10000000, 0x7fffffff);
  setHost(ctx, d, { dhcp: { state: 'SELECTING', xid, attempts: 1 } });
  const t = discover(ctx, d, ifc, xid);
  ctx.schedule(RETRY_MS, d.id, { type: 'dhcp-retry', xid, attempt: 1 });
  ctx.step({
    device: d.id,
    kind: 'dhcp',
    layer: 7,
    transmissions: t ? [t] : [],
    summary: `${d.label} has no IP address yet: it broadcasts a DHCP Discover`,
    decision: {
      rule: 'dhcp-discover',
      detail: `${d.label} doesn't know its address, its subnet, or where any server is. So it sends from 0.0.0.0 (UDP port 68) to 255.255.255.255 (UDP port 67) in an Ethernet broadcast: "Is there a DHCP server out there?" The frame carries its MAC address (chaddr) so a server can answer it.`,
    },
    changes: [{ device: d.id, table: 'dhcp', op: 'add', key: 'state', after: 'SELECTING' }],
  });
}

export function dhcpRetry(ctx: SimContext, d: DeviceSpec, xid: number, attempt: number) {
  const s = host(ctx, d).dhcp;
  const ifc = dhcpIface(d);
  if (!s || !ifc || s.xid !== xid || s.attempts !== attempt || s.state === 'BOUND' || s.state === 'APIPA')
    return;
  if (attempt < MAX_ATTEMPTS) {
    setHost(ctx, d, { dhcp: { ...s, state: 'SELECTING', attempts: attempt + 1 } });
    const t = discover(ctx, d, ifc, xid);
    ctx.schedule(RETRY_MS * 2 ** attempt, d.id, { type: 'dhcp-retry', xid, attempt: attempt + 1 });
    ctx.step({
      device: d.id,
      kind: 'dhcp',
      layer: 7,
      transmissions: t ? [t] : [],
      summary: `No offer yet — ${d.label} broadcasts DHCP Discover again (attempt ${attempt + 1})`,
      decision: {
        rule: 'dhcp-retry',
        detail:
          'DHCP runs over UDP, so the client handles loss itself: it retries, waiting longer each time.',
      },
    });
    return;
  }
  const ip = `169.254.${ctx.rng.int(1, 254)}.${ctx.rng.int(1, 254)}`;
  ctx.configure(d.id, { gateway: undefined, dns: undefined }, { id: ifc.id, ip: `${ip}/16` });
  setHost(ctx, d, {
    dhcp: {
      ...s,
      state: 'APIPA',
      lease: { ip, prefix: 16, gateway: NONE, dns: NONE, server: NONE, leaseSeconds: 0, obtainedAt: ctx.now },
    },
  });
  ctx.step({
    device: d.id,
    kind: 'dhcp',
    layer: 7,
    summary: `${d.label} gives up on DHCP and assigns itself ${ip}/16 (APIPA)`,
    decision: {
      rule: 'dhcp-apipa',
      detail: `No DHCP server answered. Windows (and macOS) then pick a random link-local address in 169.254.0.0/16 (APIPA, RFC 3927) with no default gateway. It can talk to other APIPA hosts on the same link, and nothing else. On a help desk, a 169.254 address means "DHCP failed" — check the server, the relay (ip helper-address) and the VLAN.`,
    },
    changes: [{ device: d.id, table: 'dhcp', op: 'update', key: 'address', after: `${ip}/16 (APIPA)` }],
  });
}

function clientInput(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  m: DhcpMessage,
) {
  const s = host(ctx, d).dhcp;
  const base = { device: d.id, ingress: ifc.id, frame, layer: 7 as const, kind: 'dhcp' as const };
  if (!s || m.xid !== s.xid || m.chaddr !== ifc.mac) return;
  const server = m.options.serverId ?? NONE;
  if (m.type === 'OFFER') {
    if (s.state !== 'SELECTING') {
      ctx.step({
        ...base,
        summary: `${d.label} ignores a second DHCP Offer (${m.yiaddr} from ${server})`,
        decision: {
          rule: 'dhcp-offer-ignored',
          detail: `${d.label} has already accepted an offer from ${s.offer?.server}. Clients normally take the first offer that arrives — which is why a rogue DHCP server on the same LAN, answering faster than the real one behind a router, usually wins.`,
        },
      });
      return;
    }
    setHost(ctx, d, { dhcp: { ...s, state: 'REQUESTING', offer: { ip: m.yiaddr, server } } });
    const req: DhcpMessage = {
      ...m,
      op: 1,
      type: 'REQUEST',
      yiaddr: NONE,
      siaddr: NONE,
      giaddr: NONE,
      hops: 0,
      options: { serverId: server, requestedIp: m.yiaddr, hostname: d.label },
    };
    const t = sendFrame(
      ctx,
      d,
      ifc,
      BCAST_MAC,
      packet(ctx, d, NONE, BCAST_IP, DHCP_CLIENT_PORT, DHCP_SERVER_PORT, req),
    );
    ctx.step({
      ...base,
      transmissions: t ? [t] : [],
      summary: `${d.label} accepts the offer of ${m.yiaddr} from ${server}: it broadcasts a DHCP Request`,
      decision: {
        rule: 'dhcp-request',
        data: { server, ip: m.yiaddr, gateway: m.options.router },
        detail: `The Offer proposes ${m.yiaddr}, mask ${m.options.subnetMask}, gateway ${m.options.router}, DNS ${m.options.dns}, for ${m.options.leaseSeconds} s. ${d.label} still has no address, so its Request is broadcast too — and that tells every server which offer it chose (option 54, server identifier ${server}). Servers whose offers were not chosen take them back.`,
      },
    });
    return;
  }
  if (m.type === 'ACK' && s.state === 'REQUESTING') {
    const prefix = maskToPrefix(m.options.subnetMask ?? '255.255.255.0');
    ctx.configure(
      d.id,
      { gateway: m.options.router, dns: m.options.dns },
      { id: ifc.id, ip: `${m.yiaddr}/${prefix}` },
    );
    const lease = {
      ip: m.yiaddr,
      prefix,
      gateway: m.options.router ?? NONE,
      dns: m.options.dns ?? NONE,
      server,
      leaseSeconds: m.options.leaseSeconds ?? 86400,
      obtainedAt: ctx.now,
    };
    setHost(ctx, d, { dhcp: { ...s, state: 'BOUND', lease } });
    ctx.step({
      ...base,
      summary: `${d.label} receives the DHCP Ack: it is now ${m.yiaddr}/${prefix}, gateway ${lease.gateway}`,
      decision: {
        rule: 'dhcp-bound',
        detail: `The server has committed the lease. ${d.label} configures its address, mask, default gateway and DNS server, and is ready to use the network. It will try to renew the lease with the same server at half the lease time (T1, ${Math.round(lease.leaseSeconds / 2 / 3600)} h), and with any server at 87.5% (T2).`,
      },
      changes: [
        { device: d.id, table: 'dhcp', op: 'update', key: 'address', after: `${m.yiaddr}/${prefix}` },
      ],
    });
    return;
  }
  if (m.type === 'NAK') {
    setHost(ctx, d, { dhcp: { ...s, state: 'INIT', offer: undefined } });
    ctx.step({
      ...base,
      summary: `${d.label} receives a DHCP NAK and starts again`,
      decision: { rule: 'dhcp-nak', detail: 'The server refused the requested address.' },
    });
  }
}

// ── Server ──────────────────────────────────────────────────────────────

function pickScope(d: DeviceSpec, giaddr: Ipv4): DhcpScope | undefined {
  const scopes = serverOf(d)!.scopes;
  const key = giaddr !== NONE ? giaddr : ipOf(d.interfaces.find((i) => i.ip)!)!;
  return scopes.find((s) => inSubnet(key, parseCidr(s.network)));
}

function allocate(
  ctx: SimContext,
  d: DeviceSpec,
  scope: DhcpScope,
  mac: string,
): { ip: Ipv4; reserved: boolean } | null {
  const leases = host(ctx, d).leases ?? [];
  const res = scope.reservations?.find((r) => r.mac === mac);
  if (res) return { ip: res.ip, reserved: true };
  const mine = leases.find((l) => l.mac === mac);
  if (mine) return { ip: mine.ip, reserved: false };
  for (let n = ipToInt(scope.start); n <= ipToInt(scope.end); n++) {
    const ip = intToIp(n);
    if (!leases.some((l) => l.ip === ip) && !scope.reservations?.some((r) => r.ip === ip))
      return { ip, reserved: false };
  }
  return null;
}

function serverInput(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  m: DhcpMessage,
) {
  const me = ipOf(d.interfaces.find((i) => i.ip)!)!;
  const base = { device: d.id, ingress: ifc.id, frame, layer: 7 as const, kind: 'dhcp' as const };
  const scope = pickScope(d, m.giaddr);
  const via = m.giaddr !== NONE ? `relayed by ${m.giaddr}` : 'on its own subnet';
  if (!scope) {
    ctx.step({
      ...base,
      summary: `${d.label} has no DHCP scope for ${m.giaddr !== NONE ? m.giaddr : 'this subnet'} — no offer`,
      decision: {
        rule: 'dhcp-no-scope',
        detail: 'The server picks the scope from the relay address (giaddr) or its own subnet; none matches.',
      },
    });
    return;
  }
  const { prefix } = parseCidr(scope.network);
  const leases = host(ctx, d).leases ?? [];
  let deferred: (() => void) | null = null;
  const reply = (type: 'OFFER' | 'ACK', yiaddr: Ipv4): Transmission[] => {
    const r: DhcpMessage = {
      ...m,
      op: 2,
      type,
      yiaddr,
      siaddr: NONE,
      options: {
        serverId: me,
        leaseSeconds: scope.leaseSeconds ?? 86400,
        subnetMask: prefixToMask(prefix),
        router: scope.gateway,
        dns: scope.dns,
      },
    };
    if (m.giaddr !== NONE) {
      // Back to the relay agent, which delivers it to the client.
      const out = packet(ctx, d, me, m.giaddr, DHCP_SERVER_PORT, DHCP_SERVER_PORT, r);
      deferred = () => sendIp(ctx, d, out, true);
      return [];
    }
    const t = sendFrame(
      ctx,
      d,
      ifc,
      m.chaddr,
      packet(ctx, d, me, yiaddr, DHCP_SERVER_PORT, DHCP_CLIENT_PORT, r),
    );
    return t ? [t] : [];
  };
  if (m.type === 'DISCOVER') {
    const got = allocate(ctx, d, scope, m.chaddr);
    if (!got) {
      ctx.step({
        ...base,
        summary: `${d.label}: scope ${scope.network} is exhausted — no offer`,
        decision: { rule: 'dhcp-exhausted', detail: 'Every address in the pool is leased.' },
      });
      return;
    }
    const lease: DhcpLease = {
      ip: got.ip,
      mac: m.chaddr,
      state: 'offered',
      since: ctx.now,
      leaseSeconds: scope.leaseSeconds ?? 86400,
      reserved: got.reserved,
    };
    setHost(ctx, d, { leases: [...leases.filter((l) => l.mac !== m.chaddr), lease] });
    const out = reply('OFFER', got.ip);
    ctx.step({
      ...base,
      transmissions: out,
      summary: `${d.label} offers ${got.ip} to ${m.chaddr} (${via})`,
      decision: {
        rule: 'dhcp-offer',
        detail: `${m.giaddr !== NONE ? `The Discover arrived as a unicast from the relay agent ${m.giaddr}, so ${d.label} uses the scope for that subnet, ${scope.network}.` : `The Discover was broadcast on ${d.label}'s own subnet, so it uses scope ${scope.network}.`} ${got.reserved ? `${m.chaddr} has a reservation: it always gets ${got.ip}.` : `${got.ip} is the first free address in ${scope.start}–${scope.end}.`} The offer includes mask, default gateway (${scope.gateway}), DNS server (${scope.dns}) and lease time. ${m.giaddr !== NONE ? 'It goes back to the relay agent.' : "It is sent straight to the client's MAC address."}`,
      },
      changes: [{ device: d.id, table: 'dhcp', op: 'add', key: got.ip, after: `offered to ${m.chaddr}` }],
    });
    (deferred as (() => void) | null)?.();
    return;
  }
  if (m.type === 'REQUEST') {
    if (m.options.serverId && m.options.serverId !== me) {
      setHost(ctx, d, { leases: leases.filter((l) => !(l.mac === m.chaddr && l.state === 'offered')) });
      ctx.step({
        ...base,
        summary: `${d.label} sees the client chose another server (${m.options.serverId}) and withdraws its offer`,
        decision: {
          rule: 'dhcp-declined',
          detail:
            'The Request names a different server identifier, so this server frees the address it had offered.',
        },
      });
      return;
    }
    const lease = leases.find((l) => l.mac === m.chaddr && l.ip === m.options.requestedIp);
    if (!lease) return;
    setHost(ctx, d, {
      leases: leases.map((l) => (l === lease ? { ...l, state: 'bound', since: ctx.now } : l)),
    });
    const out = reply('ACK', lease.ip);
    ctx.step({
      ...base,
      transmissions: out,
      summary: `${d.label} confirms: ${lease.ip} is leased to ${m.chaddr} (DHCP Ack)`,
      decision: {
        rule: 'dhcp-ack',
        detail: `The client asked for the address this server offered, so the lease is committed for ${lease.leaseSeconds} s and confirmed with an Ack.`,
      },
      changes: [{ device: d.id, table: 'dhcp', op: 'update', key: lease.ip, after: `leased to ${m.chaddr}` }],
    });
    (deferred as (() => void) | null)?.();
  }
}

/** Host entry point for DHCP messages. Returns true if the packet was DHCP (handled or ignored). */
export function dhcpHostInput(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
): boolean {
  const udp = ip.payload;
  if (udp.kind !== 'udp' || udp.app?.kind !== 'dhcp') return false;
  const m = udp.app;
  if (udp.dstPort === DHCP_CLIENT_PORT && ifc.dhcp) clientInput(ctx, d, ifc, frame, m);
  else if (udp.dstPort === DHCP_SERVER_PORT && serverOf(d) && m.op === 1) serverInput(ctx, d, ifc, frame, m);
  // Anything else (another host's broadcast, a reply for someone else): ignored, as no socket is listening.
  return true;
}

// ── Relay (routers) ─────────────────────────────────────────────────────

/**
 * Router entry point for limited broadcasts and DHCP replies addressed to it. Returns true if handled.
 * `send` routes a packet the router builds.
 */
export function dhcpRouterInput(
  ctx: SimContext,
  d: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  send: (p: Ipv4Packet) => boolean,
): boolean {
  const udp = ip.payload;
  const isDhcp = udp.kind === 'udp' && udp.app?.kind === 'dhcp';
  const base = { device: d.id, ingress: ifc.id, frame, layer: 7 as const, kind: 'dhcp' as const };
  // A client's broadcast on a segment with a helper address: relay it.
  if (ip.dst === BCAST_IP) {
    if (isDhcp && udp.kind === 'udp' && udp.dstPort === DHCP_SERVER_PORT && ifc.helperAddress) {
      const m = udp.app as DhcpMessage;
      const me = ipOf(ifc)!;
      const relayed: DhcpMessage = { ...m, giaddr: m.giaddr === NONE ? me : m.giaddr, hops: m.hops + 1 };
      ctx.step({
        ...base,
        summary: `${d.label} relays the DHCP ${typeName(m.type)} to ${ifc.helperAddress} (ip helper-address), with giaddr ${me}`,
        decision: {
          rule: 'dhcp-relay',
          detail: `Routers never forward broadcasts — but ${ifc.id} has ip helper-address ${ifc.helperAddress}. So ${d.label} acts as a DHCP relay agent: it takes the broadcast, writes its own interface address into giaddr (${me}: "the client is on my ${parseCidr(ifc.ip!).address}/${parseCidr(ifc.ip!).prefix} segment"), adds one to hops, and sends it as an ordinary unicast to the server.`,
        },
      });
      send(packet(ctx, d, me, ifc.helperAddress, DHCP_SERVER_PORT, DHCP_SERVER_PORT, relayed));
      return true;
    }
    ctx.step({
      ...base,
      kind: 'no-route',
      layer: 3,
      summary: `${d.label} does not forward the broadcast${isDhcp ? ' (no ip helper-address on ' + ifc.id + ')' : ''}`,
      decision: {
        rule: 'broadcast-not-forwarded',
        detail: `255.255.255.255 is a limited broadcast: it never leaves the local network. Routers are the edge of the broadcast domain.${isDhcp ? ` A DHCP server on another subnet will never hear this Discover — unless the router is configured as a DHCP relay (ip helper-address on ${ifc.id}).` : ''}`,
      },
    });
    return true;
  }
  // The server's reply to us as relay agent: deliver it on the client's segment.
  if (isDhcp && udp.kind === 'udp' && udp.dstPort === DHCP_SERVER_PORT && (udp.app as DhcpMessage).op === 2) {
    const m = udp.app as DhcpMessage;
    const out = d.interfaces.find((i) => ipOf(i) === m.giaddr);
    if (!out || (ipOf(ifc) !== ip.dst && !d.interfaces.some((i) => ipOf(i) === ip.dst))) return false;
    const t = sendFrame(
      ctx,
      d,
      out,
      m.chaddr,
      packet(ctx, d, m.giaddr, m.yiaddr, DHCP_SERVER_PORT, DHCP_CLIENT_PORT, m),
    );
    ctx.step({
      ...base,
      transmissions: t ? [t] : [],
      summary: `${d.label} relays the DHCP ${typeName(m.type)} back to ${m.chaddr} on ${out.id}`,
      decision: {
        rule: 'dhcp-relay-reply',
        detail: `The server answered the relay agent (giaddr ${m.giaddr}). ${d.label} delivers it on that segment, addressed to the client's MAC address (the client has no address yet to ARP for).`,
      },
    });
    return true;
  }
  return false;
}

// ── Snooping (switches) ─────────────────────────────────────────────────

/** True if the switch must drop this frame: a DHCP server message on an untrusted port. */
export function dhcpSnoopingBlocks(
  ctx: SimContext,
  d: DeviceSpec,
  ingress: string,
  frame: EthernetFrame,
): boolean {
  if (!d.dhcpSnooping) return false;
  const ip = frame.payload;
  if (ip.kind !== 'ipv4' || ip.payload.kind !== 'udp' || ip.payload.app?.kind !== 'dhcp') return false;
  const m = ip.payload.app;
  if (m.op !== 2 || d.dhcpSnooping.trusted.includes(ingress)) return false;
  ctx.step({
    device: d.id,
    kind: 'dhcp',
    layer: 7,
    ingress,
    frame,
    summary: `DHCP snooping: ${d.label} drops a DHCP ${typeName(m.type)} from untrusted port ${ingress}`,
    decision: {
      rule: 'dhcp-snooping-drop',
      detail: `ip dhcp snooping is on, and only ${d.dhcpSnooping.trusted.join(', ')} ${d.dhcpSnooping.trusted.length > 1 ? 'are' : 'is'} trusted (ip dhcp snooping trust) — the uplink towards the real DHCP server. Server messages (Offer, Ack, NAK) arriving on any other port must come from a rogue server, so they are dropped. Clients' Discovers and Requests are still allowed in on every port.`,
    },
  });
  return true;
}
