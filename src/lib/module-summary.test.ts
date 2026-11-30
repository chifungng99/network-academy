import { describe, expect, it } from 'vitest';
import { getModule } from '@/content/curriculum';
import { compareObjectives, formatMinutes, objectiveShort, summariseModule } from './module-summary';
import { computeTopicRows } from './topic-status';

describe('module summary', () => {
  it('formats minutes', () => {
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(60)).toBe('1 h');
    expect(formatMinutes(155)).toBe('2 h 35 min');
  });

  it('sorts objectives CCNA first, numerically', () => {
    expect(['np009:1.1', 'ccna2:1.10', 'ccna2:1.2'].sort(compareObjectives)).toEqual([
      'ccna2:1.2',
      'ccna2:1.10',
      'np009:1.1',
    ]);
    expect(objectiveShort('np009:3.5')).toBe('N+ 3.5');
  });

  it('summarises a published module with no progress', () => {
    const mod = getModule('05-ethernet-arp')!;
    const s = summariseModule(mod, computeTopicRows({}, Date.now()));
    expect(s.lessons).toBe(mod.topics.length);
    expect(s.published).toBe(mod.topics.length);
    expect(s.minutes).toBeGreaterThan(60);
    expect(s.simulations).toBeGreaterThan(0);
    expect(s).toMatchObject({ done: 0, started: 0, assessment: true });
    expect(s.objectives[0]!.startsWith('ccna2:')).toBe(true);
  });
});
