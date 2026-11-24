import { describe, expect, it } from 'vitest';
import {
  appLengthForTest,
  dissectFrame,
  packetRows,
  runScenario,
  type HostState,
  type Ipv4Packet,
  type TcpSegment,
  type UdpDatagram,
} from './test-helpers';
import { webRequestJourney } from './web-journey';

const finalState = (r: ReturnType<typeof runScenario>) => r.trace.steps.at(-1)!.state;
const host = (r: ReturnType<typeof runScenario>, id: string) => finalState(r)[id] as HostState;
/** Rows for frames delivered to the laptop or the web server (one per conversation message). */
const endRows = (r: ReturnType<typeof runScenario>) =>
  packetRows(r.trace).filter((x) => ['LAPTOP', 'WEB'].includes(x.transmission.to.device));

describe('web request journey: HTTPS over TCP (default)', () => {
  const r = runScenario(webRequestJourney);
  const rows = endRows(r);

  it('runs DNS, then TCP, then TLS 1.3, then HTTP/2, then closes', () => {
    const lines = rows
      .filter((x) => x.protocol !== 'ARP')
      .map((x) => `${x.protocol} ${x.info.replace(/\b5\d{4}\b/g, 'P')}`);
    expect(lines).toEqual([
      expect.stringMatching(/^DNS Standard query response .* A 192\.0\.2\.80$/),
      'TCP P → 443 [SYN] Seq=0 Win=64240 Len=0 MSS=1460',
      'TCP 443 → P [SYN, ACK] Seq=0 Ack=1 Win=64240 Len=0 MSS=1460',
      'TCP P → 443 [ACK] Seq=1 Ack=1 Win=64240 Len=0',
      'TLSv1.3 Client Hello (SNI=www.example.com)',
      'TLSv1.3 Server Hello, Change Cipher Spec, Application Data',
      'TLSv1.3 Change Cipher Spec, Application Data, Application Data',
      'TLSv1.3 Application Data',
      expect.stringMatching(/^TCP P → 443 \[FIN, ACK\]/),
      expect.stringMatching(/^TCP 443 → P \[FIN, ACK\]/),
      expect.stringMatching(/^TCP P → 443 \[ACK\]/),
    ]);
  });

  it('every frame fits in a standard Ethernet frame, and the TLS layer ends where the IP packet ends', () => {
    for (const row of packetRows(r.trace)) expect(row.length).toBeLessThanOrEqual(1514);
    for (const row of rows) {
      const ip = row.transmission.frame.payload as Ipv4Packet;
      if (ip.kind !== 'ipv4' || ip.payload.kind !== 'tcp' || !ip.payload.app) continue;
      const d = dissectFrame(row.transmission.frame);
      const tls = d.layers.find((l) => l.id === 'tls')!;
      expect(tls.length).toBe(appLengthForTest(ip.payload.app));
      expect(d.captureLength).toBe(tls.offset + tls.length);
    }
  });

  it('the SNI is visible in clear text in the ClientHello bytes', () => {
    const hello = rows.find((x) => x.info.startsWith('Client Hello'))!;
    const text = String.fromCharCode(...dissectFrame(hello.transmission.frame).bytes);
    expect(text).toContain('www.example.com');
  });

  it('the HTTP request and response are never on the wire in clear text', () => {
    for (const row of packetRows(r.trace)) {
      const text = String.fromCharCode(...dissectFrame(row.transmission.frame).bytes);
      expect(text).not.toMatch(/GET \/|200 OK|<html/);
    }
  });

  it('the server sees only the home’s public address', () => {
    const atWeb = rows.filter((x) => x.transmission.to.device === 'WEB' && x.protocol !== 'ARP');
    expect(new Set(atWeb.map((x) => x.source))).toEqual(new Set(['203.0.113.2']));
  });

  it('the browser renders the page and the resolver caches the answer', () => {
    expect(host(r, 'LAPTOP').console).toEqual([
      'HTTP/2 200 OK — 119 bytes of text/html from https://www.example.com (TLS 1.3, HTTP/2)',
    ]);
    expect(host(r, 'RES').dnsCache.map((e) => `${e.name} ${e.data}`)).toContain('www.example.com 192.0.2.80');
    expect(host(r, 'LAPTOP').tcp.map((c) => c.state)).toEqual(['TIME-WAIT']);
  });

  it('with .com cached, the resolver never asks the root', () => {
    // ROOT still sees ARP broadcasts flooded on its segment, but it never answers a query.
    expect(r.trace.steps.some((s) => s.device === 'ROOT' && s.kind === 'app-data')).toBe(false);
  });
});

