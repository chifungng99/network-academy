import { useMemo } from 'react';
import { questionTopics, useQuestionBanks } from '@/content/checks';
import { labs } from '@/content/labs';
import { lessonIndex } from '@/content/lessons';
import { blueprints, type Blueprint } from '@/content/objectives';
import { accuracyByObjective, type Accuracy } from '@/lib/analytics';
import { computeTopicRows } from '@/lib/topic-status';
import { trackBlueprint, type TrackedDomain } from '@/lib/tracker';
import { useProgress } from '@/state/progress';
import type { Exam } from '@/state/settings';

const lessonObjectives = Object.fromEntries(Object.entries(lessonIndex).map(([k, l]) => [k, l.objectives]));
const labObjectives = Object.fromEntries(labs().map((l) => [l.id, l.objectives]));

/**
 * The objective tracker for one exam, from live progress. Accuracy needs the question banks (loaded on
 * demand); until they arrive, `loading` is true and accuracy is empty.
 */
export function useTracker(exam: Exam): {
  blueprint: Blueprint;
  domains: TrackedDomain[];
  accuracy: Map<string, Accuracy>;
  loading: boolean;
} {
  const topics = useProgress((s) => s.topics);
  const keys = useMemo(() => questionTopics(), []);
  const banks = useQuestionBanks(keys);
  const blueprint = blueprints.find((b) => b.id === exam)!;
  const accuracy = useMemo(
    () =>
      banks
        ? accuracyByObjective(topics, banks, (k) => lessonIndex[k]?.objectives ?? [])
        : new Map<string, Accuracy>(),
    [topics, banks],
  );
  const domains = useMemo(() => {
    const rows = new Map(computeTopicRows(topics, Date.now()).map((r) => [r.key, r.status]));
    return trackBlueprint(blueprint, {
      lessonObjectives,
      status: (k) => rows.get(k) ?? 'not-started',
      accuracy,
      labObjectives,
    });
  }, [blueprint, topics, accuracy]);
  return { blueprint, domains, accuracy, loading: !banks };
}
