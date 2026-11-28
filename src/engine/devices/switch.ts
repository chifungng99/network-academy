/**
 * Layer 2 switch (IEEE 802.1D forwarding with 802.1Q VLANs):
 *   0. ADMIT  — work out the frame's VLAN from the ingress port: an access port's VLAN, or the
 *               802.1Q tag on a trunk (untagged = native VLAN). Port security is checked here.
 *   1. LEARN  — record the source MAC against the ingress port and VLAN.
 *   2. DECIDE — broadcast/multicast/unknown unicast → flood within the VLAN; known unicast → forward;
 *               destination on the ingress port → filter (drop).
 *   3. EGRESS — access ports send untagged; trunks send tagged, except for the native VLAN.
 * The switch never looks above Layer 2.
 *
 * Spanning tree (devices/stp.ts) decides which ports may learn and forward; BPDUs are handled there.
 *
 * Simplifications (stated in scenario assumptions): no MAC aging timer,
 * multicast is flooded as if IGMP snooping were disabled, no DTP (trunks are configured statically).
 * An access port accepts a tagged frame whose tag equals its own VLAN (stripping that tag) — the
 * behaviour the double-tagging VLAN-hopping attack relies on.
 */
import { isBroadcastMac, isGroupMac, toCiscoMac } from '../addressing/mac';
import type { DeviceBehaviour, SimContext } from '../core/simulator';
import type {
  DeviceSpec,
  InterfaceSpec,
  MacEntry,
  StateChange,
  SwitchState,
  Transmission,
} from '../core/types';
import { STP_MAC, type EthernetFrame } from '../pdu/types';
import { forwardDelayExpired, portForwards, portLearns, receiveBpdu, startStp } from './stp';
import { dhcpSnoopingBlocks } from './dhcp';
import { daiBlocks, snoopingLearn } from './l2-security';
import { spanCopy } from './monitoring';

const isTrunk = (p: InterfaceSpec) => p.mode === 'trunk';
const nativeOf = (p: InterfaceSpec) => p.nativeVlan ?? 1;
const allows = (p: InterfaceSpec, vlan: number) => !p.allowedVlans || p.allowedVlans.includes(vlan);

/** Whether a port carries a VLAN. */
export function portCarries(p: InterfaceSpec, vlan: number): boolean {
  return isTrunk(p) ? allows(p, vlan) : (p.vlan ?? 1) === vlan;
}

function vlanList(p: InterfaceSpec): string {
  return p.allowedVlans ? p.allowedVlans.join(',') : 'all';
}

/** Removes the outer tag (promoting an inner tag, if any). */
function popTag(frame: EthernetFrame): EthernetFrame {
  const { dot1q: _outer, dot1qInner, ...rest } = frame;
  void _outer;
  return dot1qInner ? { ...rest, dot1q: dot1qInner } : rest;
}

/** Adds an outer tag (an existing tag becomes the inner one). */
function pushTag(frame: EthernetFrame, vid: number): EthernetFrame {
  const tag = { vid, pcp: 0, dei: 0 as const };
  return frame.dot1q ? { ...frame, dot1q: tag, dot1qInner: frame.dot1q } : { ...frame, dot1q: tag };
}

type Base = { device: string; ingress: string; frame: EthernetFrame };

/** Step 0: the VLAN a frame belongs to, and the frame as the switch handles it internally (outer tag removed). */
function admit(
  ctx: SimContext,
  device: DeviceSpec,
  port: InterfaceSpec,
  frame: EthernetFrame,
  base: Base,
): { vlan: number; frame: EthernetFrame } | null {
  if (isTrunk(port)) {
    const vlan = frame.dot1q?.vid ?? nativeOf(port);
    if (!allows(port, vlan)) {
      ctx.step({
        ...base,
        kind: 'filter',
        layer: 2,
        summary: `${device.label} drops the frame: VLAN ${vlan} is not allowed on trunk ${port.id}`,
        decision: {
          rule: 'vlan-not-allowed',
          detail: `${port.id} only carries VLANs ${vlanList(port)} (switchport trunk allowed vlan). A frame for any other VLAN is discarded on arrival.`,
        },
      });
      return null;
    }
    return { vlan, frame: frame.dot1q ? popTag(frame) : frame };
  }
  const vlan = port.vlan ?? 1;
  if (frame.dot1q) {
    if (frame.dot1q.vid !== vlan) {
      ctx.step({
        ...base,
        kind: 'filter',
        layer: 2,
        summary: `${device.label} drops a tagged frame (VLAN ${frame.dot1q.vid}) on access port ${port.id}`,
        decision: {
          rule: 'tagged-on-access',
          detail: `${port.id} is an access port in VLAN ${vlan}; it does not accept frames tagged for other VLANs.`,
        },
      });
      return null;
    }
    return { vlan, frame: popTag(frame) };
  }
  return { vlan, frame };
}

