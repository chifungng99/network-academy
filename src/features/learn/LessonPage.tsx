import { useEffect, useState, type ComponentType } from 'react';
import { MDXProvider } from '@mdx-js/react';
import { Clock, ExternalLink } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { getModule } from '@/content/curriculum';
import { lessonIndex, loadLesson } from '@/content/lessons';
import { getObjective } from '@/content/objectives';
import { mdxComponents } from '@/components/learning/mdx-components';
import { StatusPill, Tag } from '@/components/ui/primitives';
import { topicStatus } from '@/state/mastery';
import { useProgress } from '@/state/progress';
import { NotFoundPage } from '../layout/NotFoundPage';

export function LessonPage() {
  const { moduleId = '', topicId = '' } = useParams();
  const key = `${moduleId}/${topicId}`;
  const meta = lessonIndex[key];
  const mod = getModule(moduleId);
  const [Body, setBody] = useState<ComponentType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const openTopic = useProgress((s) => s.openTopic);
  const progress = useProgress((s) => s.topics[key]);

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
  const status = topicStatus({ simulations: meta.simulations, hasCheck: true }, progress, Date.now());

  return (
    <article className="mx-auto max-w-5xl">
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
              <span title={obj ? `${obj.blueprint.name} ${o.split(':')[1]}: ${obj.title}` : o}>
                {o.replace('ccna2:', 'CCNA ').replace('np009:', 'N+ ')}
              </span>
            </Tag>
          );
        })}
      </div>

      {error && <p className="text-bad">Could not load this lesson: {error}</p>}
      {!Body && !error && <p className="text-muted">Loading lesson…</p>}
      {Body && (
        <div className="prose-lesson max-w-none [&>*:not(.not-prose)]:max-w-[72ch]">
          <MDXProvider components={mdxComponents}>
            <Body />
          </MDXProvider>
        </div>
      )}

      <footer className="mt-12 border-t border-border pt-6">
        <h2 className="mb-2 text-[0.72rem] font-semibold tracking-[0.08em] text-muted uppercase">Sources</h2>
        <ul className="space-y-1 text-sm">
          {meta.sources.map((s) => (
            <li key={s.url}>
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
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
              className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
            >
              ← {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              to={`/learn/${mod.id}/${next.id}`}
              className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
            >
              {next.title} →
            </Link>
          ) : (
            <Link
              to={`/learn/${mod.id}`}
              className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
            >
              Back to module →
            </Link>
          )}
        </div>
      </footer>
    </article>
  );
}
