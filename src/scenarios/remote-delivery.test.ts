import { describe, expect, it } from 'vitest';
import {
  defaultBehaviours,
  dissectFrame,
  findStep,
  runScenario,
  simulate,
  type HostState,
  type Ipv4Packet,
  type RouterState,
  type SwitchState,
  type Topology,
} from '@/engine';
import { remoteDelivery } from './remote-delivery';
import { twoSubnetOffice } from './topologies/two-subnet-office';

const run = (v?: string) => runScenario(remoteDelivery, v ?? null);
const final = (r: ReturnType<typeof run>) => r.trace.steps.at(-1)!.state;
const consoleOf = (r: ReturnType<typeof run>, id: string) => (final(r)[id] as HostState).console;

describe('remote delivery — default run', () => {
  const r = run();

  it('follows the textbook sequence across two links and a router', () => {
    expect(r.trace.steps.map((s) => `${s.device}:${s.kind}`)).toEqual([
      'PC-A:app',
      'PC-A:route-decision',
      'PC-A:arp-lookup',
      'PC-A:arp-request-sent',
      'SW1:mac-learn',
      'SW1:flood',
      'PC-B:arp-ignore',
      'R1:arp-learn',
      'R1:transmit',
      'SW1:mac-learn',
      'SW1:forward',
      'PC-A:arp-learn',
      'PC-A:transmit',
      'SW1:mac-learn',
      'SW1:forward',
      'R1:route-lookup',
      'R1:arp-lookup',
      'R1:arp-request-sent',
      'SW2:mac-learn',
      'SW2:flood',
      'SRV1:arp-learn',
      'SRV1:transmit',
      'SW2:mac-learn',
      'SW2:forward',
      'R1:arp-learn',
      'R1:transmit',
      'SW2:mac-learn',
      'SW2:forward',
      'SRV1:icmp-reply',
      'SRV1:route-decision',
      'SRV1:arp-lookup',
      'SRV1:transmit',
      'SW2:mac-learn',
      'SW2:forward',
      'R1:route-lookup',
      'R1:arp-lookup',
      'R1:transmit',
      'SW1:mac-learn',
      'SW1:forward',
      'PC-A:complete',
    ]);
  });

  it('PC-A ARPs for its gateway, never for the server', () => {
    const arps = r.trace.steps.filter((s) => s.device === 'PC-A' && s.kind === 'arp-request-sent');
    expect(arps.map((s) => (s.frame!.payload as { targetIp: string }).targetIp)).toEqual(['192.168.10.1']);
    expect((final(r)['PC-A'] as HostState).arp.map((e) => e.ip)).toEqual(['192.168.10.1']);
  });

  it('the router rewrites both MAC addresses, keeps the IPs, and decrements TTL', () => {
    const before = findStep(r.trace, { kind: 'transmit', device: 'PC-A', pdu: 'icmp-echo-request' })!.frame!;
    const after = findStep(r.trace, { kind: 'transmit', device: 'R1', pdu: 'icmp-echo-request' })!.frame!;
    const ipB = before.payload as Ipv4Packet;
    const ipA = after.payload as Ipv4Packet;
    expect([before.src, before.dst]).toEqual(['00:1a:a0:10:00:0a', '00:1e:7a:a1:00:00']);
    expect([after.src, after.dst]).toEqual(['00:1e:7a:a1:00:01', '00:1a:a0:20:00:0a']);
    expect([ipA.src, ipA.dst]).toEqual([ipB.src, ipB.dst]);
    expect([ipB.ttl, ipA.ttl]).toEqual([128, 127]);
    expect(ipA.identification).toBe(ipB.identification);
    // Only the TTL byte (8) and the checksum change. Decrementing TTL — the high byte of its 16-bit
    // word — adds 0x0100 to the checksum (RFC 1624), so here only the checksum's high byte (10) moves.
    const hb = dissectFrame(before).bytes.slice(14, 34);
    const ha = dissectFrame(after).bytes.slice(14, 34);
    const diff = hb.map((b, i) => (b !== ha[i] ? i : -1)).filter((i) => i >= 0);
    expect(diff).toEqual([8, 10]);
  });

  it('records the route decision with all candidates', () => {
    const lookup = findStep(r.trace, { kind: 'route-lookup', device: 'R1' })!;
    expect(lookup.decision!.data).toMatchObject({
      chosen: 'C 192.168.20.0/24 is directly connected, Gi0/1',
      nextHop: '192.168.20.10',
      exit: 'Gi0/1',
    });
  });

  it('ends with the right tables everywhere, and TTL=127 at PC-A', () => {
    const w = final(r);
    expect((w['R1'] as RouterState).arp.map((e) => `${e.ip}@${e.iface}`).sort()).toEqual([
      '192.168.10.10@Gi0/0',
      '192.168.20.10@Gi0/1',
    ]);
    expect((w['SRV1'] as HostState).arp.map((e) => e.ip)).toEqual(['192.168.20.1']);
    expect((w['SW1'] as SwitchState).macTable).toHaveLength(2);
    expect((w['SW2'] as SwitchState).macTable).toHaveLength(2);
    expect(consoleOf(r, 'PC-A')).toEqual(['Reply from 192.168.20.10: bytes=32 time<1ms TTL=127']);
  });

  it('ARP broadcasts stay on their own side of the router', () => {
    const seenByPcB = r.trace.steps
      .flatMap((s) => s.transmissions ?? [])
      .filter((t) => t.to.device === 'PC-B');
    expect(seenByPcB).toHaveLength(1);
    expect((seenByPcB[0]!.frame.payload as { targetIp: string }).targetIp).toBe('192.168.10.1');
  });
});

