import { useEffect, useState, type ComponentType } from 'react';
import { MDXProvider } from '@mdx-js/react';
import { CheckCircle2, Clock, ExternalLink } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { mdxComponents } from '@/components/learning/mdx-components';
import { Button, Tag } from '@/components/ui/primitives';
import { labCode, labIndex, labs, loadLab } from '@/content/labs';
import { getObjective } from '@/content/objectives';
import { objectiveShort } from '@/lib/module-summary';
import { lessonIndex } from '@/content/lessons';
import { useProgress } from '@/state/progress';
import { NotFoundPage } from '../layout/NotFoundPage';

export function LabPage() {
  const { labId = '' } = useParams();
  const meta = labIndex[labId];
  const [Body, setBody] = useState<ComponentType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const done = useProgress((s) => s.labs[labId]);
  const setLabDone = useProgress((s) => s.setLabDone);

  useEffect(() => {
    if (!meta) return;
    let cancelled = false;
    setBody(null);
    loadLab(labId)
      .then((m) => !cancelled && setBody(() => m.default))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [labId, meta]);

  if (!meta) return <NotFoundPage />;
  const list = labs();
  const i = list.findIndex((l) => l.id === labId);
  const prev = list[i - 1];
  const next = list[i + 1];

  return (
    <article className="mx-auto max-w-5xl">
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link to="/labs" className="hover:text-text">
          Labs
        </Link>{' '}
        / {labCode(meta.number)}
      </nav>
      <div className="mt-3 mb-6 flex flex-wrap items-center gap-2 text-sm text-muted">
        <span className="flex items-center gap-1">
          <Clock size={14} /> ~{meta.estMinutes} min
        </span>
        <Tag>{meta.level}</Tag>
        {meta.tools.map((t) => (
          <Tag key={t}>{t}</Tag>
        ))}
        {meta.objectives.map((o) => {
          const obj = getObjective(o);
          return (
            <Tag key={o}>
              <span title={obj ? `${obj.blueprint.name} ${o.split(':')[1]}: ${obj.detail ?? obj.title}` : o}>
                {objectiveShort(o)}
              </span>
            </Tag>
          );
        })}
      </div>

      {error && <p className="text-bad">Could not load this lab: {error}</p>}
      {!Body && !error && <p className="text-muted">Loading lab…</p>}
      {Body && (
        <div className="prose-lesson max-w-none [&>*:not(.not-prose)]:max-w-[72ch]">
          <MDXProvider components={mdxComponents}>
            <Body />
          </MDXProvider>
        </div>
      )}

      <section className="not-prose mt-8 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-4">
        {done ? (
          <>
            <span className="inline-flex items-center gap-1.5 font-medium text-ok">
              <CheckCircle2 size={16} /> Marked as done
            </span>
            <Button variant="ghost" onClick={() => setLabDone(labId, false)}>
              Undo
            </Button>
          </>
        ) : (
          <>
            <span className="text-sm text-muted">
              Finished, and checked your answers against the solutions?
            </span>
            <Button variant="primary" onClick={() => setLabDone(labId, true)}>
              Mark lab as done
            </Button>
          </>
        )}
      </section>

      <footer className="mt-12 border-t border-border pt-6">
        {meta.topics.length > 0 && (
          <>
            <h2 className="mb-2 text-2xs font-semibold tracking-[0.08em] text-muted uppercase">
              Lessons this lab practises
            </h2>
            <ul className="mb-6 space-y-1 text-sm">
              {meta.topics.map((t) => (
                <li key={t}>
                  <Link
                    to={`/learn/${t}`}
                    className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                  >
                    {lessonIndex[t]?.title ?? t}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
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
        <p className="mt-2 text-xs text-faint">Last reviewed {meta.lastReviewed}.</p>
        <div className="mt-6 flex justify-between gap-4 text-sm">
          {prev ? (
            <Link
              to={`/labs/${prev.id}`}
              className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
            >
              ← {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              to={`/labs/${next.id}`}
              className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
            >
              {next.title} →
            </Link>
          )}
        </div>
      </footer>
    </article>
  );
}
