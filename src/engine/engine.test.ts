import { describe, expect, it } from 'vitest';
import {
  BROADCAST_MAC,
  ETHERTYPE_IPV4,
  IP_PROTO_UDP,
  bytesToIp,
  bytesToMac,
  defaultBehaviours,
  dissectFrame,
  endpointsOf,
  findStep,
  formatSimTime,
  infoOf,
  isGroupMac,
  isLocallyAdministered,
  isValidMac,
  oui,
  packetRows,
  parseMac,
  protocolOf,
  runScenario,
  simulate,
  toCiscoMac,
  toWindowsMac,
  validateTopology,
  type EthernetFrame,
  type SwitchState,
  type Topology,
} from '@/engine';
import { arpLocal } from '@/scenarios/arp-local';
import { smallOfficeLan } from '@/scenarios/topologies/small-office-lan';

describe('MAC addresses', () => {
  it('parses every common notation into canonical form', () => {
    for (const s of ['00:1A:A0:10:00:0A', '00-1a-a0-10-00-0a', '001aa010000a', '001a.a010.000a']) {
      expect(parseMac(s)).toBe('00:1a:a0:10:00:0a');
    }
    expect(isValidMac('00:1a:a0:10:00')).toBe(false);
    expect(() => parseMac('zz:1a:a0:10:00:0a')).toThrow();
  });

  it('reads the I/G and U/L bits and the OUI', () => {
    expect(isGroupMac(BROADCAST_MAC)).toBe(true);
    expect(isGroupMac('01:00:5e:00:00:16')).toBe(true); // IPv4 multicast
    expect(isGroupMac('00:1a:a0:10:00:0a')).toBe(false);
    expect(isLocallyAdministered('02:00:00:00:00:01')).toBe(true);
    expect(isLocallyAdministered('00:1a:a0:10:00:0a')).toBe(false);
    expect(oui('00:1a:a0:10:00:0a')).toBe('00:1a:a0');
  });

  it('formats for Cisco and Windows and round-trips bytes', () => {
    expect(toCiscoMac('00:1a:a0:10:00:0a')).toBe('001a.a010.000a');
    expect(toWindowsMac('00:1a:a0:10:00:0a')).toBe('00-1a-a0-10-00-0a');
    expect(bytesToMac([0, 0x1a, 0xa0, 0x10, 0, 0x0a])).toBe('00:1a:a0:10:00:0a');
    expect(bytesToIp([192, 168, 10, 20])).toBe('192.168.10.20');
  });
});

describe('dissection of 802.1Q and UDP', () => {
  const frame: EthernetFrame = {
    kind: 'ethernet',
    dst: '00:1a:a0:10:00:14',
    src: '00:1a:a0:10:00:0a',
    dot1q: { vid: 10, pcp: 5, dei: 0 },
    etherType: ETHERTYPE_IPV4,
    payload: {
      kind: 'ipv4',
      dscp: 46,
      ecn: 0,
      identification: 1,
      dontFragment: true,
      moreFragments: false,
      fragmentOffset: 0,
      ttl: 64,
      protocol: IP_PROTO_UDP,
      src: '192.168.10.10',
      dst: '192.168.10.20',
      payload: { kind: 'udp', srcPort: 50000, dstPort: 53, data: [1, 2, 3, 4] },
    },
  };
  const d = dissectFrame(frame);

  it('inserts the 4-byte tag after the source MAC', () => {
    expect(d.layers.map((l) => l.id)).toEqual(['eth', 'dot1q', 'ipv4', 'udp', 'data', 'pad', 'fcs']);
    expect(d.bytes.slice(12, 16)).toEqual([0x81, 0x00, 0xa0, 0x0a]); // TPID, PCP=5, VID=10
    expect(d.bytes.slice(16, 18)).toEqual([0x08, 0x00]);
  });

  it('encodes DSCP, DF and UDP fields', () => {
    expect(d.bytes[19]).toBe(46 << 2); // DSCP EF
    expect(d.bytes[24]! & 0x40).toBe(0x40); // DF bit
    const udp = d.layers.find((l) => l.id === 'udp')!;
    expect(d.bytes.slice(udp.offset, udp.offset + 4)).toEqual([0xc3, 0x50, 0x00, 0x35]);
    expect(udp.fields.find((f) => f.id === 'udp.length')!.value).toBe('12 bytes');
  });

  it('labels UDP in derived views', () => {
    expect(protocolOf(frame)).toBe('UDP');
    expect(infoOf(frame)).toBe('50000 → 53 Len=4');
    expect(endpointsOf(frame)).toEqual({ source: '192.168.10.10', destination: '192.168.10.20' });
  });
});

