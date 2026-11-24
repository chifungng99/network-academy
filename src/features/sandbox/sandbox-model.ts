/**
 * Sandbox v1: a learner-built network of hosts and switches, turned into an engine Topology and a
 * ping scenario. Pure functions (no React), so the rules are unit-tested.
 */
import {
  defineScenario,
  isValidIpv4,
  type DeviceSpec,
  type LinkSpec,
  type ScenarioDef,
  type Topology,
} from '@/engine';

export type SandboxKind = 'host' | 'switch';

export interface SandboxDevice {
  id: string;
  kind: SandboxKind;
  label: string;
  x: number;
  y: number;
  /** Hosts only. */
  ip?: string;
  prefix?: number;
  gateway?: string;
}

export interface SandboxLink {
  id: string;
  a: string;
  b: string;
}

export interface SandboxModel {
  devices: SandboxDevice[];
  links: SandboxLink[];
}

export const SWITCH_PORTS = 8;
export const MAX_DEVICES = 16;

export function defaultModel(): SandboxModel {
  return {
    devices: [
      { id: 'sw1', kind: 'switch', label: 'SW1', x: 260, y: 60 },
      { id: 'h1', kind: 'host', label: 'PC-1', x: 100, y: 240, ip: '192.168.50.11', prefix: 24 },
      { id: 'h2', kind: 'host', label: 'PC-2', x: 420, y: 240, ip: '192.168.50.12', prefix: 24 },
    ],
    links: [
      { id: 'l1', a: 'h1', b: 'sw1' },
      { id: 'l2', a: 'h2', b: 'sw1' },
    ],
  };
}

const linksOf = (m: SandboxModel, id: string) => m.links.filter((l) => l.a === id || l.b === id);

/** Port capacity: a host has one network card; a switch has SWITCH_PORTS ports. */
export function capacity(kind: SandboxKind): number {
  return kind === 'host' ? 1 : SWITCH_PORTS;
}

/** Why a new link between two devices isn't allowed, or null if it is. */
export function connectProblem(m: SandboxModel, a: string, b: string): string | null {
  if (a === b) return 'A device can’t be cabled to itself.';
  const da = m.devices.find((d) => d.id === a);
  const db = m.devices.find((d) => d.id === b);
  if (!da || !db) return 'Unknown device.';
  if (m.links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a)))
    return `${da.label} and ${db.label} are already connected.`;
  for (const d of [da, db])
    if (linksOf(m, d.id).length >= capacity(d.kind))
      return d.kind === 'host'
        ? `${d.label} has only one network port, and it’s in use.`
        : `${d.label} has no free ports (${SWITCH_PORTS} in this sandbox).`;
  return null;
}

export interface Problem {
  device?: string;
  message: string;
}

/** Configuration problems that would make the network fail in ways the learner didn't intend to test. */
export function validate(m: SandboxModel): Problem[] {
  const out: Problem[] = [];
  const seen = new Map<string, string>();
  for (const d of m.devices) {
    if (d.kind !== 'host') continue;
    if (!d.ip || !isValidIpv4(d.ip))
      out.push({ device: d.id, message: `${d.label} needs a valid IPv4 address.` });
    if (d.prefix === undefined || d.prefix < 1 || d.prefix > 30)
      out.push({ device: d.id, message: `${d.label} needs a prefix length between /1 and /30.` });
    if (d.gateway && !isValidIpv4(d.gateway))
      out.push({ device: d.id, message: `${d.label}’s default gateway isn’t a valid IPv4 address.` });
    if (d.ip && isValidIpv4(d.ip)) {
      const other = seen.get(d.ip);
      if (other)
        out.push({
          device: d.id,
          message: `${d.label} and ${other} both use ${d.ip} — an IP address conflict.`,
        });
      else seen.set(d.ip, d.label);
    }
    if (linksOf(m, d.id).length === 0)
      out.push({ device: d.id, message: `${d.label} isn’t cabled to anything.` });
  }
  const labels = new Set<string>();
  for (const d of m.devices) {
    if (labels.has(d.label))
      out.push({ device: d.id, message: `Two devices are called ${d.label}; names must be unique.` });
    labels.add(d.label);
  }
  return out;
}

