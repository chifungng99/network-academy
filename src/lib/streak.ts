/**
 * Study streak: consecutive local calendar days with some learning activity (opening a lesson,
 * answering a checkpoint, taking a check or assessment, finishing a lab).
 *
 * A streak is still alive until the end of the day after the last active day, so a learner who
 * studied yesterday but not yet today keeps their streak and is nudged to extend it.
 */

/** The learner's local date as YYYY-MM-DD. */
export function dayKey(t: number): string {
  const d = new Date(t);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Days kept: enough for "best streak" over a long course, small enough to stay tiny in storage. */
export const MAX_ACTIVE_DAYS = 400;

/** Adds the day containing `t` to a sorted, unique list. Returns the same array if already there. */
export function addActiveDay(days: string[], t: number): string[] {
  const k = dayKey(t);
  if (days.includes(k)) return days;
  return [...days, k].sort().slice(-MAX_ACTIVE_DAYS);
}

function previousDay(k: string): string {
  const [y, m, d] = k.split('-').map(Number) as [number, number, number];
  return dayKey(new Date(y, m - 1, d - 1, 12).getTime());
}

export interface Streak {
  /** Consecutive days ending today (or yesterday, if not yet active today). */
  current: number;
  activeToday: boolean;
  /** Longest run of consecutive days in the history. */
  best: number;
}

export function computeStreak(days: string[], now: number): Streak {
  const set = new Set(days);
  const today = dayKey(now);
  const activeToday = set.has(today);
  let cursor = activeToday ? today : previousDay(today);
  let current = 0;
  while (set.has(cursor)) {
    current++;
    cursor = previousDay(cursor);
  }
  let best = 0;
  let run = 0;
  let prev: string | undefined;
  for (const k of [...set].sort()) {
    run = prev !== undefined && previousDay(k) === prev ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return { current, activeToday, best };
}