/** Port security on an access port. Returns false if the frame must be dropped. */
function portSecurity(
  ctx: SimContext,
  device: DeviceSpec,
  port: InterfaceSpec,
  frame: EthernetFrame,
  base: Base,
): boolean {
  const cfg = port.portSecurity;
  if (!cfg) return true;
  const state = ctx.state<SwitchState>(device.id);
  const secure = state.secureMacs[port.id] ?? [];
  if (secure.includes(frame.src)) return true;
  const max = cfg.maximum ?? 1;
  if (secure.length < max) {
    ctx.setState(device.id, {
      ...state,
      secureMacs: { ...state.secureMacs, [port.id]: [...secure, frame.src] },
    });
    ctx.step({
      ...base,
      kind: 'mac-learn',
      layer: 2,
      summary: `${device.label} port security: ${frame.src} becomes a secure ${cfg.sticky ? 'sticky ' : ''}MAC on ${port.id} (${secure.length + 1} of ${max})`,
      decision: {
        rule: 'port-security-learn',
        detail: `Port security allows up to ${max} MAC address${max > 1 ? 'es' : ''} on ${port.id}. ${cfg.sticky ? 'With sticky learning, the address is written into the running configuration (switchport port-security mac-address sticky …), so it survives a reload once saved.' : 'It was learned dynamically and is forgotten if the port goes down.'}`,
      },
      changes: [
        {
          device: device.id,
          table: 'port-security',
          op: 'add',
          key: `${port.id} ${frame.src}`,
          after: 'secure',
        },
      ],
    });
    return true;
  }
  const violation = cfg.violation ?? 'shutdown';
  // Protect mode drops silently: no log and no violation count.
  const count = (state.violations[port.id] ?? 0) + (violation === 'protect' ? 0 : 1);
  const next: SwitchState = { ...state, violations: { ...state.violations, [port.id]: count } };
  if (violation === 'shutdown') next.errDisabled = [...state.errDisabled, port.id];
  ctx.setState(device.id, next);
  ctx.step({
    ...base,
    kind: 'filter',
    layer: 2,
    summary:
      violation === 'shutdown'
        ? `Port-security violation on ${port.id}: ${frame.src} is not allowed — ${device.label} puts the port into err-disabled state`
        : `Port-security violation on ${port.id}: ${device.label} drops the frame from ${frame.src}${violation === 'restrict' ? ' and logs it' : ''}`,
    decision: {
      rule: `port-security-${violation}`,
      detail:
        violation === 'shutdown'
          ? `${port.id} already has its maximum of ${max} secure MAC address${max > 1 ? 'es' : ''} (${secure.join(', ')}). With violation mode shutdown (the default), the switch disables the whole port: %PORT_SECURITY-2-PSECURE_VIOLATION, then the port is err-disabled until an administrator runs shutdown / no shutdown (or err-disable recovery is configured). Every device on the port loses its connection.`
          : violation === 'restrict'
            ? `Mode restrict: frames from unknown MACs are dropped, a syslog message is sent and the violation counter (now ${count}) increases. The port stays up for the secure address.`
            : 'Mode protect: frames from unknown MACs are dropped silently — no log, no counter. The port stays up.',
    },
    changes:
      violation === 'shutdown'
        ? [
            {
              device: device.id,
              table: 'port-security',
              op: 'update',
              key: port.id,
              before: 'up',
              after: 'err-disabled',
            },
          ]
        : [],
  });
  return false;
}

