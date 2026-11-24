import { describe, expect, it } from 'vitest';
import {
  authoritativeLookupForTest,
  dissectFrame,
  findStep,
  internetChecksumForTest,
  ipToBytes,
  packetRows,
  runScenario,
  type DnsMessage,
  type HostState,
  type Ipv4Packet,
  type RouterState,
  type TcpSegment,
  type UdpDatagram,
} from './test-helpers';
import { dnsResolution } from './dns-resolution';
import { natPat } from './nat-pat';
import { tcpWeb } from './tcp-web';

const finalState = (r: ReturnType<typeof runScenario>) => r.trace.steps.at(-1)!.state;
const host = (r: ReturnType<typeof runScenario>, id: string) => finalState(r)[id] as HostState;
const router = (r: ReturnType<typeof runScenario>, id: string) => finalState(r)[id] as RouterState;

describe('TCP: a connection start to finish', () => {
  const r = runScenario(tcpWeb);
  // Packets as seen arriving at WEB1 or PC-A (one row per link; keep the hosts' own transmissions).
  const rows = packetRows(r.trace).filter((x) => x.where.startsWith('PC-A') || x.where.startsWith('WEB1'));
  const infos = rows.map((x) => `${x.protocol} ${x.info}`);

  it('shows the exact Wireshark-style sequence with relative numbers', () => {
    const port = (rows.find((x) => x.protocol === 'TCP')!.info.match(/^(\d+)/) ?? [])[1];
    const tcpLines = infos.filter((i) => i.startsWith('TCP') || i.startsWith('HTTP'));
    expect(tcpLines).toEqual([
      `TCP ${port} → 80 [SYN] Seq=0 Win=64240 Len=0 MSS=1460`,
      `TCP 80 → ${port} [SYN, ACK] Seq=0 Ack=1 Win=64240 Len=0 MSS=1460`,
      `TCP ${port} → 80 [ACK] Seq=1 Ack=1 Win=64240 Len=0`,
      'HTTP GET / HTTP/1.1',
      'HTTP HTTP/1.1 200 OK (text/html)',
      `TCP ${port} → 80 [FIN, ACK] Seq=133 Ack=230 Win=64240 Len=0`,
      `TCP 80 → ${port} [FIN, ACK] Seq=230 Ack=134 Win=64240 Len=0`,
      `TCP ${port} → 80 [ACK] Seq=134 Ack=231 Win=64240 Len=0`,
    ]);
  });

  it('sequence numbers advance by data length plus one for SYN and FIN', () => {
    const segs = rows
      .filter((x) => x.where.startsWith('PC-A') && x.transmission.frame.payload.kind === 'ipv4')
      .map((x) => (x.transmission.frame.payload as Ipv4Packet).payload as TcpSegment)
      .filter((s) => s.kind === 'tcp');
    const iss = segs[0]!.seq;
    const get = segs.find((s) => s.app)!;
    expect(get.seq).toBe((iss + 1) >>> 0); // SYN consumed one number
    const fin = segs.find((s) => s.flags.fin)!;
    expect(fin.seq - get.seq).toBe(132); // request length
  });

  it('leaves the client in TIME-WAIT and the server closed', () => {
    expect(host(r, 'PC-A').tcp.map((c) => c.state)).toEqual(['TIME-WAIT']);
    expect(host(r, 'WEB1').tcp).toEqual([]);
    expect(host(r, 'PC-A').console).toEqual(['HTTP/1.1 200 OK — 115 bytes of text/html from 192.168.10.80']);
  });

  it('TCP checksums are correct on the wire', () => {
    for (const row of rows) {
      const ip = row.transmission.frame.payload as Ipv4Packet;
      if (ip.kind !== 'ipv4' || ip.payload.kind !== 'tcp') continue;
      const bytes = dissectFrame(row.transmission.frame).bytes;
      const seg = bytes.slice(
        34,
        14 +
          20 +
          (bytes[46]! >> 4) * 4 +
          (dissectFrame(row.transmission.frame).layers.find((l) => l.id === 'http')?.length ?? 0),
      );
      const pseudo = [
        ...ipToBytes(ip.src),
        ...ipToBytes(ip.dst),
        0,
        6,
        (seg.length >> 8) & 0xff,
        seg.length & 0xff,
      ];
      expect(internetChecksumForTest([...pseudo, ...seg])).toBe(0);
    }
  });

  it('a closed port is refused with RST', () => {
    const c = runScenario(tcpWeb, 'port-closed');
    const rst = findStep(c.trace, { kind: 'transmit', device: 'WEB1', pdu: 'tcp-rst' })!;
    const seg = (rst.frame!.payload as Ipv4Packet).payload as TcpSegment;
    expect(seg.flags).toEqual({ rst: true, ack: true });
    expect(host(c, 'PC-A').console[0]).toMatch(/connection refused/);
    expect(host(c, 'PC-A').tcp).toEqual([]);
  });
});

