import { describe, expect, it } from 'vitest';
import { createRng } from '../core/rng';
import { blockSizeSteps, checkDrillAnswer, DRILL_KINDS, generateDrill, type DrillLevel } from './drill';
import { subnetInfo } from './ipv4';
import { freeBlocks, planVlsm, prefixForHosts, splitNetwork, summarise } from './plan';
import { ipToInt } from './ipv4';

describe('splitting a network', () => {
  it('splits a /24 into four /26s', () => {
    const { count, subnets } = splitNetwork('192.168.10.0/24', 26);
    expect(count).toBe(4);
    expect(subnets.map((s) => `${s.network}-${s.broadcast}`)).toEqual([
      '192.168.10.0-192.168.10.63',
      '192.168.10.64-192.168.10.127',
      '192.168.10.128-192.168.10.191',
      '192.168.10.192-192.168.10.255',
    ]);
    expect(subnets[1]).toMatchObject({ firstHost: '192.168.10.65', lastHost: '192.168.10.126', usable: 62 });
  });

  it('normalises a host address to its network and crosses octets', () => {
    const { count, subnets } = splitNetwork('172.16.99.1/16', 20);
    expect(count).toBe(16);
    expect(subnets[2]!.network).toBe('172.16.32.0');
    expect(subnets[2]!.broadcast).toBe('172.16.47.255');
  });

  it('caps the listing but reports the exact count', () => {
    const r = splitNetwork('10.0.0.0/8', 24, 10);
    expect(r.count).toBe(65536);
    expect(r.subnets).toHaveLength(10);
  });

  it('rejects a shorter new prefix', () => {
    expect(() => splitNetwork('10.0.0.0/16', 8)).toThrow();
  });
});

describe('prefix for a host count', () => {
  it.each([
    [1, 30],
    [2, 30],
    [3, 29],
    [6, 29],
    [7, 28],
    [30, 27],
    [60, 26],
    [62, 26],
    [63, 25],
    [254, 24],
    [255, 23],
    [1000, 22],
  ])('%i hosts → /%i', (hosts, prefix) => {
    expect(prefixForHosts(hosts)).toBe(prefix);
  });
});

describe('VLSM', () => {
  it('allocates largest first, aligned and contiguous (textbook example)', () => {
    const r = planVlsm('192.168.1.0/24', [
      { name: 'WAN link', hosts: 2 },
      { name: 'Sales', hosts: 50 },
      { name: 'Engineering', hosts: 100 },
      { name: 'Admin', hosts: 20 },
    ]);
    expect(r.allocations.map((a) => `${a.name} ${a.network}/${a.prefix}`)).toEqual([
      'Engineering 192.168.1.0/25',
      'Sales 192.168.1.128/26',
      'Admin 192.168.1.192/27',
      'WAN link 192.168.1.224/30',
    ]);
    expect(r.allocations.find((a) => a.name === 'Sales')!.spare).toBe(12);
    expect(r.unallocated).toEqual([]);
    expect(r.usedAddresses).toBe(228);
    expect(r.free.map((b) => `${b.network}/${b.prefix}`)).toEqual([
      '192.168.1.228/30',
      '192.168.1.232/29',
      '192.168.1.240/28',
    ]);
  });

  it('reports requirements that do not fit', () => {
    const r = planVlsm('10.0.0.0/26', [
      { name: 'A', hosts: 30 },
      { name: 'B', hosts: 30 },
      { name: 'C', hosts: 10 },
    ]);
    expect(r.allocations.map((a) => a.name)).toEqual(['A', 'B']);
    expect(r.unallocated).toEqual([{ name: 'C', hosts: 10, prefix: 28 }]);
  });

  it('every allocation sits on its own boundary', () => {
    const r = planVlsm(
      '172.20.0.0/20',
      [600, 300, 120, 60, 25, 12, 2, 2].map((h, i) => ({ name: `n${i}`, hosts: h })),
    );
    for (const a of r.allocations) expect(ipToInt(a.network) % a.size).toBe(0);
  });
});

