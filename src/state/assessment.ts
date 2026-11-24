/**
 * Module assessments (docs/PROJECT_SPECIFICATION.md §9): a module is complete when its assessment
 * is passed — at least 80% overall AND no topic below 60% — and every published topic is at least
 * practised. Questions are drawn from the topic banks with a seed, so each attempt is different.
 * Pure functions, so the rules are testable.
 */
import type { Question } from '@/content/schema';
import type { MasteryStatus } from './mastery';

export const ASSESSMENT_PASS = 0.8;
export const TOPIC_FLOOR = 0.6;
/** Aim for about this many questions per assessment. */
export const ASSESSMENT_TARGET = 20;

export interface AssessmentItem {
  topicKey: string;
  question: Question;
}

export interface TopicScore {
  correct: number;
  total: number;
  score: number;
}

export interface AssessmentResult {
  score: number;
  topicScores: Record<string, TopicScore>;
  passed: boolean;
  /** Topics below the floor — the reason an attempt with a high overall score can still fail. */
  belowFloor: string[];
}

export interface AssessmentAttempt extends AssessmentResult {
  at: number;
  questionIds: string[];
}

export type ModuleStatus = 'not-started' | 'in-progress' | 'ready' | 'complete';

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

/** Questions per topic: enough to reach the target, at least 2 so the topic floor means something. */
export function questionsPerTopic(topicCount: number): number {
  return topicCount === 0 ? 0 : Math.max(2, Math.ceil(ASSESSMENT_TARGET / topicCount));
}

/**
 * Draws an assessment for one module from its topics' question banks. Each topic contributes the
 * same number of questions (or its whole bank, if smaller); the order is shuffled.
 */
export function drawAssessment(banks: Record<string, Question[]>, seed: number): AssessmentItem[] {
  const topics = Object.entries(banks).filter(([, qs]) => qs.length > 0);
  const per = questionsPerTopic(topics.length);
  const next = rng(seed);
  const picked = topics.flatMap(([topicKey, qs]) =>
    shuffle(qs, next)
      .slice(0, per)
      .map((question) => ({ topicKey, question })),
  );
  return shuffle(picked, next);
}

export function gradeAssessment(items: AssessmentItem[], correct: Record<string, boolean>): AssessmentResult {
  const topicScores: Record<string, TopicScore> = {};
  for (const { topicKey, question } of items) {
    const t = (topicScores[topicKey] ??= { correct: 0, total: 0, score: 0 });
    t.total++;
    if (correct[question.id]) t.correct++;
  }
  for (const t of Object.values(topicScores)) t.score = t.total ? t.correct / t.total : 0;
  const right = items.filter((i) => correct[i.question.id]).length;
  const score = items.length ? right / items.length : 0;
  const belowFloor = Object.entries(topicScores)
    .filter(([, t]) => t.score < TOPIC_FLOOR)
    .map(([k]) => k);
  return { score, topicScores, belowFloor, passed: score >= ASSESSMENT_PASS && belowFloor.length === 0 };
}

const AT_LEAST_PRACTISED: MasteryStatus[] = ['practised', 'mastered', 'needs-review'];

/**
 * A module's status from its published topics' statuses and its assessment attempts.
 * - complete: the assessment has been passed and every published topic is at least practised;
 * - ready: every published topic is practised, so the assessment is the next step;
 * - in-progress: something has been started.
 */
export function moduleStatus(topicStatuses: MasteryStatus[], attempts: AssessmentAttempt[]): ModuleStatus {
  if (topicStatuses.length === 0) return 'not-started';
  const allPractised = topicStatuses.every((s) => AT_LEAST_PRACTISED.includes(s));
  if (allPractised && attempts.some((a) => a.passed)) return 'complete';
  if (allPractised) return 'ready';
  if (attempts.length > 0 || topicStatuses.some((s) => s !== 'not-started')) return 'in-progress';
  return 'not-started';
}
