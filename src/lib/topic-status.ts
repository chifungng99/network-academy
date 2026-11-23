import { allTopics } from '@/content/curriculum';
import { getQuestions } from '@/content/checks';
import { lessonIndex } from '@/content/lessons';
import { topicStatus, type MasteryStatus, type TopicProgress } from '@/state/mastery';

export interface TopicRow {
  key: string;
  moduleId: string;
  moduleNumber: number;
  moduleTitle: string;
  topicId: string;
  title: string;
  available: boolean;
  status: MasteryStatus;
  nextReviewAt?: number;
}

/** Combines the curriculum, the lesson index and stored progress into one status per topic. */
export function computeTopicRows(progress: Record<string, TopicProgress>, now: number): TopicRow[] {
  return allTopics().map(({ module, topic }) => {
    const key = `${module.id}/${topic.id}`;
    const lesson = lessonIndex[key];
    const p = progress[key];
    return {
      key,
      moduleId: module.id,
      moduleNumber: module.number,
      moduleTitle: module.title,
      topicId: topic.id,
      title: topic.title,
      available: Boolean(lesson),
      status: lesson
        ? topicStatus({ simulations: lesson.simulations, hasCheck: getQuestions(key).length > 0 }, p, now)
        : 'not-started',
      nextReviewAt: p?.nextReviewAt,
    };
  });
}

export const statusLabel: Record<MasteryStatus, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  practised: 'Practised',
  mastered: 'Mastered',
  'needs-review': 'Needs review',
};
