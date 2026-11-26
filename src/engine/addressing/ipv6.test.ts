import { describe, expect, it } from 'vitest';
import {
  classifyIpv6,
  eui64Iid,
  expandIpv6,
  ipv6InPrefix,
  ipv6Network,
  isValidIpv6,
  linkLocalFrom,
  multicastMac,
  normaliseIpv6,
  parseIpv6Cidr,
  randomIid,
  solicitedNode,
  withIid,
} from './ipv6';

describe('IPv6 text forms (RFC 5952)', () => {
  it.each([
    ['2001:0db8:0000:0000:0000:ff00:0042:8329', '2001:db8::ff00:42:8329'],
    ['2001:DB8:0:0:1:0:0:1', '2001:db8::1:0:0:1'], // the first of two equal runs
    ['2001:db8:0:1:1:1:1:1', '2001:db8:0:1:1:1:1:1'], // a single zero group is not compressed
    ['0:0:0:0:0:0:0:1', '::1'],
    ['fe80:0:0:0:0:0:0:0', 'fe80::'],
    ['2001:db8:0:0:0:0:2:1', '2001:db8::2:1'],
    ['::', '::'],
  ])('%s → %s', (input, out) => {
    expect(normaliseIpv6(input)).toBe(out);
  });

  it('expands to eight groups of four', () => {
    expect(expandIpv6('2001:db8::1')).toBe('2001:0db8:0000:0000:0000:0000:0000:0001');
  });

  it('rejects malformed addresses', () => {
    for (const bad of ['2001:db8::1::2', '2001:db8:1:2:3:4:5:6:7', '12345::', 'g::1', '2001:db8'])
      expect(isValidIpv6(bad), bad).toBe(false);
  });

  it('parses prefixes and finds the network', () => {
    expect(parseIpv6Cidr('2001:db8:10::abc/64')).toEqual({ address: '2001:db8:10::abc', prefix: 64 });
    expect(ipv6Network('2001:db8:10:5:1:2:3:4', 64)).toBe('2001:db8:10:5::');
    expect(ipv6Network('2001:db8:abcd:12ff::1', 56)).toBe('2001:db8:abcd:1200::');
    expect(ipv6InPrefix('2001:db8:10::20', '2001:db8:10::', 64)).toBe(true);
    expect(ipv6InPrefix('2001:db8:11::20', '2001:db8:10::', 64)).toBe(false);
  });
});

describe('interface identifiers', () => {
  it('modified EUI-64 inserts ff:fe and flips the U/L bit', () => {
    expect(eui64Iid('00:1a:a0:10:00:0a')).toEqual([0x02, 0x1a, 0xa0, 0xff, 0xfe, 0x10, 0x00, 0x0a]);
    expect(linkLocalFrom(eui64Iid('00:1a:a0:10:00:0a'))).toBe('fe80::21a:a0ff:fe10:a');
    expect(withIid('2001:db8:10::', eui64Iid('00:1a:a0:10:00:0a'))).toBe('2001:db8:10:0:21a:a0ff:fe10:a');
  });

  it('random IIDs are deterministic per seed and differ between seeds', () => {
    expect(randomIid('a')).toEqual(randomIid('a'));
    expect(randomIid('a')).not.toEqual(randomIid('b'));
  });
});

describe('multicast', () => {
  it('solicited-node group uses the low 24 bits', () => {
    expect(solicitedNode('2001:db8:10:0:21a:a0ff:fe10:a')).toBe('ff02::1:ff10:a');
    expect(solicitedNode('fe80::21a:a0ff:fe10:a')).toBe('ff02::1:ff10:a');
  });

  it('maps groups to 33:33 MAC addresses', () => {
    expect(multicastMac('ff02::1')).toBe('33:33:00:00:00:01');
    expect(multicastMac('ff02::1:ff10:a')).toBe('33:33:ff:10:00:0a');
  });
});

describe('classification', () => {
  it.each([
    ['::', 'unspecified'],
    ['::1', 'loopback'],
    ['fe80::1', 'link-local'],
    ['fd12:3456:789a::1', 'unique-local'],
    ['ff02::1', 'multicast'],
    ['2001:db8::1', 'documentation'],
    ['2a00:1450::1', 'global-unicast'],
    ['::ffff:c000:201', 'ipv4-mapped'],
  ])('%s is %s', (a, kind) => {
    expect(classifyIpv6(a)).toBe(kind);
  });
});
