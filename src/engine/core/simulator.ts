/**
 * Discrete-event network simulator.
 *
 * Events (a frame arriving on an interface, a timer firing, a user action) sit in a queue ordered
 * by simulated time, then by insertion order. Each event is handled by the receiving device's
 * behaviour, which updates that device's state and records one or more trace steps. Every step
 * stores a reference to the complete (immutable) world state at that moment, so the UI can move
 * backwards and forwards through the trace without re-running anything.
 */
import { initialIpv6State } from '../behaviours/ipv6-node';
import type { Ipv4 } from '../addressing/ipv4';
import type { EthernetFrame } from '../pdu/types';
import { buildRoutes } from '../behaviours/routing';
import { createRng, type Rng } from './rng';
import { staticNatEntries } from '../behaviours/nat';
import type {
  ArpEntry,
  DnsCacheEntry,
  DeviceId,
  DeviceSpec,
  DeviceState,
  InterfaceId,
  InterfaceSpec,
  LinkId,
  LinkSpec,
  MacEntry,
  PortRef,
  StateChange,
  Topology,
  Trace,
  TraceStep,
  Transmission,
  WorldState,
} from './types';

export type Action =
  | { type: 'ping'; to: Ipv4; count?: number }
  /** Fetch a web page, e.g. "http://www.example.com/" or "http://192.168.10.80/". */
  | { type: 'http-get'; url: string; srcPort?: number; http3?: boolean }
  | { type: 'dns-lookup'; name: string }
  /** Open a TCP connection and close it again (like a port check). */
  | { type: 'tcp-connect'; to: Ipv4; port: number; srcPort?: number }
  /** Bring IPv6 up on a host's interfaces (link-local + DAD, then Router Solicitation if SLAAC). */
  | { type: 'ipv6-up' }
  | { type: 'ping6'; to: string; count?: number }
  /** Send an unsolicited Router Advertisement (a router — or a rogue host). */
  | { type: 'send-ra' }
  /** Attack: send a double-tagged ICMP echo (802.1Q outer + inner tag) to hop into another VLAN. */
  | { type: 'send-double-tagged'; to: Ipv4; outerVlan: number; innerVlan: number }
  /** Windows tracert: probes with TTL 1, 2, 3… until the destination answers or maxHops. */
  | { type: 'traceroute'; to: Ipv4; maxHops?: number }
  /** Start DHCP on a host's DHCP interface (DISCOVER). */
  | { type: 'dhcp-start' }
  /**
   * Configuration management (an automation control node): bring `targets` to the `desired`
   * running-configuration facts, or with `check`, only report what would change (ansible-playbook --check --diff).
   */
  | {
      type: 'ansible-run';
      playbook: string;
      targets: DeviceId[];
      desired: Record<string, string>;
      check?: boolean;
    }
  /** A person changes a router's configuration by hand (configure terminal). */
  | { type: 'set-config'; facts: Record<string, string>; who?: string; why?: string }
  /** Attack: a TCP SYN (half-open) scan of `ports` on `to`, one probe every `intervalMs`. */
  | { type: 'port-scan'; to: Ipv4; ports: number[]; intervalMs?: number }
  /** Attack: broadcast forged ARP replies claiming `impersonate` is at this host's MAC (ARP poisoning). */
  | { type: 'arp-spoof'; impersonate: Ipv4; count?: number; intervalMs?: number }
  /** Send `bytes` of data to a tcp-sink service, with TCP flow and congestion control. */
  | {
      type: 'tcp-transfer';
      to: Ipv4;
      port: number;
      bytes: number;
      initialCwndSegments?: number;
      srcPort?: number;
    }
  /** A cable is cut (or a transceiver fails): both ends lose the link at once. Any device may "perform" it. */
  | { type: 'link-down'; link: LinkId };

