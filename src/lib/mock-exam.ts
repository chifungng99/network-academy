/**
 * Mock exams (specification §9, Phase 6): questions drawn across a whole exam blueprint, in
 * proportion to its domain weights, answered under a time limit with no feedback until the end.
 * Pure functions, so drawing and grading are testable.
 *
 * Each question belongs to one domain: that of its first objective on this exam (its own objectives,
 * or its lesson's if it lists none). Within a domain, questions are taken in turn from each of its
 * objectives, so one well-stocked objective can't crowd out the rest.
 */
import type { Question } from '@/content/schema';
import type { Blueprint } from '@/content/objectives';

export type MockLength = 'quick' | 'half' | 'full';

export interface MockFormat {
  questions: number;
  minutes: number;
  label: string;
}

/** Lengths per exam. Full-length timings are the official ones; CCNA's question count isn't published. */
export function mockFormats(exam: Blueprint['id']): Record<MockLength, MockFormat> {
  return {
    quick: { questions: 20, minutes: 24, label: 'Quick' },
    half: { questions: 50, minutes: 60, label: 'Half length' },
    full:
      exam === 'ccna2'
        ? { questions: 100, minutes: 120, label: 'Full length' }
        : { questions: 90, minutes: 90, label: 'Full length' },
  };
}

export interface MockItem {
  topicKey: string;
  question: Question;
  domain: string;
  objective: string;
}

export interface Score {
  correct: number;
  total: number;
}

export interface MockResult {
  score: number;
  correct: number;
  total: number;
  domainScores: Record<string, Score>;
  objectiveScores: Record<string, Score>;
}

function rng(seed: number) {
  let h = seed >>> 0 || 1;
  return () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h / 0x100000000;
  };
}

function shuffle<T>(items: T[], next: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * Splits `total` across domains by weight, largest remainder first, so the counts add up exactly.
 * Integer arithmetic (weights are whole percentages) keeps ties exact; a tie goes to the heavier domain.
 */
export function domainTargets(blueprint: Blueprint, total: number): Record<string, number> {
  const parts = blueprint.domains.map((d) => ({
    id: d.id,
    weight: d.weight,
    floor: Math.floor((total * d.weight) / 100),
    rem: (total * d.weight) % 100,
  }));
  const out: Record<string, number> = Object.fromEntries(parts.map((p) => [p.id, p.floor]));
  let left = total - parts.reduce((n, p) => n + p.floor, 0);
  for (const p of [...parts].sort((a, b) => b.rem - a.rem || b.weight - a.weight)) {
    if (left-- <= 0) break;
    out[p.id]!++;
  }
  return out;
}

/** The exam objective a question counts towards (the parent of a sub-objective), and its domain. */
function placeOf(blueprint: Blueprint, objectives: string[]) {
  for (const id of objectives) {
    for (const d of blueprint.domains) {
      const o = d.objectives.find((x) => id === x.id || id.startsWith(`${x.id}.`));
      if (o) return { domain: d.id, objective: o.id };
    }
  }
  return null;
}

/**
 * Draws a mock exam. If a domain hasn't enough questions, the shortfall is made up from the other
 * domains, so the exam always has `count` questions when the banks allow.
 */
export function drawMock(
  blueprint: Blueprint,
  banks: Record<string, Question[]>,
  lessonObjectives: (topicKey: string) => string[],
  count: number,
  seed: number,
): MockItem[] {
  const next = rng(seed);
  // Pool: every question on this exam, grouped by domain, then by objective.
  const pool = new Map<string, Map<string, MockItem[]>>();
  for (const [topicKey, qs] of Object.entries(banks)) {
    for (const question of qs) {
      const place = placeOf(
        blueprint,
        question.objectives.length ? question.objectives : lessonObjectives(topicKey),
      );
      if (!place) continue;
      const byObjective = pool.get(place.domain) ?? new Map<string, MockItem[]>();
      byObjective.set(place.objective, [
        ...(byObjective.get(place.objective) ?? []),
        { topicKey, question, ...place },
      ]);
      pool.set(place.domain, byObjective);
    }
  }
  // Within each domain: shuffle each objective's questions, then deal round-robin across objectives.
  const dealt = new Map<string, MockItem[]>();
  for (const [domain, byObjective] of pool) {
    const queues = shuffle([...byObjective.values()], next).map((qs) => shuffle(qs, next));
    const order: MockItem[] = [];
    while (queues.some((q) => q.length)) for (const q of queues) if (q.length) order.push(q.shift()!);
    dealt.set(domain, order);
  }
  const targets = domainTargets(blueprint, count);
  const picked: MockItem[] = [];
  for (const d of blueprint.domains) picked.push(...(dealt.get(d.id) ?? []).splice(0, targets[d.id]));
  // Make up any shortfall from whatever is left, largest-weight domains first.
  for (const d of [...blueprint.domains].sort((a, b) => b.weight - a.weight)) {
    if (picked.length >= count) break;
    picked.push(...(dealt.get(d.id) ?? []).splice(0, count - picked.length));
  }
  return shuffle(picked, next);
}

/** Grades a mock exam: overall, by domain and by objective. Unanswered questions count as wrong. */
export function gradeMock(items: MockItem[], correct: Record<string, boolean>): MockResult {
  const domainScores: Record<string, Score> = {};
  const objectiveScores: Record<string, Score> = {};
  let right = 0;
  for (const it of items) {
    const ok = Boolean(correct[it.question.id]);
    if (ok) right++;
    for (const [map, key] of [
      [domainScores, it.domain],
      [objectiveScores, it.objective],
    ] as const) {
      const s = (map[key] ??= { correct: 0, total: 0 });
      s.total++;
      if (ok) s.correct++;
    }
  }
  return {
    score: items.length ? right / items.length : 0,
    correct: right,
    total: items.length,
    domainScores,
    objectiveScores,
  };
}

/** "1:05:09" or "4:09", for a number of seconds. */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
