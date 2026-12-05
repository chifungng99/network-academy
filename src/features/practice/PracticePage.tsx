import { useMemo } from 'react';
import { Infinity as InfinityIcon, Timer } from 'lucide-react';
import { Link } from 'react-router';
import { questionTopics, useQuestionBanks } from '@/content/checks';
import { modules, parts } from '@/content/curriculum';
import { blueprints } from '@/content/objectives';
import { lessonIndex } from '@/content/lessons';
import { cn } from '@/lib/cn';
import { computeModuleStatus, hasAssessment, moduleStatusLabel } from '@/lib/module-status';
import { Tag } from '@/components/ui/primitives';
import { moduleNumber } from '@/components/cards/ModuleCard';
import { useProgress } from '@/state/progress';

export function PracticePage() {
  const keys = useMemo(() => questionTopics(), []);
  const loaded = useQuestionBanks(keys);
  const topics = useProgress((s) => s.topics);
  const assessments = useProgress((s) => s.assessments);
  const mocks = useProgress((s) => s.mocks) ?? {};
  const now = Date.now();

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl font-semibold">Practice</h1>
      <p className="mt-2 text-muted">Timed mock exams, drills, module assessments and knowledge checks.</p>

      <h2 className="mt-8 mb-3 font-mono text-2xs tracking-[0.14em] text-muted uppercase">Mock exams</h2>
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {blueprints.map((b) => {
          const tries = mocks[b.id] ?? [];
          const best = tries.length ? Math.round(Math.max(...tries.map((t) => t.score)) * 100) : undefined;
          return (
            <li key={b.id}>
              <Link
                to={`/practice/mock/${b.id}`}
                className="flex h-full items-center gap-4 rounded-lg border border-border bg-surface px-5 py-4 shadow-1 hover:border-border-strong hover:shadow-2"
              >
                <span
                  className="grid size-10 shrink-0 place-items-center rounded-md border border-border-strong text-muted"
                  aria-hidden="true"
                >
                  <Timer size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display font-semibold">{b.name}</span>
                  <span className="block text-sm text-muted">
                    Timed, weighted by domain{best !== undefined ? ` · best ${best}%` : ''}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <h2 className="mt-10 mb-3 font-mono text-2xs tracking-[0.14em] text-muted uppercase">Drills</h2>
      <Link
        to="/practice/subnetting"
        className="flex items-center gap-4 rounded-lg border border-accent/40 bg-accent/5 px-5 py-4 shadow-1 hover:border-accent hover:shadow-2"
      >
        <span
          className="grid size-10 place-items-center rounded-md border border-accent/40 text-accent"
          aria-hidden="true"
        >
          <InfinityIcon size={20} />
        </span>
        <span className="flex-1">
          <span className="block font-display font-semibold">Subnetting drill</span>
          <span className="block text-sm text-muted">
            Unlimited generated questions with worked solutions
          </span>
        </span>
      </Link>

      <h2 className="mt-10 mb-1 font-mono text-2xs tracking-[0.14em] text-muted uppercase">
        Module assessments
      </h2>
      <p className="mb-4 text-sm text-muted">
        24 questions from every lesson in a module. Pass with 80% overall and at least 60% in every topic.
      </p>
      <div className="space-y-6">
        {parts.map((p) => {
          const pm = modules.filter((m) => m.part === p.id && hasAssessment(m.id));
          if (!pm.length) return null;
          return (
            <section key={p.id} aria-label={`Part ${p.letter} assessments`}>
              <h3 className="mb-2 text-xs text-faint">
                Part {p.letter} · {p.title}
              </h3>
              <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {pm.map((m) => {
                  const status = computeModuleStatus(m.id, topics, assessments[m.id], now);
                  const tries = assessments[m.id] ?? [];
                  const best = tries.length
                    ? Math.round(Math.max(...tries.map((a) => a.score)) * 100)
                    : undefined;
                  return (
                    <li key={m.id}>
                      <Link
                        to={`/practice/assessment/${m.id}`}
                        className={cn(
                          'flex h-full flex-col gap-2 rounded-lg border bg-surface px-4 py-3 shadow-1 hover:shadow-2',
                          status === 'ready'
                            ? 'border-accent/60'
                            : status === 'complete'
                              ? 'border-ok/50'
                              : 'border-border hover:border-border-strong',
                        )}
                      >
                        <span className="font-medium">
                          <span className="mr-2 font-mono text-faint">{moduleNumber(m.number)}</span>
                          {m.title}
                        </span>
                        <span className="mt-auto flex flex-wrap items-center gap-2 text-xs text-muted">
                          <Tag
                            className={cn(
                              status === 'ready' && 'border-accent/60 text-accent',
                              status === 'complete' && 'border-ok/50 text-ok',
                            )}
                          >
                            {moduleStatusLabel[status]}
                          </Tag>
                          {best !== undefined && <span>best {best}%</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <h2 className="mt-10 mb-1 font-mono text-2xs tracking-[0.14em] text-muted uppercase">
        Knowledge checks
      </h2>
      <p className="mb-4 text-sm text-muted">The end-of-lesson checks, grouped by module.</p>
      <div className="space-y-2">
        {modules.map((m) => {
          const mk = keys.filter((k) => k.startsWith(`${m.id}/`));
          if (!mk.length) return null;
          return (
            <details key={m.id} className="group rounded-lg border border-border bg-surface shadow-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2">
                <span className="font-medium">
                  <span className="mr-2 font-mono text-faint">{moduleNumber(m.number)}</span>
                  {m.title}
                </span>
                <span className="text-xs text-faint">{mk.length} checks</span>
              </summary>
              <ul className="space-y-1 border-t border-border p-2">
                {mk.map((key) => {
                  const qs = loaded?.[key];
                  return (
                    <li key={key}>
                      <Link
                        to={`/learn/${key}#check-your-understanding`}
                        className="flex items-center justify-between gap-3 rounded-md px-3 py-2 hover:bg-surface-2"
                      >
                        <span>{lessonIndex[key]?.title ?? key}</span>
                        <Tag>{qs ? `${qs.length} questions` : '…'}</Tag>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
    </div>
  );
}
