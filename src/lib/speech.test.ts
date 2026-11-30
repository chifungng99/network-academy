import { describe, expect, it } from 'vitest';
import { CUES } from './sound';
import { plainText, readingTimeMs } from './speech';

describe('speech helpers', () => {
  it('strips the narration markup', () => {
    expect(plainText('The **ARP request** goes to `ff:ff:ff:ff:ff:ff`.\n\nOnly _R1_ replies.')).toBe(
      'The ARP request goes to ff:ff:ff:ff:ff:ff. Only R1 replies.',
    );
  });

  it('holds a narrated step for a bounded reading time', () => {
    expect(readingTimeMs('Short.')).toBe(2500);
    expect(readingTimeMs(Array(20).fill('word').join(' '))).toBe(5200);
    expect(readingTimeMs(Array(500).fill('word').join(' '))).toBe(10_000);
  });
});

describe('sound cues', () => {
  it('rise for correct, fall for wrong, and end high for completion', () => {
    const [a, b] = CUES.correct;
    expect(b![0]).toBeGreaterThan(a![0]);
    const [c, d] = CUES.wrong;
    expect(d![0]).toBeLessThan(c![0]);
    expect(CUES.complete.at(-1)![0]).toBeGreaterThan(CUES.complete[0]![0]);
  });
});