export type Timer =
  | { type: 'arp-timeout'; target: Ipv4; attempt: number }
  | { type: 'ping-next'; to: Ipv4; seq: number; count: number }
  | { type: 'ping-timeout'; to: Ipv4; seq: number }
  | { type: 'nd-timeout'; target: string; attempt: number }
  | { type: 'dad-done'; address: string }
  | { type: 'ping6-next'; to: string; seq: number; count: number }
  | { type: 'ping6-timeout'; to: string; seq: number }
  /** A switch powers on and starts spanning tree. */
  | { type: 'stp-start' }
  /** Spanning tree: the forward-delay timer on a port expires (listening → learning → forwarding). */
  | { type: 'stp-forward-delay'; port: InterfaceId; since: number }
  /** OSPF starts on a router. */
  | { type: 'ospf-start' }
  /** OSPF: the wait timer on a broadcast interface ends (DR/BDR election). */
  | { type: 'ospf-wait'; iface: InterfaceId }
  /** OSPF: run SPF (scheduled shortly after the LSDB changes, so changes are batched). */
  | { type: 'ospf-spf' }
  /** The link on this interface has gone down. */
  | { type: 'link-down'; iface: InterfaceId }
  /** HSRP: start on an interface; send the periodic Hello; Speak phase ends; hold timer expires. */
  | { type: 'hsrp-start'; iface: InterfaceId }
  | { type: 'hsrp-hello'; iface: InterfaceId }
  | { type: 'hsrp-speak-end'; iface: InterfaceId }
  | { type: 'hsrp-hold'; iface: InterfaceId; since: number }
  /** TCP bulk transfer: retransmission timeout; the receiving application reads from its buffer. */
  | { type: 'tcp-rto'; localPort: number; since: number }
  | { type: 'tcp-app-read'; localPort: number; remoteIp: Ipv4; remotePort: number }
  /** Port scan: send the next probe; report results when the scan is done. */
  | { type: 'scan-next'; i: number; intervalMs: number }
  | { type: 'scan-report' }
  /** NetFlow: export the flow cache to the collector. */
  | { type: 'netflow-export' }
  /** ARP spoofing: send the next forged reply. */
  | { type: 'arp-spoof-next'; impersonate: Ipv4; left: number; intervalMs: number; n: number }
  /** Traceroute: no answer for this hop within the timeout. */
  | { type: 'trace-timeout'; hop: number }
  /** DHCP client: no answer yet — retry, or give up and self-assign (APIPA). */
  | { type: 'dhcp-retry'; xid: number; attempt: number };

export interface ScheduledAction {
  /** Simulation time in ms. */
  at: number;
  device: DeviceId;
  action: Action;
}

type SimEvent =
  | {
      type: 'arrive';
      time: number;
      seq: number;
      to: PortRef;
      link: string;
      frame: EthernetFrame;
      lost?: boolean;
    }
  | { type: 'action'; time: number; seq: number; device: DeviceId; action: Action }
  | { type: 'timer'; time: number; seq: number; device: DeviceId; timer: Timer };

export type StepInput = Omit<TraceStep, 'index' | 'time' | 'state'>;

/** What device behaviours can see and do. */
export interface SimContext {
  readonly now: number;
  readonly rng: Rng;
  readonly topology: Topology;
  device(id: DeviceId): DeviceSpec;
  iface(device: DeviceId, iface: InterfaceId): InterfaceSpec;
  state<S extends DeviceState>(id: DeviceId): S;
  setState(id: DeviceId, s: DeviceState): void;
  /** Puts a frame on the link attached to `from`. Returns null if the port is unconnected or down. */
  send(from: PortRef, frame: EthernetFrame): Transmission | null;
  /** Finds the link and far-end port attached to a local port. */
  peer(from: PortRef): { link: LinkSpec; to: PortRef } | null;
  schedule(delayMs: number, device: DeviceId, timer: Timer): void;
  step(input: StepInput): void;
  /**
   * Changes a device's configuration during the run — e.g. a DHCP client receiving its address.
   * Only this run's private copy of the topology changes; the scenario's topology is untouched.
   */
  configure(
    device: DeviceId,
    patch: Partial<Pick<DeviceSpec, 'gateway' | 'dns' | 'logging' | 'mgmt'>>,
    iface?: { id: InterfaceId; ip: string },
  ): void;
}

