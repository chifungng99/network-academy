/**
 * Objective trackers (Certification page): for each exam objective, how much of the course behind it
 * has been practised, and how well recent answers on it went. Pure, so the status rules are testable.
 *
 * Status, first rule that applies:
 *  - needs-work:  ≥ 3 recent answers and accuracy below 70%
 *  - strong:      ≥ 80% of its lessons practised and ≥ 80% accuracy over ≥ 5 answers
 *  - practised:   ≥ 50% of its lessons practised
 *  - learning:    any lesson opened, or any answer
 *  - not-started: nothing yet
 * This is a progress view, not a readiness prediction (that's milestone 6.4).
 */
import type { Blueprint } from '@/content/objectives';
import type { MasteryStatus } from '@/state/mastery';
import type { Accuracy } from './analytics';

export type ObjectiveStatus = 'not-started' | 'learning' | 'practised' | 'strong' | 'needs-work';

export const STATUS_LABEL: Record<ObjectiveStatus, string> = {
  'not-started': 'Not started',
  learning: 'Learning',
  practised: 'Practised',
  strong: 'Strong',
  'needs-work': 'Needs work',
};

export interface TrackedLesson {
  key: string;
  status: MasteryStatus;
}

export interface TrackedObjective {
  id: string;
  title: string;
  detail?: string;
  lessons: TrackedLesson[];
  /** Lessons practised or mastered. */
  practised: number;
  accuracy?: Accuracy;
  labs: string[];
  status: ObjectiveStatus;
}

export interface TrackedDomain {
  id: string;
  title: string;
  weight: number;
  objectives: TrackedObjective[];
  counts: Record<ObjectiveStatus, number>;
}

export interface TrackerInput {
  /** Lesson key → objectives it covers. */
  lessonObjectives: Record<string, string[]>;
  /** Lesson key → current mastery status. */
  status: (key: string) => MasteryStatus;
  /** Objective → recent accuracy (from analytics). */
  accuracy: Map<string, Accuracy>;
  /** Lab id → objectives it practises. */
  labObjectives: Record<string, string[]>;
}

const done = (s: MasteryStatus) => s === 'practised' || s === 'mastered';
const within = (objective: string) => (id: string) => id === objective || id.startsWith(`${objective}.`);

export function objectiveStatus(o: {
  lessons: TrackedLesson[];
  practised: number;
  accuracy?: Accuracy;
}): ObjectiveStatus {
  const share = o.lessons.length ? o.practised / o.lessons.length : 0;
  const a = o.accuracy;
  if (a && a.total >= 3 && a.rate < 0.7) return 'needs-work';
  if (share >= 0.8 && a && a.total >= 5 && a.rate >= 0.8) return 'strong';
  if (share >= 0.5) return 'practised';
  if (o.lessons.some((l) => l.status !== 'not-started') || (a && a.total > 0)) return 'learning';
  return 'not-started';
}

/** The tracker for one exam: every domain and objective, with lessons, accuracy, labs and status. */
export function trackBlueprint(blueprint: Blueprint, input: TrackerInput): TrackedDomain[] {
  return blueprint.domains.map((d) => {
    const objectives = d.objectives.map((o): TrackedObjective => {
      const match = within(o.id);
      const lessons = Object.entries(input.lessonObjectives)
        .filter(([, objs]) => objs.some(match))
        .map(([key]) => ({ key, status: input.status(key) }));
      const practised = lessons.filter((l) => done(l.status)).length;
      // Accuracy on the objective, pooling any sub-objective answers.
      let accuracy: Accuracy | undefined;
      for (const [k, a] of input.accuracy) {
        if (!match(k)) continue;
        accuracy = accuracy
          ? {
              correct: accuracy.correct + a.correct,
              total: accuracy.total + a.total,
              rate: (accuracy.correct + a.correct) / (accuracy.total + a.total),
              lastAt: Math.max(accuracy.lastAt, a.lastAt),
            }
          : a;
      }
      const labs = Object.entries(input.labObjectives)
        .filter(([, objs]) => objs.some(match))
        .map(([id]) => id)
        .sort();
      const base = { lessons, practised, accuracy };
      return { id: o.id, title: o.title, detail: o.detail, ...base, labs, status: objectiveStatus(base) };
    });
    const counts = { 'not-started': 0, learning: 0, practised: 0, strong: 0, 'needs-work': 0 };
    for (const o of objectives) counts[o.status]++;
    return { id: d.id, title: d.title, weight: d.weight, objectives, counts };
  });
}

/** Totals across an exam: how many objectives are practised or strong, and how many need work. */
export function trackerSummary(domains: TrackedDomain[]) {
  const all = domains.flatMap((d) => d.objectives);
  return {
    total: all.length,
    onTrack: all.filter((o) => o.status === 'practised' || o.status === 'strong').length,
    strong: all.filter((o) => o.status === 'strong').length,
    needsWork: all.filter((o) => o.status === 'needs-work').length,
    started: all.filter((o) => o.status !== 'not-started').length,
  };
}
