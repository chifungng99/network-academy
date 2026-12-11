import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { MDXProvider } from '@mdx-js/react';
import { ChevronLeft, ChevronRight, Clock, ExternalLink } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { hasQuestions } from '@/content/checks';
import { getModule } from '@/content/curriculum';
import { lessonIndex, loadLesson } from '@/content/lessons';
import { getObjective } from '@/content/objectives';
import { mdxComponents } from '@/components/learning/mdx-components';
import { FinishLesson, ModuleTree, OnThisPage, useLessonSections } from '@/components/learning/LessonNav';
import { LabLinks } from '@/components/cards/LabLinks';
import { labsFor } from '@/content/labs';
import { computeTopicRows } from '@/lib/topic-status';
import { StatusPill, Tag } from '@/components/ui/primitives';
import { PASS_MARK, topicStatus } from '@/state/mastery';
import { useProgress } from '@/state/progress';
import { playCue } from '@/lib/sound';
import { useToasts } from '@/state/toasts';
import { NotFoundPage } from '../layout/NotFoundPage';
import { cn } from '@/lib/cn';
import { useSettings } from '@/state/settings';

export function LessonPage() {
  const { moduleId = '', topicId = '' } = useParams();
  const key = `${moduleId}/${topicId}`;
  const meta = lessonIndex[key];
  const mod = getModule(moduleId);
  const [Body, setBody] = useState<ComponentType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const guideHidden = useSettings((s) => s.lessonGuideHidden);
  const setGuideHidden = useSettings((s) => s.setLessonGuideHidden);
  const openTopic = useProgress((s) => s.openTopic);
  const progress = useProgress((s) => s.topics[key]);
  const topics = useProgress((s) => s.topics);
  const rows = useMemo(
    () => computeTopicRows(topics, Date.now()).filter((r) => r.moduleId === moduleId),
    [topics, moduleId],
  );
  const bodyRef = useRef<HTMLDivElement>(null);
  const showToast = useToasts((s) => s.show);
  const prevStatus = useRef<{ key: string; status: string } | null>(null);
  const { sections, active } = useLessonSections(bodyRef, Body);
  const liveStatus = meta
    ? topicStatus({ simulations: meta.simulations, hasCheck: hasQuestions(key) }, progress, Date.now())
    : 'not-started';
  // Celebrate the moment a lesson becomes practised (not when opening one that already is).
  useEffect(() => {
    const before = prevStatus.current;
    prevStatus.current = { key, status: liveStatus };
    if (!before || before.key !== key) return;
    const wasDone = before.status === 'practised' || before.status === 'mastered';
    if (!wasDone && liveStatus === 'practised') {
      playCue('complete');
      showToast({
        tone: 'success',
        title: 'Lesson practised',
        body: 'Simulation done and check passed. It comes back for a re-check in 3 days.',
      });
    }
    if (before.status !== 'mastered' && liveStatus === 'mastered') {
      playCue('complete');
      showToast({
        tone: 'success',
        title: 'Mastered',
        body: 'Your re-check passed. This lesson is mastered.',
      });
    }
  }, [key, liveStatus, showToast]);

  useEffect(() => {
    if (!meta) return;
    openTopic(moduleId, topicId);
    let cancelled = false;
    setBody(null);
    loadLesson(key)
      .then((m) => !cancelled && setBody(() => m.default))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [key, meta, moduleId, topicId, openTopic]);

  if (!meta || !mod) return <NotFoundPage />;

  const topicIdx = mod.topics.findIndex((t) => t.id === topicId);
  const prev = mod.topics
    .slice(0, topicIdx)
    .reverse()
    .find((t) => lessonIndex[`${mod.id}/${t.id}`]);
  const next = mod.topics.slice(topicIdx + 1).find((t) => lessonIndex[`${mod.id}/${t.id}`]);
  const hasCheck = hasQuestions(key);
  const status = topicStatus({ simulations: meta.simulations, hasCheck }, progress, Date.now());
  const simsDone = meta.simulations.filter((s) => progress?.simsCompleted.includes(s)).length;
  const checkPassed = Boolean(progress?.attempts.some((a) => a.score >= PASS_MARK));
  const finish = (
    <FinishLesson
      simsTotal={meta.simulations.length}
      simsDone={simsDone}
      checkPassed={checkPassed}
      hasCheck={hasCheck}
      next={next ? { to: `/learn/${mod.id}/${next.id}`, title: next.title } : undefined}
    />
  );
  const labLinks = <LabLinks labs={labsFor(key)} />;

  return (
    <div
      className={cn(
        'mx-auto max-w-[88rem] lg:grid lg:gap-10',
        guideHidden ? 'lg:grid-cols-[2rem_minmax(0,1fr)]' : 'lg:grid-cols-[15rem_minmax(0,1fr)]',
      )}
    >
      {guideHidden && (
        <div className="hidden lg:block">
          <button
            type="button"
            onClick={() => setGuideHidden(false)}
            aria-label="Show module guide"
            title="Show module guide"
            className="sticky top-6 flex flex-col items-center gap-2 rounded-md border border-border bg-surface px-1 py-3 text-faint shadow-1 hover:border-accent hover:text-text"
          >
            <ChevronRight size={16} />
            <span className="text-2xs font-semibold tracking-[0.08em] uppercase [writing-mode:vertical-rl]">
              Module guide
            </span>
          </button>
        </div>
      )}
      <aside
        className={cn(
          'lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-auto',
          guideHidden && 'lg:hidden',
        )}
      >
        <div className="mb-1 hidden justify-end lg:flex">
          <button
            type="button"
            onClick={() => setGuideHidden(true)}
            title="Hide the module guide for more room"
            className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-2xs text-faint hover:bg-surface-2 hover:text-text"
          >
            <ChevronLeft size={14} aria-hidden />
            Hide guide
          </button>
        </div>
        <ModuleTree mod={mod} rows={rows} current={topicId} />
        <div className="mt-6 hidden space-y-6 lg:block">
          <OnThisPage sections={sections} active={active} />
          {finish}
          {labLinks}
        </div>
      </aside>
      <article className="min-w-0">
        <nav className="text-sm text-muted" aria-label="Breadcrumb">
          <Link to="/learn" className="hover:text-text">
            Learn
          </Link>{' '}
          /{' '}
          <Link to={`/learn/${mod.id}`} className="hover:text-text">
            {String(mod.number).padStart(2, '0')} {mod.title}
          </Link>
        </nav>

        <div className="mt-3 mb-6 flex flex-wrap items-center gap-2 text-sm text-muted">
          <span className="flex items-center gap-1">
            <Clock size={14} /> ~{meta.estMinutes} min
          </span>
          <StatusPill status={status} />
          {meta.objectives.map((o) => {
            const obj = getObjective(o);
            return (
              <Tag key={o} className="font-mono">
                <span
                  title={obj ? `${obj.blueprint.name} ${o.split(':')[1]}: ${obj.detail ?? obj.title}` : o}
                >
                  {o.replace('ccna2:', 'CCNA ').replace('np009:', 'N+ ')}
                </span>
              </Tag>
            );
          })}
        </div>

        {error && <p className="text-bad">Could not load this lesson: {error}</p>}
        {!Body && !error && <p className="text-muted">Loading lesson…</p>}
        {Body && (
          <div
            ref={bodyRef}
            className="prose-lesson max-w-none [&>*:not(.not-prose):not(table)]:max-w-[72ch]"
          >
            <MDXProvider components={mdxComponents}>
              <Body />
            </MDXProvider>
          </div>
        )}

        <div className={cn('mt-10 max-w-[72ch] space-y-4', !guideHidden && 'lg:hidden')}>
          {finish}
          {labLinks}
        </div>
        <footer className="mt-12 border-t border-border pt-6">
          <h2 className="mb-2 text-2xs font-semibold tracking-[0.08em] text-muted uppercase">Sources</h2>
          <ul className="space-y-1 text-sm">
            {meta.sources.map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                >
                  {s.title} <ExternalLink size={12} />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-faint">
            Last reviewed {meta.lastReviewed}. Spotted an error? Accuracy reports are very welcome.
          </p>
          <div className="mt-6 flex justify-between gap-4 text-sm">
            {prev ? (
              <Link
                to={`/learn/${mod.id}/${prev.id}`}
                className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
              >
                ← {prev.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                to={`/learn/${mod.id}/${next.id}`}
                className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
              >
                {next.title} →
              </Link>
            ) : (
              <Link
                to={`/learn/${mod.id}`}
                className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
              >
                Back to module →
              </Link>
            )}
          </div>
        </footer>
      </article>
    </div>
  );
}
