import { describe, expect, it } from 'vitest';
import { bucketOf, distribution, memberOf, negotiate, SAMPLE_FLOWS, type ChannelMode } from './etherchannel';

describe('EtherChannel negotiation', () => {
  const forms = (a: ChannelMode, b: ChannelMode) => negotiate(a, b).forms;
  it('LACP needs at least one active end', () => {
    expect(forms('active', 'active')).toBe(true);
    expect(forms('active', 'passive')).toBe(true);
    expect(forms('passive', 'active')).toBe(true);
    expect(forms('passive', 'passive')).toBe(false);
    expect(negotiate('active', 'passive').protocol).toBe('LACP');
  });
  it('PAgP needs at least one desirable end', () => {
    expect(forms('desirable', 'auto')).toBe(true);
    expect(forms('auto', 'auto')).toBe(false);
    expect(negotiate('desirable', 'desirable').protocol).toBe('PAgP');
  });
  it('on only works with on, and LACP never talks to PAgP', () => {
    expect(negotiate('on', 'on')).toMatchObject({ forms: true, protocol: 'static' });
    expect(forms('on', 'active')).toBe(false);
    expect(forms('auto', 'on')).toBe(false);
    expect(forms('active', 'desirable')).toBe(false);
  });
  it('is symmetric', () => {
    const modes: ChannelMode[] = ['on', 'active', 'passive', 'desirable', 'auto'];
    for (const a of modes) for (const b of modes) expect(forms(a, b)).toBe(forms(b, a));
  });
});

describe('load-balancing hash', () => {
  it('maps a flow to the same bucket every time, within 0–7', () => {
    for (const f of SAMPLE_FLOWS) {
      const b = bucketOf(f, 'src-dst-ip');
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThan(8);
      expect(memberOf(f, 'src-dst-ip', 4)).toBe(b % 4);
    }
  });
  it('dst-mac puts every flow to the gateway on one link', () => {
    expect(distribution(SAMPLE_FLOWS, 'dst-mac', 4).filter((n) => n > 0)).toHaveLength(1);
  });
  it('src-mac and src-dst-ip spread the same flows over every link', () => {
    for (const m of ['src-mac', 'src-dst-ip'] as const) {
      const d = distribution(SAMPLE_FLOWS, m, 4);
      expect(
        d.every((n) => n > 0),
        m,
      ).toBe(true);
      expect(d.reduce((a, b) => a + b, 0)).toBe(10);
    }
  });
});
