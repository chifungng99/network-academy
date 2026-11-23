import { Link } from 'react-router';
import { modules } from '@/content/curriculum';
import { scenarios } from '@/scenarios';
import { Tag } from '@/components/ui/primitives';

export function SimulationsPage() {
  const built = Object.values(scenarios);
  const builtIds = new Set(built.map((s) => s.id));
  const planned = modules.flatMap((m) =>
    m.flagships.filter((f) => !builtIds.has(f)).map((f) => ({ id: f, module: m })),
  );
  const uniquePlanned = planned.filter((p, i) => planned.findIndex((q) => q.id === p.id) === i);

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold tracking-tight">Simulations</h1>
      <p className="mt-1 max-w-3xl text-muted">
        Every simulation runs on the same network engine: devices make real forwarding decisions, and every
        frame can be opened down to its bytes. Each one is also embedded in its lesson.
      </p>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {built.map((s) => (
          <Link
            key={s.id}
            to={`/simulations/${s.id}`}
            className="rounded-lg border border-border bg-surface p-4 hover:border-accent"
          >
            <h2 className="font-semibold">{s.title}</h2>
            <p className="mt-1 text-sm text-muted">{s.summary}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Tag>{s.checkpoints.length} predictions</Tag>
              <Tag>{s.variants?.length ?? 0} what-ifs</Tag>
            </div>
          </Link>
        ))}
      </div>
      <h2 className="mt-10 mb-3 text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">
        Planned flagship simulations
      </h2>
      <ul className="grid gap-1.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {uniquePlanned.map((p) => (
          <li key={p.id} className="rounded border border-dashed border-border px-3 py-1.5 text-muted">
            <span className="font-mono text-text">{p.id}</span>{' '}
            <span className="text-faint">· M{String(p.module.number).padStart(2, '0')}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
