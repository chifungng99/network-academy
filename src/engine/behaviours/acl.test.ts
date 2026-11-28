import { describe, expect, it } from 'vitest';
import type { AclSpec } from '../core/types';
import type { Ipv4Packet } from '../pdu/types';
import { aclEntryText, entryMatches, evaluateAcl } from './acl';

const pkt = (src: string, dst: string, l4: Ipv4Packet['payload']): Ipv4Packet =>
  ({
    kind: 'ipv4',
    dscp: 0,
    ecn: 0,
    identification: 1,
    dontFragment: false,
    moreFragments: false,
    fragmentOffset: 0,
    ttl: 64,
    protocol: l4.kind === 'tcp' ? 6 : l4.kind === 'udp' ? 17 : 1,
    src,
    dst,
    payload: l4,
  }) as Ipv4Packet;
const tcp = (sp: number, dp: number, flags = {}) =>
  ({ kind: 'tcp', srcPort: sp, dstPort: dp, seq: 0, ack: 0, flags, window: 0 }) as Ipv4Packet['payload'];
const echo = {
  kind: 'icmp',
  type: 8,
  code: 0,
  identifier: 1,
  sequence: 1,
  data: [],
} as Ipv4Packet['payload'];

describe('ACL matching', () => {
  const ext: AclSpec = { name: '110', type: 'extended', entries: [] };

  it('wildcard masks: 0 bits must match, 1 bits are ignored', () => {
    const e = { action: 'permit' as const, src: '192.168.16.0 0.0.15.255' };
    const std: AclSpec = { name: '1', type: 'standard', entries: [e] };
    expect(entryMatches(std, e, pkt('192.168.31.200', '10.0.0.1', echo))).toBe(true);
    expect(entryMatches(std, e, pkt('192.168.32.1', '10.0.0.1', echo))).toBe(false);
    expect(
      entryMatches(std, { action: 'permit', src: 'host 10.1.1.1' }, pkt('10.1.1.1', '10.0.0.1', echo)),
    ).toBe(true);
    expect(entryMatches(std, { action: 'permit', src: 'any' }, pkt('203.0.113.9', '10.0.0.1', echo))).toBe(
      true,
    );
  });

  it('extended entries match protocol, ports, ICMP type and established', () => {
    const web = {
      action: 'permit' as const,
      protocol: 'tcp' as const,
      src: 'any',
      dst: 'host 10.0.0.80',
      dstPort: { op: 'eq' as const, port: 80 },
    };
    expect(entryMatches(ext, web, pkt('192.0.2.1', '10.0.0.80', tcp(50000, 80)))).toBe(true);
    expect(entryMatches(ext, web, pkt('192.0.2.1', '10.0.0.80', tcp(50000, 443)))).toBe(false);
    expect(entryMatches(ext, web, pkt('192.0.2.1', '10.0.0.80', echo))).toBe(false);
    const range = { ...web, dstPort: { op: 'range' as const, from: 8000, to: 8080 } };
    expect(entryMatches(ext, range, pkt('192.0.2.1', '10.0.0.80', tcp(1, 8080)))).toBe(true);
    const ping = {
      action: 'deny' as const,
      protocol: 'icmp' as const,
      src: 'any',
      dst: 'any',
      icmpType: 'echo' as const,
    };
    expect(entryMatches(ext, ping, pkt('192.0.2.1', '10.0.0.80', echo))).toBe(true);
    const est = {
      action: 'permit' as const,
      protocol: 'tcp' as const,
      src: 'any',
      dst: 'any',
      established: true,
    };
    expect(entryMatches(ext, est, pkt('192.0.2.1', '10.0.0.80', tcp(80, 50000, { syn: true })))).toBe(false);
    expect(
      entryMatches(ext, est, pkt('192.0.2.1', '10.0.0.80', tcp(80, 50000, { syn: true, ack: true }))),
    ).toBe(true);
  });

  it('first match wins; nothing matching is an implicit deny', () => {
    const acl: AclSpec = {
      name: 'T',
      type: 'extended',
      entries: [
        { action: 'deny', protocol: 'ip', src: 'host 192.0.2.1', dst: 'any' },
        { action: 'permit', protocol: 'ip', src: '192.0.2.0 0.0.0.255', dst: 'any' },
      ],
    };
    expect(evaluateAcl(acl, pkt('192.0.2.1', '10.0.0.1', echo))).toEqual({ index: 0, permit: false });
    expect(evaluateAcl(acl, pkt('192.0.2.2', '10.0.0.1', echo))).toEqual({ index: 1, permit: true });
    expect(evaluateAcl(acl, pkt('198.51.100.1', '10.0.0.1', echo))).toEqual({ index: null, permit: false });
  });

  it('prints entries as show access-lists does', () => {
    const std: AclSpec = { name: '20', type: 'standard', entries: [] };
    expect(aclEntryText(std, { action: 'deny', src: '192.168.20.0 0.0.0.255' })).toBe(
      'deny 192.168.20.0, wildcard bits 0.0.0.255',
    );
    expect(aclEntryText(std, { action: 'permit', src: 'host 10.0.0.5' })).toBe('permit 10.0.0.5');
    expect(
      aclEntryText(ext, {
        action: 'permit',
        protocol: 'tcp',
        src: '192.168.20.0 0.0.0.255',
        dst: 'host 192.168.30.10',
        dstPort: { op: 'eq', port: 80 },
      }),
    ).toBe('permit tcp 192.168.20.0 0.0.0.255 host 192.168.30.10 eq www');
  });
});