describe('DNS: iterative resolution', () => {
  const r = runScenario(dnsResolution);
  const queriesFromRes1 = r.trace.steps.filter(
    (s) =>
      s.device === 'RES1' &&
      s.kind === 'transmit' &&
      s.frame?.payload.kind === 'ipv4' &&
      (s.frame.payload.payload as UdpDatagram).app?.kind === 'dns' &&
      !((s.frame.payload.payload as UdpDatagram).app as DnsMessage).qr,
  );

  it('walks root → .com → example.com with recursion-desired cleared', () => {
    const asked = queriesFromRes1.map((s) => (s.frame!.payload as Ipv4Packet).dst);
    expect(asked).toEqual(['198.51.100.10', '198.51.100.20', '198.51.100.30']);
    for (const s of queriesFromRes1)
      expect(((s.frame!.payload as Ipv4Packet).payload as UdpDatagram).app).toMatchObject({ rd: false });
  });

  it('uses a different random source port for every upstream query', () => {
    const ports = queriesFromRes1.map(
      (s) => ((s.frame!.payload as Ipv4Packet).payload as UdpDatagram).srcPort,
    );
    expect(new Set(ports).size).toBe(3);
  });

  it('caches answers and referrals, and the client gets a non-authoritative answer', () => {
    const cache = host(r, 'RES1').dnsCache.map((e) => `${e.name} ${e.type} ${e.data}`);
    expect(cache).toEqual(
      expect.arrayContaining([
        'com NS a.gtld-servers.net',
        'a.gtld-servers.net A 198.51.100.20',
        'example.com NS ns1.example.com',
        'www.example.com A 198.51.100.80',
      ]),
    );
    expect(host(r, 'PC-A').console).toEqual([
      'Name: www.example.com  Address: 198.51.100.80  (Non-authoritative answer)',
    ]);
    expect(host(r, 'PC-A').dnsCache.map((e) => e.name)).toEqual(['www.example.com']);
  });

  it('a warm resolver answers without any internet traffic', () => {
    const c = runScenario(dnsResolution, 'resolver-cached');
    // R1 sees PC-A's ARP broadcast on the LAN, but nothing is routed beyond the office.
    expect(c.trace.steps.some((s) => ['ISP1', 'NET', 'ROOT', 'TLD', 'AUTH'].includes(s.device))).toBe(false);
    expect(c.trace.steps.some((s) => s.device === 'R1' && s.kind === 'route-lookup')).toBe(false);
  });

  it('a resolver that knows .com skips the root', () => {
    const c = runScenario(dnsResolution, 'com-cached');
    const dsts = c.trace.steps
      .filter(
        (s) =>
          s.device === 'RES1' &&
          s.kind === 'transmit' &&
          (s.frame?.payload as Ipv4Packet)?.dst?.startsWith('198.51.100'),
      )
      .map((s) => (s.frame!.payload as Ipv4Packet).dst);
    expect(dsts).toEqual(['198.51.100.20', '198.51.100.30']);
  });

  it('NXDOMAIN is reported', () => {
    const c = runScenario(dnsResolution, 'nxdomain');
    expect(host(c, 'PC-A').console).toEqual([
      "*** 192.168.10.53 can't find nope.example.com: Non-existent domain",
    ]);
  });

  it('authoritative logic: answer, referral with glue, NXDOMAIN', () => {
    const zone = [
      { name: 'example.com', type: 'NS' as const, ttl: 1, data: 'ns1.example.com' },
      { name: 'sub.example.com', type: 'NS' as const, ttl: 1, data: 'ns.sub.example.com' },
      { name: 'ns.sub.example.com', type: 'A' as const, ttl: 1, data: '192.0.2.5' },
      { name: 'www.example.com', type: 'A' as const, ttl: 1, data: '192.0.2.80' },
    ];
    expect(authoritativeLookupForTest('example.com', zone, 'www.example.com', 'A')).toMatchObject({
      aa: true,
      rcode: 0,
      answers: [{ data: '192.0.2.80' }],
    });
    expect(authoritativeLookupForTest('example.com', zone, 'a.sub.example.com', 'A')).toMatchObject({
      aa: false,
      authority: [{ data: 'ns.sub.example.com' }],
      additional: [{ data: '192.0.2.5' }],
    });
    expect(authoritativeLookupForTest('example.com', zone, 'nope.example.com', 'A')).toMatchObject({
      aa: true,
      rcode: 3,
    });
  });
});

