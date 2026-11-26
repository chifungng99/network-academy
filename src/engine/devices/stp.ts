/**
 * Spanning tree for switches: IEEE 802.1D (Cisco PVST+) and, in a simplified form, 802.1w (Rapid PVST+).
 *
 *   ELECT  — every switch starts by claiming to be the root and sends BPDUs. A switch that hears of
 *            a better (lower) root bridge ID adopts it and passes the news on.
 *   ROLES  — root port: the best path to the root (lowest cost, then sender bridge ID, then sender
 *            port ID). Designated port: the best port on each link towards the root. Every other
 *            port is an alternate (or backup) port and blocks.
 *   STATES — 802.1D: blocking → listening → learning → forwarding, one forward delay (15 s) each for
 *            listening and learning. Rapid: discarding → forwarding as soon as the link's
 *            proposal/agreement handshake completes. PortFast edge ports forward at once.
 *
 * Simplifications (stated in scenario assumptions and ACCURACY.md): one instance (shown as VLAN 1)
 * rather than one per VLAN; BPDUs are sent when a switch starts and whenever its information
 * changes — the 2-second hello and max-age expiry are not simulated; the RSTP proposal/agreement
 * handshake is represented by a short delay, not by its own BPDUs; topology change notifications
 * and MAC-table flushing are not modelled.
 */
import type { SimContext } from '../core/simulator';
import type {
  BridgeId,
  DeviceSpec,
  InterfaceId,
  InterfaceSpec,
  PriorityVector,
  StateChange,
  StpPort,
  StpPortState,
  StpRole,
  StpState,
  SwitchState,
  Transmission,
} from '../core/types';
import { STP_MAC, type BpduPacket, type EthernetFrame } from '../pdu/types';

const VLAN = 1;
const DEFAULT_FORWARD_DELAY_MS = 15_000;
/** Time for the RSTP proposal/agreement handshake on a point-to-point link (illustrative). */
const RAPID_SYNC_MS = 50;

export function costForSpeed(mbps: number): number {
  if (mbps >= 10_000) return 2;
  if (mbps >= 1000) return 4;
  if (mbps >= 100) return 19;
  return 100;
}

export function compareBridgeIds(a: BridgeId, b: BridgeId): number {
  return a.priority - b.priority || (a.mac < b.mac ? -1 : a.mac > b.mac ? 1 : 0);
}

export function compareVectors(a: PriorityVector, b: PriorityVector): number {
  return (
    compareBridgeIds(a.rootId, b.rootId) ||
    a.rootCost - b.rootCost ||
    compareBridgeIds(a.bridgeId, b.bridgeId) ||
    a.portId - b.portId
  );
}

/** Cisco style: "32769 (32768 + VLAN 1), 001e.7a51.0001" is long; this is the compact "32769.001e.7a51.0001". */
export function formatBridgeId(b: BridgeId): string {
  const hex = b.mac.replace(/:/g, '');
  return `${b.priority}.${hex.slice(0, 4)}.${hex.slice(4, 8)}.${hex.slice(8)}`;
}

export function formatPortId(id: number): string {
  return `${id >> 8}.${id & 0xff}`;
}

const forwardDelay = (d: DeviceSpec) => d.stp?.forwardDelayMs ?? DEFAULT_FORWARD_DELAY_MS;

/** Whether a switch port passes data frames (true for switches without spanning tree). */
export function portForwards(state: SwitchState, device: DeviceSpec, port: InterfaceId): boolean {
  if (!device.stp) return true;
  return state.stp?.ports[port]?.state === 'forwarding';
}

/** Whether a switch learns MAC addresses from frames arriving on a port. */
export function portLearns(state: SwitchState, device: DeviceSpec, port: InterfaceId): boolean {
  if (!device.stp) return true;
  const s = state.stp?.ports[port]?.state;
  return s === 'forwarding' || s === 'learning';
}

