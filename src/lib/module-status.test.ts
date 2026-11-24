import { describe, expect, it } from 'vitest';
import { getModule } from '@/content/curriculum';
import { lessonIndex } from '@/content/lessons';
import type { AssessmentAttempt } from '@/state/assessment';
import type { TopicProgress } from '@/state/mastery';
import { computeModuleStatus, hasAssessment, moduleBanks } from './module-status';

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
  return Object.fromEntries(Object.keys(moduleBanks(moduleId)).map((k) => [k, practised(k)]));
}

describe('module status', () => {
  it('offers assessments only for modules with published lessons', () => {
    expect(hasAssessment('02-models')).toBe(true);
    expect(hasAssessment('20-operations')).toBe(false);
  });

  it('a fully published module completes when its topics are practised and the assessment is passed', () => {
    const mod = getModule('02-models')!;
    expect(Object.keys(moduleBanks(mod.id))).toHaveLength(mod.topics.length);
    expect(computeModuleStatus(mod.id, {}, [], now)).toBe('not-started');
    expect(computeModuleStatus(mod.id, allPractised(mod.id), [], now)).toBe('ready');
    expect(computeModuleStatus(mod.id, allPractised(mod.id), [passed], now)).toBe('complete');
  });

  it('a module with lessons still to come can only reach “passed so far”', () => {
    const mod = getModule('05-ethernet-arp')!;
    expect(Object.keys(moduleBanks(mod.id)).length).toBeLessThan(mod.topics.length);
    expect(computeModuleStatus(mod.id, allPractised(mod.id), [passed], now)).toBe('passed-so-far');
  });
});
