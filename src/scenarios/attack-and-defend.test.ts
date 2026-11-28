import { describe, expect, it } from 'vitest';
import { packetRows, runScenario, type HostState, type ScenarioDef } from './test-helpers';
import { attackAndDefend as sc } from './attack-and-defend';

type Run = ReturnType<typeof runScenario>;
const con = (r: Run, id: string) => (r.trace.steps.at(-1)!.state[id] as HostState).console;
const alerts = (r: Run) =>
  con(r, 'IDS1').map((l) => (l.includes('port scan') ? 'scan' : l.includes('ARP spoofing') ? 'arp' : l));
const siem = (r: Run) => (r.trace.steps.at(-1)!.state['SIEM1'] as HostState).nmsLog ?? [];

function integrity(s: ScenarioDef) {
  for (const v of [undefined, ...(s.variants ?? []).map((x) => x.id)]) {
    const r = runScenario(s, v ?? null);
    const id = v ?? 'default';
    for (const n of s.narration) {
      if ((n.variants && !n.variants.includes(id)) || n.exceptVariants?.includes(id)) continue;
      expect([...r.narration.values()], `${s.id} ${id}: ${n.title}`).toContain(n);
    }
    for (const c of s.checkpoints) {
      if ((c.variants && !c.variants.includes(id)) || c.exceptVariants?.includes(id)) continue;
      const hit = r.checkpoints.find((x) => x.checkpoint.id === c.id);
      expect(hit, `${s.id} ${id}: ${c.id}`).toBeDefined();
      expect(c.options.map((o) => o.id)).toContain(hit!.correct);
    }
  }
}

describe('attack and detect', () => {
  it('the SYN scan reports open, closed and the services', () => {
    const lines = con(runScenario(sc), 'MALLORY');
    expect(lines).toContain('22/tcp     open      ssh');
    expect(lines).toContain('80/tcp     open      http');
    expect(lines).toContain('23/tcp     closed    telnet');
    expect(lines.filter((l) => / closed /.test(l))).toHaveLength(8);
  });

  it('with SPAN the IDS sees both attacks and forwards them to the SIEM, with NetFlow', () => {
    const r = runScenario(sc);
    expect(alerts(r)).toEqual(['scan', 'arp']);
    expect(siem(r).filter((l) => l.startsWith('syslog 192.168.10.250'))).toHaveLength(2);
    expect(siem(r).some((l) => l.startsWith('netflow 10.0.60.1:'))).toBe(true);
  });

  it('flow records show the scan as single-SYN flows to many ports', () => {
    const r = runScenario(sc);
    const exp = packetRows(r.trace).find((p) => p.protocol === 'CFLOW')!;
    const app = (
      exp.transmission.frame.payload as {
        payload: { app: { records: { src: string; packets: number; tcpFlags: number; dstPort: number }[] } };
      }
    ).payload.app;
    const scan = app.records.filter((f) => f.src === '192.168.10.66' && f.packets === 1 && f.tcpFlags === 2);
    expect(new Set(scan.map((f) => f.dstPort)).size).toBe(10);
  });

  it('without SPAN the IDS misses the unicast scan but still sees the broadcast ARP', () => {
    const r = runScenario(sc, 'no-span');
    expect(alerts(r)).toEqual(['arp']);
    expect(r.trace.steps.some((s) => s.decision?.rule === 'span-copy')).toBe(false);
  });

  it('without a SIEM the alerts stay on the sensor', () => {
    const r = runScenario(sc, 'no-siem');
    expect(alerts(r)).toEqual(['scan', 'arp']);
    expect(siem(r)).toEqual([]);
  });

  it('every narration and checkpoint resolves', () => integrity(sc));
});
