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
        Drills and knowledge checks. Module assessments and timed mock exams arrive in later phases.
      </p>
      <h2 className="mt-6 mb-2 text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">Drills</h2>
      <Link
        to="/practice/subnetting"
        className="flex items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent/5 px-4 py-3 hover:border-accent"
      >
        <span>
          <span className="block font-medium">Subnetting drill</span>
          <span className="block text-sm text-muted">
            Unlimited generated questions with worked solutions
          </span>
        </span>
        <Tag>∞ questions</Tag>
      </Link>
      <h2 className="mt-6 mb-2 text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">
        Knowledge checks
      </h2>
      <ul className="space-y-2">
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