function describeState(p: StpPort, mode: StpState['mode']): string {
  if (p.state === 'forwarding') return 'forwarding';
  if (p.state === 'learning') return 'learning (records MAC addresses, still drops data)';
  if (p.state === 'listening') return 'listening (exchanging BPDUs, drops data)';
  return mode === 'rapid-pvst' ? 'discarding' : 'blocking';
}

function bpduFor(
  device: DeviceSpec,
  st: StpState,
  port: InterfaceSpec,
  p: StpPort,
  age: number,
): EthernetFrame {
  const rapid = st.mode === 'rapid-pvst';
  const payload: BpduPacket = {
    kind: 'bpdu',
    version: rapid ? 2 : 0,
    tc: false,
    rootId: st.rootId,
    rootCost: st.rootCost,
    bridgeId: st.bridgeId,
    portId: p.portId,
    messageAge: age,
    maxAge: 20,
    helloTime: 2,
    forwardDelay: forwardDelay(device) / 1000,
    ...(rapid
      ? {
          role: p.role,
          learning: p.state === 'learning' || p.state === 'forwarding',
          forwarding: p.state === 'forwarding',
          proposal: p.role === 'designated' && p.state !== 'forwarding' && !p.edge,
        }
      : {}),
  };
  return { kind: 'ethernet', dst: STP_MAC, src: port.mac, etherType: rapid ? 39 : 38, payload };
}

function messageAge(st: StpState): number {
  if (!st.rootPort) return 0;
  return (st.ports[st.rootPort]?.receivedAge ?? 0) + 1;
}

function sendBpdus(ctx: SimContext, device: DeviceSpec, st: StpState, ports: InterfaceId[]): Transmission[] {
  const errDisabled = ctx.state<SwitchState>(device.id).errDisabled;
  const out: Transmission[] = [];
  for (const id of ports) {
    if (errDisabled.includes(id)) continue;
    const p = st.ports[id]!;
    const t = ctx.send(
      { device: device.id, iface: id },
      bpduFor(device, st, ctx.iface(device.id, id), p, messageAge(st)),
    );
    if (t) out.push(t);
  }
  return out;
}

/** Elects the root and assigns port roles from the information stored on each port. */
function computeRoles(st: StpState): StpState {
  const me = st.bridgeId;
  let best: PriorityVector = { rootId: me, rootCost: 0, bridgeId: me, portId: 0 };
  let rootPort: InterfaceId | undefined;
  for (const [id, p] of Object.entries(st.ports)) {
    if (!p.received || p.rootInconsistent) continue;
    const cand: PriorityVector = { ...p.received, rootCost: p.received.rootCost + p.cost };
    // Equal on every field (e.g. two links to the same port): the lower local port ID wins.
    const c = compareVectors(cand, best);
    if (c < 0 || (c === 0 && rootPort && p.portId < st.ports[rootPort]!.portId)) {
      best = cand;
      rootPort = id;
    }
  }
  const rootId = rootPort ? best.rootId : me;
  const rootCost = rootPort ? best.rootCost : 0;
  const ports: Record<InterfaceId, StpPort> = {};
  for (const [id, p] of Object.entries(st.ports)) {
    let role: StpRole;
    if (id === rootPort) role = 'root';
    else if (p.rootInconsistent || !p.received) role = 'designated';
    else {
      const mine: PriorityVector = { rootId, rootCost, bridgeId: me, portId: p.portId };
      if (compareVectors(mine, p.received) < 0) role = 'designated';
      else role = compareBridgeIds(p.received.bridgeId, me) === 0 ? 'backup' : 'alternate';
    }
    ports[id] = { ...p, role };
  }
  return { ...st, rootId, rootCost, rootPort, ports };
}

/**
 * RSTP's fast handshake needs an RSTP neighbour to agree. Towards a host (no PortFast) or an
 * 802.1D switch, a designated port falls back to the forward-delay timers.
 */
function rapidHandshake(ctx: SimContext, device: DeviceSpec, port: InterfaceId): boolean {
  const peer = ctx.peer({ device: device.id, iface: port });
  if (!peer) return false;
  const other = ctx.device(peer.to.device);
  return other.kind === 'switch' && other.stp?.mode === 'rapid-pvst';
}

