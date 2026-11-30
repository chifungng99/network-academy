import { describe, expect, it } from 'vitest';
import { addActiveDay, computeStreak, dayKey, MAX_ACTIVE_DAYS } from './streak';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

describe('study streak', () => {
  it('uses local calendar days', () => {
    expect(dayKey(at(2026, 11, 30, 23))).toBe('2026-11-30');
    expect(dayKey(at(2026, 12, 1, 0))).toBe('2026-12-01');
  });

  it('adds each day once, sorted, and caps the history', () => {
    let days = addActiveDay([], at(2026, 11, 30));
    days = addActiveDay(days, at(2026, 11, 28));
    const same = addActiveDay(days, at(2026, 11, 30, 18));
    expect(same).toBe(days);
    expect(days).toEqual(['2026-11-28', '2026-11-30']);
    let many: string[] = [];
    for (let i = 0; i < MAX_ACTIVE_DAYS + 10; i++) many = addActiveDay(many, at(2025, 1, 1 + i));
    expect(many).toHaveLength(MAX_ACTIVE_DAYS);
  });

  it('counts consecutive days ending today, across a month boundary', () => {
    const days = ['2026-11-29', '2026-11-30', '2026-12-01'];
    expect(computeStreak(days, at(2026, 12, 1))).toEqual({ current: 3, activeToday: true, best: 3 });
  });

  it('keeps the streak alive until the day after the last active day', () => {
    const days = ['2026-11-28', '2026-11-29'];
    expect(computeStreak(days, at(2026, 11, 30))).toMatchObject({ current: 2, activeToday: false });
    expect(computeStreak(days, at(2026, 12, 1)).current).toBe(0);
  });

  it('remembers the best run', () => {
    const days = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-20', '2026-11-30'];
    expect(computeStreak(days, at(2026, 11, 30))).toEqual({ current: 1, activeToday: true, best: 4 });
  });

  it('is zero with no history', () => {
    expect(computeStreak([], at(2026, 11, 30))).toEqual({ current: 0, activeToday: false, best: 0 });
  });
});