describe('web request journey: what-ifs', () => {
  it('cold caches walk root → .com → example.com', () => {
    const c = runScenario(webRequestJourney, 'cold-caches');
    const asked = c.trace.steps
      .filter(
        (s) =>
          s.device === 'RES' && s.kind === 'transmit' && (s.frame?.payload as Ipv4Packet)?.kind === 'ipv4',
      )
      .map((s) => (s.frame!.payload as Ipv4Packet).dst)
      .filter((d) => d.startsWith('198.51.100.1'));
    expect(asked).toEqual(['198.51.100.130', '198.51.100.140', '198.51.100.150']);
  });

  it('warm caches send no DNS at all', () => {
    const c = runScenario(webRequestJourney, 'warm-caches');
    expect(endRows(c).some((x) => x.protocol === 'DNS')).toBe(false);
    expect(host(c, 'LAPTOP').console[0]).toMatch(/^HTTP\/2 200 OK/);
  });

  it('plain HTTP puts the request and page on the wire in clear text', () => {
    const c = runScenario(webRequestJourney, 'plain-http');
    const text = packetRows(c.trace)
      .map((row) => String.fromCharCode(...dissectFrame(row.transmission.frame).bytes))
      .join('');
    expect(text).toContain('GET / HTTP/1.1');
    expect(text).toContain('Hello from www.example.com');
  });
});

describe('web request journey: HTTP/3 over QUIC', () => {
  const r = runScenario(webRequestJourney, 'http3');
  const quic = endRows(r).filter((x) => x.protocol === 'QUIC');

  it('uses UDP 443, with no TCP at all', () => {
    expect(endRows(r).some((x) => x.protocol === 'TCP' || x.protocol.startsWith('TLS'))).toBe(false);
    for (const row of quic) {
      const udp = (row.transmission.frame.payload as Ipv4Packet).payload as UdpDatagram;
      expect([udp.srcPort, udp.dstPort]).toContain(443);
    }
  });

  it('exchanges five datagrams: Initial; Initial+Handshake; Handshake+1-RTT request; 1-RTT response; ACK', () => {
    const types = quic.map((row) => {
      const udp = (row.transmission.frame.payload as Ipv4Packet).payload as UdpDatagram;
      return udp.app?.kind === 'quic' ? udp.app.packets.map((p) => p.type).join('+') : '';
    });
    expect(types).toEqual(['Initial', 'Initial+Handshake', 'Initial+Handshake+1-RTT', '1-RTT', '1-RTT']);
  });

  it('pads the client’s first datagram to at least 1200 bytes', () => {
    const udp = (quic[0]!.transmission.frame.payload as Ipv4Packet).payload as UdpDatagram;
    expect(dissectFrame(quic[0]!.transmission.frame).captureLength - 14 - 20 - 8).toBeGreaterThanOrEqual(
      1200,
    );
    expect(udp.app?.kind).toBe('quic');
  });

  it('the request leaves after one round trip with the server, not two', () => {
    // Over TCP: SYN → SYN-ACK → (ACK + ClientHello) → ServerHello → request. Over QUIC: Initial → reply → request.
    const toWeb = quic.filter((x) => x.transmission.to.device === 'WEB');
    const second = (toWeb[1]!.transmission.frame.payload as Ipv4Packet).payload as UdpDatagram;
    expect(second.app?.kind === 'quic' && second.app.packets.some((p) => p.inner)).toBe(true);
  });

  it('renders the page', () => {
    expect(host(r, 'LAPTOP').console).toEqual([
      'HTTP/3 200 — 119 bytes of text/html from https://www.example.com (QUIC, TLS 1.3)',
    ]);
    expect(host(r, 'LAPTOP').tcp).toEqual([]);
  });
});

it('TCP sequence numbers advance by SYN/FIN plus the TLS bytes sent', () => {
  const r = runScenario(webRequestJourney);
  const segs = endRows(r)
    .filter((x) => x.transmission.to.device === 'WEB')
    .map((x) => x.transmission.frame.payload)
    .filter((p): p is Ipv4Packet => p.kind === 'ipv4')
    .map((p) => p.payload)
    .filter((p): p is TcpSegment => p.kind === 'tcp');
  for (let i = 1; i < segs.length; i++) {
    const prev = segs[i - 1]!;
    const used = (prev.flags.syn ? 1 : 0) + (prev.flags.fin ? 1 : 0) + appLengthForTest(prev.app);
    expect((segs[i]!.seq - prev.seq) >>> 0, `segment ${i}`).toBe(used);
  }
});
