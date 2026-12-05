/**
 * Readiness scoring (specification §9, Phase 6): an estimate, per exam domain and overall, of how
 * ready the learner is, from three kinds of evidence. Pure and deliberately transparent: every number
 * the page shows can be traced to the evidence below, and the rules err on the side of caution.
 *
 * Per domain:
 *  - mock:     pooled correct/total over the domain's questions in the last RECENT_MOCKS mock exams;
 *  - accuracy: pooled recent knowledge-check accuracy on the domain's objectives;
 *  - coverage: the share of the domain's lessons practised (from the objective tracker).
 * Readiness (0–100):
 *  - with mock evidence (≥ MIN_MOCK_QUESTIONS in the domain): 60% mock, 25% accuracy, 15% coverage
 *    (accuracy falls back to the mock score when there are no check answers);
 *  - with check answers but no mock evidence: 60% accuracy + 40% coverage, capped at CAP_WITHOUT_MOCK —
 *    knowledge checks are easier than exam conditions, so they can't show a domain as ready alone;
 *  - with neither: coverage × 50 (studying counts for something, but not much).
 * Confidence: high with ≥ 20 mock questions and ≥ 10 check answers in the domain; medium with any mock
 * evidence or ≥ 10 check answers; otherwise low.
 * Overall: domains averaged by exam weight. Band "likely-ready" also needs high confidence in every
 * domain and two recent half- or full-length mocks at 80% or more.
 *
 * This estimates readiness from your own practice. It isn't a prediction of a scaled exam score.
 */
import type { Blueprint } from '@/content/objectives';
import type { MockAttempt } from '@/state/progress';
import type { Accuracy } from './analytics';
import type { TrackedDomain } from './tracker';

export const RECENT_MOCKS = 3;
export const MIN_MOCK_QUESTIONS = 5;
export const CAP_WITHOUT_MOCK = 70;

export type Confidence = 'low' | 'medium' | 'high';
export type Band = 'not-yet' | 'getting-there' | 'likely-ready';

export const BAND_LABEL: Record<Band, string> = {
  'not-yet': 'Not yet',
  'getting-there': 'Getting there',
  'likely-ready': 'Likely ready',
};

export interface DomainReadiness {
  id: string;
  title: string;
  weight: number;
  /** 0–100. */
  score: number;
  confidence: Confidence;
  mock?: { correct: number; total: number };
  accuracy?: { correct: number; total: number };
  coverage: number;
  /** True when the cap without mock evidence held the score down. */
  capped: boolean;
  /** Which evidence the score rests on, in words. */
  basis: string;
}

export interface Readiness {
  /** 0–100, weighted by domain. */
  score: number;
  band: Band;
  domains: DomainReadiness[];
  /** Recent qualifying mocks (half or full length) at 80% or more. */
  strongMocks: number;
  /** Domains to work on first: biggest weight × gap. */
  focus: DomainReadiness[];
}

const rate = (s?: { correct: number; total: number }) => (s && s.total ? s.correct / s.total : undefined);

export function domainReadiness(input: {
  id: string;
  title: string;
  weight: number;
  mock?: { correct: number; total: number };
  accuracy?: { correct: number; total: number };
  coverage: number;
}): DomainReadiness {
  const { mock, accuracy, coverage } = input;
  const m = mock && mock.total >= MIN_MOCK_QUESTIONS ? rate(mock) : undefined;
  const a = rate(accuracy);
  let score: number;
  let capped = false;
  let basis: string;
  if (m !== undefined) {
    score = 100 * (0.6 * m + 0.25 * (a ?? m) + 0.15 * coverage);
    basis = a !== undefined ? 'mock exams, knowledge checks and lessons' : 'mock exams and lessons';
  } else if (a !== undefined) {
    const raw = 100 * (0.6 * a + 0.4 * coverage);
    score = Math.min(raw, CAP_WITHOUT_MOCK);
    capped = raw > CAP_WITHOUT_MOCK;
    basis = 'knowledge checks and lessons (no mock exam yet)';
  } else {
    score = 50 * coverage;
    basis = coverage > 0 ? 'lessons only' : 'no evidence yet';
  }
  const mockQs = mock?.total ?? 0;
  const checkQs = accuracy?.total ?? 0;
  const confidence: Confidence =
    mockQs >= 20 && checkQs >= 10 ? 'high' : mockQs >= MIN_MOCK_QUESTIONS || checkQs >= 10 ? 'medium' : 'low';
  return { ...input, score: Math.round(score), confidence, capped, basis };
}

/** Readiness for one exam, from its tracker, objective accuracy and mock attempts. */
export function examReadiness(
  blueprint: Blueprint,
  tracked: TrackedDomain[],
  accuracy: Map<string, Accuracy>,
  mocks: MockAttempt[],
): Readiness {
  const recent = mocks.slice(-RECENT_MOCKS);
  const domains = blueprint.domains.map((d) => {
    const t = tracked.find((x) => x.id === d.id);
    const lessons = new Map<string, boolean>();
    for (const o of t?.objectives ?? [])
      for (const l of o.lessons) lessons.set(l.key, l.status === 'practised' || l.status === 'mastered');
    const coverage = lessons.size ? [...lessons.values()].filter(Boolean).length / lessons.size : 0;
    let acc: { correct: number; total: number } | undefined;
    for (const [k, a] of accuracy) {
      if (!d.objectives.some((o) => k === o.id || k.startsWith(`${o.id}.`))) continue;
      acc = { correct: (acc?.correct ?? 0) + a.correct, total: (acc?.total ?? 0) + a.total };
    }
    let mock: { correct: number; total: number } | undefined;
    for (const m of recent) {
      const s = m.domainScores[d.id];
      if (s) mock = { correct: (mock?.correct ?? 0) + s.correct, total: (mock?.total ?? 0) + s.total };
    }
    return domainReadiness({ id: d.id, title: d.title, weight: d.weight, mock, accuracy: acc, coverage });
  });
  const score = Math.round(domains.reduce((n, d) => n + d.score * d.weight, 0) / 100);
  const strongMocks = recent.filter((m) => m.length !== 'quick' && m.score >= 0.8).length;
  const band: Band =
    score >= 80 && strongMocks >= 2 && domains.every((d) => d.confidence === 'high')
      ? 'likely-ready'
      : score >= 60
        ? 'getting-there'
        : 'not-yet';
  const focus = [...domains]
    .filter((d) => d.score < 80)
    .sort((a, b) => b.weight * (100 - b.score) - a.weight * (100 - a.score))
    .slice(0, 2);
  return { score, band, domains, strongMocks, focus };
}
