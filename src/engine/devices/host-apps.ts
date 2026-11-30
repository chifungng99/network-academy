/**
 * Transport and applications on hosts and servers:
 *   - TCP (RFC 9293): three-way handshake, data with real sequence/acknowledgement arithmetic,
 *     graceful close with FIN, TIME-WAIT on the side that closes first, RST when nothing listens.
 *   - UDP demultiplexing by port.
 *   - DNS (RFC 1034/1035): a stub resolver with a cache (clients), a recursive resolver that
 *     walks root → TLD → authoritative and caches what it learns, and authoritative servers.
 *   - HTTP/1.1: a client that fetches one page and a server that returns one.
 *
 * Simplifications (scenario assumptions): no packet loss, so no retransmission timers; no
 * congestion control; the server's ACK of a request is piggybacked on its response (delayed
 * ACK); TIME-WAIT is entered but its 2×MSL timer is not run within the scenario.
 */
import { isValidIpv4, type Ipv4 } from '../addressing/ipv4';
import type { SimContext } from '../core/simulator';
import type {
  AppTask,
  DeviceSpec,
  DnsCacheEntry,
  HostState,
  InterfaceSpec,
  QuicConn,
  Resolution,
  ServiceSpec,
  StateChange,
  TcpConn,
  TcpState,
} from '../core/types';
import {
  appLength,
  type AppMessage,
  type DnsMessage,
  type DnsRecord,
  type DnsType,
  type EthernetFrame,
  type HttpMessage,
  type Ipv4Packet,
  type QuicDatagram,
  type QuicPacket,
  type TcpFlags,
  type TcpSegment,
  type TlsMessage,
  type UdpDatagram,
} from '../pdu/types';
import { buildIp, hostState, myAddress, printLine, sendIp, setHost } from './host-ip';

export const TCP_WINDOW = 64240;
export const TCP_MSS = 1460;
export const DNS_PORT = 53;

const norm = (name: string) => name.toLowerCase().replace(/\.$/, '');

// ── Helpers ──────────────────────────────────────────────────────────────

function allocPort(ctx: SimContext, device: DeviceSpec, requested?: number): number {
  if (requested) return requested;
  const s = hostState(ctx, device);
  const port = s.nextPort;
  setHost(ctx, device, { nextPort: port >= 65535 ? 49152 : port + 1 });
  return port;
}

function nextTaskId(s: HostState): number {
  return s.tasks.reduce((m, t) => Math.max(m, t.id), 0) + 1;
}

