import { useMemo, useState } from 'react';
import { modules, parts } from '@/content/curriculum';
import { cn } from '@/lib/cn';
import { summariseModule } from '@/lib/module-summary';
import { computeTopicRows } from '@/lib/topic-status';
import { ModuleCard } from '@/components/cards/ModuleCard';
import { useProgress } from '@/state/progress';

export function LearnPage() {
  const topics = useProgress((s) => s.topics);
  const rows = useMemo(() => computeTopicRows(topics, Date.now()), [topics]);
  const [part, setPart] = useState<string>('all');
  const shown = parts.filter((p) => part === 'all' || p.id === part);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-semibold">Learn</h1>
      <p className="mt-2 max-w-3xl text-muted">
        24 modules in 7 parts, from first principles to the depth needed for the Cisco CCNA (200-301 v2.0) and
        CompTIA Network+ (N10-009), with a cybersecurity consulting lens throughout. Prerequisites are
        suggestions, not locks — explore freely.
      </p>

      <div role="group" aria-label="Show part" className="mt-6 flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All', n: modules.length },
          ...parts.map((p) => ({
            id: p.id,
            label: `${p.letter} · ${p.title}`,
            n: modules.filter((m) => m.part === p.id).length,
          })),
        ].map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={part === c.id}
            onClick={() => setPart(c.id)}
            className={cn(
              'inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors',
              part === c.id
                ? 'border-accent bg-accent/12 font-medium text-accent'
                : 'border-border bg-surface text-muted hover:border-border-strong hover:text-text',
            )}
          >
            {c.label}
            <span className="font-mono text-2xs text-faint">{c.n}</span>
          </button>
        ))}
      </div>

      <div className="mt-8 space-y-10">
        {shown.map((p) => (
          <section key={p.id} aria-labelledby={`part-${p.id}`}>
            <h2
              id={`part-${p.id}`}
              className="mb-3 font-mono text-2xs tracking-[0.14em] text-muted uppercase"
            >
              Part {p.letter} · {p.title}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {modules
                .filter((m) => m.part === p.id)
                .map((m) => (
                  <ModuleCard key={m.id} mod={m} summary={summariseModule(m, rows)} />
                ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
