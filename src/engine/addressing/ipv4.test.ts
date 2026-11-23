import { describe, expect, it } from 'vitest';
import {
  broadcastAddress,
  classfulClass,
  classifyIpv4,
  intToIp,
  ipToInt,
  isValidIpv4,
  isValidMask,
  maskToPrefix,
  networkAddress,
  parseCidr,
  prefixToMask,
  sameSubnet,
  subnetInfo,
  toBinaryOctets,
} from './ipv4';

describe('IPv4 conversion', () => {
  it('round-trips addresses through unsigned integers', () => {
    for (const ip of ['0.0.0.0', '10.1.2.3', '192.168.1.255', '255.255.255.255', '128.0.0.1']) {
      expect(intToIp(ipToInt(ip))).toBe(ip);
    }
    expect(ipToInt('255.255.255.255')).toBe(4294967295);
    expect(ipToInt('128.0.0.0')).toBe(2147483648);
  });

  it('rejects malformed addresses', () => {
    for (const bad of ['256.1.1.1', '1.2.3', '1.2.3.4.5', '01.2.3.4', 'a.b.c.d', '']) {
      expect(isValidIpv4(bad)).toBe(false);
    }
  });
});

describe('masks and prefixes', () => {
  it.each([
    [0, '0.0.0.0'],
    [8, '255.0.0.0'],
    [20, '255.255.240.0'],
    [24, '255.255.255.0'],
    [26, '255.255.255.192'],
    [30, '255.255.255.252'],
    [32, '255.255.255.255'],
  ])('/%i ⇄ %s', (prefix, mask) => {
    expect(prefixToMask(prefix)).toBe(mask);
    expect(maskToPrefix(mask)).toBe(prefix);
  });

  it('rejects non-contiguous masks', () => {
    expect(isValidMask('255.0.255.0')).toBe(false);
    expect(isValidMask('255.255.255.1')).toBe(false);
    expect(isValidMask('255.255.254.0')).toBe(true);
  });

  it('parses both CIDR and dotted mask notation', () => {
    expect(parseCidr('10.0.0.5/8')).toEqual({ address: '10.0.0.5', prefix: 8 });
    expect(parseCidr('10.0.0.5 255.255.0.0')).toEqual({ address: '10.0.0.5', prefix: 16 });
    expect(() => parseCidr('10.0.0.5/33')).toThrow();
  });
});

describe('subnet calculations (verified against hand-worked examples)', () => {
  it('192.168.10.77/26', () => {
    const s = subnetInfo('192.168.10.77', 26);
    expect(s).toMatchObject({
      network: '192.168.10.64',
      broadcast: '192.168.10.127',
      firstHost: '192.168.10.65',
      lastHost: '192.168.10.126',
      usableHosts: 62,
      mask: '255.255.255.192',
      wildcard: '0.0.0.63',
    });
  });

  it('172.16.45.200/20 crosses an octet boundary', () => {
    expect(networkAddress('172.16.45.200', 20)).toBe('172.16.32.0');
    expect(broadcastAddress('172.16.45.200', 20)).toBe('172.16.47.255');
    expect(subnetInfo('172.16.45.200', 20).usableHosts).toBe(4094);
  });

  it('/31 and /32 special cases', () => {
    expect(subnetInfo('10.0.0.1', 31)).toMatchObject({
      broadcast: null,
      usableHosts: 2,
      firstHost: '10.0.0.0',
    });
    expect(subnetInfo('10.0.0.1', 32)).toMatchObject({ broadcast: null, usableHosts: 1 });
  });

  it('/0 covers the whole address space', () => {
    expect(subnetInfo('8.8.8.8', 0)).toMatchObject({ network: '0.0.0.0', broadcast: '255.255.255.255' });
  });

  it('decides same-subnet membership the way a host does', () => {
    expect(sameSubnet('192.168.10.10', '192.168.10.20', 24)).toBe(true);
    expect(sameSubnet('192.168.10.10', '192.168.10.20', 28)).toBe(false); // .0–.15 vs .16–.31
    expect(sameSubnet('192.168.10.10', '192.168.11.20', 23)).toBe(true);
  });
});

describe('classification', () => {
  it.each([
    ['10.20.30.40', 'private'],
    ['172.31.255.1', 'private'],
    ['172.32.0.1', 'public'],
    ['192.168.0.1', 'private'],
    ['100.64.1.1', 'cgnat'],
    ['127.0.0.1', 'loopback'],
    ['169.254.10.10', 'link-local'],
    ['203.0.113.10', 'documentation'],
    ['224.0.0.5', 'multicast'],
    ['8.8.8.8', 'public'],
    ['255.255.255.255', 'limited-broadcast'],
  ])('%s is %s', (ip, category) => {
    expect(classifyIpv4(ip).category).toBe(category);
  });

  it('reports the historical class', () => {
    expect(classfulClass('10.0.0.1')).toBe('A');
    expect(classfulClass('172.16.0.1')).toBe('B');
    expect(classfulClass('192.168.0.1')).toBe('C');
    expect(classfulClass('224.0.0.1')).toBe('D');
  });

  it('renders binary octets', () => {
    expect(toBinaryOctets('192.168.1.10')).toEqual(['11000000', '10101000', '00000001', '00001010']);
  });
});
