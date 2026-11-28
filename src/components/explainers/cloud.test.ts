import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, FLOWS, walk, type WalkSettings } from './vpc-walk';

const run = (flow: string, change: Partial<WalkSettings> = {}) =>
  walk(flow, { ...DEFAULT_SETTINGS, ...change });
const failed = (flow: string, change: Partial<WalkSettings> = {}) =>
  run(flow, change).steps.find((s) => !s.ok);

describe('VPC packet walk', () => {
  it('with the default configuration, every flow works except reaching the private app server from the internet', () => {
    for (const f of FLOWS) expect(run(f.id).outcome, f.id).toBe(f.id === 'client-app' ? 'request' : 'ok');
  });

  it('the internet gateway translates the web server’s address both ways', () => {
    const texts = run('client-web').steps.map((s) => s.text);
    expect(texts.some((t) => t.includes('203.0.113.10 to 10.0.1.10'))).toBe(true);
    expect(texts.some((t) => t.includes('10.0.1.10 to its public IP 203.0.113.10'))).toBe(true);
  });

  it('without the public default route the request arrives but the reply has no route', () => {
    const r = run('client-web', { publicDefault: false });
    expect(r.outcome).toBe('reply');
    expect(failed('client-web', { publicDefault: false })!.where).toBe('public route table');
  });

  it('a missing security group rule stops the request', () => {
    expect(run('client-web', { httpsRule: false }).outcome).toBe('request');
    expect(failed('client-web', { httpsRule: false })!.where).toBe('web-sg');
  });

  it('the app server reaches the internet through the NAT gateway, and its replies need the NACL’s ephemeral rule', () => {
    expect(run('app-updates').steps.some((s) => s.text.includes('203.0.113.50'))).toBe(true);
    const r = run('app-updates', { ephemeral: false });
    expect(r.outcome).toBe('reply');
    expect(failed('app-updates', { ephemeral: false })!.where).toBe('private subnet NACL');
    expect(run('app-updates', { privateDefault: false }).outcome).toBe('request');
  });

  it('a security group lets replies out without an outbound rule (stateful)', () => {
    expect(run('web-app').steps.some((s) => s.leg === 'reply' && s.where === 'app-sg' && s.ok)).toBe(true);
  });

  it('peering needs routes on both sides: without the return route the reply falls to the NAT gateway and is dropped', () => {
    const r = run('analytics-app', { privateToPeer: false });
    expect(r.outcome).toBe('reply');
    expect(failed('analytics-app', { privateToPeer: false })!.where).toBe('NAT gateway');
  });

  it('the VPN tunnel carries on-premises traffic both ways', () => {
    expect(run('admin-web').steps.filter((s) => s.where.startsWith('VPN')).length).toBe(2);
    expect(run('admin-web', { vpnUp: false }).outcome).toBe('request');
  });
});