describe('trace utilities', () => {
  const run = runScenario(arpLocal);
  const rows = packetRows(run.trace);

  it('lists every transmission, Wireshark-style', () => {
    expect(rows).toHaveLength(run.trace.steps.reduce((n, s) => n + (s.transmissions?.length ?? 0), 0));
    expect(rows[0]).toMatchObject({
      no: 1,
      protocol: 'ARP',
      destination: 'Broadcast',
      length: 60,
      info: 'Who has 192.168.10.20? Tell 192.168.10.10',
    });
    const reply = rows.find((r) => r.info.startsWith('192.168.10.20 is at'))!;
    expect(reply.destination).toBe('00:1a:a0:10:00:0a');
    const echo = rows.find((r) => r.protocol === 'ICMP')!;
    expect(echo).toMatchObject({ source: '192.168.10.10', destination: '192.168.10.20', length: 74 });
    expect(echo.info).toMatch(/^Echo \(ping\) request {2}id=0x0001, seq=1, ttl=128$/);
    expect(echo.where).toBe('PC-A eth0 → SW1');
  });

  it('formats simulation time in seconds like a capture', () => {
    expect(formatSimTime(0.05)).toBe('0.000050');
    expect(formatSimTime(1000)).toBe('1.000000');
  });
});

describe('scenario runner', () => {
  it('rejects unknown variants', () => {
    expect(() => runScenario(arpLocal, 'nope')).toThrow(/no variant/);
  });

  it('runs multiple pings on a 1-second interval', () => {
    const trace = simulate(smallOfficeLan, {
      actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '192.168.10.30', count: 3 } }],
      behaviours: defaultBehaviours,
    });
    const replies = trace.steps.filter((s) => s.kind === 'complete');
    expect(replies.map((s) => Math.floor(s.time / 1000))).toEqual([0, 1, 2]);
    // Only the first ping needed ARP.
    expect(trace.steps.filter((s) => s.kind === 'arp-request-sent')).toHaveLength(1);
  });

  it('reports a missing gateway as a local failure', () => {
    const noGw: Topology = {
      ...smallOfficeLan,
      devices: smallOfficeLan.devices.map((d) => (d.id === 'PC-A' ? { ...d, gateway: undefined } : d)),
    };
    const trace = simulate(noGw, {
      actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '8.8.8.8' } }],
      behaviours: defaultBehaviours,
    });
    expect(trace.steps.map((s) => s.kind)).toEqual(['app', 'no-route']);
    expect((trace.steps.at(-1)!.state['PC-A'] as { console: string[] }).console).toEqual([
      'PING: transmit failed. General failure.',
    ]);
  });
});