describe('NAT/PAT', () => {
  const r = runScenario(natPat);

  it('the server only ever sees the public address', () => {
    const atWeb = packetRows(r.trace).filter(
      (x) => x.transmission.to.device === 'WEB1' && x.protocol !== 'ARP',
    );
    expect(new Set(atWeb.map((x) => x.source))).toEqual(new Set(['203.0.113.2']));
  });

  it('keeps PC-A’s port, renumbers PC-B’s clashing port', () => {
    const nat = router(r, 'R1').nat.map((e) => `${e.proto} ${e.insideLocal} ${e.insideGlobal}`);
    expect(nat).toEqual([
      'tcp 192.168.10.10:50000 203.0.113.2:50000',
      'tcp 192.168.10.20:50000 203.0.113.2:1024',
    ]);
    expect(host(r, 'PC-A').console[0]).toMatch(/200 OK/);
    expect(host(r, 'PC-B').console[0]).toMatch(/200 OK/);
  });

  it('inside hosts never see the translation', () => {
    const atPcB = packetRows(r.trace).filter(
      (x) => x.transmission.to.device === 'PC-B' && x.protocol !== 'ARP',
    );
    for (const row of atPcB) expect((row.transmission.frame.payload as Ipv4Packet).dst).toBe('192.168.10.20');
  });

  it('with random ports, no renumbering is needed', () => {
    const c = runScenario(natPat, 'random-ports');
    for (const e of router(c, 'R1').nat)
      expect(e.insideLocal.split(':')[1]).toBe(e.insideGlobal.split(':')[1]);
  });

  it('unsolicited inbound connections are refused by the router itself', () => {
    const c = runScenario(natPat, 'inbound');
    expect(host(c, 'EXT1').console).toEqual([
      'TCP connect to 203.0.113.2:3389 failed: connection refused (RST)',
    ]);
    expect(c.trace.steps.some((s) => s.device === 'PC-A' || s.device === 'PC-B')).toBe(false);
  });

  it('a static port forward exposes the inside host', () => {
    const c = runScenario(natPat, 'port-forward');
    expect(host(c, 'EXT1').console).toEqual(['TCP connect to 203.0.113.2:3389 succeeded']);
    expect(findStep(c.trace, { kind: 'tcp', device: 'PC-B', rule: 'tcp-passive-open' })).toBeDefined();
    expect(router(c, 'R1').nat.find((e) => e.type === 'static')).toMatchObject({
      insideGlobal: '203.0.113.2:3389',
      insideLocal: '192.168.10.20:3389',
    });
  });
});