const hex2 = (n: number) => n.toString(16).padStart(2, '0');

/** Converts the sandbox into an engine topology: interface names, fictional MACs, positions scaled to the diagram. */
export function toTopology(m: SandboxModel): Topology {
  const xs = m.devices.map((d) => d.x);
  const ys = m.devices.map((d) => d.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // Fit into the 800 × 460 diagram with margins for labels.
  const sx = (x: number) => (maxX === minX ? 400 : 80 + ((x - minX) / (maxX - minX)) * 640);
  const sy = (y: number) => (maxY === minY ? 230 : 70 + ((y - minY) / (maxY - minY)) * 300);

  // Assign ports in link order.
  const portOf = new Map<string, string>(); // `${linkId}:${deviceId}` → interface id
  const used = new Map<string, number>();
  const ifaceFor = (d: SandboxDevice, linkId: string) => {
    const n = (used.get(d.id) ?? 0) + 1;
    used.set(d.id, n);
    const id = d.kind === 'host' ? 'eth0' : `Gi1/0/${n}`;
    portOf.set(`${linkId}:${d.id}`, id);
    return id;
  };
  const byId = new Map(m.devices.map((d) => [d.id, d]));
  for (const l of m.links) {
    ifaceFor(byId.get(l.a)!, l.id);
    ifaceFor(byId.get(l.b)!, l.id);
  }

  const devices: DeviceSpec[] = m.devices.map((d, i) => {
    const position = { x: Math.round(sx(d.x)), y: Math.round(sy(d.y)) };
    if (d.kind === 'switch') {
      const ports = Math.max(1, used.get(d.id) ?? 0);
      return {
        id: d.label,
        kind: 'switch',
        label: d.label,
        model: 'Layer 2 switch (sandbox)',
        position,
        interfaces: Array.from({ length: ports }, (_, p) => ({
          id: `Gi1/0/${p + 1}`,
          mac: `00:1e:7a:${hex2(0x60 + i)}:00:${hex2(p + 1)}`,
        })),
      };
    }
    return {
      id: d.label,
      kind: 'host',
      label: d.label,
      model: 'Host (sandbox)',
      position,
      gateway: d.gateway || undefined,
      interfaces: [
        { id: 'eth0', mac: `00:1a:a0:${hex2(0x60 + i)}:00:${hex2(i + 1)}`, ip: `${d.ip}/${d.prefix}` },
      ],
    };
  });

  const links: LinkSpec[] = m.links.map((l, i) => ({
    id: `L${i + 1}`,
    a: { device: byId.get(l.a)!.label, iface: portOf.get(`${l.id}:${l.a}`)! },
    b: { device: byId.get(l.b)!.label, iface: portOf.get(`${l.id}:${l.b}`)! },
  }));

  return { id: 'sandbox', name: 'Your sandbox network', devices, links };
}

/** A scenario that pings `to` from the host `fromId`, with no narration — the learner explores. */
export function pingScenario(m: SandboxModel, fromId: string, to: string, count: number): ScenarioDef {
  const from = m.devices.find((d) => d.id === fromId)!;
  return defineScenario({
    id: 'sandbox',
    title: `Sandbox: ${from.label} pings ${to}`,
    summary: `${from.label} sends ${count} ping${count === 1 ? '' : 's'} to ${to}. Every cache starts empty.`,
    topology: toTopology(m),
    actions: [{ at: 0, device: from.label, action: { type: 'ping', to, count } }],
    assumptions: [
      'Your network, exactly as you built it. Every ARP cache and MAC address table starts empty.',
      'Hosts behave like Windows 11 (TTL 128, 4-second ping timeout). Switches are simple Layer 2 switches in one VLAN.',
      'MAC addresses are generated and fictional. Positions are scaled to fit the diagram.',
    ],
    narration: [],
    checkpoints: [],
  });
}