describe('free-space decomposition', () => {
  it('breaks a range into the largest aligned blocks', () => {
    const start = ipToInt('10.0.0.4');
    const end = ipToInt('10.0.1.0');
    expect(freeBlocks(start, end).map((b) => `${b.network}/${b.prefix}`)).toEqual([
      '10.0.0.4/30',
      '10.0.0.8/29',
      '10.0.0.16/28',
      '10.0.0.32/27',
      '10.0.0.64/26',
      '10.0.0.128/25',
    ]);
  });
});

describe('summarisation', () => {
  it('summarises four contiguous /24s exactly', () => {
    const s = summarise(['172.16.4.0/24', '172.16.5.0/24', '172.16.6.0/24', '172.16.7.0/24']);
    expect(`${s.summary.network}/${s.summary.prefix}`).toBe('172.16.4.0/22');
    expect(s.exact).toBe(true);
  });

  it('flags a summary that covers extra address space', () => {
    const s = summarise(['10.1.1.0/24', '10.1.3.0/24']);
    expect(`${s.summary.network}/${s.summary.prefix}`).toBe('10.1.0.0/22');
    expect(s.exact).toBe(false);
    expect(s.extraAddresses).toBe(512);
  });

  it('handles unaligned neighbours by widening', () => {
    // 192.168.1.0/24 and 192.168.2.0/24 are adjacent but straddle a /23 boundary.
    expect(summarise(['192.168.1.0/24', '192.168.2.0/24']).summary.prefix).toBe(22);
  });

  it('a single network summarises to itself, and overlaps are not double-counted', () => {
    expect(summarise(['10.0.0.0/8']).exact).toBe(true);
    expect(summarise(['10.0.0.0/16', '10.0.1.0/24']).summary.prefix).toBe(16);
    expect(summarise(['10.0.0.0/16', '10.0.1.0/24']).exact).toBe(true);
  });
});

describe('subnetting drill', () => {
  it('generates correct answers for every kind and level (checked against subnetInfo)', () => {
    const rng = createRng(42);
    for (const level of ['foundation', 'core', 'stretch'] as DrillLevel[]) {
      for (const { id } of DRILL_KINDS) {
        for (let i = 0; i < 40; i++) {
          const q = generateDrill(rng, level, [id]);
          expect(q.kind).toBe(id);
          expect(checkDrillAnswer(q, q.answer)).toBe(true);
          expect(q.steps.length).toBeGreaterThanOrEqual(3);
          const m = /of (\d+\.\d+\.\d+\.\d+)\/(\d+)\?/.exec(q.prompt);
          if (m) {
            const info = subnetInfo(m[1]!, Number(m[2]));
            const expected = {
              network: info.network,
              broadcast: info.broadcast,
              'first-host': info.firstHost,
              'last-host': info.lastHost,
            }[id as string];
            if (expected) expect(q.answer).toBe(expected);
          }
        }
      }
    }
  });

  it('foundation questions keep the interesting octet in the 4th octet', () => {
    const rng = createRng(7);
    for (let i = 0; i < 50; i++) {
      const q = generateDrill(rng, 'foundation', ['network']);
      expect(Number(/\/(\d+)\?/.exec(q.prompt)![1])).toBeGreaterThanOrEqual(24);
    }
  });

  it('accepts sensible answer formats only', () => {
    const q = generateDrill(createRng(3), 'foundation', ['prefix-for-hosts']);
    expect(checkDrillAnswer(q, q.answer.replace('/', ''))).toBe(true);
    expect(checkDrillAnswer(q, ` ${q.answer} `)).toBe(true);
    expect(checkDrillAnswer(q, '/1')).toBe(false);
  });

  it('explains the block-size method with real numbers', () => {
    const steps = blockSizeSteps('172.16.45.200', 20);
    expect(steps[0]).toContain('255.255.240.0');
    expect(steps[1]).toContain('Block size = 256 − 240 = 16');
    expect(steps[2]).toContain('largest multiple of 16 not above 45 is 32');
    expect(steps[3]).toContain('172.16.32.0');
    expect(steps[3]).toContain('172.16.47.255');
  });
});
