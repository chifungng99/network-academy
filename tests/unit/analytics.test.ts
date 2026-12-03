import { describe, expect, it } from 'vitest';
import type { Question } from '@/content/schema';
import { ccnaV2 } from '@/content/objectives';
import {
  accuracyByObjective,
  accuracyByTopic,
  domainSummaries,
  weakest,
  RECENT_CHECKS,
} from '@/lib/analytics';
import type { AssessmentAttempt } from '@/state/assessment';
import { emptyTopicProgress, type CheckAttempt, type TopicProgress } from '@/state/mastery';

const attempt = (at: number, results: [string, boolean][]): CheckAttempt => ({
  at,
  score: results.filter(([, c]) => c).length / results.length,
  results: results.map(([questionId, correct]) => ({ questionId, correct, tags: [] })),
  counted: false,
});
const topic = (...attempts: CheckAttempt[]): TopicProgress => ({ ...emptyTopicProgress(), attempts });
const q = (id: string, objectives: string[]): Question =>
  ({
    id,
    type: 'single',
    prompt: id,
    explanation: '',
    tags: ['t'],
    objectives,
    difficulty: 'core',
    options: [],
    answer: 'a',
  }) as unknown as Question;

describe('weak-area analytics', () => {
  it('counts only the most recent check attempts, so improvement shows', () => {
    const old = Array.from({ length: 5 }, (_, i) => attempt(i, [['q1', false]]));
    const recent = Array.from({ length: RECENT_CHECKS }, (_, i) => attempt(10 + i, [['q1', true]]));
    const acc = accuracyByTopic({ 'm/a': topic(...old, ...recent) }, {});
    expect(acc.get('m/a')).toMatchObject({
      correct: RECENT_CHECKS,
      total: RECENT_CHECKS,
      rate: 1,
      lastAt: 12,
    });
  });

  it('adds assessment scores per lesson, from the most recent attempts', () => {
    const a = (at: number, correct: number, total: number): AssessmentAttempt => ({
      at,
      questionIds: [],
      score: correct / total,
      passed: false,
      belowFloor: [],
      topicScores: { 'm/a': { correct, total, score: correct / total } },
    });
    const acc = accuracyByTopic(
      { 'm/a': topic(attempt(1, [['q1', true]])) },
      { m: [a(2, 0, 10), a(3, 1, 2), a(4, 2, 2)] },
    );
    // The check's 1/1 plus the last two assessments (1/2 and 2/2); the first assessment is too old.
    expect(acc.get('m/a')).toMatchObject({ correct: 4, total: 5, lastAt: 4 });
  });

  it('maps answers to objectives from the question bank, falling back to the lesson’s', () => {
    const topics = {
      'm/a': topic(
        attempt(1, [
          ['q1', false],
          ['q2', true],
          ['q3', false],
        ]),
      ),
    };
    const banks = { 'm/a': [q('q1', ['ccna2:3.1']), q('q2', ['ccna2:3.1', 'np009:2.1']), q('q3', [])] };
    const acc = accuracyByObjective(topics, banks, () => ['ccna2:3.2']);
    expect(acc.get('ccna2:3.1')).toMatchObject({ correct: 1, total: 2 });
    expect(acc.get('np009:2.1')).toMatchObject({ correct: 1, total: 1 });
    expect(acc.get('ccna2:3.2')).toMatchObject({ correct: 0, total: 1 });
  });

  it('weak areas need enough answers and low accuracy, worst first', () => {
    const acc = new Map([
      ['a', { correct: 1, total: 4, rate: 0.25, lastAt: 0 }],
      ['b', { correct: 0, total: 2, rate: 0, lastAt: 0 }], // too few answers
      ['c', { correct: 3, total: 5, rate: 0.6, lastAt: 0 }],
      ['d', { correct: 4, total: 5, rate: 0.8, lastAt: 0 }], // strong enough
    ]);
    expect(weakest(acc).map((w) => w.key)).toEqual(['a', 'c']);
  });

  it('summarises a blueprint by domain, counting sub-objectives towards their parent', () => {
    const acc = new Map([
      ['ccna2:3.1', { correct: 3, total: 4, rate: 0.75, lastAt: 0 }],
      ['ccna2:4.7.a', { correct: 1, total: 2, rate: 0.5, lastAt: 0 }],
    ]);
    const s = domainSummaries(ccnaV2, acc);
    const d3 = s.find((d) => d.id === '3')!;
    expect(d3).toMatchObject({ practised: 1, answers: 4, rate: 0.75 });
    expect(s.find((d) => d.id === '4')).toMatchObject({ practised: 1, answers: 2, rate: 0.5 });
    expect(s.find((d) => d.id === '5')).toMatchObject({ practised: 0, rate: null });
  });
});