export const switchBehaviour: DeviceBehaviour = {
  onTimer(ctx, device, timer) {
    if (timer.type === 'stp-start') startStp(ctx, device);
    else if (timer.type === 'stp-forward-delay') forwardDelayExpired(ctx, device, timer.port, timer.since);
  },

  onFrame(ctx, device, ingress, rawFrame) {
    const port = ctx.iface(device.id, ingress);
    const base: Base = { device: device.id, ingress, frame: rawFrame };
    spanCopy(ctx, device, ingress, rawFrame);
    if (ctx.state<SwitchState>(device.id).errDisabled.includes(ingress)) {
      ctx.step({
        ...base,
        kind: 'filter',
        layer: 1,
        summary: `${device.label} ignores the frame: ${ingress} is err-disabled`,
        decision: {
          rule: 'err-disabled',
          detail:
            'The port was shut down by a port-security violation; nothing is received or sent until it is re-enabled.',
        },
      });
      return;
    }
    if (device.stp) {
      const sw = ctx.state<SwitchState>(device.id);
      if (!sw.stp) return; // not powered on yet
      if (rawFrame.dst === STP_MAC && rawFrame.payload.kind === 'bpdu') {
        receiveBpdu(ctx, device, ingress, rawFrame, rawFrame.payload);
        return;
      }
      if (!portLearns(sw, device, ingress)) {
        const p = sw.stp.ports[ingress];
        ctx.step({
          ...base,
          kind: 'filter',
          layer: 2,
          summary: `${device.label} discards the frame: ${ingress} is ${p?.rootInconsistent ? 'root-inconsistent' : (p?.state ?? 'blocking')}${p && (p.role === 'alternate' || p.role === 'backup') ? ` (${p.role} port)` : ''}`,
          decision: {
            rule: 'stp-discard',
            detail:
              p && (p.role === 'alternate' || p.role === 'backup')
                ? `Spanning tree has made ${ingress} ${p.role === 'alternate' ? 'an alternate' : 'a backup'} port to break a loop. It still receives BPDUs, but data frames arriving on it are dropped and nothing is sent out of it.`
                : `${ingress} is not forwarding yet (${p?.state ?? 'blocking'}): spanning tree has not finished deciding it is safe, so data frames are dropped.`,
          },
        });
        return;
      }
    }
    const admitted = admit(ctx, device, port, rawFrame, base);
    if (!admitted) return;
    if (!portSecurity(ctx, device, port, rawFrame, base)) return;
    if (dhcpSnoopingBlocks(ctx, device, ingress, admitted.frame)) return;
    if (daiBlocks(ctx, device, ingress, admitted.frame, admitted.vlan)) return;
    const { vlan, frame } = admitted;
    const tagNote = rawFrame.dot1q
      ? `The frame arrived tagged for VLAN ${rawFrame.dot1q.vid}${rawFrame.dot1qInner ? ` (with a second, inner tag for VLAN ${rawFrame.dot1qInner.vid})` : ''}; the switch removes the tag while it handles the frame. `
      : isTrunk(port)
        ? `The frame arrived untagged on trunk ${ingress}, so it belongs to the native VLAN ${vlan}. `
        : '';
    let state = ctx.state<SwitchState>(device.id);

    // ── 1. Learn ──────────────────────────────────────────────────────────
    const existing = state.macTable.find((e) => e.mac === frame.src && e.vlan === vlan);
    const entry: MacEntry = { mac: frame.src, vlan, port: ingress, type: 'dynamic', updatedAt: ctx.now };
    let change: StateChange;
    let summary: string;
    let rule: string;
    if (!existing) {
      state = { ...state, macTable: [...state.macTable, entry] };
      change = { device: device.id, table: 'mac', op: 'add', key: frame.src, after: entry };
      summary = `${device.label} learns that ${frame.src} is reachable via ${ingress} (VLAN ${vlan})`;
      rule = 'learn-new';
    } else if (existing.port === ingress) {
      state = { ...state, macTable: state.macTable.map((e) => (e === existing ? entry : e)) };
      change = {
        device: device.id,
        table: 'mac',
        op: 'refresh',
        key: frame.src,
        before: existing,
        after: entry,
      };
      summary = `${device.label} already knows ${frame.src} is on ${ingress}; it resets the entry's age timer`;
      rule = 'learn-refresh';
    } else {
      state = { ...state, macTable: state.macTable.map((e) => (e === existing ? entry : e)) };
      change = {
        device: device.id,
        table: 'mac',
        op: 'update',
        key: frame.src,
        before: existing,
        after: entry,
      };
      summary = `${device.label} sees ${frame.src} move from ${existing.port} to ${ingress} and updates its table`;
      rule = 'learn-move';
    }
    ctx.setState(device.id, state);
    // A refresh (MAC already known on this port) changes nothing visible, so it is folded into the
    // forwarding step rather than shown as a step of its own.
    const refresh = rule === 'learn-refresh';
    const carried = refresh ? [change] : [];
    const learnNote =
      tagNote +
      (refresh ? `Source ${frame.src} is already known on ${ingress} (its age timer is reset). ` : '');
    if (!refresh)
      ctx.step({
        ...base,
        kind: 'mac-learn',
        layer: 2,
        summary,
        decision: {
          rule,
          detail: `${tagNote}Source MAC ${toCiscoMac(frame.src)} arrived on ${ingress} in VLAN ${vlan}, so frames for it in VLAN ${vlan} should be sent out of ${ingress}.`,
          data: { vlan },
        },
        changes: [change],
      });
    // DHCP snooping records a binding from each genuine Ack (before it is forwarded to the client).
    snoopingLearn(ctx, device, ingress, frame, vlan);

    // Learning state: the address is recorded, but the frame goes no further.
    if (!portForwards(state, device, ingress)) {
      ctx.step({
        ...base,
        kind: 'filter',
        layer: 2,
        summary: `${device.label} drops the frame: ${ingress} is learning, not forwarding yet`,
        decision: {
          rule: 'stp-learning',
          detail: `${learnNote}In the learning state a port records source MAC addresses (so the table is ready when it starts forwarding) but still drops the frames themselves.`,
        },
        changes: carried,
      });
      return;
    }

    // ── 3. Egress: tag for trunks (except the native VLAN), untagged for access ports ──
    const errDisabled = state.errDisabled;
    const egressFrame = (out: InterfaceSpec) =>
      isTrunk(out) && vlan !== nativeOf(out) ? pushTag(frame, vlan) : frame;
    const sendOut = (out: InterfaceSpec) => ctx.send({ device: device.id, iface: out.id }, egressFrame(out));
    const describePort = (out: InterfaceSpec) =>
      isTrunk(out)
        ? `${out.id} (trunk${vlan === nativeOf(out) ? ', native VLAN — untagged' : `, tagged VLAN ${vlan}`})`
        : out.id;

    // ── 2. Forwarding decision ────────────────────────────────────────────
    const floodPorts = device.interfaces.filter(
      (i) =>
        i.id !== ingress &&
        portCarries(i, vlan) &&
        i.up !== false &&
        !errDisabled.includes(i.id) &&
        portForwards(state, device, i.id) &&
        ctx.peer({ device: device.id, iface: i.id }),
    );
    const anyTrunk = floodPorts.some(isTrunk);
    const flood = (rule: string, why: string) => {
      const transmissions = floodPorts.map(sendOut).filter((t): t is Transmission => t !== null);
      ctx.step({
        ...base,
        kind: 'flood',
        layer: 2,
        transmissions,
        summary: `${device.label} floods the frame out of ${floodPorts.map(describePort).join(', ') || 'no other ports'}`,
        decision: {
          rule,
          detail:
            learnNote +
            why +
            (anyTrunk
              ? ` On trunk ports the copy carries an 802.1Q tag for VLAN ${vlan} (unless it is the trunk's native VLAN), so the next switch knows which VLAN it belongs to.`
              : ''),
          data: { ports: transmissions.map((t) => t.from.iface), vlan },
        },
        changes: carried,
      });
    };

    if (isBroadcastMac(frame.dst)) {
      flood(
        'broadcast-flood',
        `Destination ff:ff:ff:ff:ff:ff is the broadcast address: send a copy out of every port in VLAN ${vlan} except the one it came in on (${ingress}). Ports in other VLANs never see it.`,
      );
      return;
    }
    if (isGroupMac(frame.dst)) {
      flood(
        'multicast-flood',
        `Multicast destination with no IGMP snooping: treated like a broadcast within VLAN ${vlan}.`,
      );
      return;
    }
    const known = state.macTable.find((e) => e.mac === frame.dst && e.vlan === vlan);
    if (!known) {
      flood(
        'unknown-unicast-flood',
        `${frame.dst} is not in the MAC address table for VLAN ${vlan}, so the switch cannot know which port leads to it. It floods the frame within VLAN ${vlan}; only the owner of that MAC will accept it.`,
      );
      return;
    }
    if (known.port === ingress) {
      ctx.step({
        ...base,
        kind: 'filter',
        layer: 2,
        summary: `${device.label} filters (drops) the frame: ${frame.dst} is on the same port it arrived from`,
        decision: {
          rule: 'same-port-filter',
          detail: `${learnNote}The destination is reachable via ${ingress}, the ingress port, so forwarding it would only send it back where it came from.`,
        },
        changes: carried,
      });
      return;
    }
    const out = ctx.iface(device.id, known.port);
    const tx = errDisabled.includes(out.id) || !portForwards(state, device, out.id) ? null : sendOut(out);
    ctx.step({
      ...base,
      kind: 'forward',
      layer: 2,
      transmissions: tx ? [tx] : [],
      summary: `${device.label} forwards the frame out of ${describePort(out)} only`,
      decision: {
        rule: 'known-unicast',
        detail: `${learnNote}MAC table lookup: ${frame.dst} (VLAN ${vlan}) → ${known.port}. Known unicast is sent out of exactly one port; no other device sees it.${isTrunk(out) && vlan !== nativeOf(out) ? ` ${known.port} is a trunk, so the switch inserts an 802.1Q tag (VLAN ${vlan}) after the source MAC — 4 extra bytes — and recalculates the FCS.` : ''}`,
        data: { port: known.port, vlan },
      },
      changes: carried,
    });
  },
};
