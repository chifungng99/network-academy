import { describe, expect, it } from 'vitest';
import { dissectFrame, findStep, runScenario, type TraceStep } from '@/engine';
import { protocolStackElevator } from '@/scenarios/protocol-stack-elevator';
import { remoteDelivery } from '@/scenarios/remote-delivery';
import { layerSequence, stepDepth, stepDirection } from './LayersView';

const run = runScenario(protocolStackElevator);
const kindOf = (s: TraceStep) => run.trace.topology.devices.find((d) => d.id === s.device)!.kind;
const top = (s: TraceStep) =>
  Math.max(
    2,
    ...dissectFrame(s.frame!)
      .layers.filter((l) => !['fcs', 'pad'].includes(l.id))
      .map((l) => (l.id === 'tls' ? 6 : l.id === 'quic' ? 4 : l.osi)),
  );
const depthOf = (s: TraceStep) => stepDepth(s, kindOf(s), top(s));

describe('Layers view logic', () => {
  it('a host sending a TCP SYN wraps from Layer 4 down', () => {
    const s = findStep(run.trace, { kind: 'transmit', device: 'PC-A', nth: 1 })!;
    expect(stepDirection(s)).toBe('down');
    expect(depthOf(s)).toBe(4);
    expect(layerSequence('down', 4)).toEqual([4, 3, 2, 1]);
  });

  it('a host sending HTTP wraps from Layer 7 down', () => {
    const s = findStep(run.trace, { kind: 'transmit', device: 'PC-A', pdu: 'http-request' })!;
    expect(depthOf(s)).toBe(7);
  });

  it('a switch goes up to Layer 2 and back down', () => {
    const s = findStep(run.trace, { kind: 'forward', device: 'SW1', nth: 1 })!;
    expect(stepDirection(s)).toBe('up-down');
    expect(depthOf(s)).toBe(2);
    expect(layerSequence('up-down', 2)).toEqual([1, 2, 1]);
  });

  it('a router reads up to Layer 3, then wraps from Layer 3 down', () => {
    const lookup = findStep(run.trace, { kind: 'route-lookup', device: 'R1', nth: 1 })!;
    expect(stepDirection(lookup)).toBe('up');
    expect(depthOf(lookup)).toBe(3);
    const tx = findStep(run.trace, { kind: 'transmit', device: 'R1', nth: 1 })!;
    expect(stepDirection(tx)).toBe('down');
    expect(depthOf(tx)).toBe(3);
  });

  it('the destination host unwraps to Layer 7 for HTTP', () => {
    const s = findStep(run.trace, { kind: 'app-data', device: 'SRV1', rule: 'http-response' })!;
    expect(stepDirection(s)).toBe('up');
    expect(depthOf(s)).toBe(7);
  });

  it('nothing goes above the highest header present (ARP stays at Layer 2)', () => {
    const r = runScenario(remoteDelivery);
    const arpAtRouter = findStep(r.trace, { kind: 'arp-learn', device: 'R1', nth: 1 })!;
    expect(stepDepth(arpAtRouter, 'router', 2)).toBe(2);
  });

  it('a step with no frame has no direction', () => {
    expect(stepDirection(findStep(run.trace, { kind: 'app', device: 'PC-A' })!)).toBe('none');
  });
});
