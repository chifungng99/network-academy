import { Link } from 'react-router';
import { allQuestionBanks } from '@/content/checks';
import { lessonIndex } from '@/content/lessons';
import { Tag } from '@/components/ui/primitives';

export function PracticePage() {
  const banks = Object.entries(allQuestionBanks());
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Practice</h1>
      <p className="mt-1 text-muted">
        Knowledge checks for every published topic. Module assessments, an unlimited subnetting drill and
        timed mock exams arrive in later phases.
      </p>
      <ul className="mt-6 space-y-2">
        {banks.map(([key, qs]) => {
          const l = lessonIndex[key];
          return (
            <li key={key}>
              <Link
                to={`/learn/${key}#check-your-understanding`}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 hover:border-border-strong"
              >
                <span className="font-medium">{l?.title ?? key}</span>
                <Tag>{qs.length} questions</Tag>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