describe('remote delivery — what-ifs', () => {
  it('warm caches: eight transmissions, no ARP, no flooding', () => {
    const r = run('warm');
    expect(r.trace.steps.some((s) => s.kind === 'flood' || s.kind === 'arp-request-sent')).toBe(false);
    expect(r.trace.steps.flatMap((s) => s.transmissions ?? [])).toHaveLength(8);
    expect(consoleOf(r, 'PC-A')[0]).toMatch(/TTL=127$/);
  });

  it('SRV1 without a gateway: the request arrives, the reply cannot leave, PC-A times out', () => {
    const r = run('srv-no-gateway');
    expect(findStep(r.trace, { kind: 'icmp-reply', device: 'SRV1' })).toBeDefined();
    expect(findStep(r.trace, { kind: 'no-route', device: 'SRV1' })!.decision!.rule).toBe('no-gateway');
    const timeout = findStep(r.trace, { kind: 'ping-timeout', device: 'PC-A' })!;
    expect(timeout.time).toBe(4000);
    expect(consoleOf(r, 'PC-A')).toEqual(['Request timed out.']);
    expect(consoleOf(r, 'SRV1')).toEqual([]); // a server replying does not print anything
  });

  it('wrong gateway: ARP for a non-existent address fails locally', () => {
    const r = run('wrong-gateway');
    expect(findStep(r.trace, { kind: 'arp-ignore', device: 'R1' })).toBeDefined();
    expect(consoleOf(r, 'PC-A')).toEqual(['Reply from 192.168.10.10: Destination host unreachable.']);
    expect(r.trace.steps.some((s) => s.kind === 'ping-timeout')).toBe(false); // ARP failure already answered the ping
  });

  it('no route: R1 drops and sends ICMP net unreachable, carrying the original header', () => {
    const r = run('no-route');
    const err = findStep(r.trace, { kind: 'transmit', device: 'R1', pdu: 'icmp-unreachable' })!;
    const ip = err.frame!.payload as Ipv4Packet;
    expect(ip).toMatchObject({ src: '192.168.10.1', dst: '192.168.10.10', ttl: 255 });
    const icmp = ip.payload as { type: number; code: number; data: number[] };
    expect([icmp.type, icmp.code]).toEqual([3, 0]);
    expect(icmp.data).toHaveLength(28);
    expect(icmp.data.slice(16, 20)).toEqual([10, 99, 99, 99]); // original destination
    expect(consoleOf(r, 'PC-A')).toEqual(['Reply from 192.168.10.1: Destination net unreachable.']);
  });
});

describe('routing loops and TTL', () => {
  // R1 sends 10.99.0.0/16 to R2; R2 sends it back to R1. The packet bounces until TTL expires.
  const loop: Topology = {
    ...twoSubnetOffice,
    devices: [
      ...twoSubnetOffice.devices.map((d) =>
        d.id === 'R1' ? { ...d, routes: [{ to: '10.99.0.0/16', via: '192.168.20.2' }] } : d,
      ),
      {
        id: 'R2',
        kind: 'router',
        label: 'R2',
        position: { x: 700, y: 95 },
        interfaces: [{ id: 'Gi0/0', mac: '00:1e:7a:a2:00:00', ip: '192.168.20.2/24' }],
        routes: [
          { to: '10.99.0.0/16', via: '192.168.20.1' },
          { to: '192.168.10.0/24', via: '192.168.20.1' }, // return route, so its ICMP error can reach PC-A
        ],
      },
    ],
    links: [
      ...twoSubnetOffice.links.map((l) => (l.id === 'L5' ? l : l)),
      { id: 'L6', a: { device: 'R2', iface: 'Gi0/0' }, b: { device: 'SW2', iface: 'Gi1/0/2' } },
    ],
  };
  const sw2 = loop.devices.find((d) => d.id === 'SW2')!;
  sw2.interfaces = [...sw2.interfaces, { id: 'Gi1/0/2', mac: '00:1e:7a:52:00:02' }];

  const trace = simulate(loop, {
    actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '10.99.1.1' } }],
    behaviours: defaultBehaviours,
    maxSteps: 3000,
  });

  it('TTL decreases by one per hop until a router discards the packet', () => {
    const lookups = trace.steps.filter(
      (s) => s.kind === 'route-lookup' && (s.frame!.payload as Ipv4Packet).dst === '10.99.1.1',
    );
    const ttls = lookups.map((s) => (s.frame!.payload as Ipv4Packet).ttl);
    expect(ttls[0]).toBe(128);
    expect(ttls.every((t, i) => i === 0 || t === ttls[i - 1]! - 1)).toBe(true);
    expect(ttls.at(-1)).toBe(2);
    const expired = findStep(trace, { kind: 'ttl-expired' })!;
    expect((expired.frame!.payload as Ipv4Packet).ttl).toBe(1);
  });

  it('the sender is told with ICMP Time Exceeded', () => {
    const pcA = trace.steps.at(-1)!.state['PC-A'] as HostState;
    expect(pcA.console).toHaveLength(1);
    expect(pcA.console[0]).toBe('Reply from 192.168.20.2: TTL expired in transit.'); // R2 sees TTL 1
  });
});