export interface DeviceBehaviour {
  onFrame(ctx: SimContext, device: DeviceSpec, ingress: InterfaceId, frame: EthernetFrame): void;
  onAction?(ctx: SimContext, device: DeviceSpec, action: Action): void;
  onTimer?(ctx: SimContext, device: DeviceSpec, timer: Timer): void;
}

export interface InitialStateOverrides {
  arp?: Record<DeviceId, Omit<ArpEntry, 'updatedAt'>[]>;
  mac?: Record<DeviceId, Omit<MacEntry, 'updatedAt'>[]>;
  dns?: Record<DeviceId, Omit<DnsCacheEntry, 'cachedAt'>[]>;
}

export interface SimulateOptions {
  actions: ScheduledAction[];
  initial?: InitialStateOverrides;
  seed?: number;
  /** Safety valve against runaway scenarios (e.g. a loop without STP). */
  maxSteps?: number;
  /** At the step limit: throw (default — an authoring error), or stop and record a final step (a deliberate loop). */
  onStepLimit?: 'throw' | 'stop';
  /** Ignore events after this time (ms) — needed when protocols send periodic messages for ever. */
  untilMs?: number;
  behaviours: Partial<Record<DeviceSpec['kind'], DeviceBehaviour>>;
}

const DEFAULT_LINK_DELAY_MS = 0.05;

export function buildInitialState(topology: Topology, overrides: InitialStateOverrides = {}): WorldState {
  const world: WorldState = {};
  for (const d of topology.devices) {
    if (d.kind === 'switch') {
      world[d.id] = {
        kind: 'switch',
        macTable: (overrides.mac?.[d.id] ?? []).map((e) => ({ ...e, updatedAt: 0 })),
        errDisabled: [],
        secureMacs: {},
        violations: {},
      };
    } else {
      const ipNode = {
        arp: (overrides.arp?.[d.id] ?? []).map((e) => ({ ...e, updatedAt: 0 })),
        pending: [],
        arpAttempts: {},
        ipId: 0,
        console: [],
        ipv6: initialIpv6State(d),
      };
      world[d.id] =
        d.kind === 'router'
          ? { kind: 'router', ...ipNode, routes: buildRoutes(d), nat: staticNatEntries(d) }
          : {
              kind: 'host',
              ...ipNode,
              awaiting: [],
              tcp: [],
              quic: [],
              dnsCache: (overrides.dns?.[d.id] ?? []).map((e) => ({ ...e, cachedAt: 0 })),
              tasks: [],
              resolutions: [],
              nextPort: 49152,
            };
    }
  }
  return world;
}