/** Moves each port towards the state its role calls for, starting timers where needed. */
function applyStates(ctx: SimContext, device: DeviceSpec, st: StpState, prev?: StpState): StpState {
  const rapid = st.mode === 'rapid-pvst';
  const ports: Record<InterfaceId, StpPort> = {};
  for (const [id, p] of Object.entries(st.ports)) {
    let state: StpPortState = p.state;
    let since = p.since;
    const go = (s: StpPortState) => {
      state = s;
      since = ctx.now;
    };
    if (p.rootInconsistent) {
      if (state !== (rapid ? 'discarding' : 'blocking')) go(rapid ? 'discarding' : 'blocking');
    } else if (p.role === 'alternate' || p.role === 'backup') {
      if (state !== 'blocking' && state !== 'discarding') go(rapid ? 'discarding' : 'blocking');
    } else if (p.edge) {
      if (state !== 'forwarding') go('forwarding');
    } else if (rapid) {
      const wasBlocked = !prev || ['alternate', 'backup'].includes(prev.ports[id]?.role ?? '') || since < 0;
      if (state === 'forwarding') {
        // already forwarding
      } else if (rapidHandshake(ctx, device, id)) {
        // (Re)start the proposal/agreement handshake; any earlier pending timer becomes stale.
        go('discarding');
        ctx.schedule(RAPID_SYNC_MS, device.id, { type: 'stp-forward-delay', port: id, since });
      } else if (wasBlocked) {
        go('discarding');
        ctx.schedule(forwardDelay(device), device.id, { type: 'stp-forward-delay', port: id, since });
      }
    } else if (state === 'blocking') {
      go('listening');
      ctx.schedule(forwardDelay(device), device.id, { type: 'stp-forward-delay', port: id, since });
    }
    ports[id] = { ...p, state, since };
  }
  return { ...st, ports };
}

function rolesTable(st: StpState): string {
  return Object.entries(st.ports)
    .map(([id, p]) => `${id} ${p.role}${p.rootInconsistent ? ' (root-inconsistent)' : ''}`)
    .join(', ');
}

function setStp(ctx: SimContext, device: DeviceSpec, stp: StpState) {
  ctx.setState(device.id, { ...ctx.state<SwitchState>(device.id), stp });
}

// ── Start-up ────────────────────────────────────────────────────────────

export function startStp(ctx: SimContext, device: DeviceSpec) {
  const cfg = device.stp!;
  const mode = cfg.mode ?? 'pvst';
  const bridgeId: BridgeId = { priority: (cfg.priority ?? 32768) + VLAN, mac: device.interfaces[0]!.mac };
  const ports: Record<InterfaceId, StpPort> = {};
  // Port number as IOS shows it (Gi1/0/23 → 23), falling back to position if names would collide.
  const nums = device.interfaces.map((i) => Number(/(\d+)$/.exec(i.id)?.[1] ?? 0));
  const unique = new Set(nums).size === nums.length && !nums.includes(0);
  device.interfaces.forEach((ifc, n) => {
    if (!ctx.peer({ device: device.id, iface: ifc.id }) || ifc.up === false) return;
    ports[ifc.id] = {
      role: 'designated',
      state: mode === 'rapid-pvst' ? 'discarding' : 'blocking',
      portId: (ifc.stp?.portPriority ?? 128) * 256 + (unique ? nums[n]! : n + 1),
      cost: ifc.stp?.cost ?? costForSpeed(ifc.speedMbps ?? 1000),
      edge: Boolean(ifc.stp?.portfast),
      since: -1,
    };
  });
  let st: StpState = { mode, bridgeId, rootId: bridgeId, rootCost: 0, ports };
  st = applyStates(ctx, device, computeRoles(st));
  setStp(ctx, device, st);
  const transmissions = sendBpdus(ctx, device, st, Object.keys(st.ports));
  const edges = Object.entries(st.ports)
    .filter(([, p]) => p.edge)
    .map(([id]) => id);
  const name = mode === 'rapid-pvst' ? 'Rapid PVST+ (802.1w)' : 'PVST+ (802.1D)';
  ctx.step({
    device: device.id,
    kind: 'stp',
    layer: 2,
    transmissions,
    summary: `${device.label} starts spanning tree and claims to be the root (bridge ID ${formatBridgeId(bridgeId)})`,
    decision: {
      rule: 'stp-start',
      detail: `${device.label} runs ${name}. Knowing nothing yet, it assumes it is the root bridge and sends a BPDU out of every connected port saying so: root ${formatBridgeId(bridgeId)} — priority ${cfg.priority ?? 32768} plus VLAN ${VLAN} (the extended system ID), then its MAC address. ${
        mode === 'rapid-pvst'
          ? 'Its ports stay discarding until their roles are agreed with the neighbour.'
          : `Its ports go to listening: for the next ${forwardDelay(device) / 1000} s they exchange BPDUs but drop all data.`
      }${edges.length ? ` ${edges.join(', ')} ${edges.length > 1 ? 'are' : 'is a'} PortFast edge port${edges.length > 1 ? 's' : ''} and forward${edges.length > 1 ? '' : 's'} immediately.` : ''}`,
      data: { root: formatBridgeId(bridgeId) },
    },
    changes: [{ device: device.id, table: 'stp', op: 'add', key: 'root', after: formatBridgeId(bridgeId) }],
  });
}