function updateTask(ctx: SimContext, device: DeviceSpec, id: number, patch: Partial<AppTask>) {
  const s = hostState(ctx, device);
  setHost(ctx, device, { tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
}

function service<T extends ServiceSpec['type']>(
  device: DeviceSpec,
  type: T,
): Extract<ServiceSpec, { type: T }> | undefined {
  return device.services?.find((s) => s.type === type) as Extract<ServiceSpec, { type: T }> | undefined;
}

function tcpListener(device: DeviceSpec, port: number): ServiceSpec | undefined {
  return device.services?.find(
    (s) => (s.type === 'http' || s.type === 'https' || s.type === 'tcp-listener') && s.port === port,
  );
}

function connKey(c: TcpConn) {
  return `${c.localPort}↔${c.remoteIp}:${c.remotePort}`;
}

function setConn(ctx: SimContext, device: DeviceSpec, conn: TcpConn | null, old?: TcpConn): StateChange {
  const s = hostState(ctx, device);
  const others = s.tcp.filter((c) => c !== old && !(old && connKey(c) === connKey(old)));
  setHost(ctx, device, { tcp: conn ? [...others, conn] : others });
  return {
    device: device.id,
    table: 'tcp',
    op: !old ? 'add' : conn ? 'update' : 'remove',
    key: connKey(conn ?? old!),
    before: old,
    after: conn ?? undefined,
  };
}

/** Sends a TCP segment on a connection, advancing SND.NXT by SYN/FIN (1 each) plus the data length. */
function sendTcp(
  ctx: SimContext,
  device: DeviceSpec,
  conn: TcpConn,
  flags: TcpFlags,
  app?: AppMessage,
  quiet = true,
): TcpConn {
  const seg: TcpSegment = {
    kind: 'tcp',
    srcPort: conn.localPort,
    dstPort: conn.remotePort,
    seq: conn.sndNxt >>> 0,
    ack: flags.ack ? conn.rcvNxt >>> 0 : 0,
    flags,
    window: TCP_WINDOW,
    mss: flags.syn ? TCP_MSS : undefined,
    app,
  };
  const advanced = {
    ...conn,
    sndNxt: (conn.sndNxt + (flags.syn ? 1 : 0) + (flags.fin ? 1 : 0) + appLength(app)) >>> 0,
  };
  setConn(ctx, device, advanced, conn);
  sendIp(ctx, device, buildIp(ctx, device, myAddress(device), conn.remoteIp, seg), quiet);
  return advanced;
}

function rel(n: number, base: number | undefined) {
  return base === undefined ? n : (n - base) >>> 0;
}

// ── Actions ──────────────────────────────────────────────────────────────

export function startHttpGet(
  ctx: SimContext,
  device: DeviceSpec,
  url: string,
  srcPort?: number,
  http3 = false,
) {
  const m = /^(https?):\/\/([^/:]+)(?::(\d+))?(\/.*)?$/.exec(url);
  if (!m) throw new Error(`Unsupported URL ${url}`);
  const tls = m[1] === 'https';
  const host = m[2]!;
  const port = Number(m[3] ?? (tls ? 443 : 80));
  const path = m[4] ?? '/';
  const s = hostState(ctx, device);
  const id = nextTaskId(s);
  const byName = !isValidIpv4(host);
  const task: AppTask = {
    id,
    kind: 'http-get',
    name: byName ? norm(host) : undefined,
    ip: byName ? undefined : host,
    port,
    path,
    srcPort,
    tls,
    http3: tls && http3,
    state: byName ? 'resolving' : 'connecting',
  };
  setHost(ctx, device, { tasks: [...s.tasks, task] });
  ctx.step({
    device: device.id,
    kind: 'app',
    layer: 7,
    summary: `${device.label}'s browser opens ${url}`,
    decision: {
      rule: 'http-get',
      detail: byName
        ? `The URL contains a name, ${host}, but packets need an IP address. Before anything can be sent to the web server, the name must be resolved with DNS.`
        : `The URL contains an IP address, so no DNS lookup is needed. The browser asks the operating system to open a TCP connection to ${host} port ${port} (HTTP).`,
      data: { tls, http3: tls && http3 },
    },
    changes: [{ device: device.id, table: 'task', op: 'add', key: String(id), after: task }],
  });
  if (byName) resolveName(ctx, device, id, norm(host));
  else openConnection(ctx, device, id);
}

export function startDnsLookup(ctx: SimContext, device: DeviceSpec, name: string) {
  const s = hostState(ctx, device);
  const id = nextTaskId(s);
  const task: AppTask = { id, kind: 'dns-lookup', name: norm(name), port: 0, state: 'resolving' };
  setHost(ctx, device, { tasks: [...s.tasks, task] });
  ctx.step({
    device: device.id,
    kind: 'app',
    layer: 7,
    summary: `${device.label} runs "nslookup ${name}"`,
    decision: {
      rule: 'dns-lookup',
      detail: `Ask the configured DNS server (${device.dns ?? 'none configured'}) for the IPv4 address (A record) of ${name}.`,
    },
    changes: [{ device: device.id, table: 'task', op: 'add', key: String(id), after: task }],
  });
  resolveName(ctx, device, id, norm(name), true);
}

export function startTcpConnect(
  ctx: SimContext,
  device: DeviceSpec,
  ip: Ipv4,
  port: number,
  srcPort?: number,
) {
  const s = hostState(ctx, device);
  const id = nextTaskId(s);
  const task: AppTask = { id, kind: 'tcp-connect', ip, port, srcPort, state: 'connecting' };
  setHost(ctx, device, { tasks: [...s.tasks, task] });
  ctx.step({
    device: device.id,
    kind: 'app',
    layer: 7,
    summary: `${device.label} tries to connect to ${ip} TCP port ${port}`,
    decision: {
      rule: 'tcp-connect',
      detail: `Like a port check (Test-NetConnection, nc -z, or a scanner’s “connect” scan): open a TCP connection, and close it straight away if it succeeds.`,
    },
    changes: [{ device: device.id, table: 'task', op: 'add', key: String(id), after: task }],
  });
  openConnection(ctx, device, id);
}

// ── DNS stub resolver (client side) ──────────────────────────────────────

function resolveName(ctx: SimContext, device: DeviceSpec, taskId: number, name: string, bypassCache = false) {
  const s = hostState(ctx, device);
  const hit = bypassCache ? undefined : s.dnsCache.find((e) => e.name === name && e.type === 'A');
  if (hit) {
    ctx.step({
      device: device.id,
      kind: 'dns-cache',
      layer: 7,
      summary: `DNS cache hit: ${name} is ${hit.data}`,
      decision: {
        rule: 'dns-cache-hit',
        detail: `${device.label} looked this name up recently (TTL ${hit.ttl}s), so it uses the cached answer and sends no DNS query at all.`,
      },
    });
    updateTask(ctx, device, taskId, { ip: hit.data, state: 'connecting' });
    openConnection(ctx, device, taskId);
    return;
  }
  if (!device.dns) {
    printLine(ctx, device, `*** Can't resolve ${name}: no DNS server configured`);
    updateTask(ctx, device, taskId, { state: 'failed' });
    return;
  }
  const id = ctx.rng.int(0, 0xffff);
  const port = allocPort(ctx, device);
  updateTask(ctx, device, taskId, { dnsQuery: { id, port } });
  if (!bypassCache)
    ctx.step({
      device: device.id,
      kind: 'dns-cache',
      layer: 7,
      summary: `DNS cache miss: ${device.label} has no address for ${name}`,
      decision: {
        rule: 'dns-cache-miss',
        detail: `${device.label}'s stub resolver must ask its configured DNS server, ${device.dns}. It sets “recursion desired”: please do the whole lookup and just give me the answer.`,
      },
    });
  const q: DnsMessage = {
    kind: 'dns',
    id,
    qr: false,
    aa: false,
    rd: true,
    ra: false,
    rcode: 0,
    questions: [{ name, type: 'A' }],
    answers: [],
    authority: [],
    additional: [],
  };
  const udp: UdpDatagram = { kind: 'udp', srcPort: port, dstPort: DNS_PORT, data: [], app: q };
  sendIp(ctx, device, buildIp(ctx, device, myAddress(device), device.dns, udp));
}

function cacheRecords(ctx: SimContext, device: DeviceSpec, records: DnsRecord[]): StateChange[] {
  const s = hostState(ctx, device);
  let cache = s.dnsCache;
  const changes: StateChange[] = [];
  for (const r of records) {
    const entry: DnsCacheEntry = {
      name: norm(r.name),
      type: r.type,
      data: r.data,
      ttl: r.ttl,
      cachedAt: ctx.now,
    };
    const existing = cache.find(
      (e) => e.name === entry.name && e.type === entry.type && e.data === entry.data,
    );
    cache = existing ? cache.map((e) => (e === existing ? entry : e)) : [...cache, entry];
    changes.push({
      device: device.id,
      table: 'dns',
      op: existing ? 'refresh' : 'add',
      key: `${entry.name} ${entry.type}`,
      after: entry,
    });
  }
  setHost(ctx, device, { dnsCache: cache });
  return changes;
}

function handleDnsResponse(
  ctx: SimContext,
  device: DeviceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  udp: UdpDatagram,
  m: DnsMessage,
  ingress: string,
): boolean {
  const s = hostState(ctx, device);
  const task = s.tasks.find((t) => t.dnsQuery?.id === m.id && t.dnsQuery.port === udp.dstPort);
  if (!task) return false;
  const a = m.answers.find((r) => r.type === 'A');
  if (m.rcode !== 0 || !a) {
    const line =
      m.rcode === 3
        ? `*** ${ip.src} can't find ${task.name}: Non-existent domain`
        : `*** ${ip.src} can't find ${task.name}: Server failed`;
    printLine(ctx, device, line);
    updateTask(ctx, device, task.id, { state: 'failed', dnsQuery: undefined });
    ctx.step({
      device: device.id,
      kind: 'complete',
      layer: 7,
      ingress,
      frame,
      summary: `${device.label}: ${line}`,
      decision: {
        rule: m.rcode === 3 ? 'dns-nxdomain' : 'dns-failed',
        detail:
          m.rcode === 3
            ? 'NXDOMAIN: the authoritative servers say this name does not exist. The browser shows an error; no connection is attempted.'
            : 'The resolver could not complete the lookup.',
      },
    });
    return true;
  }
  const changes = cacheRecords(ctx, device, m.answers);
  const done = task.kind === 'dns-lookup';
  updateTask(ctx, device, task.id, { ip: a.data, dnsQuery: undefined, state: done ? 'done' : 'connecting' });
  if (done)
    printLine(
      ctx,
      device,
      `Name: ${task.name}  Address: ${a.data}${m.aa ? '' : '  (Non-authoritative answer)'}`,
    );
  ctx.step({
    device: device.id,
    kind: done ? 'complete' : 'app-data',
    layer: 7,
    ingress,
    frame,
    summary: `${device.label} learns ${task.name} = ${a.data} and caches it for ${a.ttl}s`,
    decision: {
      rule: 'dns-answer',
      detail: `The response matches the query's transaction ID (0x${m.id.toString(16).padStart(4, '0')}) and port ${udp.dstPort}. ${m.aa ? '' : 'It is marked non-authoritative: it came from a resolver’s cache or lookup, not directly from the zone’s own server. '}${done ? '' : `Now the browser can open a TCP connection to ${a.data}.`}`,
    },
    changes,
  });
  if (!done) openConnection(ctx, device, task.id);
  return true;
}

// ── DNS servers ──────────────────────────────────────────────────────────

function dnsReply(
  ctx: SimContext,
  device: DeviceSpec,
  to: Ipv4,
  port: number,
  srcPort: number,
  m: DnsMessage,
  quiet = false,
) {
  const udp: UdpDatagram = { kind: 'udp', srcPort, dstPort: port, data: [], app: m };
  sendIp(ctx, device, buildIp(ctx, device, myAddress(device), to, udp), quiet);
}

function inZone(name: string, zone: string) {
  return zone === '' || name === zone || name.endsWith(`.${zone}`);
}

/** What an authoritative server says for a name: an answer, a referral, or NXDOMAIN. */
export function authoritativeLookup(
  zone: string,
  records: DnsRecord[],
  qname: string,
  qtype: DnsType,
): Pick<DnsMessage, 'aa' | 'rcode' | 'answers' | 'authority' | 'additional'> {
  const exact = records.filter((r) => norm(r.name) === qname && r.type === qtype);
  if (exact.length) return { aa: true, rcode: 0, answers: exact, authority: [], additional: [] };
  // Delegation: NS records for the closest enclosing child zone.
  const delegations = records.filter(
    (r) => r.type === 'NS' && norm(r.name) !== zone && inZone(qname, norm(r.name)),
  );
  if (delegations.length) {
    const child = delegations.reduce((a, b) => (norm(b.name).length > norm(a.name).length ? b : a)).name;
    const ns = delegations.filter((r) => r.name === child);
    const glue = records.filter((r) => r.type === 'A' && ns.some((n) => norm(n.data) === norm(r.name)));
    return { aa: false, rcode: 0, answers: [], authority: ns, additional: glue };
  }
  return { aa: true, rcode: 3, answers: [], authority: [], additional: [] };
}

function handleDnsQuery(
  ctx: SimContext,
  device: DeviceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  udp: UdpDatagram,
  m: DnsMessage,
  ingress: string,
) {
  const q = m.questions[0];
  if (!q) return;
  const qname = norm(q.name);
  const auth = service(device, 'dns-authoritative');
  const recursive = service(device, 'dns-recursive');

  if (auth && inZone(qname, norm(auth.zone))) {
    const r = authoritativeLookup(norm(auth.zone), auth.records, qname, q.type);
    const kind = r.answers.length ? 'answer' : r.rcode === 3 ? 'NXDOMAIN' : 'referral';
    ctx.step({
      device: device.id,
      kind: 'app-data',
      layer: 7,
      ingress,
      frame,
      summary: `${device.label} (authoritative for ${auth.zone || 'the root “.”'}) ${kind === 'answer' ? `answers: ${qname} is ${r.answers[0]!.data}` : kind === 'referral' ? `refers the asker to the ${r.authority[0]!.name} name servers` : `says ${qname} does not exist`}`,
      decision: {
        rule: `dns-auth-${kind.toLowerCase()}`,
        detail:
          kind === 'answer'
            ? `This server holds the zone ${auth.zone}, which contains the record, so it gives an authoritative answer (AA flag set).`
            : kind === 'referral'
              ? `This server does not know the final answer, but it knows who is responsible for “${r.authority[0]!.name}”: it returns their NS records, plus their IP addresses as “glue”, so the resolver can ask them next. ${m.rd ? 'It ignores “recursion desired”: authoritative servers do not recurse.' : ''}`
              : `The name falls inside ${auth.zone}, which this server is authoritative for, and no such record exists: NXDOMAIN.`,
      },
    });
    dnsReply(ctx, device, ip.src, udp.srcPort, DNS_PORT, { ...m, qr: true, ra: false, ...r });
    return;
  }

  if (recursive && m.rd) {
    const s = hostState(ctx, device);
    const hit = s.dnsCache.filter((e) => e.name === qname && e.type === q.type);
    if (hit.length) {
      ctx.step({
        device: device.id,
        kind: 'dns-cache',
        layer: 7,
        ingress,
        frame,
        summary: `${device.label} answers from its cache: ${qname} is ${hit[0]!.data}`,
        decision: {
          rule: 'resolver-cache-hit',
          detail:
            'Someone asked for this name recently and the cached record has not expired, so the resolver answers immediately — no queries to the internet at all. This is why most DNS lookups take a millisecond or two.',
        },
      });
      dnsReply(ctx, device, ip.src, udp.srcPort, DNS_PORT, {
        ...m,
        qr: true,
        ra: true,
        aa: false,
        rcode: 0,
        answers: hit.map((e) => ({ name: e.name, type: e.type, ttl: e.ttl, data: e.data })),
        authority: [],
        additional: [],
      });
      return;
    }
    // Start iterating from the closest cached delegation, or from the root hints.
    const start = closestKnownServers(s.dnsCache, qname) ?? { zone: '', server: recursive.rootHints[0]! };
    ctx.step({
      device: device.id,
      kind: 'dns-cache',
      layer: 7,
      ingress,
      frame,
      summary: `${device.label} has no cached answer for ${qname}: it starts resolving from ${start.zone ? `the ${start.zone} servers it already knows` : 'a root server'}`,
      decision: {
        rule: 'resolver-cache-miss',
        detail: start.zone
          ? `The resolver has no answer, but it cached the name servers for “${start.zone}” from an earlier lookup, so it can skip the levels above.`
          : `The resolver has no answer and no useful referral cached. It begins at the top of the DNS tree: one of the 13 root server addresses built into every resolver (“root hints”).`,
      },
    });
    const res: Resolution = {
      qname,
      qtype: q.type,
      client: { ip: ip.src, port: udp.srcPort, id: m.id },
      upstream: { id: 0, port: 0, server: start.server, zone: start.zone },
      hops: 0,
    };
    queryUpstream(ctx, device, res);
    return;
  }
  // Not a DNS server for this query: real servers would answer REFUSED; we drop it.
  ctx.step({
    device: device.id,
    kind: 'nic-drop',
    layer: 7,
    ingress,
    frame,
    summary: `${device.label} is not a DNS server for this query and ignores it`,
    decision: { rule: 'dns-refused', detail: 'No DNS service accepts this query.' },
  });
}

function closestKnownServers(cache: DnsCacheEntry[], qname: string): { zone: string; server: Ipv4 } | null {
  const ns = cache
    .filter((e) => e.type === 'NS' && inZone(qname, e.name))
    .sort((a, b) => b.name.length - a.name.length);
  for (const n of ns) {
    const glue = cache.find((e) => e.type === 'A' && e.name === norm(n.data));
    if (glue) return { zone: n.name, server: glue.data };
  }
  return null;
}

function queryUpstream(ctx: SimContext, device: DeviceSpec, res: Resolution) {
  const id = ctx.rng.int(0, 0xffff);
  // A fresh random source port per query (RFC 5452): with the random ID, ~32 bits an attacker must guess to spoof an answer.
  const port = ctx.rng.int(1024, 65535);
  const next: Resolution = { ...res, upstream: { ...res.upstream, id, port }, hops: res.hops + 1 };
  const s = hostState(ctx, device);
  setHost(ctx, device, {
    resolutions: [
      ...s.resolutions.filter((r) => r.client.id !== res.client.id || r.client.ip !== res.client.ip),
      next,
    ],
  });
  const q: DnsMessage = {
    kind: 'dns',
    id,
    qr: false,
    aa: false,
    rd: false,
    ra: false,
    rcode: 0,
    questions: [{ name: res.qname, type: res.qtype }],
    answers: [],
    authority: [],
    additional: [],
  };
  const udp: UdpDatagram = { kind: 'udp', srcPort: port, dstPort: DNS_PORT, data: [], app: q };
  sendIp(ctx, device, buildIp(ctx, device, myAddress(device), res.upstream.server, udp), res.hops > 0);
}

function handleUpstreamResponse(
  ctx: SimContext,
  device: DeviceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  udp: UdpDatagram,
  m: DnsMessage,
  ingress: string,
): boolean {
  const s = hostState(ctx, device);
  const res = s.resolutions.find(
    (r) => r.upstream.id === m.id && r.upstream.port === udp.dstPort && r.upstream.server === ip.src,
  );
  if (!res) return false;
  const changes = cacheRecords(ctx, device, [...m.answers, ...m.authority, ...m.additional]);
  const finish = (reply: Partial<DnsMessage>, summary: string, detail: string, rule: string) => {
    setHost(ctx, device, { resolutions: hostState(ctx, device).resolutions.filter((r) => r !== res) });
    ctx.step({
      device: device.id,
      kind: 'app-data',
      layer: 7,
      ingress,
      frame,
      summary,
      decision: { rule, detail },
      changes,
    });
    const base: DnsMessage = {
      kind: 'dns',
      id: res.client.id,
      qr: true,
      aa: false,
      rd: true,
      ra: true,
      rcode: 0,
      questions: [{ name: res.qname, type: res.qtype }],
      answers: [],
      authority: [],
      additional: [],
    };
    dnsReply(ctx, device, res.client.ip, res.client.port, DNS_PORT, { ...base, ...reply }, true);
  };
  const ans = m.answers.filter((r) => norm(r.name) === res.qname && r.type === res.qtype);
  if (ans.length) {
    finish(
      { answers: ans },
      `${device.label} gets the answer (${res.qname} = ${ans[0]!.data}), caches it, and replies to ${res.client.ip}`,
      `After ${res.hops} quer${res.hops === 1 ? 'y' : 'ies'} the authoritative server answered. The resolver caches every record it learned along the way (answers and referrals), then answers the original client using the client's own transaction ID.`,
      'resolver-answer',
    );
    return true;
  }
  if (m.rcode === 3) {
    finish(
      { rcode: 3 },
      `${device.label} learns ${res.qname} does not exist and tells ${res.client.ip}`,
      'The authoritative server returned NXDOMAIN; the resolver passes that on (and real resolvers cache negative answers too, RFC 2308).',
      'resolver-nxdomain',
    );
    return true;
  }
  const ns = m.authority.find((r) => r.type === 'NS');
  const glue = ns && m.additional.find((r) => r.type === 'A' && norm(r.name) === norm(ns.data));
  if (ns && glue && res.hops < 10) {
    ctx.step({
      device: device.id,
      kind: 'app-data',
      layer: 7,
      ingress,
      frame,
      summary: `Referral: ask the “${ns.name}” name servers — next query goes to ${ns.data} (${glue.data})`,
      decision: {
        rule: 'resolver-referral',
        detail: `${ip.src} did not have the answer but pointed one level further down the tree. The resolver caches the NS and glue records (so future lookups for anything under “${ns.name}” can start there) and asks ${glue.data}.`,
      },
      changes,
    });
    queryUpstream(ctx, device, {
      ...res,
      upstream: { ...res.upstream, server: glue.data, zone: norm(ns.name) },
    });
    return true;
  }
  finish(
    { rcode: 2 },
    `${device.label} cannot complete the lookup (SERVFAIL)`,
    'No answer and no usable referral.',
    'resolver-servfail',
  );
  return true;
}

export function handleUdp(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  udp: UdpDatagram,
) {
  if (handleQuic(ctx, device, ifc.id, frame, ip, udp)) return;
  const m = udp.app?.kind === 'dns' ? udp.app : null;
  if (m && m.qr) {
    if (handleDnsResponse(ctx, device, frame, ip, udp, m, ifc.id)) return;
    if (handleUpstreamResponse(ctx, device, frame, ip, udp, m, ifc.id)) return;
  }
  if (
    m &&
    !m.qr &&
    udp.dstPort === DNS_PORT &&
    (service(device, 'dns-recursive') || service(device, 'dns-authoritative'))
  ) {
    handleDnsQuery(ctx, device, frame, ip, udp, m, ifc.id);
    return;
  }
  ctx.step({
    device: device.id,
    kind: 'nic-drop',
    layer: 4,
    ingress: ifc.id,
    frame,
    summary: `${device.label} has nothing listening on UDP port ${udp.dstPort}: the datagram is discarded`,
    decision: {
      rule: 'udp-no-listener',
      detail: 'No application owns this port. A real host would usually send ICMP Port Unreachable.',
    },
  });
}

// ── TCP ──────────────────────────────────────────────────────────────────

function openConnection(ctx: SimContext, device: DeviceSpec, taskId: number) {
  const task = hostState(ctx, device).tasks.find((t) => t.id === taskId)!;
  if (task.http3) {
    startQuic(ctx, device, task);
    return;
  }
  const localPort = allocPort(ctx, device, task.srcPort);
  const iss = ctx.rng.int(0, 0xffffffff) >>> 0;
  const conn: TcpConn = {
    localPort,
    remoteIp: task.ip!,
    remotePort: task.port,
    state: 'SYN-SENT',
    role: 'client',
    iss,
    sndNxt: iss,
    rcvNxt: 0,
    taskId,
  };
  const change = setConn(ctx, device, conn);
  updateTask(ctx, device, taskId, { state: 'connecting', srcPort: localPort });
  ctx.step({
    device: device.id,
    kind: 'tcp',
    layer: 4,
    summary: `${device.label} opens a TCP connection from port ${localPort} to ${task.ip}:${task.port} — sends SYN (state SYN-SENT)`,
    decision: {
      rule: 'tcp-active-open',
      detail: `Step 1 of the three-way handshake. The OS picks an ephemeral source port (${localPort}) and a random initial sequence number (ISN ${iss}; Wireshark will show it as Seq=0). The SYN also advertises an MSS of ${TCP_MSS} bytes. Nothing can be sent to the application until the handshake completes.`,
    },
    changes: [change],
  });
  sendTcp(ctx, device, conn, { syn: true }, undefined, false);
}

function closeConn(ctx: SimContext, device: DeviceSpec, conn: TcpConn) {
  return setConn(ctx, device, null, conn);
}

function stateChange(
  ctx: SimContext,
  device: DeviceSpec,
  conn: TcpConn,
  state: TcpState,
  patch: Partial<TcpConn> = {},
) {
  const next = { ...conn, ...patch, state };
  return { conn: next, change: setConn(ctx, device, next, conn) };
}

/**
 * An ICMP Destination Unreachable that quotes one of our own TCP SYNs (the original IP header and the
 * first 8 bytes — the ports). For "administratively prohibited" and other hard errors during
 * connection set-up, the client gives up straight away instead of waiting for SYN retransmissions to
 * time out (RFC 1122 4.2.3.9; browsers report it as an error). Returns true if it was handled.
 */
export function tcpIcmpError(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  quoted: number[],
  text: string,
): boolean {
  if (quoted.length < 28 || quoted[9] !== 6) return false;
  const srcPort = (quoted[20]! << 8) | quoted[21]!;
  const dstPort = (quoted[22]! << 8) | quoted[23]!;
  const dst = quoted.slice(16, 20).join('.');
  const s = hostState(ctx, device);
  const conn = s.tcp.find(
    (c) =>
      c.localPort === srcPort && c.remoteIp === dst && c.remotePort === dstPort && c.state === 'SYN-SENT',
  );
  if (!conn) return false;
  const change = closeConn(ctx, device, conn);
  const task = conn.taskId !== undefined ? s.tasks.find((t) => t.id === conn.taskId) : undefined;
  if (task) updateTask(ctx, device, task.id, { state: 'failed' });
  const line = `TCP connect to ${dst}:${dstPort} failed: ${text.replace(/\.$/, '')} (from ${ip.src})`;
  printLine(ctx, device, line);
  ctx.step({
    device: device.id,
    ingress: ifc.id,
    frame,
    layer: 4,
    kind: 'complete',
    summary: `${device.label} receives an ICMP error from ${ip.src} for its SYN: ${text}`,
    decision: {
      rule: 'tcp-icmp-unreachable',
      detail: `The ICMP message quotes ${device.label}'s own SYN (ports ${srcPort} → ${dstPort}), so the TCP stack knows which connection failed and gives up at once — the browser shows an error rather than spinning until a timeout. The sender is ${ip.src}: the device that refused to forward the packet, not ${dst}.`,
    },
    changes: [change],
  });
  return true;
}

export function handleTcp(
  ctx: SimContext,
  device: DeviceSpec,
  ifc: InterfaceSpec,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  seg: TcpSegment,
) {
  const s = hostState(ctx, device);
  const conn = s.tcp.find(
    (c) => c.localPort === seg.dstPort && c.remoteIp === ip.src && c.remotePort === seg.srcPort,
  );
  const f = seg.flags;
  const len = appLength(seg.app);
  const base = { device: device.id, ingress: ifc.id, frame };

  if (!conn) {
    if (f.syn && !f.ack) {
      const listener = tcpListener(device, seg.dstPort);
      if (!listener) {
        ctx.step({
          ...base,
          layer: 4,
          kind: 'tcp',
          summary: `Nothing is listening on ${device.label} port ${seg.dstPort}: it refuses the connection with RST`,
          decision: {
            rule: 'tcp-refused',
            detail: `No application has a socket listening on TCP ${seg.dstPort}. The OS answers immediately with RST (reset), ACKing the SYN, which tells the client “connection refused”. (A firewall that silently drops the SYN would cause a timeout instead — a useful difference when troubleshooting.)`,
          },
        });
        const rst: TcpSegment = {
          kind: 'tcp',
          srcPort: seg.dstPort,
          dstPort: seg.srcPort,
          seq: 0,
          ack: (seg.seq + 1) >>> 0,
          flags: { rst: true, ack: true },
          window: 0,
        };
        sendIp(ctx, device, buildIp(ctx, device, myAddress(device), ip.src, rst));
        return;
      }
      const iss = ctx.rng.int(0, 0xffffffff) >>> 0;
      const c: TcpConn = {
        localPort: seg.dstPort,
        remoteIp: ip.src,
        remotePort: seg.srcPort,
        state: 'SYN-RECEIVED',
        role: 'server',
        iss,
        irs: seg.seq,
        sndNxt: iss,
        rcvNxt: (seg.seq + 1) >>> 0,
      };
      const change = setConn(ctx, device, c);
      ctx.step({
        ...base,
        layer: 4,
        kind: 'tcp',
        summary: `${device.label} accepts the SYN on port ${seg.dstPort} and replies SYN-ACK (state SYN-RECEIVED)`,
        decision: {
          rule: 'tcp-passive-open',
          detail: `Step 2 of the handshake. A ${listener.type === 'http' ? 'web server' : listener.type === 'tcp-listener' ? listener.name : 'service'} is listening on port ${seg.dstPort}. The server records the client’s ISN, chooses its own random ISN (${iss}), and sends SYN-ACK: SYN to synchronise its own sequence numbers, ACK = client ISN + 1 (the SYN consumes one sequence number).`,
        },
        changes: [change],
      });
      sendTcp(ctx, device, c, { syn: true, ack: true }, undefined, false);
      return;
    }
    ctx.step({
      ...base,
      layer: 4,
      kind: 'nic-drop',
      summary: `${device.label} has no connection matching this segment and discards it`,
      decision: { rule: 'tcp-no-conn', detail: 'No TCP connection matches this 4-tuple.' },
    });
    return;
  }

  // Track what the peer has sent.
  const peerAck = f.ack ? rel(seg.ack, conn.iss) : null;
  const task = conn.taskId !== undefined ? s.tasks.find((t) => t.id === conn.taskId) : undefined;

  if (f.rst) {
    const change = closeConn(ctx, device, conn);
    if (task) updateTask(ctx, device, task.id, { state: 'failed' });
    printLine(
      ctx,
      device,
      `TCP connect to ${conn.remoteIp}:${conn.remotePort} failed: connection refused (RST)`,
    );
    ctx.step({
      ...base,
      layer: 4,
      kind: 'complete',
      summary: `${device.label} receives RST: connection refused`,
      decision: {
        rule: 'tcp-rst-received',
        detail:
          'The other side reset the connection. The host was reachable, but nothing was listening on that port (or a device rejected the connection).',
      },
      changes: [change],
    });
    return;
  }

  switch (conn.state) {
    case 'SYN-SENT': {
      if (!(f.syn && f.ack && seg.ack === conn.sndNxt)) return;
      const { conn: est, change } = stateChange(ctx, device, conn, 'ESTABLISHED', {
        irs: seg.seq,
        rcvNxt: (seg.seq + 1) >>> 0,
      });
      ctx.step({
        ...base,
        layer: 4,
        kind: 'tcp',
        summary: `${device.label} receives SYN-ACK (Ack=${peerAck}) — connection ESTABLISHED; it sends the final ACK`,
        decision: {
          rule: 'tcp-established-client',
          detail: `The SYN-ACK acknowledges our SYN (Ack = our ISN + 1, shown as Ack=1). Step 3: ${device.label} acknowledges the server’s SYN (Ack = server ISN + 1). Both sides now know each other’s starting sequence numbers.`,
        },
        changes: [change],
      });
      const after = sendTcp(ctx, device, est, { ack: true });
      clientAfterConnect(ctx, device, after, task);
      return;
    }
    case 'SYN-RECEIVED': {
      if (!(f.ack && seg.ack === conn.sndNxt)) return;
      const { conn: est, change } = stateChange(ctx, device, conn, 'ESTABLISHED');
      ctx.step({
        ...base,
        layer: 4,
        kind: 'tcp',
        summary: `${device.label} receives the final ACK — connection ESTABLISHED`,
        decision: {
          rule: 'tcp-established-server',
          detail:
            'The three-way handshake is complete. Three segments, and no application data yet: this round trip is the cost of TCP’s reliability (and why HTTP/3 over QUIC works hard to avoid it).',
        },
        changes: [change],
      });
      if (len) serverReceiveData(ctx, device, est, seg, base);
      return;
    }
    case 'ESTABLISHED': {
      if (len && seg.seq === conn.rcvNxt) {
        if (conn.role === 'server') serverReceiveData(ctx, device, conn, seg, base);
        else clientReceiveData(ctx, device, conn, seg, base, task);
        return;
      }
      if (f.fin) {
        // Passive close (server side): ACK the FIN, then close too.
        const { conn: cw, change } = stateChange(ctx, device, conn, 'CLOSE-WAIT', {
          rcvNxt: (conn.rcvNxt + 1) >>> 0,
        });
        ctx.step({
          ...base,
          layer: 4,
          kind: 'tcp',
          summary: `${device.label} receives FIN — the client has finished (state CLOSE-WAIT)`,
          decision: {
            rule: 'tcp-fin-received',
            detail:
              'A FIN consumes one sequence number. The application is told the other side has finished sending; here it has nothing more to send, so it closes too.',
          },
          changes: [change],
        });
        const { conn: la, change: c2 } = stateChange(ctx, device, cw, 'LAST-ACK');
        ctx.step({
          device: device.id,
          layer: 4,
          kind: 'tcp',
          summary: `${device.label} sends its own FIN (combined with the ACK) — state LAST-ACK`,
          decision: {
            rule: 'tcp-passive-close',
            detail:
              'ACKing the client’s FIN and sending its own FIN in one segment (FIN, ACK) is common. Now it waits for the final ACK.',
          },
          changes: [c2],
        });
        sendTcp(ctx, device, la, { fin: true, ack: true });
        return;
      }
      if (f.ack)
        ctx.step({
          ...base,
          layer: 4,
          kind: 'tcp',
          summary: `${device.label} receives an ACK (Ack=${peerAck})`,
          decision: {
            rule: 'tcp-ack',
            detail: `Everything ${device.label} sent before relative byte ${peerAck} has arrived.`,
          },
        });
      return;
    }
    case 'FIN-WAIT-1':
    case 'FIN-WAIT-2': {
      const ackedFin = f.ack && seg.ack === conn.sndNxt;
      if (f.fin) {
        const { conn: tw, change } = stateChange(ctx, device, conn, 'TIME-WAIT', {
          rcvNxt: (conn.rcvNxt + 1) >>> 0,
        });
        ctx.step({
          ...base,
          layer: 4,
          kind: 'tcp',
          summary: `${device.label} receives the server’s FIN${ackedFin ? ' (which also ACKs its own FIN)' : ''} — sends the last ACK and enters TIME-WAIT`,
          decision: {
            rule: 'tcp-time-wait',
            detail:
              'The side that closed first waits in TIME-WAIT (2 × Maximum Segment Lifetime; 30 s–4 min depending on the OS) before forgetting the connection, so a lost final ACK can be re-sent and stray old segments cannot be mistaken for a new connection on the same ports. That is why busy clients show many TIME_WAIT entries in netstat.',
          },
          changes: [change],
        });
        sendTcp(ctx, device, tw, { ack: true });
        return;
      }
      if (ackedFin) {
        const { change } = stateChange(ctx, device, conn, 'FIN-WAIT-2');
        ctx.step({
          ...base,
          layer: 4,
          kind: 'tcp',
          summary: `${device.label}'s FIN is acknowledged (state FIN-WAIT-2)`,
          decision: {
            rule: 'tcp-fin-acked',
            detail: 'Waiting for the other side to close its half of the connection.',
          },
          changes: [change],
        });
      }
      return;
    }
    case 'LAST-ACK': {
      if (f.ack && seg.ack === conn.sndNxt) {
        const change = closeConn(ctx, device, conn);
        ctx.step({
          ...base,
          layer: 4,
          kind: 'tcp',
          summary: `${device.label} receives the last ACK — connection CLOSED`,
          decision: {
            rule: 'tcp-closed',
            detail:
              'Both directions are closed and acknowledged; the server forgets the connection immediately (only the side that closed first keeps TIME-WAIT).',
          },
          changes: [change],
        });
      }
      return;
    }
    default:
      return;
  }
}

function clientAfterConnect(ctx: SimContext, device: DeviceSpec, conn: TcpConn, task: AppTask | undefined) {
  if (!task) return;
  if (task.kind === 'tcp-connect') {
    printLine(ctx, device, `TCP connect to ${conn.remoteIp}:${conn.remotePort} succeeded`);
    updateTask(ctx, device, task.id, { state: 'done' });
    const { conn: fw, change } = stateChange(ctx, device, conn, 'FIN-WAIT-1');
    ctx.step({
      device: device.id,
      layer: 4,
      kind: 'tcp',
      summary: `${device.label}: port ${conn.remotePort} is open — it closes the connection straight away (FIN)`,
      decision: {
        rule: 'tcp-active-close',
        detail:
          'The handshake succeeded, which proves something is listening. A port check closes immediately — exactly what a port scanner does to map exposed services.',
      },
      changes: [change],
    });
    sendTcp(ctx, device, fw, { fin: true, ack: true });
    return;
  }
  const host = task.name ?? task.ip!;
  if (task.tls) {
    const hello: TlsMessage = {
      kind: 'tls',
      records: [
        {
          contentType: 'handshake',
          label: 'ClientHello',
          length: 512,
          encrypted: false,
          sni: host,
          alpn: ['h2', 'http/1.1'],
        },
      ],
    };
    const { conn: c2 } = stateChange(ctx, device, conn, conn.state, { tls: 'hello-sent' });
    ctx.step({
      device: device.id,
      kind: 'app-data',
      layer: 7,
      summary: `${device.label}'s browser starts TLS: ClientHello for ${host}`,
      decision: {
        rule: 'tls-client-hello',
        detail: `HTTPS = HTTP inside TLS. Before any HTTP can be sent, the two sides agree keys. The ClientHello offers TLS 1.3, cipher suites and a Diffie–Hellman key share — and names the site it wants (SNI: ${host}) and the protocols it speaks (ALPN: h2, http/1.1). It is sent in clear text.`,
      },
    });
    sendTcp(ctx, device, c2, { psh: true, ack: true }, hello);
    return;
  }
  const req: HttpMessage = {
    kind: 'http',
    startLine: `GET ${task.path ?? '/'} HTTP/1.1`,
    headers: [
      ['Host', host],
      ['User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'],
      ['Accept', 'text/html'],
      ['Connection', 'close'],
    ],
    body: '',
  };
  updateTask(ctx, device, task.id, { state: 'requesting' });
  ctx.step({
    device: device.id,
    kind: 'app-data',
    layer: 7,
    summary: `${device.label}'s browser sends “${req.startLine}” (Host: ${host})`,
    decision: {
      rule: 'http-request',
      detail: `Now the browser’s data can flow. The request is ${appLength(req)} bytes of text; TCP numbers them, so this segment has relative Seq=1 and the next will start at Seq=${1 + appLength(req)}. PSH asks the receiver to hand the data to the application straight away.`,
    },
  });
  sendTcp(ctx, device, conn, { psh: true, ack: true }, req);
}

function serverReceiveData(
  ctx: SimContext,
  device: DeviceSpec,
  conn: TcpConn,
  seg: TcpSegment,
  base: { device: string; ingress: string; frame: EthernetFrame },
) {
  const len = appLength(seg.app);
  const updated = { ...conn, rcvNxt: (conn.rcvNxt + len) >>> 0 };
  setConn(ctx, device, updated, conn);
  if (seg.app?.kind === 'tls') {
    serverTls(ctx, device, updated, seg.app, base, len);
    return;
  }
  const req = seg.app?.kind === 'http' ? seg.app : null;
  const http = service(device, 'http');
  if (!req || !http) {
    ctx.step({
      ...base,
      layer: 4,
      kind: 'tcp',
      summary: `${device.label} receives ${len} bytes`,
      decision: { rule: 'tcp-data', detail: 'Data delivered to the application.' },
    });
    return;
  }
  const host = req.headers.find(([k]) => k === 'Host')?.[1] ?? http.site ?? 'localhost';
  const body = `<!doctype html><html><head><title>${host}</title></head><body><h1>Hello from ${host}</h1></body></html>`;
  const res: HttpMessage = {
    kind: 'http',
    startLine: 'HTTP/1.1 200 OK',
    headers: [
      ['Content-Type', 'text/html; charset=utf-8'],
      ['Content-Length', String(body.length)],
      ['Server', 'nginx'],
      ['Connection', 'close'],
    ],
    body,
  };
  ctx.step({
    ...base,
    layer: 7,
    kind: 'app-data',
    summary: `${device.label}'s web server handles “${req.startLine}” for ${host} and returns 200 OK`,
    decision: {
      rule: 'http-response',
      detail: `The request (${len} bytes) is delivered to the web server, which builds the response. Its TCP segment acknowledges the request (Ack = 1 + ${len}): the ACK rides along with the data instead of being sent separately (a “delayed ACK”).`,
    },
  });
  sendTcp(ctx, device, updated, { psh: true, ack: true }, res);
}

function clientReceiveData(
  ctx: SimContext,
  device: DeviceSpec,
  conn: TcpConn,
  seg: TcpSegment,
  base: { device: string; ingress: string; frame: EthernetFrame },
  task: AppTask | undefined,
) {
  const len = appLength(seg.app);
  const updated = { ...conn, rcvNxt: (conn.rcvNxt + len) >>> 0 };
  setConn(ctx, device, updated, conn);
  if (seg.app?.kind === 'tls' && updated.tls === 'hello-sent') {
    clientTlsHandshake(ctx, device, updated, base, task);
    return;
  }
  const tlsInner = seg.app?.kind === 'tls' ? seg.app.records.find((r) => r.inner)?.inner : undefined;
  const res = seg.app?.kind === 'http' ? seg.app : (tlsInner ?? null);
  if (res && task) {
    printLine(
      ctx,
      device,
      `${responseStatus(res)} — ${res.body.length} bytes of text/html from ${task.tls ? 'https://' : ''}${task.name ?? task.ip}${task.tls ? ' (TLS 1.3, HTTP/2)' : ''}`,
    );
    updateTask(ctx, device, task.id, { state: 'done' });
  }
  ctx.step({
    ...base,
    layer: 7,
    kind: 'complete',
    summary: `${device.label}'s browser receives “${res ? responseStatus(res) : `${len} bytes`}” and renders the page`,
    decision: {
      rule: 'http-received',
      detail: task?.tls
        ? `The encrypted response is decrypted and checked (any tampering would make decryption fail), then the browser renders the page. Real browsers keep the connection open for more requests; here it is closed so you can see the end of the TCP conversation (a TLS close_notify alert is omitted for brevity).`
        : `The response arrived in one segment (${len} bytes; a large page would be split into many MSS-sized segments). The browser renders it. It asked for “Connection: close”, so it now closes its side of the connection.`,
    },
  });
  const { conn: fw, change } = stateChange(ctx, device, updated, 'FIN-WAIT-1');
  ctx.step({
    device: device.id,
    layer: 4,
    kind: 'tcp',
    summary: `${device.label} closes the connection: FIN, ACK (state FIN-WAIT-1)`,
    decision: {
      rule: 'tcp-active-close',
      detail: `This segment ACKs the response (Ack = server ISN + 1 + ${len}) and carries FIN: “I have finished sending.” TCP closes each direction separately.`,
    },
    changes: [change],
  });
  sendTcp(ctx, device, fw, { fin: true, ack: true });
}

// ── HTTPS: TLS 1.3 over TCP ──────────────────────────────────────────────

function responseStatus(m: HttpMessage): string {
  return m.startLine.startsWith(':status')
    ? `HTTP/2 ${m.startLine.split(' ')[1]} OK`
    : m.startLine.replace(/^HTTP\/3 /, 'HTTP/3 ');
}

function h2Request(host: string, path: string, version: 'HTTP/2' | 'HTTP/3'): HttpMessage {
  return {
    kind: 'http',
    startLine: `GET ${path} (${version} HEADERS frame)`,
    headers: [
      [':method', 'GET'],
      [':scheme', 'https'],
      [':authority', host],
      [':path', path],
      ['user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'],
    ],
    body: '',
  };
}

function h2Response(host: string, version: 'HTTP/2' | 'HTTP/3'): HttpMessage {
  const body = `<!doctype html><html><head><title>${host}</title></head><body><h1>Hello from ${host}</h1></body></html>`;
  return {
    kind: 'http',
    startLine:
      version === 'HTTP/2' ? ':status 200 (HTTP/2 HEADERS + DATA)' : 'HTTP/3 200 (HEADERS + DATA frames)',
    headers: [
      [':status', '200'],
      ['content-type', 'text/html; charset=utf-8'],
      ['content-length', String(body.length)],
      ['server', 'nginx'],
    ],
    body,
  };
}

/** AEAD overhead: 1 byte inner content type + 16-byte authentication tag. */
const AEAD = 17;

function serverTls(
  ctx: SimContext,
  device: DeviceSpec,
  conn: TcpConn,
  m: TlsMessage,
  base: { device: string; ingress: string; frame: EthernetFrame },
  len: number,
) {
  const https = service(device, 'https');
  const hello = m.records.find((r) => r.label === 'ClientHello');
  if (hello) {
    const site = hello.sni ?? https?.site ?? 'unknown';
    ctx.step({
      ...base,
      layer: 7,
      kind: 'app-data',
      summary: `${device.label} answers with ServerHello and its encrypted certificate for ${site}`,
      decision: {
        rule: 'tls-server-hello',
        detail: `The server reads the SNI (${site}) to choose which certificate to present, accepts TLS 1.3 and h2 (HTTP/2) from the ALPN list, and sends its own key share in the ServerHello. Both sides can now compute the same secret keys, so the rest of the server's flight — its certificate chain, a signature proving it holds the private key, and Finished — is already encrypted. One round trip completes the TLS 1.3 handshake.`,
      },
    });
    const flight: TlsMessage = {
      kind: 'tls',
      records: [
        { contentType: 'handshake', label: 'ServerHello', length: 122, encrypted: false, alpn: ['h2'] },
        { contentType: 'change_cipher_spec', label: 'ChangeCipherSpec', length: 1, encrypted: false },
        {
          contentType: 'application_data',
          label: 'EncryptedExtensions, Certificate, CertificateVerify, Finished',
          length: 1080,
          encrypted: true,
        },
      ],
    };
    sendTcp(ctx, device, { ...conn, tls: 'established' }, { psh: true, ack: true }, flight);
    return;
  }
  const req = m.records.find((r) => r.inner)?.inner;
  if (!req) {
    ctx.step({
      ...base,
      layer: 4,
      kind: 'tcp',
      summary: `${device.label} receives ${len} bytes of TLS`,
      decision: { rule: 'tls-data', detail: 'Encrypted TLS records.' },
    });
    return;
  }
  const host = req.headers.find(([k]) => k === ':authority')?.[1] ?? https?.site ?? 'localhost';
  const res = h2Response(host, 'HTTP/2');
  ctx.step({
    ...base,
    layer: 7,
    kind: 'app-data',
    summary: `${device.label} decrypts the request (GET ${req.headers.find(([k]) => k === ':path')?.[1] ?? '/'} for ${host}) and returns 200 — encrypted`,
    decision: {
      rule: 'http-response',
      detail: `The client's Finished message proves it derived the same keys; the next record holds the HTTP/2 request. The server decrypts it, builds the response and encrypts it. Anyone in between saw only TLS “Application Data” records of a certain size — not the path, the headers, cookies or the page.`,
    },
  });
  sendTcp(
    ctx,
    device,
    conn,
    { psh: true, ack: true },
    {
      kind: 'tls',
      records: [
        {
          contentType: 'application_data',
          label: 'HTTP/2 response',
          length: appLength(res) + AEAD,
          encrypted: true,
          inner: res,
        },
      ],
    },
  );
}

function clientTlsHandshake(
  ctx: SimContext,
  device: DeviceSpec,
  conn: TcpConn,
  base: { device: string; ingress: string; frame: EthernetFrame },
  task: AppTask | undefined,
) {
  const host = task?.name ?? task?.ip ?? conn.remoteIp;
  const { conn: c2, change } = stateChange(ctx, device, conn, conn.state, { tls: 'established' });
  ctx.step({
    ...base,
    layer: 7,
    kind: 'app-data',
    summary: `${device.label} verifies the certificate for ${host} — TLS established; it sends Finished and the encrypted request`,
    decision: {
      rule: 'tls-established-client',
      detail: `The browser derives the keys from the two key shares, decrypts the server's flight, and checks that the certificate is valid for ${host}, unexpired, and chains up to a root CA it trusts, and that the signature and Finished MAC verify. Then it sends its own Finished and — in the same flight — the HTTP/2 request, encrypted. TLS 1.3 needs just one round trip before application data flows.`,
    },
    changes: [change],
  });
  const req = h2Request(host, task?.path ?? '/', 'HTTP/2');
  const flight: TlsMessage = {
    kind: 'tls',
    records: [
      { contentType: 'change_cipher_spec', label: 'ChangeCipherSpec', length: 1, encrypted: false },
      { contentType: 'application_data', label: 'Finished', length: 53, encrypted: true },
      {
        contentType: 'application_data',
        label: 'HTTP/2 request',
        length: appLength(req) + AEAD,
        encrypted: true,
        inner: req,
      },
    ],
  };
  if (task) updateTask(ctx, device, task.id, { state: 'requesting' });
  sendTcp(ctx, device, c2, { psh: true, ack: true }, flight);
}

// ── HTTP/3 over QUIC (UDP 443) ───────────────────────────────────────────

const quicState = (ctx: SimContext, device: DeviceSpec) => hostState(ctx, device).quic;

function setQuic(ctx: SimContext, device: DeviceSpec, conn: QuicConn, old?: QuicConn) {
  const others = quicState(ctx, device).filter((q) => q !== old);
  setHost(ctx, device, { quic: [...others, conn] });
}

function sendQuic(ctx: SimContext, device: DeviceSpec, conn: QuicConn, packets: QuicPacket[], quiet = true) {
  const app: QuicDatagram = { kind: 'quic', dcid: conn.dcid, packets };
  const udp: UdpDatagram = { kind: 'udp', srcPort: conn.localPort, dstPort: conn.remotePort, data: [], app };
  sendIp(ctx, device, buildIp(ctx, device, myAddress(device), conn.remoteIp, udp), quiet);
}

function startQuic(ctx: SimContext, device: DeviceSpec, task: AppTask) {
  const localPort = allocPort(ctx, device, task.srcPort);
  const dcid =
    ctx.rng.int(0, 0xffffffff).toString(16).padStart(8, '0') +
    ctx.rng.int(0, 0xffffffff).toString(16).padStart(8, '0');
  const conn: QuicConn = {
    localPort,
    remoteIp: task.ip!,
    remotePort: task.port,
    role: 'client',
    stage: 'initial-sent',
    dcid,
    taskId: task.id,
  };
  setQuic(ctx, device, conn);
  updateTask(ctx, device, task.id, { state: 'connecting', srcPort: localPort });
  const host = task.name ?? task.ip!;
  ctx.step({
    device: device.id,
    kind: 'app-data',
    layer: 7,
    summary: `${device.label}'s browser opens a QUIC connection to ${task.ip}:443 — one Initial packet carries the TLS ClientHello`,
    decision: {
      rule: 'quic-initial',
      detail: `HTTP/3 runs over QUIC, which runs over UDP. There is no TCP handshake: the very first datagram already carries the TLS 1.3 ClientHello (SNI ${host}, ALPN h3), so transport and encryption are set up together. The datagram is padded to 1200 bytes, as QUIC requires, so a spoofed small request cannot trigger a large reply (an amplification attack).`,
    },
  });
  sendQuic(
    ctx,
    device,
    conn,
    [{ type: 'Initial', frames: ['CRYPTO (ClientHello)', 'PADDING'], length: 1200, sni: host, alpn: ['h3'] }],
    false,
  );
}

/** Returns true if the datagram was QUIC and has been handled. */
export function handleQuic(
  ctx: SimContext,
  device: DeviceSpec,
  ifcId: string,
  frame: EthernetFrame,
  ip: Ipv4Packet,
  udp: UdpDatagram,
): boolean {
  const q = udp.app?.kind === 'quic' ? udp.app : null;
  if (!q) return false;
  const base = { device: device.id, ingress: ifcId, frame };
  const existing = quicState(ctx, device).find(
    (c) => c.remoteIp === ip.src && c.remotePort === udp.srcPort && c.localPort === udp.dstPort,
  );
  const https = service(device, 'https');

  if (!existing) {
    const hello = q.packets.find((p) => p.type === 'Initial' && p.sni);
    if (!hello || !https?.http3 || udp.dstPort !== 443) return false;
    const conn: QuicConn = {
      localPort: udp.dstPort,
      remoteIp: ip.src,
      remotePort: udp.srcPort,
      role: 'server',
      stage: 'handshake',
      dcid: q.dcid,
    };
    setQuic(ctx, device, conn);
    ctx.step({
      ...base,
      layer: 7,
      kind: 'app-data',
      summary: `${device.label} accepts the QUIC connection and replies with its handshake in one datagram`,
      decision: {
        rule: 'quic-server-hello',
        detail: `The server's reply coalesces two QUIC packets: an Initial packet with the ServerHello, and a Handshake packet with its encrypted certificate, CertificateVerify and Finished — the same TLS 1.3 messages as over TCP, carried in QUIC CRYPTO frames.`,
      },
    });
    sendQuic(
      ctx,
      device,
      conn,
      [
        { type: 'Initial', frames: ['ACK', 'CRYPTO (ServerHello)'], length: 140, alpn: ['h3'] },
        {
          type: 'Handshake',
          frames: ['CRYPTO (EncryptedExtensions, Certificate, CertificateVerify, Finished)'],
          length: 1060,
        },
      ],
      false,
    );
    return true;
  }

  const conn = existing;
  if (conn.role === 'client' && conn.stage === 'initial-sent') {
    const task = hostState(ctx, device).tasks.find((t) => t.id === conn.taskId);
    const host = task?.name ?? task?.ip ?? ip.src;
    setQuic(ctx, device, { ...conn, stage: 'established' }, conn);
    ctx.step({
      ...base,
      layer: 7,
      kind: 'app-data',
      summary: `${device.label} verifies the certificate — QUIC established after one round trip; the HTTP/3 request goes in the same datagram`,
      decision: {
        rule: 'quic-established',
        detail: `Compare HTTPS over TCP: there, one round trip for the TCP handshake was followed by one for TLS before the request could leave. QUIC combines them, so the request is sent after a single round trip (and with 0-RTT resumption on a repeat visit, immediately). The browser acknowledges the server's packets, sends its Finished, and the GET in a 1-RTT packet — all coalesced in one datagram.`,
      },
    });
    const req = h2Request(host, task?.path ?? '/', 'HTTP/3');
    if (task) updateTask(ctx, device, task.id, { state: 'requesting' });
    sendQuic(ctx, device, { ...conn, stage: 'established' }, [
      { type: 'Initial', frames: ['ACK'], length: 60 },
      { type: 'Handshake', frames: ['ACK', 'CRYPTO (Finished)'], length: 90 },
      { type: '1-RTT', frames: ['STREAM 0 (HTTP/3 HEADERS: GET)'], length: appLength(req) + 30, inner: req },
    ]);
    return true;
  }

  if (conn.role === 'server') {
    const req = q.packets.find((p) => p.inner)?.inner;
    if (!req) return true; // acknowledgements only
    const host = req.headers.find(([k]) => k === ':authority')?.[1] ?? https?.site ?? 'localhost';
    const res = h2Response(host, 'HTTP/3');
    setQuic(ctx, device, { ...conn, stage: 'established' }, conn);
    ctx.step({
      ...base,
      layer: 7,
      kind: 'app-data',
      summary: `${device.label} decrypts the HTTP/3 request and sends the page in a 1-RTT packet`,
      decision: {
        rule: 'http-response',
        detail:
          'The handshake is confirmed (HANDSHAKE_DONE), and the response travels in a STREAM frame. Each HTTP/3 request uses its own QUIC stream, so one lost packet only delays that stream — unlike TCP, where a loss stalls everything behind it (head-of-line blocking).',
      },
    });
    sendQuic(ctx, device, conn, [
      {
        type: '1-RTT',
        frames: ['ACK', 'HANDSHAKE_DONE', 'STREAM 0 (HTTP/3 HEADERS + DATA: 200)'],
        length: appLength(res) + 30,
        inner: res,
      },
    ]);
    return true;
  }

  // Client receives the response.
  const res = q.packets.find((p) => p.inner)?.inner;
  const task = hostState(ctx, device).tasks.find((t) => t.id === conn.taskId);
  if (res && task && task.state !== 'done') {
    printLine(
      ctx,
      device,
      `HTTP/3 200 — ${res.body.length} bytes of text/html from https://${task.name ?? task.ip} (QUIC, TLS 1.3)`,
    );
    updateTask(ctx, device, task.id, { state: 'done' });
    ctx.step({
      ...base,
      layer: 7,
      kind: 'complete',
      summary: `${device.label}'s browser receives HTTP/3 200 and renders the page`,
      decision: {
        rule: 'http-received',
        detail:
          'The page arrived over QUIC. The browser acknowledges it; the connection stays open for further requests and closes itself after an idle timeout — there is no FIN/TIME-WAIT dance in QUIC.',
      },
    });
    sendQuic(ctx, device, conn, [{ type: '1-RTT', frames: ['ACK'], length: 40 }]);
  }
  return true;
}
