import { useEffect } from 'react';
import { Briefcase, Check } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { ProgressRing } from '@/components/cards/ProgressRing';
import { moduleNumber } from '@/components/cards/ModuleCard';
import { cases } from '@/content/casebook';
import { consultantLensLessons } from '@/content/consultant-lens';
import { getModule } from '@/content/curriculum';
import { lessonIndex } from '@/content/lessons';
import { cn } from '@/lib/cn';
import { useProgress } from '@/state/progress';

/** The consulting casebook: fictional engagements to review, and an index of every Consultant Lens. */
export function CasebookPage() {
  const reviews = useProgress((s) => s.cases) ?? {};
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash]);
  const reviewed = cases.filter((c) => reviews[c.id]?.length).length;
  const byModule = new Map<string, string[]>();
  for (const key of consultantLensLessons) {
    const m = key.split('/')[0]!;
    byModule.set(m, [...(byModule.get(m) ?? []), key]);
  }

  return (
    <div className="mx-auto max-w-4xl">
      <header className="flex flex-wrap items-start gap-6 rounded-lg border border-border bg-surface p-6 shadow-1">
        <div className="min-w-0 flex-[999_1_420px]">
          <p className="flex items-center gap-2 font-mono text-2xs tracking-[0.14em] text-muted uppercase">
            <Briefcase size={14} aria-hidden="true" /> Security consultant pathway
          </p>
          <h1 className="mt-2 text-3xl font-semibold">Consulting casebook</h1>
          <p className="mt-2 text-muted">
            Eight fictional engagements. Each gives you the client’s artefacts (configurations, rulebases,
            exports, scan results) to review as a consultant would: flag what you’d raise, then compare your
            review with model findings written the way a report would state them. Every client, address and
            finding is invented.
          </p>
        </div>
        <div className="flex flex-col items-center gap-2">
          <ProgressRing
            done={reviewed}
            total={cases.length}
            size={96}
            stroke={9}
            label={`${reviewed} of ${cases.length} cases reviewed`}
          >
            <span className="font-display text-xl font-semibold">
              {reviewed}/{cases.length}
            </span>
          </ProgressRing>
          <span className="text-xs text-muted">cases reviewed</span>
        </div>
      </header>

      <ol className="mt-6 grid gap-3 sm:grid-cols-2">
        {cases.map((c) => {
          const tries = reviews[c.id] ?? [];
          const best = tries.length ? Math.max(...tries.map((t) => t.score)) : undefined;
          return (
            <li key={c.id}>
              <Link
                to={`/casebook/${c.id}`}
                className={cn(
                  'group flex h-full flex-col rounded-lg border bg-surface px-4 py-3.5 shadow-1 transition-[border-color,box-shadow] hover:shadow-2',
                  best === 1 ? 'border-ok/50' : 'border-border hover:border-border-strong',
                )}
              >
                <span className="flex items-start gap-3">
                  <span
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-full border font-mono text-xs',
                      best === 1 ? 'border-ok bg-ok/15 text-ok' : 'border-border-strong text-faint',
                    )}
                    aria-hidden="true"
                  >
                    {best === 1 ? <Check size={15} /> : c.number}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium group-hover:text-accent">
                      <span className="sr-only">Case {c.number}: </span>
                      {c.title}
                    </span>
                    <span className="mt-0.5 block text-sm text-muted">{c.summary}</span>
                  </span>
                </span>
                <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 pl-11 text-xs text-faint">
                  <span>
                    {c.artefacts.length} artefacts · {c.findings.length} model findings
                  </span>
                  {best !== undefined && (
                    <span className={best === 1 ? 'text-ok' : 'text-muted'}>
                      best: found {Math.round(best * c.findings.length)} of {c.findings.length}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      <section aria-labelledby="lens-index" className="mt-12">
        <h2 id="lens-index" className="text-xl font-semibold">
          Consultant lens index
        </h2>
        <p className="mt-1 text-sm text-muted">
          Every lesson with a Consultant lens panel: what the topic means for assessments, the evidence to ask
          for and the findings it leads to. {consultantLensLessons.length} lessons.
        </p>
        <div className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {[...byModule].map(([moduleId, keys]) => {
            const mod = getModule(moduleId);
            return (
              <div key={moduleId}>
                <h3 className="text-sm font-medium">
                  <span className="mr-2 font-mono text-faint">{mod ? moduleNumber(mod.number) : ''}</span>
                  {mod?.title ?? moduleId}
                </h3>
                <ul className="mt-1.5 space-y-1 text-sm">
                  {keys.map((k) => (
                    <li key={k}>
                      <Link
                        to={`/learn/${k}`}
                        className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                      >
                        {lessonIndex[k]?.title ?? k}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
