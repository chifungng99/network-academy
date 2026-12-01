import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useLocation } from 'react-router';
import { getTerm, glossary } from '@/content/glossary';
import { cn } from '@/lib/cn';

export function GlossaryPage() {
  const [q, setQ] = useState('');
  const { hash } = useLocation();
  const target = hash.slice(1);
  useEffect(() => {
    if (target) document.getElementById(`term-${target}`)?.scrollIntoView({ block: 'center' });
  }, [target]);

  const needle = q.trim().toLowerCase();
  const list = glossary.filter(
    (t) => !needle || [t.term, t.expansion ?? '', t.definition].some((s) => s.toLowerCase().includes(needle)),
  );

  const letterOf = (term: string) => {
    const c = term[0]?.toUpperCase() ?? '#';
    return /[A-Z]/.test(c) ? c : '#';
  };
  const groups = new Map<string, typeof list>();
  for (const t of list) groups.set(letterOf(t.term), [...(groups.get(letterOf(t.term)) ?? []), t]);
  const letters = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl font-semibold">Glossary</h1>
      <p className="mt-1 text-muted">
        All {glossary.length} terms used in the course, in plain English. Hover a dotted-underlined term in
        any lesson to see its definition.
      </p>
      <div className="sticky top-0 z-10 -mx-1 mt-5 bg-canvas/95 px-1 pt-1 pb-3 backdrop-blur">
        <label className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 shadow-1">
          <Search size={16} className="text-faint" />
          <span className="sr-only">Search the glossary</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search terms…"
            className="w-full bg-transparent outline-none"
          />
        </label>
        <nav aria-label="Jump to letter" className="mt-2 flex flex-wrap gap-1">
          {letters.map((l) =>
            groups.has(l) ? (
              <a
                key={l}
                href={`#letter-${l === '#' ? 'num' : l}`}
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById(`letter-${l === '#' ? 'num' : l}`)
                    ?.scrollIntoView({ block: 'start' });
                }}
                className="grid size-8 place-items-center rounded-sm font-mono text-xs text-muted hover:bg-surface-2 hover:text-text"
              >
                {l}
              </a>
            ) : (
              <span
                key={l}
                aria-hidden="true"
                className="grid size-8 place-items-center font-mono text-xs text-faint/50"
              >
                {l}
              </span>
            ),
          )}
        </nav>
      </div>
      <div className="mt-2 space-y-8">
        {letters
          .filter((l) => groups.has(l))
          .map((l) => (
            <section key={l} aria-labelledby={`letter-${l === '#' ? 'num' : l}`}>
              <h2
                id={`letter-${l === '#' ? 'num' : l}`}
                className="mb-3 scroll-mt-36 border-b border-border pb-1 font-mono text-sm text-accent"
              >
                {l}
              </h2>
              <dl className="grid gap-3 md:grid-cols-2">
                {groups.get(l)!.map((t) => (
                  <div
                    key={t.id}
                    id={`term-${t.id}`}
                    className={cn(
                      'scroll-mt-36 rounded-lg border bg-surface p-4 shadow-1',
                      target === t.id ? 'border-accent' : 'border-border',
                    )}
                  >
                    <dt className="font-display font-semibold">
                      {t.term}
                      {t.expansion && (
                        <span className="font-sans font-normal text-muted"> — {t.expansion}</span>
                      )}
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-muted">{t.definition}</dd>
                    {t.seeAlso.length > 0 && (
                      <dd className="mt-2 text-xs text-faint">
                        See also:{' '}
                        {t.seeAlso.map((id, i) => (
                          <span key={id}>
                            {i > 0 && ', '}
                            <a
                              href={`#${id}`}
                              className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                            >
                              {getTerm(id)?.term ?? id}
                            </a>
                          </span>
                        ))}
                      </dd>
                    )}
                  </div>
                ))}
              </dl>
            </section>
          ))}
        {list.length === 0 && <p className="text-muted">No terms match “{q}”.</p>}
      </div>
    </div>
  );
}
