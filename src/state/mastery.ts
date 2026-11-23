/**
 * Mastery model (see docs/PROJECT_SPECIFICATION.md §9). Pure functions so the rules are testable.
 *
 *   Not started → In progress → Practised → Mastered ⇄ Needs review
 *
 * - Opening a lesson only ever makes a topic "in progress".
 * - Practised: every required simulation completed AND a knowledge check passed (≥ 80%).
 * - Mastered: practised AND a re-check passed at least 3 days after the first pass.
 * - Needs review: a scheduled re-check is overdue, or the latest attempt failed after the topic had
 *   been practised.
 * Re-check intervals grow 3 → 7 → 21 → 60 days. Re-taking a check before it is due records the
 * score but does not advance the schedule (so cramming cannot fake long-term retention).
 */

export const PASS_MARK = 0.8;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const REVIEW_INTERVALS_DAYS = [3, 7, 21, 60];

export type MasteryStatus = 'not-started' | 'in-progress' | 'practised' | 'mastered' | 'needs-review';

export interface QuestionResult {
  questionId: string;
  correct: boolean;
  tags: string[];
}

export interface CheckAttempt {
  at: number;
  score: number;
  results: QuestionResult[];
  /** True when this attempt counted as a scheduled re-check. */
  counted: boolean;
}

export interface TopicProgress {
  openedAt?: number;
  simsCompleted: string[];
  attempts: CheckAttempt[];
  /** Number of successful scheduled re-checks so far. */
  reviewStage: number;
  firstPassedAt?: number;
  nextReviewAt?: number;
  masteredAt?: number;
}

export const emptyTopicProgress = (): TopicProgress => ({ simsCompleted: [], attempts: [], reviewStage: 0 });

export interface TopicRequirements {
  simulations: string[];
  hasCheck: boolean;
}

export function topicStatus(
  req: TopicRequirements,
  p: TopicProgress | undefined,
  now: number,
): MasteryStatus {
  if (!p || (!p.openedAt && p.attempts.length === 0 && p.simsCompleted.length === 0)) return 'not-started';
  const simsDone = req.simulations.every((s) => p.simsCompleted.includes(s));
  const passed = p.firstPassedAt !== undefined;
  if (!simsDone || !passed) return 'in-progress';
  const last = p.attempts.at(-1);
  if (last && last.score < PASS_MARK) return 'needs-review';
  if (p.masteredAt !== undefined) {
    return p.nextReviewAt !== undefined && now > p.nextReviewAt ? 'needs-review' : 'mastered';
  }
  // Practised but not yet mastered: the first re-check being overdue is not a regression.
  return 'practised';
}

/** Applies a knowledge-check attempt to a topic's progress and returns the new progress. */
export function recordAttempt(
  p: TopicProgress,
  score: number,
  results: QuestionResult[],
  now: number,
): TopicProgress {
  const pass = score >= PASS_MARK;
  const due = p.nextReviewAt !== undefined && now >= p.nextReviewAt;
  const base: TopicProgress = {
    ...p,
    attempts: [...p.attempts, { at: now, score, results, counted: false }],
  };

  if (p.firstPassedAt === undefined) {
    if (!pass) return base;
    return { ...base, firstPassedAt: now, nextReviewAt: now + REVIEW_INTERVALS_DAYS[0]! * DAY_MS };
  }
  if (!pass) {
    // A failed attempt after passing means the knowledge has slipped: due for review immediately.
    return { ...base, reviewStage: 0, nextReviewAt: now };
  }
  if (!due) return base; // early re-take: recorded, schedule unchanged

  const minGap = REVIEW_INTERVALS_DAYS[0]! * DAY_MS;
  if (p.masteredAt === undefined && now - p.firstPassedAt < minGap) {
    // Recovered from a failure, but mastery still needs a pass ≥ 3 days after the first one.
    return { ...base, nextReviewAt: p.firstPassedAt + minGap };
  }

  const stage = p.reviewStage + 1;
  const interval = REVIEW_INTERVALS_DAYS[Math.min(stage, REVIEW_INTERVALS_DAYS.length - 1)]!;
  const attempts = base.attempts.map((a, i) =>
    i === base.attempts.length - 1 ? { ...a, counted: true } : a,
  );
  return {
    ...base,
    attempts,
    reviewStage: stage,
    nextReviewAt: now + interval * DAY_MS,
    masteredAt: p.masteredAt ?? now,
  };
}

export interface WeakArea {
  tag: string;
  wrong: number;
  total: number;
  rate: number;
}

/** Tags answered wrongly at least 40% of the time across the most recent attempts (min. 2 answers). */
export function weakAreas(progress: Record<string, TopicProgress>, recentAttempts = 3): WeakArea[] {
  const tally = new Map<string, { wrong: number; total: number }>();
  for (const p of Object.values(progress)) {
    for (const a of p.attempts.slice(-recentAttempts)) {
      for (const r of a.results) {
        for (const tag of r.tags) {
          const t = tally.get(tag) ?? { wrong: 0, total: 0 };
          t.total++;
          if (!r.correct) t.wrong++;
          tally.set(tag, t);
        }
      }
    }
  }
  return [...tally.entries()]
    .map(([tag, t]) => ({ tag, ...t, rate: t.wrong / t.total }))
    .filter((w) => w.total >= 2 && w.rate >= 0.4)
    .sort((a, b) => b.rate - a.rate || b.total - a.total);
}
