import { describe, expect, it } from 'vitest';
import { crc32, internetChecksum } from './checksum';
import { dissectFrame } from './dissect';
import { ETHERTYPE_ARP, ETHERTYPE_IPV4, IP_PROTO_ICMP, WINDOWS_PING_DATA, type EthernetFrame } from './types';

const arpRequest: EthernetFrame = {
  kind: 'ethernet',
  dst: 'ff:ff:ff:ff:ff:ff',
  src: '00:1a:a0:10:00:0a',
  etherType: ETHERTYPE_ARP,
  payload: {
    kind: 'arp',
    op: 1,
    senderMac: '00:1a:a0:10:00:0a',
    senderIp: '192.168.10.10',
    targetMac: '00:00:00:00:00:00',
    targetIp: '192.168.10.20',
  },
};

const ping: EthernetFrame = {
  kind: 'ethernet',
  dst: '00:1a:a0:10:00:14',
  src: '00:1a:a0:10:00:0a',
  etherType: ETHERTYPE_IPV4,
  payload: {
    kind: 'ipv4',
    dscp: 0,
    ecn: 0,
    identification: 0x1c46,
    dontFragment: false,
    moreFragments: false,
    fragmentOffset: 0,
    ttl: 128,
    protocol: IP_PROTO_ICMP,
    src: '192.168.10.10',
    dst: '192.168.10.20',
    payload: { kind: 'icmp', type: 8, code: 0, identifier: 1, sequence: 1, data: WINDOWS_PING_DATA },
  },
};

describe('checksums', () => {
  it('CRC-32 matches the standard check value', () => {
    expect(crc32(Array.from('123456789', (c) => c.charCodeAt(0)))).toBe(0xcbf43926);
  });

  it('Internet checksum matches the RFC 1071 worked example', () => {
    // Words 0x0001 0xf203 0xf4f5 0xf6f7 sum (with carries) to 0xddf2; checksum is its complement.
    expect(internetChecksum([0x00, 0x01, 0xf2, 0x03, 0xf4, 0xf5, 0xf6, 0xf7])).toBe(~0xddf2 & 0xffff);
  });

  it('a header including its own checksum sums to zero', () => {
    const d = dissectFrame(ping);
    const ip = d.layers.find((l) => l.id === 'ipv4')!;
    expect(internetChecksum(d.bytes.slice(ip.offset, ip.offset + ip.length))).toBe(0);
    const icmpStart = ip.offset + ip.length;
    const icmpEnd = d.captureLength;
    expect(internetChecksum(d.bytes.slice(icmpStart, icmpEnd))).toBe(0);
  });

  it('the FCS leaves the standard CRC-32 residue over the whole frame', () => {
    const d = dissectFrame(arpRequest);
    // Appending a correct little-endian FCS makes the CRC of the full frame equal the 802.3 residue.
    expect(crc32(d.bytes)).toBe(0x2144df1c);
  });
});

describe('ARP frame dissection', () => {
  const d = dissectFrame(arpRequest);

  it('has the correct structure and real-world lengths', () => {
    expect(d.layers.map((l) => l.id)).toEqual(['eth', 'arp', 'pad', 'fcs']);
    expect(d.layers.find((l) => l.id === 'eth')!.length).toBe(14);
    expect(d.layers.find((l) => l.id === 'arp')!.length).toBe(28);
    expect(d.layers.find((l) => l.id === 'pad')!.length).toBe(18); // 42 → 60-byte minimum
    expect(d.captureLength).toBe(60);
    expect(d.wireLength).toBe(64);
  });

  it('encodes fields at their standard offsets', () => {
    expect(d.bytes.slice(0, 6)).toEqual([0xff, 0xff, 0xff, 0xff, 0xff, 0xff]);
    expect(d.bytes.slice(12, 14)).toEqual([0x08, 0x06]); // EtherType ARP
    expect(d.bytes.slice(20, 22)).toEqual([0x00, 0x01]); // opcode request
    expect(d.bytes.slice(28, 32)).toEqual([192, 168, 10, 10]); // sender IP
    expect(d.bytes.slice(38, 42)).toEqual([192, 168, 10, 20]); // target IP
    const tip = d.layers.find((l) => l.id === 'arp')!.fields.find((f) => f.id === 'arp.tip')!;
    expect(tip.offset).toBe(38);
  });
});

describe('ICMP echo dissection', () => {
  const d = dissectFrame(ping);

  it('matches a real Windows ping: 74 bytes captured', () => {
    expect(d.captureLength).toBe(74);
    expect(d.layers.map((l) => l.id)).toEqual(['eth', 'ipv4', 'icmp', 'data', 'fcs']);
  });

  it('encodes the IPv4 header correctly', () => {
    const ip = d.bytes.slice(14, 34);
    expect(ip[0]).toBe(0x45);
    expect((ip[2]! << 8) | ip[3]!).toBe(60); // total length = 20 + 8 + 32
    expect(ip[8]).toBe(128);
    expect(ip[9]).toBe(1);
  });

  it('marks values that vary in real captures as illustrative', () => {
    const fields = d.layers.flatMap((l) => l.fields);
    expect(fields.find((f) => f.id === 'ip.id')!.illustrative).toBe(true);
    expect(fields.find((f) => f.id === 'ip.ttl')!.illustrative).toBeFalsy();
  });

  it('every field lies within the frame and layers do not overlap', () => {
    let last = 0;
    for (const l of d.layers) {
      expect(l.offset).toBeGreaterThanOrEqual(last);
      last = l.offset + l.length;
      for (const f of l.fields) {
        expect(f.offset).toBeGreaterThanOrEqual(l.offset);
        expect(f.offset + f.length).toBeLessThanOrEqual(l.offset + l.length);
      }
    }
    expect(last).toBe(d.bytes.length);
  });
});
