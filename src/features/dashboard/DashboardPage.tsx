import { lazy, Suspense, useMemo } from 'react';
import { ArrowRight, CalendarClock, Clock, Flame, MonitorPlay, Target } from 'lucide-react';
import { Link } from 'react-router';
import { modules, parts } from '@/content/curriculum';
import { lessonIndex } from '@/content/lessons';
import { computeTopicRows, type TopicRow } from '@/lib/topic-status';
import { cn } from '@/lib/cn';
import { formatMinutes, summariseModule } from '@/lib/module-summary';
import { computeStreak } from '@/lib/streak';
import { Panel, StatusPill } from '@/components/ui/primitives';
import { ModuleCard, moduleNumber } from '@/components/cards/ModuleCard';
import { ProgressRing } from '@/components/cards/ProgressRing';
import type { MasteryStatus } from '@/state/mastery';
import { accuracyByTopic, weakest } from '@/lib/analytics';
import { useProgress } from '@/state/progress';
import { BackupReminder } from './BackupReminder';

// The exam card needs the full objective lists; load it after the dashboard, to keep first load small.
const ExamCard = lazy(() => import('./ExamCard').then((m) => ({ default: m.ExamCard })));

export function DashboardPage() {
  const topics = useProgress((s) => s.topics);
  const lastVisited = useProgress((s) => s.lastVisited);
  const activeDays = useProgress((s) => s.activeDays);
  const now = Date.now();
  const rows = useMemo(() => computeTopicRows(topics, now), [topics, now]);

  const count = (s: MasteryStatus) => rows.filter((r) => r.status === s).length;
  const mastered = count('mastered');
  const practised = count('practised');
  const inProgress = count('in-progress');
  const needReview = count('needs-review');
  const total = rows.length;
  const available = rows.filter((r) => r.available);
  const due = rows.filter(
    (r) =>
      r.status === 'needs-review' ||
      (r.status === 'practised' && r.nextReviewAt !== undefined && r.nextReviewAt <= now),
  );
  const next = pickNext(available, lastVisited?.moduleId, lastVisited?.topicId);
  const nextLesson = next ? lessonIndex[next.key] : undefined;
  const assessments = useProgress((s) => s.assessments);
  const weak = weakest(accuracyByTopic(topics, assessments)).slice(0, 3);
  const streak = computeStreak(activeDays ?? [], now);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header>
        <h1 className="text-3xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-muted">Understand what really happens on a network — then prove it.</p>
      </header>

      <BackupReminder />

      <div className="grid gap-4 lg:grid-cols-3">
        <section
          aria-labelledby="next-heading"
          className="relative flex flex-col overflow-hidden rounded-lg border border-border-strong bg-surface p-6 shadow-2 lg:col-span-2"
        >
          <p className="font-mono text-2xs tracking-[0.14em] text-accent uppercase">
            {lastVisited ? 'Continue learning' : 'Start here'}
          </p>
          {next ? (
            <>
              <h2 id="next-heading" className="mt-2 text-2xl font-semibold">
                {next.title}
              </h2>
              <p className="mt-1 text-sm text-muted">
                Module {moduleNumber(next.moduleNumber)} · {next.moduleTitle}
              </p>
              {nextLesson && <p className="mt-3 max-w-[60ch] text-sm text-muted">{nextLesson.summary}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                <Link
                  to={`/learn/${next.moduleId}/${next.topicId}`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-accent px-5 font-semibold text-accent-contrast shadow-1 hover:bg-accent-strong hover:shadow-2"
                >
                  {next.status === 'not-started' ? 'Start lesson' : 'Continue'} <ArrowRight size={16} />
                </Link>
                <Link
                  to={`/learn/${next.moduleId}`}
                  className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm hover:border-border-strong hover:bg-surface-2"
                >
                  Module overview
                </Link>
                <StatusPill status={next.status} />
                {nextLesson && (
                  <span className="inline-flex items-center gap-3 text-xs text-faint">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} aria-hidden="true" /> {formatMinutes(nextLesson.estMinutes)}
                    </span>
                    {nextLesson.simulations.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <MonitorPlay size={13} aria-hidden="true" /> Simulation
                      </span>
                    )}
                  </span>
                )}
              </div>
            </>
          ) : (
            <p className="mt-2 text-muted">Everything is mastered. Keep your reviews up to date.</p>
          )}
        </section>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <section
            aria-label="Study streak"
            className="flex items-center gap-4 rounded-lg border border-border bg-surface p-5 shadow-1"
          >
            <span
              className={cn(
                'grid size-12 shrink-0 place-items-center rounded-full border',
                streak.current > 0
                  ? 'border-accent/50 bg-accent/12 text-accent shadow-[0_0_14px_color-mix(in_srgb,var(--accent)_35%,transparent)]'
                  : 'border-border bg-surface-2 text-faint',
              )}
              aria-hidden="true"
            >
              <Flame size={22} />
            </span>
            <div className="min-w-0">
              <p className="font-display text-xl font-semibold">
                {streak.current > 0
                  ? `${streak.current}-day streak`
                  : streak.best > 0
                    ? 'Start a new streak'
                    : 'Start a streak'}
              </p>
              <p className="text-xs text-muted">
                {streak.activeToday
                  ? 'You’ve studied today.'
                  : streak.current > 0
                    ? 'Study today to keep it going.'
                    : 'Open any lesson to begin.'}
                {streak.best > 1 && ` Best: ${streak.best} days.`}
              </p>
            </div>
          </section>

          <section
            aria-label="Overall progress"
            className="flex items-center gap-4 rounded-lg border border-border bg-surface p-5 shadow-1"
          >
            <ProgressRing
              done={mastered + practised}
              started={inProgress + needReview}
              total={total}
              size={64}
              stroke={7}
              label={`${mastered} mastered, ${practised} practised, ${inProgress} in progress, out of ${total} topics`}
            >
              <span className="font-mono text-xs">{Math.round(((mastered + practised) / total) * 100)}%</span>
            </ProgressRing>
            <div className="min-w-0">
              <p className="font-display text-xl font-semibold tabular-nums">
                {mastered}
                <span className="text-base text-faint">/{total}</span>
              </p>
              <p className="text-xs text-muted">topics mastered</p>
              <p className="mt-1 text-xs text-faint">
                {practised} practised · {inProgress} in progress · {needReview} need review
              </p>
            </div>
          </section>

          <Suspense fallback={null}>
            <ExamCard rows={rows} />
          </Suspense>
        </div>
      </div>

      {(due.length > 0 || weak.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {due.length > 0 && (
            <Panel
              title={
                <span className="flex items-center gap-1.5">
                  <CalendarClock size={14} /> Reviews due ({due.length})
                </span>
              }
              bodyClassName="p-4"
            >
              <ul className="space-y-2">
                {due.map((r) => (
                  <li key={r.key} className="flex items-center justify-between gap-2 text-sm">
                    <Link
                      className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                      to={`/learn/${r.moduleId}/${r.topicId}`}
                    >
                      {r.title}
                    </Link>
                    <StatusPill status={r.status} />
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {weak.length > 0 && (
            <Panel
              title={
                <span className="flex items-center gap-1.5">
                  <Target size={14} /> Weak areas
                </span>
              }
              bodyClassName="p-4"
            >
              <ul className="space-y-2">
                {weak.map((w) => (
                  <li key={w.key} className="text-sm">
                    <div className="flex justify-between gap-2">
                      <Link to={`/learn/${w.key}`} className="truncate hover:text-accent">
                        {lessonIndex[w.key]?.title ?? w.key}
                      </Link>
                      <span className="shrink-0 text-muted">{Math.round(w.rate * 100)}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
                      <div className="h-full bg-warn" style={{ width: `${Math.max(2, w.rate * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
              <Link
                to="/progress#weak-areas"
                className="mt-3 inline-block text-sm text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
              >
                All weak areas, by lesson and exam objective
              </Link>
            </Panel>
          )}
        </div>
      )}

      <section aria-labelledby="course-heading">
        <h2 id="course-heading" className="text-xl font-semibold">
          Your course
        </h2>
        <p className="mt-1 text-sm text-muted">
          24 modules in 7 parts. Topics you pass come back for a re-check after 3, 7, 21 and 60 days — that
          turns “practised” into “mastered”.
        </p>
        <div className="mt-6 space-y-8">
          {parts.map((p) => {
            const pm = modules.filter((m) => m.part === p.id);
            const pr = rows.filter((r) => pm.some((m) => m.id === r.moduleId));
            const pdone = pr.filter((r) => r.status === 'practised' || r.status === 'mastered').length;
            return (
              <div key={p.id}>
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-mono text-2xs tracking-[0.14em] text-muted uppercase">
                    Part {p.letter} · {p.title}
                  </h3>
                  <span className="text-xs text-faint tabular-nums">
                    {pdone} of {pr.length} topics done
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {pm.map((m) => (
                    <ModuleCard key={m.id} mod={m} summary={summariseModule(m, rows)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function pickNext(available: TopicRow[], lastModule?: string, lastTopic?: string): TopicRow | undefined {
  const last = available.find((r) => r.moduleId === lastModule && r.topicId === lastTopic);
  if (last && last.status !== 'mastered' && last.status !== 'practised') return last;
  return (
    available.find((r) => r.status === 'needs-review') ??
    available.find((r) => r.status === 'not-started' || r.status === 'in-progress') ??
    last
  );
}