// ── BPDU received ───────────────────────────────────────────────────────

export function receiveBpdu(
  ctx: SimContext,
  device: DeviceSpec,
  ingress: InterfaceId,
  frame: EthernetFrame,
  bpdu: BpduPacket,
) {
  const sw = ctx.state<SwitchState>(device.id);
  const st = sw.stp!;
  const port = st.ports[ingress];
  if (!port) return;
  const cfg = ctx.iface(device.id, ingress).stp;
  const base = { device: device.id, ingress, frame, layer: 2 as const };
  const received: PriorityVector = {
    rootId: bpdu.rootId,
    rootCost: bpdu.rootCost,
    bridgeId: bpdu.bridgeId,
    portId: bpdu.portId,
  };

  // BPDU guard: a BPDU on an edge port means a switch was plugged in where a host belongs.
  if (cfg?.bpduGuard) {
    const ports = { ...st.ports };
    delete ports[ingress];
    ctx.setState(device.id, {
      ...sw,
      errDisabled: [...sw.errDisabled, ingress],
      stp: { ...st, ports },
    });
    ctx.step({
      ...base,
      kind: 'stp',
      summary: `BPDU guard: ${device.label} puts ${ingress} into err-disabled state — a switch was plugged into an edge port`,
      decision: {
        rule: 'bpdu-guard',
        detail: `${ingress} has spanning-tree bpduguard enabled, so it must never receive a BPDU. One just arrived (from bridge ${formatBridgeId(bpdu.bridgeId)}), so the switch shuts the port down: %SPANTREE-2-BLOCK_BPDUGUARD, then err-disabled. The rest of the network never hears the BPDU, and the tree is unchanged.`,
      },
      changes: [
        {
          device: device.id,
          table: 'stp',
          op: 'update',
          key: ingress,
          before: port.state,
          after: 'err-disabled',
        },
      ],
    });
    return;
  }

  // Root guard: superior information is refused on this port.
  if (cfg?.rootGuard) {
    const mine: PriorityVector = {
      rootId: st.rootId,
      rootCost: st.rootCost,
      bridgeId: st.bridgeId,
      portId: port.portId,
    };
    if (
      compareBridgeIds(received.rootId, st.rootId) < 0 ||
      (port.rootInconsistent && compareVectors(received, mine) < 0)
    ) {
      const next = applyStates(ctx, device, {
        ...st,
        ports: { ...st.ports, [ingress]: { ...port, rootInconsistent: true } },
      });
      setStp(ctx, device, next);
      ctx.step({
        ...base,
        kind: 'stp',
        summary: `Root guard: ${device.label} blocks ${ingress} (root-inconsistent) instead of accepting ${formatBridgeId(bpdu.rootId)} as the new root`,
        decision: {
          rule: 'root-guard',
          detail: `The BPDU claims a better root (${formatBridgeId(bpdu.rootId)}) than the current one (${formatBridgeId(st.rootId)}). ${ingress} has spanning-tree guard root, so it may never become a root port: the switch ignores the claim and blocks the port (%SPANTREE-2-ROOTGUARD_BLOCK). It recovers by itself once the superior BPDUs stop.`,
        },
        changes: [
          {
            device: device.id,
            table: 'stp',
            op: 'update',
            key: ingress,
            before: port.state,
            after: 'root-inconsistent',
          },
        ],
      });
      return;
    }
  }

  // PortFast port hears a BPDU: it loses its edge status and takes part in spanning tree normally.
  const lostEdge = port.edge;
  const updated: StpPort = { ...port, edge: false, received, receivedAge: bpdu.messageAge };
  const before = st;
  let next = computeRoles({ ...st, ports: { ...st.ports, [ingress]: updated } });
  next = applyStates(ctx, device, next, st);
  setStp(ctx, device, next);

  const rootChanged = compareBridgeIds(before.rootId, next.rootId) !== 0;
  const infoChanged = rootChanged || before.rootCost !== next.rootCost || before.rootPort !== next.rootPort;
  const roleChanges = Object.keys(next.ports).filter((id) => before.ports[id]?.role !== next.ports[id]!.role);
  const newlyDesignated = roleChanges.filter((id) => next.ports[id]!.role === 'designated');
  const designated = Object.keys(next.ports).filter((id) => next.ports[id]!.role === 'designated');
  const toSend = infoChanged ? designated : newlyDesignated;
  const transmissions = sendBpdus(ctx, device, next, toSend);

  const changes: StateChange[] = [];
  if (rootChanged)
    changes.push({
      device: device.id,
      table: 'stp',
      op: 'update',
      key: 'root',
      before: formatBridgeId(before.rootId),
      after: formatBridgeId(next.rootId),
    });
  for (const id of roleChanges)
    changes.push({
      device: device.id,
      table: 'stp',
      op: 'update',
      key: id,
      before: before.ports[id]?.role,
      after: `${next.ports[id]!.role}, ${next.ports[id]!.state}`,
    });

  const claim = `root ${formatBridgeId(bpdu.rootId)}, cost ${bpdu.rootCost}, from bridge ${formatBridgeId(bpdu.bridgeId)} port ${formatPortId(bpdu.portId)}`;
  const edgeNote = lostEdge
    ? ` ${ingress} was a PortFast edge port, but a BPDU means another switch is connected, so it loses edge status and runs spanning tree like any other port.`
    : '';
  const states = toSend.length ? ` It sends BPDUs with its new information out of ${toSend.join(', ')}.` : '';

  if (!infoChanged && !roleChanges.length) {
    const mine = next.ports[ingress]!;
    ctx.step({
      ...base,
      kind: 'stp',
      transmissions,
      summary: `${device.label} receives a BPDU on ${ingress}: nothing better than what it already knows`,
      decision: {
        rule: 'stp-no-change',
        detail: `The BPDU says: ${claim}. ${device.label} already knows root ${formatBridgeId(next.rootId)} at cost ${next.rootCost}${next.rootPort ? ` via ${next.rootPort}` : ' (it is the root)'}. ${ingress} stays ${mine.role} (${describeState(mine, next.mode)}).${edgeNote}`,
        data: {
          root: formatBridgeId(next.rootId),
          roles: Object.fromEntries(Object.entries(next.ports).map(([k, p]) => [k, p.role])),
        },
      },
      changes,
    });
    return;
  }

  const rp = next.rootPort;
  const blocked = Object.entries(next.ports).filter(([, p]) => p.role === 'alternate' || p.role === 'backup');
  const summary = rootChanged
    ? `${device.label} learns of a better root, ${formatBridgeId(next.rootId)}: root port ${rp} (cost ${next.rootCost})`
    : blocked.some(([id]) => roleChanges.includes(id))
      ? `${device.label} makes ${blocked
          .filter(([id]) => roleChanges.includes(id))
          .map(([id]) => id)
          .join(', ')} an alternate port and blocks it — the loop is broken`
      : `${device.label} updates its port roles: ${rolesTable(next)}`;
  const why = rootChanged
    ? `The BPDU on ${ingress} says: ${claim}. That root has a lower bridge ID than ${formatBridgeId(before.rootId)}, so ${device.label} stops claiming to be root. Its root port is the port with the cheapest path to the root: ${rp} (sender's cost ${next.ports[rp!]!.received!.rootCost} + port cost ${next.ports[rp!]!.cost} = ${next.rootCost}).`
    : `The BPDU on ${ingress} says: ${claim}.`;
  const blockWhy = blocked.length
    ? ` ${blocked.map(([id, p]) => `${id} receives a better offer from bridge ${formatBridgeId(p.received!.bridgeId)} (root cost ${p.received!.rootCost}) than it could send itself, so it is ${p.role === 'backup' ? 'a backup' : 'an alternate'} port and blocks`).join('; ')}.`
    : '';
  ctx.step({
    ...base,
    kind: 'stp',
    transmissions,
    summary,
    decision: {
      rule: rootChanged
        ? 'stp-new-root'
        : blocked.some(([id]) => roleChanges.includes(id))
          ? 'stp-block'
          : 'stp-roles',
      detail: `${why}${blockWhy} Port roles now: ${rolesTable(next)}.${edgeNote}${states}`,
      data: {
        root: formatBridgeId(next.rootId),
        rootPort: rp,
        roles: Object.fromEntries(Object.entries(next.ports).map(([k, p]) => [k, p.role])),
      },
    },
    changes,
  });
}