describe('pinging the router itself', () => {
  it('R1 answers for its far interface with TTL 255 (IOS default), without forwarding anything', () => {
    const trace = simulate(twoSubnetOffice, {
      actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '192.168.20.1' } }],
      behaviours: defaultBehaviours,
    });
    expect(findStep(trace, { kind: 'icmp-reply', device: 'R1' })).toBeDefined();
    expect(trace.steps.some((s) => s.device === 'SW2')).toBe(false); // nothing crosses to the server side
    expect((trace.steps.at(-1)!.state['PC-A'] as HostState).console).toEqual([
      'Reply from 192.168.20.1: bytes=32 time<1ms TTL=255',
    ]);
  });
});

describe('ICMP errors need a route home too', () => {
  it('if the router that drops the packet cannot reach the sender, the sender just times out', () => {
    const r2NoReturn: Topology = {
      ...twoSubnetOffice,
      devices: [
        ...twoSubnetOffice.devices.map((d) =>
          d.id === 'R1' ? { ...d, routes: [{ to: '10.99.0.0/16', via: '192.168.20.2' }] } : d,
        ),
        {
          id: 'R2',
          kind: 'router',
          label: 'R2',
          position: { x: 700, y: 95 },
          interfaces: [{ id: 'Gi0/0', mac: '00:1e:7a:a2:00:00', ip: '192.168.20.2/24' }],
        },
      ],
      links: [
        ...twoSubnetOffice.links,
        { id: 'L6', a: { device: 'R2', iface: 'Gi0/0' }, b: { device: 'SW2', iface: 'Gi1/0/2' } },
      ],
    };
    r2NoReturn.devices = r2NoReturn.devices.map((d) =>
      d.id === 'SW2'
        ? { ...d, interfaces: [...d.interfaces, { id: 'Gi1/0/2', mac: '00:1e:7a:52:00:02' }] }
        : d,
    );
    const trace = simulate(r2NoReturn, {
      actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '10.99.1.1' } }],
      behaviours: defaultBehaviours,
    });
    // R2 has no route for 10.99.1.1 → wants to send Net Unreachable to 192.168.10.10 → no route for that either.
    expect(findStep(trace, { kind: 'no-route', device: 'R2' })).toBeDefined();
    expect(
      trace.steps.some((s) => s.device === 'R2' && s.kind === 'transmit' && s.frame?.payload.kind === 'ipv4'),
    ).toBe(false);
    expect((trace.steps.at(-1)!.state['PC-A'] as HostState).console).toEqual(['Request timed out.']);
  });
});

describe('scenario integrity', () => {
  it('every default narration entry matches a step', () => {
    const r = run();
    const defaults = remoteDelivery.narration.filter((n) => !n.variants);
    const unmatched = defaults.filter((n) => !findStep(r.trace, n.match));
    expect(unmatched.map((n) => n.title)).toEqual([]);
  });

  it('every variant-specific narration entry matches a step in its variant', () => {
    for (const n of remoteDelivery.narration.filter((x) => x.variants)) {
      for (const v of n.variants!) expect(findStep(run(v).trace, n.match), `${v}: ${n.title}`).toBeDefined();
    }
  });

  it('checkpoints resolve to valid options in every run', () => {
    for (const v of [undefined, ...(remoteDelivery.variants ?? []).map((x) => x.id)]) {
      const r = run(v);
      for (const c of r.checkpoints)
        expect(
          c.checkpoint.options.map((o) => o.id),
          `${v}: ${c.checkpoint.id}`,
        ).toContain(c.correct);
    }
    expect(Object.fromEntries(run().checkpoints.map((c) => [c.checkpoint.id, c.correct]))).toEqual({
      'pc-a-arp-target': 'gateway',
      'pc-a-frame-addresses': 'router-mac-server-ip',
      'r1-route-choice': 'c20',
      'r1-rewrite': 'macs-ttl',
    });
  });
});
