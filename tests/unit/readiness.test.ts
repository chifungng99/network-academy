import { describe, expect, it } from 'vitest';
import { ccnaV2 } from '@/content/objectives';
import { CAP_WITHOUT_MOCK, domainReadiness, examReadiness } from '@/lib/readiness';
import type { TrackedDomain } from '@/lib/tracker';
import type { MockAttempt } from '@/state/progress';

const d = (over: Partial<Parameters<typeof domainReadiness>[0]>) =>
  domainReadiness({ id: '1', title: 'D', weight: 25, coverage: 0, ...over });

describe('domain readiness', () => {
  it('with no evidence, is zero with low confidence', () => {
    expect(d({})).toMatchObject({ score: 0, confidence: 'low', basis: 'no evidence yet' });
  });

  it('lessons alone count for a little', () => {
    expect(d({ coverage: 1 }).score).toBe(50);
  });

  it('knowledge checks without a mock exam are capped', () => {
    const r = d({ accuracy: { correct: 10, total: 10 }, coverage: 1 });
    expect(r.score).toBe(CAP_WITHOUT_MOCK);
    expect(r).toMatchObject({ capped: true, confidence: 'medium' });
  });

  it('mock evidence dominates, blended with checks and coverage', () => {
    // 0.6 × 0.9 + 0.25 × 0.8 + 0.15 × 0.5 = 0.815
    const r = d({ mock: { correct: 18, total: 20 }, accuracy: { correct: 8, total: 10 }, coverage: 0.5 });
    expect(r.score).toBe(82);
    expect(r.confidence).toBe('high');
  });

  it('too few mock questions in a domain don’t count as mock evidence', () => {
    const r = d({ mock: { correct: 4, total: 4 }, coverage: 0 });
    expect(r.basis).toBe('no evidence yet');
    expect(r.score).toBe(0);
  });
});

describe('exam readiness', () => {
  const tracked: TrackedDomain[] = ccnaV2.domains.map((dom) => ({
    id: dom.id,
    title: dom.title,
    weight: dom.weight,
    counts: { 'not-started': 0, learning: 0, practised: 0, strong: 0, 'needs-work': 0 },
    objectives: dom.objectives.map((o) => ({
      id: o.id,
      title: o.title,
      lessons: [{ key: `${o.id}-lesson`, status: 'practised' as const }],
      practised: 1,
      labs: [],
      status: 'practised' as const,
    })),
  }));
  const accuracy = new Map(
    ccnaV2.domains.flatMap((dom) =>
      dom.objectives.map((o) => [o.id, { correct: 9, total: 10, rate: 0.9, lastAt: 0 }] as const),
    ),
  );
  const mock = (score: number, length: MockAttempt['length'] = 'full'): MockAttempt => ({
    at: 0,
    length,
    questions: 100,
    allowed: 7200,
    used: 6000,
    timedOut: false,
    score,
    domainScores: Object.fromEntries(
      ccnaV2.domains.map((dom) => [dom.id, { correct: Math.round(score * dom.weight), total: dom.weight }]),
    ),
    objectiveScores: {},
  });

  it('without mock exams, can’t pass the cap, so stays “getting there”', () => {
    const r = examReadiness(ccnaV2, tracked, accuracy, []);
    expect(r.score).toBe(CAP_WITHOUT_MOCK);
    expect(r.band).toBe('getting-there');
  });

  it('two strong full mocks with good checks and coverage: likely ready', () => {
    const r = examReadiness(ccnaV2, tracked, accuracy, [mock(0.88), mock(0.9)]);
    expect(r.score).toBeGreaterThanOrEqual(80);
    expect(r.strongMocks).toBe(2);
    expect(r.band).toBe('likely-ready');
    expect(r.focus).toEqual([]);
  });

  it('quick mocks don’t qualify as strong evidence for “likely ready”', () => {
    const r = examReadiness(ccnaV2, tracked, accuracy, [mock(0.95, 'quick'), mock(0.95, 'quick')]);
    expect(r.strongMocks).toBe(0);
    expect(r.band).not.toBe('likely-ready');
  });

  it('only the most recent mocks count, and focus picks the biggest weighted gaps', () => {
    const old = mock(0.3);
    const r = examReadiness(ccnaV2, tracked, accuracy, [old, old, old, mock(0.6), mock(0.6), mock(0.6)]);
    expect(r.domains[0]!.mock).toEqual({ correct: 45, total: 75 });
    expect(r.focus.map((f) => f.id)).toEqual(['1', '2']); // the two 25% domains
  });
});