// ── Forward-delay timer ─────────────────────────────────────────────────

export function forwardDelayExpired(ctx: SimContext, device: DeviceSpec, port: InterfaceId, since: number) {
  const st = ctx.state<SwitchState>(device.id).stp;
  const p = st?.ports[port];
  if (!st || !p || p.since !== since) return; // superseded by a later change
  if (p.role === 'alternate' || p.role === 'backup' || p.rootInconsistent) return; // must keep blocking
  const rapid = st.mode === 'rapid-pvst';
  const fast = rapid && rapidHandshake(ctx, device, port);
  const from = p.state;
  if (!['listening', 'learning', 'discarding'].includes(from)) return;
  const to: StpPortState = fast || from === 'learning' ? 'forwarding' : 'learning';
  const next: StpPort = { ...p, state: to, since: ctx.now };
  setStp(ctx, device, { ...st, ports: { ...st.ports, [port]: next } });
  if (to === 'learning')
    ctx.schedule(forwardDelay(device), device.id, { type: 'stp-forward-delay', port, since: ctx.now });
  const fd = forwardDelay(device) / 1000;
  const fallback =
    rapid && !fast
      ? ` RSTP only skips the timers when a neighbouring RSTP switch agrees; ${port} has no such neighbour (no PortFast towards a host, or an 802.1D switch), so it falls back to the forward-delay timers.`
      : '';
  ctx.step({
    device: device.id,
    kind: 'stp',
    layer: 2,
    summary: `${device.label} ${port} (${p.role}): ${from} → ${to}`,
    decision: {
      rule: `stp-${to}`,
      detail: fast
        ? `${port} is a ${p.role} port. The RSTP proposal/agreement handshake with the neighbour has completed (in milliseconds — no timers), so the port goes straight to forwarding.`
        : to === 'learning'
          ? `${fd} s (the forward delay) in ${from} without hearing anything that changes ${port}'s role. Now it starts learning: it records source MAC addresses so it won't have to flood everything once it forwards, but still drops data frames.${fallback}`
          : `Another ${fd} s in learning. ${port} now forwards data — ${2 * fd} s after it came up. This wait is why a PC on a port without PortFast can't get a DHCP address for the first half-minute.${fallback}`,
      data: { port, state: to },
    },
    changes: [{ device: device.id, table: 'stp', op: 'update', key: port, before: from, after: to }],
  });
}
