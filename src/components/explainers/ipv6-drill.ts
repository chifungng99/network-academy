/**
 * IPv6 notation drill: generates addresses with zero runs and grades compression/expansion answers
 * against RFC 5952. Pure and seeded, so questions are reproducible in tests.
 */
import { expandIpv6, formatIpv6, isValidIpv6, normaliseIpv6 } from '@/engine';

export type DrillMode = 'compress' | 'expand';

export interface DrillQuestion {
  mode: DrillMode;
  /** What the learner sees. */
  given: string;
  /** The canonical answer. */
  answer: string;
}

function rng(seed: number) {
  let h = seed >>> 0 || 1;
  return () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h / 0x100000000;
  };
}

/** An address in 2001:db8::/32 with one or two runs of zero groups and some leading zeros to drop. */
export function makeQuestion(seed: number, mode: DrillMode): DrillQuestion {
  const r = rng(seed);
  const groups = [
    0x2001,
    0x0db8,
    ...Array.from({ length: 6 }, () => (r() < 0.4 ? 0 : Math.floor(r() * 0x10000) >> (r() < 0.5 ? 8 : 0))),
  ];
  // Guarantee at least one run of two or more zero groups.
  const start = 2 + Math.floor(r() * 5);
  groups[start] = 0;
  groups[Math.min(7, start + 1)] = 0;
  const bytes = groups.flatMap((g) => [g >> 8, g & 0xff]);
  const canonical = formatIpv6(bytes);
  const full = expandIpv6(canonical);
  return mode === 'compress'
    ? { mode, given: full, answer: canonical }
    : { mode, given: canonical, answer: full };
}

export interface Grade {
  correct: boolean;
  /** A valid address equal to the answer, but not in the requested form. */
  sameAddressWrongForm: boolean;
  message: string;
}

export function grade(q: DrillQuestion, input: string): Grade {
  const text = input.trim().toLowerCase();
  if (!isValidIpv6(text))
    return { correct: false, sameAddressWrongForm: false, message: 'That isn’t a valid IPv6 address.' };
  const same = normaliseIpv6(text) === normaliseIpv6(q.answer);
  if (!same)
    return {
      correct: false,
      sameAddressWrongForm: false,
      message: `That’s a different address. The answer is ${q.answer}.`,
    };
  if (text === q.answer) return { correct: true, sameAddressWrongForm: false, message: 'Correct.' };
  if (q.mode === 'expand')
    return {
      correct: false,
      sameAddressWrongForm: true,
      message: `Same address, but the full form has all eight groups with four digits each: ${q.answer}.`,
    };
  return {
    correct: false,
    sameAddressWrongForm: true,
    message: `Same address, but not the standard form (RFC 5952): drop every leading zero, use “::” for the longest run of zero groups (the first, if two runs tie), never for a single group, and use lower case: ${q.answer}.`,
  };
}
