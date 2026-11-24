import { describe, expect, it } from 'vitest';
import type { Question } from '@/content/schema';
import {
  drawAssessment,
  gradeAssessment,
  moduleStatus,
  questionsPerTopic,
  type AssessmentAttempt,
} from './assessment';

const q = (id: string): Question =>
  ({
    id,
    type: 'single',
    prompt: id,
    options: [{ id: 'a', label: 'a' }],
    answer: 'a',
    explanation: '',
    tags: ['t'],
    objectives: [],
    difficulty: 'core',
  }) as Question;
const bank = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => q(`${prefix}-${i}`));

describe('drawing an assessment', () => {
  const banks = { 'm/a': bank('a', 10), 'm/b': bank('b', 10), 'm/c': bank('c', 10), 'm/d': bank('d', 2) };

  it('draws the same number from each topic, or the whole bank if smaller', () => {
    const items = drawAssessment(banks, 1);
    const per = questionsPerTopic(4);
    expect(per).toBe(5);
    const count = (k: string) => items.filter((i) => i.topicKey === k).length;
    expect([count('m/a'), count('m/b'), count('m/c'), count('m/d')]).toEqual([5, 5, 5, 2]);
    expect(new Set(items.map((i) => i.question.id)).size).toBe(items.length);
  });

  it('is deterministic for a seed and different across seeds', () => {
    const ids = (s: number) =>
      drawAssessment(banks, s)
        .map((i) => i.question.id)
        .join();
    expect(ids(42)).toBe(ids(42));
    expect(ids(42)).not.toBe(ids(43));
  });

  it('always asks at least two questions per topic', () => {
    expect(questionsPerTopic(30)).toBe(2);
  });

  it('skips topics with no questions', () => {
    expect(drawAssessment({ 'm/a': bank('a', 3), 'm/x': [] }, 1).every((i) => i.topicKey === 'm/a')).toBe(
      true,
    );
  });
});

describe('grading', () => {
  const items = [
    ...bank('a', 5).map((question) => ({ topicKey: 'm/a', question })),
    ...bank('b', 5).map((question) => ({ topicKey: 'm/b', question })),
  ];
  const mark = (wrong: string[]) =>
    Object.fromEntries(items.map((i) => [i.question.id, !wrong.includes(i.question.id)]));

  it('passes at 80% with every topic at or above 60%', () => {
    const r = gradeAssessment(items, mark(['a-0', 'b-0']));
    expect(r.score).toBe(0.8);
    expect(r.passed).toBe(true);
    expect(r.topicScores['m/a']).toEqual({ correct: 4, total: 5, score: 0.8 });
  });

  it('fails a high overall score when one topic is below 60%', () => {
    // 8/10 overall, but topic b is 3/5 = 60% → still passes; make it 2/5.
    const r = gradeAssessment(items, mark(['b-0', 'b-1', 'b-2']));
    expect(r.score).toBe(0.7);
    expect(r.passed).toBe(false);
    const s = gradeAssessment(
      [...items, ...bank('c', 10).map((question) => ({ topicKey: 'm/c', question }))],
      { ...mark(['b-0', 'b-1', 'b-2']), ...Object.fromEntries(bank('c', 10).map((x) => [x.id, true])) },
    );
    expect(s.score).toBe(0.85);
    expect(s.belowFloor).toEqual(['m/b']);
    expect(s.passed).toBe(false);
  });
});

describe('module status', () => {
  const passed = { passed: true } as AssessmentAttempt;
  const failed = { passed: false } as AssessmentAttempt;
  it('follows topics and the assessment', () => {
    expect(moduleStatus(['not-started', 'not-started'], [])).toBe('not-started');
    expect(moduleStatus(['practised', 'in-progress'], [])).toBe('in-progress');
    expect(moduleStatus(['practised', 'mastered'], [])).toBe('ready');
    expect(moduleStatus(['practised', 'mastered'], [failed])).toBe('ready');
    expect(moduleStatus(['practised', 'needs-review'], [failed, passed])).toBe('complete');
    // Passing the assessment early doesn't complete a module whose topics aren't practised.
    expect(moduleStatus(['practised', 'in-progress'], [passed])).toBe('in-progress');
    expect(moduleStatus([], [])).toBe('not-started');
  });
});
