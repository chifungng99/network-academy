/**
 * Layer 2 switch (transparent bridge, IEEE 802.1D forwarding logic):
 *   1. LEARN  — record the frame's source MAC against the ingress port and VLAN.
 *   2. DECIDE — broadcast/multicast → flood; unknown unicast → flood; known unicast → forward,
 *               unless the destination is on the ingress port → filter (drop).
 * The switch never looks above Layer 2 for forwarding: it does not read IP addresses.
 *
 * Simplifications (stated in scenario assumptions): access ports only (802.1Q trunks arrive with
 * Module 07), no STP (Module 08), no MAC aging timer (entries never expire within a scenario),
 * multicast is flooded as if IGMP snooping were disabled.
 */
import { isBroadcastMac, isGroupMac, toCiscoMac } from '../addressing/mac';
import type { DeviceBehaviour } from '../core/simulator';
import type { MacEntry, StateChange, SwitchState, Transmission } from '../core/types';

export const switchBehaviour: DeviceBehaviour = {
  onFrame(ctx, device, ingress, frame) {
    const port = ctx.iface(device.id, ingress);
    const vlan = port.vlan ?? 1;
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
    const learnNote = refresh
      ? `Source ${frame.src} is already known on ${ingress} (its age timer is reset). `
      : '';
    if (!refresh)
      ctx.step({
        device: device.id,
        kind: 'mac-learn',
        layer: 2,
        ingress,
        frame,
        summary,
        decision: {
          rule,
          detail: `Source MAC ${toCiscoMac(frame.src)} arrived on ${ingress}, so frames for it should be sent out of ${ingress}.`,
        },
        changes: [change],
      });

    // ── 2. Forwarding decision ────────────────────────────────────────────
    const floodPorts = device.interfaces.filter(
      (i) =>
        i.id !== ingress &&
        (i.vlan ?? 1) === vlan &&
        i.up !== false &&
        ctx.peer({ device: device.id, iface: i.id }),
    );
    const flood = (rule: string, why: string) => {
      const transmissions = floodPorts
        .map((i) => ctx.send({ device: device.id, iface: i.id }, frame))
        .filter((t): t is Transmission => t !== null);
      ctx.step({
        device: device.id,
        kind: 'flood',
        layer: 2,
        ingress,
        frame,
        transmissions,
        summary: `${device.label} floods the frame out of ${transmissions.map((t) => t.from.iface).join(', ') || 'no other ports'}`,
        decision: {
          rule,
          detail: learnNote + why,
          data: { ports: transmissions.map((t) => t.from.iface), vlan },
        },
        changes: carried,
      });
    };

    if (isBroadcastMac(frame.dst)) {
      flood(
        'broadcast-flood',
        `Destination ff:ff:ff:ff:ff:ff is the broadcast address: send a copy out of every port in VLAN ${vlan} except the one it came in on (${ingress}).`,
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
        `${frame.dst} is not in the MAC address table for VLAN ${vlan}, so the switch cannot know which port leads to it. It floods the frame; only the owner of that MAC will accept it.`,
      );
      return;
    }
    if (known.port === ingress) {
      ctx.step({
        device: device.id,
        kind: 'filter',
        layer: 2,
        ingress,
        frame,
        summary: `${device.label} filters (drops) the frame: ${frame.dst} is on the same port it arrived from`,
        decision: {
          rule: 'same-port-filter',
          detail: `${learnNote}The destination is reachable via ${ingress}, the ingress port, so forwarding it would only send it back where it came from.`,
        },
        changes: carried,
      });
      return;
    }
    const tx = ctx.send({ device: device.id, iface: known.port }, frame);
    ctx.step({
      device: device.id,
      kind: 'forward',
      layer: 2,
      ingress,
      frame,
      transmissions: tx ? [tx] : [],
      summary: `${device.label} forwards the frame out of ${known.port} only`,
      decision: {
        rule: 'known-unicast',
        detail: `${learnNote}MAC table lookup: ${frame.dst} (VLAN ${vlan}) → ${known.port}. Known unicast is sent out of exactly one port; no other device sees it.`,
        data: { port: known.port, vlan },
      },
      changes: carried,
    });
  },
};
