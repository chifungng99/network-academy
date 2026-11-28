import { describe, expect, it } from 'vitest';
import {
  dissectFrame,
  packetRows,
  runScenario,
  type HostState,
  type RouterState,
  type ScenarioDef,
} from './test-helpers';
import { ipsecTunnel as sc } from './ipsec-tunnel';

type Run = ReturnType<typeof runScenario>;
const st = (r: Run) => r.trace.steps.at(-1)!.state;
const con = (r: Run) => (st(r)['PC-BR'] as HostState).console;
const vpn = (r: Run, id: string) => (st(r)[id] as RouterState).ipsec;
const onIsp = (r: Run) => packetRows(r.trace).filter((p) => p.where.startsWith('ISP'));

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

describe('site-to-site IPsec', () => {
  it('the first ping is lost to IKE; then traffic flows through the tunnel', () => {
    const r = runScenario(sc);
    const c = con(r);
    expect(c[0]).toBe('Request timed out.');
    expect(c.filter((l) => l.startsWith('Reply from 10.1.0.10: bytes'))).toHaveLength(2);
    expect(c.some((l) => l.startsWith('HTTP/1.1 200 OK'))).toBe(true);
    expect(vpn(r, 'R-BR')).toMatchObject({ state: 'established', role: 'initiator' });
    expect(vpn(r, 'R-HQ')).toMatchObject({ state: 'established', role: 'responder' });
    expect(vpn(r, 'R-BR')!.spiOut).toBe(vpn(r, 'R-HQ')!.spiIn);
    expect(vpn(r, 'R-HQ')!.spiOut).toBe(vpn(r, 'R-BR')!.spiIn);
  });

  it('IKEv2 takes four messages: IKE_SA_INIT and IKE_AUTH, request and response', () => {
    const ike = packetRows(runScenario(sc).trace).filter(
      (p) => p.protocol === 'ISAKMP' && p.where.startsWith('R-BR'),
    );
    expect(ike.map((p) => p.info.split(' MID')[0])).toEqual(['IKE_SA_INIT', 'IKE_AUTH']);
  });

  it('the internet sees only the gateways: ISAKMP and ESP between public addresses', () => {
    const rows = onIsp(runScenario(sc)).filter((p) => p.protocol !== 'ARP');
    expect(new Set(rows.map((p) => p.protocol))).toEqual(new Set(['ISAKMP', 'ESP']));
    expect(rows.every((p) => [p.source, p.destination].sort().join(' ') === '198.51.100.2 203.0.113.2')).toBe(
      true,
    );
    const esp = rows.find((p) => p.protocol === 'ESP')!;
    const layers = dissectFrame(esp.transmission.frame).layers.map((l) => l.id);
    expect(layers).toContain('esp');
    expect(layers).not.toContain('icmp');
  });

  it.each([
    ['proposal-mismatch', 'NO_PROPOSAL_CHOSEN'],
    ['wrong-key', 'AUTHENTICATION_FAILED'],
  ])('%s: the tunnel never comes up (%s)', (v, failure) => {
    const r = runScenario(sc, v);
    expect(vpn(r, 'R-BR')).toMatchObject({ state: 'failed', failure });
    expect(con(r).every((l) => l === 'Request timed out.')).toBe(true);
    expect(onIsp(r).some((p) => p.protocol === 'ESP')).toBe(false);
  });

  it('without a VPN the ISP cannot route the private addresses', () => {
    const r = runScenario(sc, 'no-vpn');
    expect(r.trace.steps.some((s) => s.device === 'ISP' && s.kind === 'no-route')).toBe(true);
    expect(con(r).every((l) => l === 'Request timed out.')).toBe(true);
  });

  it('every narration and checkpoint resolves', () => integrity(sc));
});
