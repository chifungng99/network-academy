import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { getModule, modules } from '@/content/curriculum';
import { computeModuleStatus, hasAssessment, moduleStatusLabel } from '@/lib/module-status';
import { computeTopicRows } from '@/lib/topic-status';
import { StatusPill, Tag } from '@/components/ui/primitives';
import { useProgress } from '@/state/progress';
import { NotFoundPage } from '../layout/NotFoundPage';

export function ModulePage() {
  const { moduleId = '' } = useParams();
  const mod = getModule(moduleId);
  const topics = useProgress((s) => s.topics);
  const attempts = useProgress((s) => s.assessments[moduleId]);
  const rows = useMemo(
    () => computeTopicRows(topics, Date.now()).filter((r) => r.moduleId === moduleId),
    [topics, moduleId],
  );
  if (!mod) return <NotFoundPage />;
  const prereqs = mod.prerequisites.map((id) => modules.find((m) => m.id === id)!).filter(Boolean);

  return (
    <div className="mx-auto max-w-3xl">
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link to="/learn" className="hover:text-text">
          Learn
        </Link>{' '}
        / Module {String(mod.number).padStart(2, '0')}
      </nav>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">{mod.title}</h1>
      <p className="mt-2 text-muted">{mod.summary}</p>
      {prereqs.length > 0 && (
        <p className="mt-3 text-sm text-muted">
          Builds on:{' '}
          {prereqs.map((p, i) => (
            <span key={p.id}>
              {i > 0 && ', '}
              <Link
                to={`/learn/${p.id}`}
                className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
              >
                {String(p.number).padStart(2, '0')} {p.title}
              </Link>
            </span>
          ))}
        </p>
      )}
      <ol className="mt-6 space-y-2">
        {rows.map((r, i) => (
          <li key={r.key}>
            {r.available ? (
              <Link
                to={`/learn/${r.moduleId}/${r.topicId}`}
                className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 hover:border-border-strong"
              >
                <span className="w-6 font-mono text-faint">{i + 1}</span>
                <span className="flex-1 font-medium">{r.title}</span>
                <StatusPill status={r.status} />
              </Link>
            ) : (
              <div className="flex items-center gap-3 rounded-lg border border-dashed border-border px-4 py-3 text-muted">
                <span className="w-6 font-mono text-faint">{i + 1}</span>
                <span className="flex-1">{r.title}</span>
                <Tag>coming soon</Tag>
              </div>
            )}
          </li>
        ))}
      </ol>
      {hasAssessment(mod.id) && (
        <Link
          to={`/practice/assessment/${mod.id}`}
          className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent/5 px-4 py-3 hover:border-accent"
        >
          <span>
            <span className="block font-medium">Module assessment</span>
            <span className="block text-sm text-muted">
              80% overall and at least 60% in every topic
              {attempts?.length
                ? ` · best ${Math.round(Math.max(...attempts.map((a) => a.score)) * 100)}%`
                : ''}
            </span>
          </span>
          <Tag>{moduleStatusLabel[computeModuleStatus(mod.id, topics, attempts, Date.now())]}</Tag>
        </Link>
      )}
      {mod.flagships.length > 0 && (
        <p className="mt-6 text-sm text-muted">
          Flagship simulations planned for this module:{' '}
          <span className="font-mono">{mod.flagships.join(', ')}</span>
        </p>
      )}
    </div>
  );
}
