import { useMemo } from 'react';
import { ArrowRight, CalendarClock, Target } from 'lucide-react';
import { Link } from 'react-router';
import { modules, parts } from '@/content/curriculum';
import { computeTopicRows, statusLabel, type TopicRow } from '@/lib/topic-status';
import { cn } from '@/lib/cn';
import { Panel, StatusPill } from '@/components/ui/primitives';
import { weakAreas, type MasteryStatus } from '@/state/mastery';
import { useProgress } from '@/state/progress';

const dotClass: Record<MasteryStatus, string> = {
  'not-started': 'bg-surface-3',
  'in-progress': 'bg-accent',
  practised: 'bg-l7',
  mastered: 'bg-ok',
  'needs-review': 'bg-warn',
};

export function DashboardPage() {
  const topics = useProgress((s) => s.topics);
  const lastVisited = useProgress((s) => s.lastVisited);
  const now = Date.now();
  const rows = useMemo(() => computeTopicRows(topics, now), [topics, now]);

  const count = (s: MasteryStatus) => rows.filter((r) => r.status === s).length;
  const mastered = count('mastered');
  const practised = count('practised');
  const total = rows.length;
  const available = rows.filter((r) => r.available);
  const due = rows.filter(
    (r) =>
      r.status === 'needs-review' ||
      (r.status === 'practised' && r.nextReviewAt !== undefined && r.nextReviewAt <= now),
  );
  const next = pickNext(available, lastVisited?.moduleId, lastVisited?.topicId);
  const weak = weakAreas(topics).slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-muted">Understand what really happens on a network — then prove it.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Panel className="md:col-span-2" bodyClassName="p-5">
          <p className="text-[0.72rem] font-semibold tracking-[0.08em] text-muted uppercase">
            {lastVisited ? 'Continue learning' : 'Start here'}
          </p>
          {next ? (
            <>
              <h2 className="mt-2 text-xl font-semibold">{next.title}</h2>
              <p className="mt-1 text-sm text-muted">
                Module {String(next.moduleNumber).padStart(2, '0')} · {next.moduleTitle}
              </p>
              <div className="mt-4 flex items-center gap-3">
                <Link
                  to={`/learn/${next.moduleId}/${next.topicId}`}
                  className="inline-flex items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-contrast hover:bg-accent-strong"
                >
                  {next.status === 'not-started' ? 'Start lesson' : 'Continue'} <ArrowRight size={16} />
                </Link>
                <StatusPill status={next.status} />
              </div>
            </>
          ) : (
            <p className="mt-2 text-muted">Everything available is mastered. New modules are on the way.</p>
          )}
        </Panel>

        <Panel title="Overall progress" bodyClassName="p-5">
          <p className="text-3xl font-semibold tabular-nums">
            {mastered}
            <span className="text-lg text-faint">/{total}</span>
          </p>
          <p className="text-sm text-muted">topics mastered</p>
          <div
            className="mt-3 flex h-2 overflow-hidden rounded-full bg-surface-3"
            role="img"
            aria-label={`${mastered} mastered, ${practised} practised, out of ${total} topics`}
          >
            <div className="bg-ok" style={{ width: `${(mastered / total) * 100}%` }} />
            <div className="bg-l7" style={{ width: `${(practised / total) * 100}%` }} />
            <div className="bg-accent" style={{ width: `${(count('in-progress') / total) * 100}%` }} />
          </div>
          <ul className="mt-3 space-y-0.5 text-xs text-muted">
            <li>
              {practised} practised · {count('in-progress')} in progress · {count('needs-review')} need review
            </li>
            <li>
              {available.length} of {total} topics published so far
            </li>
          </ul>
        </Panel>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel
          title={
            <span className="flex items-center gap-1.5">
              <CalendarClock size={13} /> Reviews due
            </span>
          }
          bodyClassName="p-4"
        >
          {due.length === 0 ? (
            <p className="text-sm text-muted">
              Nothing due. Topics you pass come back for a re-check after 3 days, then 7, 21 and 60 — that is
              what turns “practised” into “mastered”.
            </p>
          ) : (
            <ul className="space-y-2">
              {due.map((r) => (
                <li key={r.key} className="flex items-center justify-between gap-2 text-sm">
                  <Link
                    className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
                    to={`/learn/${r.moduleId}/${r.topicId}`}
                  >
                    {r.title}
                  </Link>
                  <StatusPill status={r.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel
          title={
            <span className="flex items-center gap-1.5">
              <Target size={13} /> Weak areas
            </span>
          }
          bodyClassName="p-4"
        >
          {weak.length === 0 ? (
            <p className="text-sm text-muted">
              No weak areas detected yet. They appear here when you answer questions on a theme wrongly 40% of
              the time or more.
            </p>
          ) : (
            <ul className="space-y-2">
              {weak.map((w) => (
                <li key={w.tag} className="text-sm">
                  <div className="flex justify-between">
                    <span className="font-mono">{w.tag}</span>
                    <span className="text-muted">
                      {w.wrong}/{w.total} wrong
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
                    <div className="h-full bg-warn" style={{ width: `${w.rate * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Curriculum map" bodyClassName="p-4">
        <div className="mb-3 flex flex-wrap gap-3 text-xs text-muted">
          {(Object.keys(dotClass) as MasteryStatus[]).map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <span className={cn('size-2.5 rounded-sm', dotClass[s])} />
              {statusLabel[s]}
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border border-dashed border-border-strong" />
            Not yet published
          </span>
        </div>
        <div className="space-y-4">
          {parts.map((p) => (
            <div key={p.id}>
              <p className="mb-1.5 text-[0.72rem] font-semibold tracking-[0.08em] text-faint uppercase">
                Part {p.letter} · {p.title}
              </p>
              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {modules
                  .filter((m) => m.part === p.id)
                  .map((m) => {
                    const mr = rows.filter((r) => r.moduleId === m.id);
                    return (
                      <Link
                        key={m.id}
                        to={`/learn/${m.id}`}
                        className="rounded-md border border-border px-3 py-2 hover:border-border-strong hover:bg-surface-2"
                      >
                        <p className="truncate text-sm">
                          <span className="mr-1.5 font-mono text-faint">
                            {String(m.number).padStart(2, '0')}
                          </span>
                          {m.title}
                        </p>
                        <div
                          className="mt-1.5 flex flex-wrap gap-1"
                          aria-label={`${mr.filter((r) => r.status === 'mastered').length} of ${mr.length} topics mastered`}
                        >
                          {mr.map((r) => (
                            <span
                              key={r.key}
                              title={`${r.title}: ${r.available ? statusLabel[r.status] : 'not yet published'}`}
                              className={cn(
                                'size-2.5 rounded-sm',
                                r.available
                                  ? dotClass[r.status]
                                  : 'border border-dashed border-border-strong',
                              )}
                            />
                          ))}
                        </div>
                      </Link>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </Panel>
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
