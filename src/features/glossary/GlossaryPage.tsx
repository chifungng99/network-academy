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

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Glossary</h1>
      <p className="mt-1 text-muted">
        Every term used in the course, in plain English. Hover a dotted-underlined term in any lesson to see
        its definition.
      </p>
      <label className="mt-5 flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2">
        <Search size={16} className="text-faint" />
        <span className="sr-only">Search the glossary</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search terms…"
          className="w-full bg-transparent outline-none"
        />
      </label>
      <dl className="mt-6 space-y-3">
        {list.map((t) => (
          <div
            key={t.id}
            id={`term-${t.id}`}
            className={cn(
              'scroll-mt-24 rounded-lg border bg-surface p-4',
              target === t.id ? 'border-accent' : 'border-border',
            )}
          >
            <dt className="font-semibold">
              {t.term}
              {t.expansion && <span className="font-normal text-muted"> — {t.expansion}</span>}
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
                      className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
                    >
                      {getTerm(id)?.term ?? id}
                    </a>
                  </span>
                ))}
              </dd>
            )}
          </div>
        ))}
        {list.length === 0 && <p className="text-muted">No terms match “{q}”.</p>}
      </dl>
    </div>
  );
}
