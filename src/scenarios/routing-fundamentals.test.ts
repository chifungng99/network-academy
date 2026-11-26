import { describe, expect, it } from 'vitest';
import {
  buildRoutes,
  describeRoute,
  findStep,
  packetRows,
  runScenario,
  type HostState,
  type Ipv4Packet,
  type RouterState,
  type ScenarioDef,
} from './test-helpers';
import { interVlan } from './inter-vlan';
import { multiSubnetJourney } from './multi-subnet-journey';
import { routerDecision } from './router-decision';
import { routingLab } from './topologies/routing-lab';

const consoleOf = (r: ReturnType<typeof runScenario>, id = 'PC-A') =>
  (r.trace.steps.at(-1)!.state[id] as HostState).console;

function integrity(sc: ScenarioDef) {
  for (const v of [undefined, ...(sc.variants ?? []).map((x) => x.id)]) {
    const r = runScenario(sc, v ?? null);
    const id = v ?? 'default';
    for (const n of sc.narration) {
      if ((n.variants && !n.variants.includes(id)) || n.exceptVariants?.includes(id)) continue;
      expect([...r.narration.values()], `${sc.id} ${id}: ${n.title}`).toContain(n);
    }
    for (const c of r.checkpoints)
      expect(
        c.checkpoint.options.map((o) => o.id),
        `${sc.id} ${id}: ${c.checkpoint.id}`,
      ).toContain(c.correct);
  }
}

describe('router-decision', () => {
  it('R1 installs only the static route for 172.16.1.0/24; the OSPF route waits outside the table', () => {
    const table = buildRoutes(routingLab.devices.find((d) => d.id === 'R1')!).map(describeRoute);
    expect(table).toContain('S 172.16.1.0/24 [1/0] via 10.0.13.2, Gi0/2');
    expect(table).toContain('O 172.16.1.128/25 [110/2] via 10.0.12.2, Gi0/1');
    expect(table.some((r) => r.startsWith('O 172.16.1.0/24'))).toBe(false);
  });

  it('chooses by longest prefix, then AD, and falls back to the default route', () => {
    const r = runScenario(routerDecision);
    expect(Object.fromEntries(r.checkpoints.map((c) => [c.checkpoint.id, c.correct]))).toEqual({
      lpm: '172.16.1.128/25',
      ad: '172.16.1.0/24',
      default: '0.0.0.0/0',
    });
    expect(consoleOf(r)).toHaveLength(4);
    for (const line of consoleOf(r)) expect(line).toMatch(/^Reply from .* TTL=254$/);
  });

  it('with the R1–R3 link down, the OSPF route and R3’s floating default take over', () => {
    const r = runScenario(routerDecision, 'r1-r3-down');
    const r1 = (r.trace.steps.at(-1)!.state['R1'] as RouterState).routes.map(describeRoute);
    expect(r1).toContain('O 172.16.1.0/24 [110/3] via 10.0.12.2, Gi0/1');
    expect(r1.some((x) => x.startsWith('S 172.16.0.0/16'))).toBe(false);
    const r3 = (r.trace.steps.at(-1)!.state['R3'] as RouterState).routes.map(describeRoute);
    expect(r3).toContain('S* 0.0.0.0/0 [5/0] via 10.0.23.1');
    expect(consoleOf(r).every((l) => l.startsWith('Reply from 1'))).toBe(true);
  });

  it('two default routes pointing at each other loop until the TTL expires', () => {
    const r = runScenario(routerDecision, 'loop');
    expect(findStep(r.trace, { kind: 'ttl-expired' })).toBeDefined();
    expect(consoleOf(r)).toEqual(['Reply from 10.0.12.2: TTL expired in transit.']);
  });

  it('narration and checkpoints resolve in every run', () => integrity(routerDecision));
});

