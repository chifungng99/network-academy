import { describe, expect, it } from 'vitest';
import { normaliseIpv6 } from '@/engine';
import { grade, makeQuestion } from './ipv6-drill';

describe('IPv6 notation drill', () => {
  it('questions always contain a compressible run and are consistent', () => {
    for (let s = 1; s < 200; s++) {
      const q = makeQuestion(s, 'compress');
      expect(q.answer).toContain('::');
      expect(normaliseIpv6(q.given)).toBe(q.answer);
      expect(q.given.split(':')).toHaveLength(8);
    }
  });

  it('grades canonical, valid-but-not-canonical and wrong answers', () => {
    const q = {
      mode: 'compress' as const,
      given: '2001:0db8:0000:0000:0001:0000:0000:0001',
      answer: '2001:db8::1:0:0:1',
    };
    expect(grade(q, '2001:db8::1:0:0:1').correct).toBe(true);
    expect(grade(q, '2001:DB8::1:0:0:1').correct).toBe(true); // case is normalised on input
    const later = grade(q, '2001:db8:0:0:1::1');
    expect(later.correct).toBe(false);
    expect(later.sameAddressWrongForm).toBe(true);
    expect(grade(q, '2001:db8::1:0:0:2').sameAddressWrongForm).toBe(false);
    expect(grade(q, '2001:db8::1::1').message).toMatch(/valid/);
  });

  it('expansion must be the full eight-group form', () => {
    const q = makeQuestion(7, 'expand');
    expect(grade(q, q.answer).correct).toBe(true);
    expect(grade(q, q.given).sameAddressWrongForm).toBe(true);
  });
});