describe('topology validation', () => {
  it('catches authoring mistakes', () => {
    const dup = { ...smallOfficeLan, devices: [...smallOfficeLan.devices, smallOfficeLan.devices[0]!] };
    expect(() => validateTopology(dup)).toThrow(/Duplicate device/);
    const badIface = {
      ...smallOfficeLan,
      links: [{ id: 'X', a: { device: 'PC-A', iface: 'eth9' }, b: { device: 'SW1', iface: 'Gi1/0/4' } }],
    };
    expect(() => validateTopology(badIface)).toThrow(/unknown interface/);
    const twice = {
      ...smallOfficeLan,
      links: [
        ...smallOfficeLan.links,
        { id: 'X', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/4' } },
      ],
    };
    expect(() => validateTopology(twice)).toThrow(/connected twice/);
    const ghost = {
      ...smallOfficeLan,
      links: [{ id: 'X', a: { device: 'PC-Z', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/4' } }],
    };
    expect(() => validateTopology(ghost)).toThrow(/unknown device/);
  });
});

/** Two switches: PC-A on SW1; PC-B and PC-C on SW2; SW1 Gi1/0/24 ↔ SW2 Gi1/0/24. */
const twoSwitches: Topology = {
  id: 'two-switches',
  name: 'Two switches',
  devices: [
    {
      id: 'SW1',
      kind: 'switch',
      label: 'SW1',
      position: { x: 200, y: 100 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:51:00:01' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:51:00:18' },
      ],
    },
    {
      id: 'SW2',
      kind: 'switch',
      label: 'SW2',
      position: { x: 600, y: 100 },
      interfaces: [
        { id: 'Gi1/0/1', mac: '00:1e:7a:52:00:01' },
        { id: 'Gi1/0/2', mac: '00:1e:7a:52:00:02' },
        { id: 'Gi1/0/24', mac: '00:1e:7a:52:00:18' },
      ],
    },
    {
      id: 'PC-A',
      kind: 'host',
      label: 'PC-A',
      position: { x: 200, y: 300 },
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:0a', ip: '192.168.10.10/24' }],
    },
    {
      id: 'PC-B',
      kind: 'host',
      label: 'PC-B',
      position: { x: 500, y: 300 },
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:14', ip: '192.168.10.20/24' }],
    },
    {
      id: 'PC-C',
      kind: 'host',
      label: 'PC-C',
      position: { x: 700, y: 300 },
      interfaces: [{ id: 'eth0', mac: '00:1a:a0:10:00:1e', ip: '192.168.10.30/24' }],
    },
  ],
  links: [
    { id: 'L1', a: { device: 'PC-A', iface: 'eth0' }, b: { device: 'SW1', iface: 'Gi1/0/1' } },
    { id: 'L2', a: { device: 'SW1', iface: 'Gi1/0/24' }, b: { device: 'SW2', iface: 'Gi1/0/24' } },
    { id: 'L3', a: { device: 'PC-B', iface: 'eth0' }, b: { device: 'SW2', iface: 'Gi1/0/1' } },
    { id: 'L4', a: { device: 'PC-C', iface: 'eth0' }, b: { device: 'SW2', iface: 'Gi1/0/2' } },
  ],
};

describe('switch edge cases', () => {
  it('filters a frame whose destination is behind the port it arrived on', () => {
    // SW2's table is empty, so PC-B's echo to PC-C is flooded — including up to SW1. SW1 already
    // knows PC-C is behind its uplink (the port the frame arrived on), so it filters the frame.
    const trace = simulate(twoSwitches, {
      actions: [{ at: 0, device: 'PC-B', action: { type: 'ping', to: '192.168.10.30' } }],
      initial: {
        arp: { 'PC-B': [{ ip: '192.168.10.30', mac: '00:1a:a0:10:00:1e', iface: 'eth0', type: 'dynamic' }] },
        mac: { SW1: [{ mac: '00:1a:a0:10:00:1e', vlan: 1, port: 'Gi1/0/24', type: 'dynamic' }] },
      },
      behaviours: defaultBehaviours,
    });
    const filter = findStep(trace, { kind: 'filter', device: 'SW1' })!;
    expect(filter.decision!.rule).toBe('same-port-filter');
    expect(findStep(trace, { kind: 'nic-drop', device: 'PC-A' })).toBeUndefined();
  });

  it('updates an entry when a MAC appears on a different port (host moved)', () => {
    const trace = simulate(twoSwitches, {
      actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '192.168.10.20' } }],
      initial: { mac: { SW1: [{ mac: '00:1a:a0:10:00:0a', vlan: 1, port: 'Gi1/0/24', type: 'dynamic' }] } },
      behaviours: defaultBehaviours,
    });
    const learn = findStep(trace, { kind: 'mac-learn', device: 'SW1' })!;
    expect(learn.decision!.rule).toBe('learn-move');
    expect(learn.changes![0]!.op).toBe('update');
    expect((learn.state['SW1'] as SwitchState).macTable[0]!.port).toBe('Gi1/0/1');
  });

  it('switches learn across a chain, and the ARP broadcast reaches every host', () => {
    const trace = simulate(twoSwitches, {
      actions: [{ at: 0, device: 'PC-A', action: { type: 'ping', to: '192.168.10.30' } }],
      behaviours: defaultBehaviours,
    });
    const sw2 = trace.steps.at(-1)!.state['SW2'] as SwitchState;
    expect(sw2.macTable.find((e) => e.mac === '00:1a:a0:10:00:0a')!.port).toBe('Gi1/0/24');
    expect(findStep(trace, { kind: 'arp-ignore', device: 'PC-B' })).toBeDefined();
    expect(findStep(trace, { kind: 'complete', device: 'PC-A' })).toBeDefined();
  });
});