describe('multi-subnet-journey', () => {
  it('rewrites MACs at every hop, keeps the IPs and lowers the TTL by one per router', () => {
    const r = runScenario(multiSubnetJourney);
    const echo = packetRows(r.trace).filter(
      (x) => x.protocol === 'ICMP' && x.info.startsWith('Echo (ping) request'),
    );
    expect(echo.map((x) => (x.transmission.frame.payload as Ipv4Packet).ttl)).toEqual([128, 127, 126, 125]);
    expect(new Set(echo.map((x) => (x.transmission.frame.payload as Ipv4Packet).dst))).toEqual(
      new Set(['192.168.30.10']),
    );
    expect(new Set(echo.map((x) => x.transmission.frame.dst)).size).toBe(4);
    expect(consoleOf(r)).toEqual(['Reply from 192.168.30.10: bytes=32 time<1ms TTL=125']);
  });

  it('a missing return route drops the reply at R2', () => {
    const r = runScenario(multiSubnetJourney, 'no-return');
    expect(findStep(r.trace, { kind: 'icmp-reply', device: 'SRV1' })).toBeDefined();
    expect(findStep(r.trace, { kind: 'no-route', device: 'R2' })).toBeDefined();
    expect(consoleOf(r)).toEqual(['Request timed out.']);
  });

  it('resolves a recursive static route to the directly connected gateway', () => {
    const r = runScenario(multiSubnetJourney, 'recursive');
    const s = findStep(r.trace, { kind: 'route-lookup', device: 'R1' })!;
    expect(s.decision!.data!.nextHop).toBe('10.0.12.2');
    expect(s.decision!.detail).toMatch(/recursive lookup/);
    expect(consoleOf(r)[0]).toMatch(/^Reply from 192\.168\.30\.10/);
  });

  it('an exit-interface-only route on Ethernet makes R1 ARP for the destination, which fails', () => {
    const r = runScenario(multiSubnetJourney, 'exit-interface');
    const arp = r.trace.steps.find((s) => s.device === 'R1' && s.kind === 'arp-request-sent')!;
    expect(arp.frame?.payload.kind === 'arp' && arp.frame.payload.targetIp).toBe('192.168.30.10');
    expect(consoleOf(r)).toEqual(['Request timed out.']);
  });

  it('IPv6 static routes with link-local next hops carry the ping both ways', () => {
    const r = runScenario(multiSubnetJourney, 'ipv6');
    expect(consoleOf(r)).toEqual(['Reply from 2001:db8:30::10: time<1ms']);
    const hops = r.trace.steps.filter((s) => s.kind === 'route-lookup').map((s) => s.decision!.rule);
    expect(hops).toEqual([
      'v6-default-route',
      'v6-static-route',
      'v6-connected',
      'v6-default-route',
      'v6-static-route',
      'v6-connected',
    ]);
  });

  it('narration and checkpoints resolve in every run', () => integrity(multiSubnetJourney));
});

describe('inter-vlan', () => {
  it('routes between subinterfaces on one port: up tagged 10, down tagged 20', () => {
    const r = runScenario(interVlan);
    const trunkToRouter = packetRows(r.trace).filter(
      (x) =>
        x.protocol === 'ICMP' && x.info.startsWith('Echo (ping) request') && x.transmission.link === 'L1',
    );
    expect(trunkToRouter.map((x) => x.transmission.frame.dot1q?.vid)).toEqual([10, 20]);
    expect(consoleOf(r)).toEqual(['Reply from 192.168.20.12: bytes=32 time<1ms TTL=127']);
  });

  it('each fault breaks it in the expected place', () => {
    expect(consoleOf(runScenario(interVlan, 'wrong-gateway'))[0]).toMatch(/Destination host unreachable/);
    for (const v of ['wrong-encap', 'trunk-pruned']) {
      const r = runScenario(interVlan, v);
      expect(findStep(r.trace, { kind: 'filter', device: 'SW1', rule: 'vlan-not-allowed' }), v).toBeDefined();
      expect(consoleOf(r), v).toEqual(['Request timed out.']);
    }
  });

  it('narration and checkpoints resolve in every run', () => integrity(interVlan));
});
