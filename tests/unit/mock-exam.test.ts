import { beforeAll, describe, expect, it } from 'vitest';
import type { Question } from '@/content/schema';
import { loadAllQuestionBanks } from '@/content/checks';
import { lessonIndex } from '@/content/lessons';
import { ccnaV2, networkPlus009 } from '@/content/objectives';
import { domainTargets, drawMock, formatClock, gradeMock, mockFormats } from '@/lib/mock-exam';

let banks: Record<string, Question[]> = {};
const lessonObjectives = (k: string) => lessonIndex[k]?.objectives ?? [];
beforeAll(async () => {
  banks = await loadAllQuestionBanks();
});

describe('mock exams', () => {
  it('splits questions across domains by weight, adding up exactly', () => {
    expect(domainTargets(ccnaV2, 100)).toEqual({ '1': 25, '2': 25, '3': 20, '4': 20, '5': 10 });
    expect(domainTargets(networkPlus009, 90)).toEqual({ '1': 21, '2': 18, '3': 17, '4': 12, '5': 22 });
    const quick = domainTargets(ccnaV2, 20);
    expect(Object.values(quick).reduce((a, b) => a + b, 0)).toBe(20);
  });

  for (const b of [ccnaV2, networkPlus009]) {
    it(`a full ${b.name} mock has the right length, unique questions, and follows the weights`, () => {
      const { questions } = mockFormats(b.id).full;
      const items = drawMock(b, banks, lessonObjectives, questions, 42);
      expect(items).toHaveLength(questions);
      expect(new Set(items.map((i) => i.question.id)).size).toBe(questions);
      const targets = domainTargets(b, questions);
      for (const d of b.domains)
        expect(items.filter((i) => i.domain === d.id).length, `domain ${d.id}`).toBe(targets[d.id]);
      // Spread: a full mock touches most of the exam's objectives.
      const objectives = new Set(items.map((i) => i.objective));
      const all = b.domains.flatMap((d) => d.objectives).length;
      expect(objectives.size / all).toBeGreaterThan(0.8);
    });
  }

  it('the same seed draws the same exam, a different seed a different one', () => {
    const ids = (seed: number) =>
      drawMock(ccnaV2, banks, lessonObjectives, 20, seed).map((i) => i.question.id);
    expect(ids(7)).toEqual(ids(7));
    expect(ids(7)).not.toEqual(ids(8));
  });

  it('only draws questions that belong to the exam', () => {
    const items = drawMock(ccnaV2, banks, lessonObjectives, 50, 3);
    for (const it of items) expect(it.objective.startsWith('ccna2:')).toBe(true);
  });

  it('grades overall, by domain and by objective, counting unanswered as wrong', () => {
    const items = drawMock(ccnaV2, banks, lessonObjectives, 20, 5);
    const correct = Object.fromEntries(items.slice(0, 15).map((i) => [i.question.id, true]));
    const r = gradeMock(items, correct);
    expect(r).toMatchObject({ correct: 15, total: 20, score: 0.75 });
    expect(Object.values(r.domainScores).reduce((n, s) => n + s.total, 0)).toBe(20);
    expect(Object.values(r.objectiveScores).reduce((n, s) => n + s.correct, 0)).toBe(15);
  });

  it('formats the clock', () => {
    expect(formatClock(249)).toBe('4:09');
    expect(formatClock(3909)).toBe('1:05:09');
    expect(formatClock(-3)).toBe('0:00');
  });
});
