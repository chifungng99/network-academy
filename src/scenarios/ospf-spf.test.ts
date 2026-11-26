import { describe, expect, it } from 'vitest';
import {
  describeRoute,
  dissectFrame,
  findStep,
  internetChecksumForTest,
  packetRows,
  runScenario,
  type HostState,
  type Ipv4Packet,
  type OspfPacket,
  type RouterState,
} from './test-helpers';
import { fletcherValid, lsaBytes, ospfBytes } from '@/engine/pdu/dissect-ospf';
import { ospfSpf } from './ospf-spf';

const run = (v?: string) => runScenario(ospfSpf, v ?? null);
const router = (r: ReturnType<typeof run>, id: string) => r.trace.steps.at(-1)!.state[id] as RouterState;
const ospfRoutes = (r: ReturnType<typeof run>, id: string) =>
  router(r, id)
    .routes.filter((x) => x.source === 'ospf')
    .map(describeRoute);

describe('OSPF convergence', () => {
  const r = run();

  it('every adjacency reaches Full; DROthers are adjacent only with the DR and BDR', () => {
    const nbrs = (id: string) =>
      router(r, id)
        .ospf!.neighbors.map((n) => `${n.routerId} ${n.state}`)
        .sort();
    expect(nbrs('R1')).toEqual(['10.255.0.2 Full', '10.255.0.3 Full']);
    expect(nbrs('R4')).toEqual(['10.255.0.2 Full', '10.255.0.3 Full']);
    expect(router(r, 'R1').ospf!.ifaces['Gi0/1']).toMatchObject({
      state: 'DROTHER',
      dr: '10.0.0.3',
      bdr: '10.0.0.2',
    });
    expect(router(r, 'R3').ospf!.ifaces['Gi0/0']!.state).toBe('DR');
    expect(router(r, 'R2').ospf!.ifaces['Gi0/1']!.state).toBe('P2P');
  });

  it('the DR election waits for the 40 s wait timer; point-to-point links form adjacencies at once', () => {
    const election = findStep(r.trace, { kind: 'ospf', rule: 'ospf-dr-election' })!;
    expect(election.time).toBe(40_000);
    const firstFull = findStep(r.trace, { kind: 'ospf', rule: 'ospf-full' })!;
    expect(firstFull.time).toBeLessThan(1);
  });

  it('every router has the same link-state database: 4 Router-LSAs and 1 Network-LSA', () => {
    const db = (id: string) =>
      router(r, id)
        .ospf!.lsdb.map((l) => `${l.type}:${l.lsId}:${l.seq}`)
        .sort();
    for (const id of ['R2', 'R3', 'R4']) expect(db(id)).toEqual(db('R1'));
    expect(router(r, 'R1').ospf!.lsdb.filter((l) => l.type === 1)).toHaveLength(4);
    expect(router(r, 'R1').ospf!.lsdb.filter((l) => l.type === 2)).toHaveLength(1);
  });

  it('SPF gives R1 two equal-cost routes to SRV1’s LAN and loopbacks as /32s', () => {
    const routes = ospfRoutes(r, 'R1');
    expect(routes).toContain('O 192.168.40.0/24 [110/3] via 10.0.0.3, Gi0/1');
    expect(routes).toContain('O 192.168.40.0/24 [110/3] via 10.0.0.2, Gi0/1');
    expect(routes).toContain('O 10.255.0.4/32 [110/3] via 10.0.0.2, Gi0/1');
    expect((r.trace.steps.at(-1)!.state['PC-A'] as HostState).console).toEqual([
      'Reply from 192.168.40.10: bytes=32 time<1ms TTL=125',
    ]);
  });

  it('OSPF packets are IP protocol 89, TTL 1, to 224.0.0.5/6, with valid checksums', () => {
    const rows = packetRows(r.trace).filter((x) => x.protocol === 'OSPF');
    expect(new Set(rows.map((x) => x.info.split('  ')[0]))).toEqual(
      new Set(['Hello Packet', 'DB Description', 'LS Request', 'LS Update', 'LS Acknowledge']),
    );
    for (const row of rows) {
      const ip = row.transmission.frame.payload as Ipv4Packet;
      expect(ip.protocol).toBe(89);
      expect(ip.ttl).toBe(1);
      const o = ip.payload as OspfPacket;
      const b = ospfBytes(o);
      const forSum = [...b.slice(0, 16), ...b.slice(24)];
      expect(internetChecksumForTest(forSum)).toBe(0);
      if (o.type === 4) for (const l of o.lsas) expect(fletcherValid(lsaBytes(l).slice(2))).toBe(true);
      expect(dissectFrame(row.transmission.frame).layers.some((x) => x.id === 'ospf')).toBe(true);
    }
    const hello = rows.find((x) => x.info.startsWith('Hello'))!;
    expect((hello.transmission.frame.payload as Ipv4Packet).dst).toBe('224.0.0.5');
    expect(hello.transmission.frame.dst).toBe('01:00:5e:00:00:05');
  });
});

describe('what-ifs', () => {
  it('a link failure is seen at once and R1 reroutes within milliseconds', () => {
    const r = run('link-fail');
    expect(ospfRoutes(r, 'R1').filter((x) => x.startsWith('O 192.168.40.0/24'))).toEqual([
      'O 192.168.40.0/24 [110/3] via 10.0.0.3, Gi0/1',
    ]);
    expect((r.trace.steps.at(-1)!.state['PC-A'] as HostState).console).toHaveLength(2);
    const cp = r.checkpoints.find((c) => c.checkpoint.id === 'reconverge')!;
    expect(cp.correct).toBe('ms');
  });

  it('mismatched hello timers stop R2 and R4 becoming neighbours', () => {
    const r = run('hello-mismatch');
    expect(findStep(r.trace, { kind: 'ospf', rule: 'ospf-hello-mismatch' })).toBeDefined();
    expect(router(r, 'R4').ospf!.neighbors.map((n) => n.routerId)).toEqual(['10.255.0.3']);
  });

  it('priority 255 makes R1 the DR', () => {
    expect(router(run('priority'), 'R1').ospf!.ifaces['Gi0/1']!.state).toBe('DR');
  });

  it('a higher cost removes one of the equal paths', () => {
    expect(ospfRoutes(run('cost'), 'R1').filter((x) => x.startsWith('O 192.168.40.0/24'))).toEqual([
      'O 192.168.40.0/24 [110/3] via 10.0.0.2, Gi0/1',
    ]);
  });
});

describe('scenario integrity', () => {
  it('narration and checkpoints resolve in every run', () => {
    for (const v of [undefined, ...(ospfSpf.variants ?? []).map((x) => x.id)]) {
      const r = run(v);
      const id = v ?? 'default';
      for (const n of ospfSpf.narration) {
        if ((n.variants && !n.variants.includes(id)) || n.exceptVariants?.includes(id)) continue;
        expect([...r.narration.values()], `${id}: ${n.title}`).toContain(n);
      }
      for (const c of r.checkpoints)
        expect(
          c.checkpoint.options.map((o) => o.id),
          `${id}: ${c.checkpoint.id}`,
        ).toContain(c.correct);
    }
  });
});
