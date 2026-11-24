import { getQuestions } from '@/content/checks';
import { getModule } from '@/content/curriculum';
import { lessonIndex } from '@/content/lessons';
import type { Question } from '@/content/schema';
import { moduleStatus, type AssessmentAttempt, type ModuleStatus as CoreStatus } from '@/state/assessment';
import type { TopicProgress } from '@/state/mastery';
import { computeTopicRows } from './topic-status';

/** The question banks of a module's published lessons, keyed by topic. */
export function moduleBanks(moduleId: string): Record<string, Question[]> {
  const mod = getModule(moduleId);
  if (!mod) return {};
  return Object.fromEntries(
    mod.topics
      .map((t) => `${moduleId}/${t.id}`)
      .filter((key) => lessonIndex[key])
      .map((key) => [key, getQuestions(key)] as const)
      .filter(([, qs]) => qs.length > 0),
  );
}

/** Whether a module has any published lessons with questions, so an assessment can be offered. */
export function hasAssessment(moduleId: string): boolean {
  return Object.keys(moduleBanks(moduleId)).length > 0;
}

/** Module status for display: like the core status, but a module with lessons still to come can't be complete. */
export type ModuleStatus = CoreStatus | 'passed-so-far';

export function computeModuleStatus(
  moduleId: string,
  topics: Record<string, TopicProgress>,
  attempts: AssessmentAttempt[] | undefined,
  now: number,
): ModuleStatus {
  const rows = computeTopicRows(topics, now).filter((r) => r.moduleId === moduleId);
  const status = moduleStatus(
    rows.filter((r) => r.available).map((r) => r.status),
    attempts ?? [],
  );
  return withUnpublished(
    status,
    rows.some((r) => !r.available),
  );
}

/** A module with lessons still to come can't be complete: passing its assessment counts as "passed so far". */
export function withUnpublished(status: CoreStatus, hasUnpublished: boolean): ModuleStatus {
  return status === 'complete' && hasUnpublished ? 'passed-so-far' : status;
}

export const moduleStatusLabel: Record<ModuleStatus, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  ready: 'Ready for assessment',
  'passed-so-far': 'Passed (more lessons coming)',
  complete: 'Complete',
};
