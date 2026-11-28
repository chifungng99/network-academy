import { useMemo } from 'react';
import { Link } from 'react-router';
import { questionTopics, useQuestionBanks } from '@/content/checks';
import { modules } from '@/content/curriculum';
import { computeModuleStatus, hasAssessment, moduleStatusLabel } from '@/lib/module-status';
import { useProgress } from '@/state/progress';
import { lessonIndex } from '@/content/lessons';
import { Tag } from '@/components/ui/primitives';

export function PracticePage() {
  const keys = useMemo(() => questionTopics(), []);
  const loaded = useQuestionBanks(keys);
  const topics = useProgress((s) => s.topics);
  const assessments = useProgress((s) => s.assessments);
  const assessable = modules.filter((m) => hasAssessment(m.id));
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Practice</h1>
      <p className="mt-1 text-muted">
        Drills, module assessments and knowledge checks. Timed mock exams arrive in a later phase.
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
        Module assessments
      </h2>
      <ul className="space-y-2">
        {assessable.map((m) => (
          <li key={m.id}>
            <Link
              to={`/practice/assessment/${m.id}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 hover:border-border-strong"
            >
              <span className="font-medium">
                <span className="mr-2 font-mono text-faint">{String(m.number).padStart(2, '0')}</span>
                {m.title}
              </span>
              <Tag>{moduleStatusLabel[computeModuleStatus(m.id, topics, assessments[m.id], Date.now())]}</Tag>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-6 mb-2 text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">
        Knowledge checks
      </h2>
      <ul className="space-y-2">
        {keys.map((key) => {
          const qs = loaded?.[key];
          const l = lessonIndex[key];
          return (
            <li key={key}>
              <Link
                to={`/learn/${key}#check-your-understanding`}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 hover:border-border-strong"
              >
                <span className="font-medium">{l?.title ?? key}</span>
                <Tag>{qs ? `${qs.length} questions` : '…'}</Tag>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
