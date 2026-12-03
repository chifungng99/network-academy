/**
 * Weak-area analytics: where the learner's answers are going wrong, by lesson and by exam objective.
 * Pure functions over the progress data, so the rules are testable.
 *
 * Evidence used:
 *  - knowledge checks: every question result from the most recent attempts at each lesson's check
 *    (older attempts are ignored, so improvement shows);
 *  - module assessments: each lesson's correct/total from the most recent attempts at each module's
 *    assessment (assessments record per-lesson scores, not per-question results, so they count
 *    towards lessons but not objectives).
 * A question's objectives come from the question bank; questions without their own use their lesson's.
 */
import type { Question } from '@/content/schema';
import type { Blueprint } from '@/content/objectives';
import type { AssessmentAttempt } from '@/state/assessment';
import type { TopicProgress } from '@/state/mastery';

export const RECENT_CHECKS = 3;
export const RECENT_ASSESSMENTS = 2;
/** Below this accuracy, with enough answers, a lesson or objective is a weak area. */
export const WEAK_BELOW = 0.7;
export const MIN_ANSWERS = 3;

export interface Tally {
  correct: number;
  total: number;
}

export interface Accuracy extends Tally {
  rate: number;
  /** Most recent answer (ms). */
  lastAt: number;
}

const add = (
  m: Map<string, Tally & { lastAt: number }>,
  key: string,
  correct: number,
  total: number,
  at: number,
) => {
  const t = m.get(key) ?? { correct: 0, total: 0, lastAt: 0 };
  m.set(key, { correct: t.correct + correct, total: t.total + total, lastAt: Math.max(t.lastAt, at) });
};

const finish = (m: Map<string, Tally & { lastAt: number }>): Map<string, Accuracy> =>
  new Map([...m].map(([k, t]) => [k, { ...t, rate: t.total ? t.correct / t.total : 0 }]));

/** Accuracy per lesson ("module/topic"), from recent checks and recent assessments. */
export function accuracyByTopic(
  topics: Record<string, TopicProgress>,
  assessments: Record<string, AssessmentAttempt[]>,
): Map<string, Accuracy> {
  const m = new Map<string, Tally & { lastAt: number }>();
  for (const [key, p] of Object.entries(topics)) {
    for (const a of p.attempts.slice(-RECENT_CHECKS)) {
      for (const r of a.results) add(m, key, r.correct ? 1 : 0, 1, a.at);
    }
  }
  for (const attempts of Object.values(assessments)) {
    for (const a of attempts.slice(-RECENT_ASSESSMENTS)) {
      for (const [key, s] of Object.entries(a.topicScores)) add(m, key, s.correct, s.total, a.at);
    }
  }
  return finish(m);
}

/**
 * Accuracy per exam objective, from recent knowledge-check answers. `banks` maps lesson keys to their
 * questions; `lessonObjectives` gives the fallback for questions that list none.
 */
export function accuracyByObjective(
  topics: Record<string, TopicProgress>,
  banks: Record<string, Question[]>,
  lessonObjectives: (key: string) => string[] = () => [],
): Map<string, Accuracy> {
  const m = new Map<string, Tally & { lastAt: number }>();
  for (const [key, p] of Object.entries(topics)) {
    const byId = new Map((banks[key] ?? []).map((q) => [q.id, q]));
    for (const a of p.attempts.slice(-RECENT_CHECKS)) {
      for (const r of a.results) {
        const q = byId.get(r.questionId);
        const objectives = q?.objectives.length ? q.objectives : lessonObjectives(key);
        for (const o of new Set(objectives)) add(m, o, r.correct ? 1 : 0, 1, a.at);
      }
    }
  }
  return finish(m);
}

export interface WeakArea extends Accuracy {
  key: string;
}

/** The weakest entries: accuracy below the threshold with enough answers, worst first. */
export function weakest(
  acc: Map<string, Accuracy>,
  opts: { below?: number; minAnswers?: number } = {},
): WeakArea[] {
  const below = opts.below ?? WEAK_BELOW;
  const min = opts.minAnswers ?? MIN_ANSWERS;
  return [...acc]
    .filter(([, a]) => a.total >= min && a.rate < below)
    .map(([key, a]) => ({ key, ...a }))
    .sort((a, b) => a.rate - b.rate || b.total - a.total || a.key.localeCompare(b.key));
}

export interface DomainSummary {
  id: string;
  title: string;
  /** Exam weight (%). */
  weight: number;
  /** Objectives in the domain with at least one answer. */
  practised: number;
  objectives: number;
  /** Pooled accuracy over the domain's answers, or null if none yet. */
  rate: number | null;
  answers: number;
}

/** Per-domain view of a blueprint: how much of it has been practised, and how well. */
export function domainSummaries(blueprint: Blueprint, byObjective: Map<string, Accuracy>): DomainSummary[] {
  return blueprint.domains.map((d) => {
    let correct = 0;
    let total = 0;
    let practised = 0;
    for (const o of d.objectives) {
      // Sub-objectives (ccna2:4.7.a) count towards their parent.
      const hits = [...byObjective].filter(([k]) => k === o.id || k.startsWith(`${o.id}.`));
      if (hits.length) practised++;
      for (const [, a] of hits) {
        correct += a.correct;
        total += a.total;
      }
    }
    return {
      id: d.id,
      title: d.title,
      weight: d.weight,
      practised,
      objectives: d.objectives.length,
      rate: total ? correct / total : null,
      answers: total,
    };
  });
}