export function simulate(original: Topology, opts: SimulateOptions): Trace {
  validateTopology(original);
  // A private copy, so configuration learned during the run (DHCP) never leaks into the scenario.
  const topology: Topology = structuredClone(original);
  const rng = createRng(opts.seed ?? 1);
  const maxSteps = opts.maxSteps ?? 500;
  const initial = buildInitialState(topology, opts.initial);
  // IP identification counters start from a seeded value (they are effectively random in practice).
  for (const d of topology.devices) {
    const s = initial[d.id]!;
    if (s.kind !== 'switch') s.ipId = rng.int(0x1000, 0xefff);
    // Ephemeral ports: Windows uses 49152–65535; start each host somewhere random in that range.
    if (s.kind === 'host') s.nextPort = rng.int(49152, 63000);
  }

  let world: WorldState = initial;
  let now = 0;
  let seq = 0;
  const queue: SimEvent[] = [];
  const steps: TraceStep[] = [];

  const devices = new Map(topology.devices.map((d) => [d.id, d]));
  const downLinks = new Set<LinkId>();
  const tcpDataSeen = new Map<LinkId, number>();
  const push = (e: SimEvent) => {
    // Stable insertion: after all events with time <= e.time.
    let i = queue.length;
    while (i > 0 && queue[i - 1]!.time > e.time) i--;
    queue.splice(i, 0, e);
  };

  const ctx: SimContext = {
    get now() {
      return now;
    },
    rng,
    topology,
    device(id) {
      const d = devices.get(id);
      if (!d) throw new Error(`Unknown device ${id}`);
      return d;
    },
    iface(deviceId, ifaceId) {
      const i = ctx.device(deviceId).interfaces.find((x) => x.id === ifaceId);
      if (!i) throw new Error(`Unknown interface ${deviceId}:${ifaceId}`);
      return i;
    },
    state<S extends DeviceState>(id: DeviceId) {
      return world[id] as S;
    },
    setState(id, s) {
      world = { ...world, [id]: s };
    },
    peer(from) {
      for (const link of topology.links) {
        if (link.a.device === from.device && link.a.iface === from.iface) return { link, to: link.b };
        if (link.b.device === from.device && link.b.iface === from.iface) return { link, to: link.a };
      }
      return null;
    },
    send(from, frame) {
      // Router subinterfaces (router-on-a-stick) transmit on their parent port with an 802.1Q tag,
      // unless they carry the trunk's native VLAN (untagged).
      const ifc = ctx.iface(from.device, from.iface);
      let phys = from;
      let out = frame;
      if (ifc.parent) {
        phys = { device: from.device, iface: ifc.parent };
        if (ifc.nativeVlan !== ifc.vlan) out = { ...frame, dot1q: { vid: ifc.vlan ?? 1, pcp: 0, dei: 0 } };
      }
      const p = ctx.peer(phys);
      if (!p) return null;
      if (downLinks.has(p.link.id)) return null;
      if (ctx.iface(phys.device, phys.iface).up === false) return null;
      if (ctx.iface(p.to.device, p.to.iface).up === false) return null;
      const delay = p.link.delayMs ?? DEFAULT_LINK_DELAY_MS;
      let lost = false;
      const l4 = out.payload.kind === 'ipv4' ? out.payload.payload : null;
      if (p.link.dropTcpData && l4?.kind === 'tcp' && (l4.data ?? 0) > 0) {
        const n = (tcpDataSeen.get(p.link.id) ?? 0) + 1;
        tcpDataSeen.set(p.link.id, n);
        lost = p.link.dropTcpData.includes(n);
      }
      push({ type: 'arrive', time: now + delay, seq: seq++, to: p.to, link: p.link.id, frame: out, lost });
      return { link: p.link.id, from: phys, to: p.to, frame: out };
    },
    schedule(delayMs, device, timer) {
      push({ type: 'timer', time: now + delayMs, seq: seq++, device, timer });
    },
    step(input) {
      steps.push({ ...input, index: steps.length, time: now, state: world });
    },
    configure(deviceId, patch, iface) {
      const d = ctx.device(deviceId);
      Object.assign(d, patch);
      if (iface) {
        const i = d.interfaces.find((x) => x.id === iface.id);
        if (i) i.ip = iface.ip;
      }
    },
  };

  for (const d of topology.devices)
    for (const i of d.interfaces)
      if (d.kind === 'router' && i.hsrp)
        push({
          type: 'timer',
          time: i.hsrp.startAtMs ?? 0,
          seq: seq++,
          device: d.id,
          timer: { type: 'hsrp-start', iface: i.id },
        });
  for (const d of topology.devices)
    if (d.kind === 'router' && d.ospf)
      push({
        type: 'timer',
        time: d.ospf.startAtMs ?? 0,
        seq: seq++,
        device: d.id,
        timer: { type: 'ospf-start' },
      });
  for (const d of topology.devices)
    if (d.kind === 'switch' && d.stp)
      push({
        type: 'timer',
        time: d.stp.startAtMs ?? 0,
        seq: seq++,
        device: d.id,
        timer: { type: 'stp-start' },
      });
  for (const a of opts.actions)
    push({ type: 'action', time: a.at, seq: seq++, device: a.device, action: a.action });

  while (queue.length > 0) {
    if (steps.length >= maxSteps) {
      if (opts.onStepLimit !== 'stop')
        throw new Error(`Simulation exceeded ${maxSteps} steps — possible loop.`);
      const inFlight = queue.filter((e) => e.type === 'arrive').length;
      ctx.step({
        device: steps.at(-1)?.device ?? topology.devices[0]!.id,
        kind: 'sim-limit',
        layer: 2,
        summary: `Simulation stopped after ${maxSteps} steps — ${inFlight} frame${inFlight === 1 ? ' is' : 's are'} still on the wire, and nothing would ever stop them`,
        decision: {
          rule: 'step-limit',
          detail: `Ethernet frames have no TTL, so in a Layer 2 loop they circulate until the loop is broken. A real network would keep going at line rate — the simulation stops here so your browser doesn't. ${inFlight} frames were still in flight.`,
          data: { inFlight },
        },
      });
      break;
    }
    const ev = queue.shift()!;
    if (opts.untilMs !== undefined && ev.time > opts.untilMs) break;
    now = ev.time;
    if (ev.type === 'arrive' && ev.lost) {
      const l4 = ev.frame.payload.kind === 'ipv4' ? ev.frame.payload.payload : null;
      const changes = duplexErrors(ctx, ev.link);
      ctx.step({
        device: ev.to.device,
        kind: 'link-loss',
        layer: 1,
        ingress: ev.to.iface,
        frame: ev.frame,
        summary: `The segment never arrives: it is lost on link ${ev.link}`,
        decision: {
          rule: 'link-loss',
          detail: `A frame can be lost to bit errors (the receiver's NIC drops it on a bad FCS) or dropped by a congested queue somewhere along the path. IP doesn't notice or care. ${l4?.kind === 'tcp' ? 'TCP will notice — through duplicate ACKs or a timeout — and send the data again.' : ''}`,
          data: { link: ev.link },
        },
        ...(changes.length ? { changes } : {}),
      });
      continue;
    }
    if (ev.type === 'arrive') {
      const d = ctx.device(ev.to.device);
      const subs = d.interfaces.filter((i) => i.parent === ev.to.iface);
      if (subs.length) {
        // Router-on-a-stick: hand the frame to the subinterface for its VLAN, with the tag removed.
        const vid = ev.frame.dot1q?.vid;
        const sub = subs.find((s) =>
          vid === undefined ? s.nativeVlan === s.vlan : s.vlan === vid && s.nativeVlan !== s.vlan,
        );
        if (!sub) {
          ctx.step({
            device: d.id,
            kind: 'nic-drop',
            layer: 2,
            ingress: ev.to.iface,
            frame: ev.frame,
            summary: `${d.label} drops the frame: no subinterface on ${ev.to.iface} handles ${vid === undefined ? 'untagged frames' : `VLAN ${vid}`}`,
            decision: {
              rule: 'no-subinterface',
              detail: `A router port in router-on-a-stick mode only accepts frames for the VLANs it has subinterfaces for (encapsulation dot1q <vlan>).`,
            },
          });
        } else {
          const { dot1q: _tag, ...untagged } = ev.frame;
          void _tag;
          behaviourFor(d, opts.behaviours).onFrame(ctx, d, sub.id, untagged);
        }
        continue;
      }
      behaviourFor(d, opts.behaviours).onFrame(ctx, d, ev.to.iface, ev.frame);
    } else if (ev.type === 'action' && ev.action.type === 'link-down') {
      const link = topology.links.find((l) => l.id === (ev.action as { link: LinkId }).link);
      if (!link) throw new Error(`Unknown link ${(ev.action as { link: LinkId }).link}`);
      downLinks.add(link.id);
      const name = (r: PortRef) => `${ctx.device(r.device).label} ${r.iface}`;
      ctx.step({
        device: ev.device,
        kind: 'link-down',
        layer: 1,
        summary: `The link between ${name(link.a)} and ${name(link.b)} fails`,
        decision: {
          rule: 'link-down',
          detail: `A cable is cut (or a transceiver dies). Both ends lose the signal at once and their interfaces go down/down — no protocol has to notice it; the line protocol drops immediately.`,
          data: { link: link.id },
        },
      });
      for (const end of [link.a, link.b])
        push({
          type: 'timer',
          time: now,
          seq: seq++,
          device: end.device,
          timer: { type: 'link-down', iface: end.iface },
        });
    } else if (ev.type === 'action') {
      const d = ctx.device(ev.device);
      const b = behaviourFor(d, opts.behaviours);
      if (!b.onAction) throw new Error(`${d.kind} ${d.id} cannot perform actions`);
      b.onAction(ctx, d, ev.action);
    } else {
      const d = ctx.device(ev.device);
      behaviourFor(d, opts.behaviours).onTimer?.(ctx, d, ev.timer);
    }
  }

  return { topology: original, initial, steps };
}

