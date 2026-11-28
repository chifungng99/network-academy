import { describe, expect, it } from 'vitest';
import { getModule } from '@/content/curriculum';
import { lessonIndex } from '@/content/lessons';
import type { AssessmentAttempt } from '@/state/assessment';
import type { TopicProgress } from '@/state/mastery';
import { computeModuleStatus, hasAssessment, moduleQuestionTopics, withUnpublished } from './module-status';

const now = Date.UTC(2026, 10, 24);
const practised = (key: string): TopicProgress => ({
  openedAt: now,
  simsCompleted: lessonIndex[key]!.simulations,
  attempts: [{ at: now, score: 1, results: [], counted: false }],
  reviewStage: 0,
  firstPassedAt: now,
  nextReviewAt: now + 3 * 86_400_000,
});
const passed = { passed: true } as AssessmentAttempt;

function allPractised(moduleId: string) {
  return Object.fromEntries(moduleQuestionTopics(moduleId).map((k) => [k, practised(k)]));
}

describe('module status', () => {
  it('offers assessments only for modules with published lessons', () => {
    expect(hasAssessment('02-models')).toBe(true);
    expect(hasAssessment('22-troubleshooting')).toBe(false);
  });

  it('a fully published module completes when its topics are practised and the assessment is passed', () => {
    const mod = getModule('02-models')!;
    expect(moduleQuestionTopics(mod.id)).toHaveLength(mod.topics.length);
    expect(computeModuleStatus(mod.id, {}, [], now)).toBe('not-started');
    expect(computeModuleStatus(mod.id, allPractised(mod.id), [], now)).toBe('ready');
    expect(computeModuleStatus(mod.id, allPractised(mod.id), [passed], now)).toBe('complete');
  });

  it('a module with lessons still to come can only reach “passed so far”', () => {
    expect(withUnpublished('complete', true)).toBe('passed-so-far');
    expect(withUnpublished('complete', false)).toBe('complete');
    expect(withUnpublished('ready', true)).toBe('ready');
  });
});
