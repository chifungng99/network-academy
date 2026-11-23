import { Link } from 'react-router';
import { modules, parts } from '@/content/curriculum';
import { hasLesson } from '@/content/lessons';
import { Tag } from '@/components/ui/primitives';

export function LearnPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold tracking-tight">Learn</h1>
      <p className="mt-1 max-w-3xl text-muted">
        24 modules in 7 parts, from first principles to the depth needed for the Cisco CCNA (200-301 v2.0) and
        CompTIA Network+ (N10-009), with a cybersecurity consulting lens throughout. Prerequisites are
        suggestions, not locks — explore freely.
      </p>
      <div className="mt-8 space-y-10">
        {parts.map((p) => (
          <section key={p.id} aria-labelledby={`part-${p.id}`}>
            <h2
              id={`part-${p.id}`}
              className="mb-3 text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase"
            >
              Part {p.letter} · {p.title}
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {modules
                .filter((m) => m.part === p.id)
                .map((m) => {
                  const published = m.topics.filter((t) => hasLesson(m.id, t.id)).length;
                  return (
                    <Link
                      key={m.id}
                      to={`/learn/${m.id}`}
                      className="group rounded-lg border border-border bg-surface p-4 hover:border-border-strong"
                    >
                      <div className="flex items-start gap-3">
                        <span className="font-mono text-lg text-faint">
                          {String(m.number).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-semibold group-hover:text-accent">{m.title}</h3>
                          <p className="mt-1 text-sm text-muted">{m.summary}</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <Tag>{m.topics.length} topics</Tag>
                            {published > 0 ? (
                              <Tag className="border-ok/40 text-ok">{published} published</Tag>
                            ) : (
                              <Tag>coming soon</Tag>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
