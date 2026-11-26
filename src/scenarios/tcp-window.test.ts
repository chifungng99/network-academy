import { describe, expect, it } from 'vitest';
import {
  dissectFrame,
  findStep,
  packetRows,
  runScenario,
  type HostState,
  type Ipv4Packet,
  type TcpSegment,
} from './test-helpers';
import { tcpWindow } from './tcp-window';

const run = (v?: string) => runScenario(tcpWindow, v ?? null);
const flow = (r: ReturnType<typeof run>, id: string) =>
  (r.trace.steps.at(-1)!.state[id] as HostState).flows![0]!;
const sendSizes = (r: ReturnType<typeof run>) =>
  r.trace.steps
    .filter((s) => s.decision?.rule === 'tcp-send')
    .map((s) => s.decision!.data!.segments as number);

describe('TCP bulk transfer', () => {
  const r = run();

  it('delivers all 16 segments in order and closes cleanly', () => {
    expect(flow(r, 'SRV1')).toMatchObject({ delivered: 16 * 1460, state: 'CLOSED' });
    expect(flow(r, 'PC-A')).toMatchObject({ state: 'TIME-WAIT', retransmissions: 0 });
  });

  it('slow start: cwnd grows by one MSS per ACK, starting from 1', () => {
    const cwnds = r.trace.steps
      .filter((s) => s.decision?.rule === 'tcp-ack')
      .map((s) => s.decision!.data!.cwndSegments);
    expect(cwnds.slice(0, 4)).toEqual([2, 3, 4, 5]);
    expect(sendSizes(r)[0]).toBe(1);
  });

  it('data segments carry real payload bytes and correct sequence numbers on the wire', () => {
    const data = packetRows(r.trace).filter(
      (x) =>
        x.protocol === 'TCP' && ((x.transmission.frame.payload as Ipv4Packet).payload as TcpSegment).data,
    );
    const first = (data[0]!.transmission.frame.payload as Ipv4Packet).payload as TcpSegment;
    expect(first.data).toBe(1460);
    expect(data[0]!.info).toMatch(/Len=1460/);
    const d = dissectFrame(data[0]!.transmission.frame);
    expect(d.layers.map((l) => l.id)).toEqual(['eth', 'ipv4', 'tcp', 'data', 'fcs']);
    expect(d.wireLength).toBe(14 + 20 + 20 + 1460 + 4);
  });

  it('an initial window of 10 sends 10 segments at once', () => {
    expect(sendSizes(run('iw10'))[0]).toBe(10);
  });
});

describe('loss and flow control', () => {
  it('a lost middle segment causes duplicate ACKs and one fast retransmit; cwnd is halved', () => {
    const r = run('loss-fast');
    expect(findStep(r.trace, { kind: 'link-loss' })).toBeDefined();
    const fr = findStep(r.trace, { kind: 'tcp', rule: 'tcp-fast-retransmit' })!;
    expect(fr.decision!.data!.cwnd).toBe(4380);
    expect(r.trace.steps.filter((s) => s.decision?.rule === 'tcp-dup-ack').length).toBeGreaterThanOrEqual(2);
    expect(findStep(r.trace, { kind: 'tcp', rule: 'tcp-rto' })).toBeUndefined();
    expect(flow(r, 'SRV1').delivered).toBe(16 * 1460);
    expect(flow(r, 'PC-A').retransmissions).toBe(1);
  });

  it('a lost last segment can only be recovered by the retransmission timeout, after 1 s', () => {
    const r = run('loss-timeout');
    const rto = findStep(r.trace, { kind: 'tcp', rule: 'tcp-rto' })!;
    const loss = findStep(r.trace, { kind: 'link-loss' })!;
    expect(rto.time - loss.time).toBeGreaterThan(900);
    expect(rto.decision!.data!.cwnd).toBe(1460);
    expect(flow(r, 'SRV1').delivered).toBe(16 * 1460);
  });

  it('a slow reader drives the window to zero; the sender waits for window updates', () => {
    const r = run('slow-reader');
    expect(r.trace.steps.filter((s) => s.decision?.rule === 'tcp-zero-window').length).toBeGreaterThan(2);
    expect(findStep(r.trace, { kind: 'tcp', rule: 'tcp-window-update' })).toBeDefined();
    expect(flow(r, 'PC-A').retransmissions).toBe(0);
    expect(flow(r, 'SRV1').delivered).toBe(16 * 1460);
  });

  it('narration and checkpoints resolve in every run', () => {
    for (const v of [undefined, ...(tcpWindow.variants ?? []).map((x) => x.id)]) {
      const x = run(v);
      const id = v ?? 'default';
      for (const n of tcpWindow.narration) {
        if ((n.variants && !n.variants.includes(id)) || n.exceptVariants?.includes(id)) continue;
        expect([...x.narration.values()], `${id}: ${n.title}`).toContain(n);
      }
      for (const c of x.checkpoints) expect(c.checkpoint.options.map((o) => o.id)).toContain(c.correct);
    }
  });
});
