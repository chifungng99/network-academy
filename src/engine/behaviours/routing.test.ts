import { describe, expect, it } from 'vitest';
import type { DeviceSpec } from '../core/types';
import { buildRoutes, candidateRoutes, describeRoute, lookupRoute } from './routing';

const router = (routes: DeviceSpec['routes'] = [], extra: DeviceSpec['interfaces'] = []): DeviceSpec => ({
  id: 'R1',
  kind: 'router',
  label: 'R1',
  position: { x: 0, y: 0 },
  interfaces: [
    { id: 'Gi0/0', mac: '00:00:00:00:00:01', ip: '10.0.0.1/24' },
    { id: 'Gi0/1', mac: '00:00:00:00:00:02', ip: '203.0.113.2/30' },
    ...extra,
  ],
  routes,
});

describe('building the routing table (IOS conventions)', () => {
  it('creates a connected and a local route per interface address', () => {
    const t = buildRoutes(router()).map(describeRoute);
    expect(t).toEqual([
      'C 10.0.0.0/24 is directly connected, Gi0/0',
      'L 10.0.0.1/32 is directly connected, Gi0/0',
      'C 203.0.113.0/30 is directly connected, Gi0/1',
      'L 203.0.113.2/32 is directly connected, Gi0/1',
    ]);
  });

  it('installs a static route with its exit interface resolved recursively', () => {
    const t = buildRoutes(router([{ to: '0.0.0.0/0', via: '203.0.113.1' }]));
    const def = t.find((r) => r.prefix === 0)!;
    expect(def).toMatchObject({ source: 'static', ad: 1, nextHop: '203.0.113.1', iface: 'Gi0/1' });
    expect(describeRoute(def)).toBe('S* 0.0.0.0/0 [1/0] via 203.0.113.1');
  });

  it('does not install a static route whose next hop is unreachable', () => {
    const t = buildRoutes(router([{ to: '172.16.0.0/16', via: '192.0.2.99' }]));
    expect(t.some((r) => r.network === '172.16.0.0')).toBe(false);
  });

  it('ignores addresses on shut-down interfaces', () => {
    const t = buildRoutes(
      router([], [{ id: 'Gi0/2', mac: '00:00:00:00:00:03', ip: '10.9.9.1/24', up: false }]),
    );
    expect(t.some((r) => r.network === '10.9.9.0')).toBe(false);
  });
});

describe('route lookup', () => {
  const table = buildRoutes(
    router([
      { to: '0.0.0.0/0', via: '203.0.113.1' },
      { to: '172.16.0.0/16', via: '10.0.0.254' },
      { to: '172.16.5.0/24', via: '10.0.0.253' },
      { to: '172.16.5.0/24', via: '203.0.113.1', ad: 200 }, // floating static backup
    ]),
  );

  it('longest prefix match beats a shorter prefix, whatever the order', () => {
    const r = lookupRoute(table, '172.16.5.9');
    expect(describeRoute(r.best!)).toBe('S 172.16.5.0/24 [1/0] via 10.0.0.253');
    expect(r.candidates.map((c) => `${c.network}/${c.prefix}`)).toEqual([
      '172.16.5.0/24',
      '172.16.0.0/16',
      '0.0.0.0/0',
    ]);
    expect(r.why).toMatch(/longest \(most specific\) match/);
  });

  it('installs only the lowest-AD route per prefix: the floating static waits outside the table', () => {
    expect(table.filter((r) => r.network === '172.16.5.0').map((r) => r.ad)).toEqual([1]);
    const rejected = candidateRoutes(
      router([
        { to: '172.16.5.0/24', via: '10.0.0.253' },
        { to: '172.16.5.0/24', via: '203.0.113.1', ad: 200 },
      ]),
    ).rejected;
    expect(rejected.map(describeRoute)).toEqual(['S 172.16.5.0/24 [200/0] via 203.0.113.1']);
  });

  it('a /16 still wins over the default route', () => {
    expect(lookupRoute(table, '172.16.200.1').best!.nextHop).toBe('10.0.0.254');
  });

  it('falls back to the default route', () => {
    const r = lookupRoute(table, '8.8.8.8');
    expect(r.best!.prefix).toBe(0);
    expect(r.candidates).toHaveLength(1);
  });

  it('the floating static is installed when the primary is gone (its exit interface down)', () => {
    const t = buildRoutes(
      router(
        [
          { to: '172.16.5.0/24', via: '10.9.9.254' },
          { to: '172.16.5.0/24', via: '203.0.113.1', ad: 200 },
        ],
        [{ id: 'Gi0/2', mac: '00:00:00:00:00:03', ip: '10.9.9.1/24', up: false }],
      ),
    );
    expect(lookupRoute(t, '172.16.5.9').best).toMatchObject({ ad: 200, nextHop: '203.0.113.1' });
  });

  it('resolves a next hop recursively through another static route', () => {
    const t = buildRoutes(
      router([
        { to: '10.50.0.0/16', via: '10.0.0.254' },
        { to: '172.31.0.0/16', via: '10.50.1.1' },
      ]),
    );
    expect(t.find((r) => r.network === '172.31.0.0')).toMatchObject({
      nextHop: '10.50.1.1',
      gateway: '10.0.0.254',
      iface: 'Gi0/0',
    });
  });

  it('shows learned routes with their AD, metric and exit interface, and exit-interface statics as connected', () => {
    const t = buildRoutes(
      router([
        { to: '172.20.0.0/16', via: '10.0.0.9', learned: { protocol: 'ospf', metric: 3 } },
        { to: '192.0.2.0/24', iface: 'Gi0/1' },
      ]),
    ).map(describeRoute);
    expect(t).toContain('O 172.20.0.0/16 [110/3] via 10.0.0.9, Gi0/0');
    expect(t).toContain('S 192.0.2.0/24 is directly connected, Gi0/1');
  });

  it('a static route beats an OSPF route to the same prefix (AD 1 vs 110)', () => {
    const t = buildRoutes(
      router([
        { to: '172.20.0.0/16', via: '10.0.0.9', learned: { protocol: 'ospf', metric: 3 } },
        { to: '172.20.0.0/16', via: '203.0.113.1' },
      ]),
    );
    expect(t.filter((r) => r.network === '172.20.0.0').map(describeRoute)).toEqual([
      'S 172.20.0.0/16 [1/0] via 203.0.113.1',
    ]);
  });

  it('reports no route when nothing matches', () => {
    const r = lookupRoute(buildRoutes(router()), '8.8.8.8');
    expect(r.best).toBeNull();
    expect(r.why).toMatch(/no default route/);
  });
});
