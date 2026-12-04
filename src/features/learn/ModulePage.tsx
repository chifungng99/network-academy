import { useMemo } from 'react';
import { ArrowRight, Check, Clock, ListChecks, MonitorPlay } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { hasQuestions } from '@/content/checks';
import { getModule, modules, parts } from '@/content/curriculum';
import { lessonIndex } from '@/content/lessons';
import { getObjective } from '@/content/objectives';
import { cn } from '@/lib/cn';
import { computeModuleStatus, moduleStatusLabel } from '@/lib/module-status';
import { formatMinutes, objectiveShort, summariseModule } from '@/lib/module-summary';
import { computeTopicRows } from '@/lib/topic-status';
import { StatusPill, Tag } from '@/components/ui/primitives';
import { moduleNumber, partIcon } from '@/components/cards/ModuleCard';
import { ProgressRing } from '@/components/cards/ProgressRing';
import { useProgress } from '@/state/progress';
import { NotFoundPage } from '../layout/NotFoundPage';

export function ModulePage() {
  const { moduleId = '' } = useParams();
  const mod = getModule(moduleId);
  const topics = useProgress((s) => s.topics);
  const attempts = useProgress((s) => s.assessments[moduleId]);
  const allRows = useMemo(() => computeTopicRows(topics, Date.now()), [topics]);
  if (!mod) return <NotFoundPage />;
  const rows = allRows.filter((r) => r.moduleId === moduleId);
  const summary = summariseModule(mod, allRows);
  const part = parts.find((p) => p.id === mod.part);
  const Icon = partIcon[mod.part];
  const prereqs = mod.prerequisites.map((id) => modules.find((m) => m.id === id)!).filter(Boolean);
  const next = rows.find((r) => r.available && r.status !== 'practised' && r.status !== 'mastered');
  const best = attempts?.length ? Math.round(Math.max(...attempts.map((a) => a.score)) * 100) : undefined;

  return (
    <div className="mx-auto max-w-4xl">
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link to="/learn" className="hover:text-text">
          Learn
        </Link>{' '}
        / Module {moduleNumber(mod.number)}
      </nav>

      <header className="mt-3 flex flex-wrap items-start gap-6 rounded-lg border border-border bg-surface p-6 shadow-1">
        <div className="min-w-0 flex-[999_1_420px]">
          <p className="flex items-center gap-2 font-mono text-2xs tracking-[0.14em] text-muted uppercase">
            {Icon && <Icon size={14} aria-hidden="true" />}
            Part {part?.letter} · Module {moduleNumber(mod.number)}
          </p>
          <h1 className="mt-2 text-3xl font-semibold">{mod.title}</h1>
          <p className="mt-2 text-muted">{mod.summary}</p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock size={15} aria-hidden="true" /> {formatMinutes(summary.minutes)}
            </span>
            <span>{summary.lessons} lessons</span>
            {summary.simulations > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <MonitorPlay size={15} aria-hidden="true" /> {summary.simulations}{' '}
                {summary.simulations === 1 ? 'simulation' : 'simulations'}
              </span>
            )}
          </div>
          {summary.objectives.length > 0 && (
            <div className="mt-4">
              <p className="text-xs text-faint">Exam objectives covered</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {summary.objectives.map((o) => {
                  const obj = getObjective(o);
                  return (
                    <Tag key={o}>
                      <span
                        title={
                          obj ? `${obj.blueprint.name} ${o.split(':')[1]}: ${obj.detail ?? obj.title}` : o
                        }
                      >
                        {objectiveShort(o)}
                      </span>
                    </Tag>
                  );
                })}
              </div>
            </div>
          )}
          {next && (
            <Link
              to={`/learn/${next.moduleId}/${next.topicId}`}
              className="mt-5 inline-flex min-h-11 items-center gap-1.5 rounded-md bg-accent px-5 font-semibold text-accent-contrast shadow-1 hover:bg-accent-strong hover:shadow-2"
            >
              {next.status === 'not-started' ? 'Start' : 'Continue'} lesson {rows.indexOf(next) + 1}{' '}
              <ArrowRight size={16} />
            </Link>
          )}
        </div>
        <div className="flex flex-col items-center gap-2">
          <ProgressRing
            done={summary.done}
            started={summary.started}
            total={summary.lessons}
            size={96}
            stroke={9}
            label={`${summary.done} of ${summary.lessons} lessons done`}
          >
            <span className="font-display text-xl font-semibold">
              {summary.done}/{summary.lessons}
            </span>
          </ProgressRing>
          <span className="text-xs text-muted">lessons done</span>
        </div>
      </header>

      {prereqs.length > 0 && (
        <p className="mt-4 text-sm text-muted">
          Builds on:{' '}
          {prereqs.map((p, i) => (
            <span key={p.id}>
              {i > 0 && ', '}
              <Link
                to={`/learn/${p.id}`}
                className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
              >
                {moduleNumber(p.number)} {p.title}
              </Link>
            </span>
          ))}
        </p>
      )}

      <ol className="mt-6 space-y-2.5">
        {rows.map((r, i) => {
          const lesson = lessonIndex[r.key];
          const done = r.status === 'practised' || r.status === 'mastered';
          const current = next?.key === r.key;
          return (
            <li key={r.key}>
              {r.available && lesson ? (
                <Link
                  to={`/learn/${r.moduleId}/${r.topicId}`}
                  className={cn(
                    'group flex items-start gap-4 rounded-lg border bg-surface px-4 py-3.5 shadow-1 transition-[border-color,box-shadow] hover:shadow-2',
                    current ? 'border-accent/60' : 'border-border hover:border-border-strong',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border font-mono text-xs',
                      done
                        ? 'border-ok bg-ok/15 text-ok'
                        : current
                          ? 'border-accent text-accent shadow-[0_0_8px_color-mix(in_srgb,var(--accent)_40%,transparent)]'
                          : 'border-border-strong text-faint',
                    )}
                    aria-hidden="true"
                  >
                    {done ? <Check size={15} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium group-hover:text-accent">{r.title}</span>
                    <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{lesson.summary}</span>
                    <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-faint">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={13} aria-hidden="true" /> {formatMinutes(lesson.estMinutes)}
                      </span>
                      {lesson.simulations.length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <MonitorPlay size={13} aria-hidden="true" /> Simulation
                        </span>
                      )}
                      {hasQuestions(r.key) && (
                        <span className="inline-flex items-center gap-1">
                          <ListChecks size={13} aria-hidden="true" /> Knowledge check
                        </span>
                      )}
                    </span>
                  </span>
                  <StatusPill status={r.status} />
                </Link>
              ) : (
                <div className="flex items-center gap-4 rounded-lg border border-dashed border-border px-4 py-3.5 text-muted">
                  <span className="grid size-8 place-items-center rounded-full border border-dashed border-border-strong font-mono text-xs text-faint">
                    {i + 1}
                  </span>
                  <span className="flex-1">{r.title}</span>
                  <Tag>coming soon</Tag>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {summary.assessment && (
        <Link
          to={`/practice/assessment/${mod.id}`}
          className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent/5 px-5 py-4 shadow-1 hover:border-accent hover:shadow-2"
        >
          <span>
            <span className="block font-display font-semibold">Module assessment</span>
            <span className="block text-sm text-muted">
              80% overall and at least 60% in every topic{best !== undefined ? ` · best ${best}%` : ''}
            </span>
          </span>
          <Tag>{moduleStatusLabel[computeModuleStatus(mod.id, topics, attempts, Date.now())]}</Tag>
        </Link>
      )}
    </div>
  );
}
