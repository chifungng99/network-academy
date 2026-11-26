import { describe, expect, it } from 'vitest';
import {
  dissectFrame,
  findStep,
  internetChecksumForTest,
  packetRows,
  parseIpv6,
  runScenario,
  type HostState,
  type Ipv6Packet,
} from './test-helpers';
import { slaacNdp } from './slaac-ndp';

const finalHost = (r: ReturnType<typeof runScenario>, id: string) =>
  r.trace.steps.at(-1)!.state[id] as HostState;

describe('SLAAC and NDP on the engine', () => {
  const r = runScenario(slaacNdp);
  const rows = packetRows(r.trace);

  it('forms a link-local and a SLAAC address with modified EUI-64, both checked by DAD', () => {
    const pcA = finalHost(r, 'PC-A');
    expect(pcA.ipv6.addresses.map((a) => `${a.origin} ${a.address} ${a.state}`)).toEqual([
      'link-local fe80::21a:a0ff:fe10:a preferred',
      'slaac 2001:db8:10:0:21a:a0ff:fe10:a preferred',
    ]);
    expect(pcA.ipv6.routers.map((x) => x.address)).toEqual(['fe80::1']);
    const dad = rows.filter((x) => x.source === '::');
    expect(dad.length).toBeGreaterThanOrEqual(2);
    for (const d of dad) expect(d.destination).toBe('ff02::1:ff10:a');
  });

  it('never sends a broadcast frame or an ARP message', () => {
    for (const row of rows) {
      expect(row.transmission.frame.dst).not.toBe('ff:ff:ff:ff:ff:ff');
      expect(row.protocol).toBe('ICMPv6');
    }
  });

  it('multicast is filtered by the NIC: other hosts drop solicited-node traffic', () => {
    expect(findStep(r.trace, { kind: 'nic-drop', device: 'PC-B', rule: 'nic-mcast-filter' })).toBeDefined();
    expect(findStep(r.trace, { kind: 'ndp', device: 'PC-B', rule: 'ns-not-mine' })).toBeUndefined();
  });

  it('every ICMPv6 checksum is valid over the IPv6 pseudo-header, and ND uses hop limit 255', () => {
    for (const row of rows) {
      const ip = row.transmission.frame.payload as Ipv6Packet;
      const bytes = dissectFrame(row.transmission.frame).bytes;
      const icmp = bytes.slice(14 + 40, 14 + 40 + ((bytes[18]! << 8) | bytes[19]!));
      const pseudo = [
        ...parseIpv6(ip.src),
        ...parseIpv6(ip.dst),
        0,
        0,
        (icmp.length >> 8) & 0xff,
        icmp.length & 0xff,
        0,
        0,
        0,
        58,
      ];
      expect(internetChecksumForTest([...pseudo, ...icmp])).toBe(0);
      if (ip.payload.type >= 133) expect(ip.hopLimit).toBe(255);
    }
  });

  it('the Router Advertisement carries the prefix with L and A set, and the router MAC', () => {
    const ra = rows.find((x) => x.info.startsWith('Router Advertisement'))!;
    expect(ra.info).toBe('Router Advertisement from 00:1e:7a:a1:00:00, prefix 2001:db8:10::/64');
    const d = dissectFrame(ra.transmission.frame);
    const pi = d.layers
      .find((l) => l.id === 'icmpv6')!
      .fields.find((f) => f.name === 'Option: Prefix information')!;
    expect(pi.value).toContain('L=1 A=1');
    expect(d.layers.find((l) => l.id === 'eth')!.fields.find((f) => f.name === 'Type')!.value).toBe(
      'IPv6 (0x86dd)',
    );
  });

  it('pings succeed on-link and through the router, with the hop limit decremented once', () => {
    expect(finalHost(r, 'PC-A').console).toEqual([
      'Reply from 2001:db8:10::20: time<1ms',
      'Reply from 2001:db8:20::10: time<1ms',
    ]);
    const atSrv = rows.find(
      (x) => x.transmission.to.device === 'SRV1' && x.info.startsWith('Echo (ping) request'),
    )!;
    expect(atSrv.info).toMatch(/hop limit=63$/);
  });
});

describe('SLAAC what-ifs', () => {
  it('random interface IDs contain no ff:fe', () => {
    const a = finalHost(runScenario(slaacNdp, 'random-iid'), 'PC-A').ipv6.addresses;
    for (const x of a) expect(x.address).not.toMatch(/ff:fe/);
  });

  it('DAD catches a duplicate, and a link-local source is not routed', () => {
    const r = runScenario(slaacNdp, 'duplicate');
    const pcA = finalHost(r, 'PC-A');
    expect(pcA.ipv6.addresses.find((x) => x.origin === 'slaac')!.state).toBe('duplicate');
    expect(pcA.console[0]).toMatch(/^Duplicate address detected/);
    expect(findStep(r.trace, { kind: 'no-route', device: 'R1', rule: 'v6-link-local-scope' })).toBeDefined();
  });

  it('a rogue RA adds a second default router and attracts the traffic', () => {
    const r = runScenario(slaacNdp, 'rogue-ra');
    const pcA = finalHost(r, 'PC-A');
    expect(pcA.ipv6.routers).toHaveLength(2);
    expect(pcA.ipv6.addresses.some((x) => x.address.startsWith('2001:db8:bad:'))).toBe(true);
    expect(finalHost(r, 'PC-B').ipv6.routers.length).toBe(2);
    expect(findStep(r.trace, { kind: 'nic-drop', device: 'EVIL', rule: 'v6-not-mine' })).toBeDefined();
    expect(pcA.console).toEqual(['Request timed out.']);
  });
});
