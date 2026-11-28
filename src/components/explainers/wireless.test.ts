import { describe, expect, it } from 'vitest';
import { assess, block, PRESETS, relation } from './wifi-channels';
import { joinNetwork } from './wpa';

const preset = (id: string) => PRESETS.find((p) => p.id === id)!;
const run = (id: string) => {
  const p = preset(id);
  return assess(p.band, p.channels, p.width);
};

describe('channel planning', () => {
  it('2.4 GHz channels overlap unless they are 5 apart', () => {
    expect(relation('2.4', 6, 6)).toBe('co-channel');
    expect(relation('2.4', 1, 3)).toBe('adjacent');
    expect(relation('2.4', 1, 6)).toBe('clear');
    expect(relation('2.4', 6, 11)).toBe('clear');
  });

  it('5 GHz bonding: 80 MHz blocks of four 20 MHz channels', () => {
    expect(block(44, 80)).toEqual([36, 40, 44, 48]);
    expect(block(44, 40)).toEqual([44, 48]);
    expect(relation('5', 36, 44, 20)).toBe('clear');
    expect(relation('5', 36, 44, 80)).toBe('co-channel');
    expect(relation('5', 36, 149, 80)).toBe('clear');
  });

  it('presets: all on 6 contends, 1-2-3 overlaps, 1/6/11 is clean, 80 MHz brings conflicts back', () => {
    expect(run('all6')).toMatchObject({ coChannel: 7, adjacent: 0 });
    expect(run('123').adjacent).toBeGreaterThan(0);
    expect(run('1611')).toMatchObject({ coChannel: 0, adjacent: 0 });
    expect(run('5g20')).toMatchObject({ coChannel: 0, adjacent: 0 });
    expect(run('5g80').coChannel).toBeGreaterThan(0);
  });
});

describe('joining a WPA network', () => {
  const ids = (o: Parameters<typeof joinNetwork>[0]) => joinNetwork(o).messages.map((m) => m.id);
  const base = { security: 'wpa2' as const, wrongPassphrase: false, attacker: false, pmf: false };

  it('WPA2: open auth, association, then the 4-way handshake', () => {
    const r = joinNetwork(base);
    expect(r.connected).toBe(true);
    expect(ids(base)).toEqual(['probe-req', 'probe-resp', 'auth', 'assoc', 'm1', 'm2', 'm3', 'm4']);
  });

  it('WPA2 wrong passphrase fails at message 2 with a MIC mismatch', () => {
    const r = joinNetwork({ ...base, wrongPassphrase: true });
    expect(r.connected).toBe(false);
    expect(r.messages.at(-1)).toMatchObject({ id: 'm2', status: 'fail' });
  });

  it('WPA2 with an attacker: forged deauth and a capture usable offline', () => {
    const r = joinNetwork({ ...base, attacker: true });
    expect(r.messages[0]).toMatchObject({ id: 'deauth', status: 'attack' });
    expect(r.messages.find((m) => m.id === 'capture')?.status).toBe('attack');
  });

  it('PMF makes the forged deauthentication fail', () => {
    expect(joinNetwork({ ...base, attacker: true, pmf: true }).messages[0]).toMatchObject({
      status: 'blocked',
    });
  });

  it('WPA3: SAE instead of open auth; a wrong passphrase fails before association; captures are useless', () => {
    expect(ids({ ...base, security: 'wpa3' })).toEqual([
      'probe-req',
      'probe-resp',
      'sae-commit',
      'sae-confirm',
      'assoc',
      'm1',
      'm2',
      'm3',
      'm4',
    ]);
    const bad = joinNetwork({ ...base, security: 'wpa3', wrongPassphrase: true, attacker: true });
    expect(bad.connected).toBe(false);
    expect(bad.messages.some((m) => m.id === 'assoc')).toBe(false);
    expect(bad.messages.find((m) => m.id === 'capture')?.status).toBe('blocked');
    expect(bad.messages[0]).toMatchObject({ id: 'deauth', status: 'blocked' });
  });
});