function behaviourFor(d: DeviceSpec, behaviours: SimulateOptions['behaviours']): DeviceBehaviour {
  const kind = d.kind === 'server' ? 'host' : d.kind;
  const b = behaviours[d.kind] ?? behaviours[kind];
  if (!b) throw new Error(`No behaviour registered for device kind "${d.kind}"`);
  return b;
}

/** Catches authoring mistakes early: dangling links, duplicate IDs, double-connected ports. */
export function validateTopology(t: Topology): void {
  const ids = new Set<string>();
  for (const d of t.devices) {
    if (ids.has(d.id)) throw new Error(`Duplicate device id ${d.id}`);
    ids.add(d.id);
  }
  const used = new Set<string>();
  for (const l of t.links) {
    for (const end of [l.a, l.b]) {
      const d = t.devices.find((x) => x.id === end.device);
      if (!d) throw new Error(`Link ${l.id} references unknown device ${end.device}`);
      if (!d.interfaces.some((i) => i.id === end.iface))
        throw new Error(`Link ${l.id} references unknown interface ${end.device}:${end.iface}`);
      const key = `${end.device}:${end.iface}`;
      if (used.has(key)) throw new Error(`Port ${key} is connected twice`);
      used.add(key);
    }
  }
}

/**
 * A frame lost on a link whose ends disagree about duplex is counted the way the ports count it:
 * the half-duplex end sees a late collision (the other end transmitted mid-frame), and the
 * full-duplex end receives the damaged frame as a CRC error. Simplified: one of each per loss.
 */
function duplexErrors(ctx: SimContext, linkId: LinkId): StateChange[] {
  const link = ctx.topology.links.find((l) => l.id === linkId);
  if (!link) return [];
  const ends = [link.a, link.b];
  const duplex = ends.map((e) => ctx.iface(e.device, e.iface).duplex ?? 'full');
  if (duplex[0] === duplex[1]) return [];
  return ends.map((e, i) => {
    const s = ctx.state<DeviceState>(e.device);
    const before = s.ifErrors?.[e.iface] ?? { crc: 0, lateCollisions: 0 };
    const after =
      duplex[i] === 'half'
        ? { ...before, lateCollisions: before.lateCollisions + 1 }
        : { ...before, crc: before.crc + 1 };
    ctx.setState(e.device, { ...s, ifErrors: { ...s.ifErrors, [e.iface]: after } });
    return {
      device: e.device,
      table: 'counters' as const,
      op: 'update' as const,
      key: e.iface,
      before,
      after,
    };
  });
}
