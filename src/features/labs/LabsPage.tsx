import { CheckCircle2, Clock } from 'lucide-react';
import { Link } from 'react-router';
import { Tag } from '@/components/ui/primitives';
import { labs } from '@/content/labs';
import { useProgress } from '@/state/progress';

/** Practical labs with real tools. */
export function LabsPage() {
  const done = useProgress((s) => s.labs);
  const list = labs();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Practical labs</h1>
      <p className="mt-1 text-muted">
        Step-by-step labs with real tools — Wireshark, Cisco Packet Tracer, your own terminal and containers.
        Each lab has objectives, expected results, questions and full solutions. More labs arrive with later
        modules.
      </p>
      <ul className="mt-6 space-y-2">
        {list.map((lab) => (
          <li key={lab.id}>
            <Link
              to={`/labs/${lab.id}`}
              className="flex items-start gap-3 rounded-lg border border-border bg-surface px-4 py-3 hover:border-border-strong"
            >
              <span className="w-10 shrink-0 font-mono text-faint">
                L{String(lab.number).padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{lab.title}</span>
                <span className="mt-0.5 block text-sm text-muted">{lab.summary}</span>
                <span className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Tag>{lab.level}</Tag>
                  {lab.tools.map((t) => (
                    <Tag key={t}>{t}</Tag>
                  ))}
                  <span className="inline-flex items-center gap-1 text-xs text-faint">
                    <Clock size={12} /> ~{lab.estMinutes} min
                  </span>
                </span>
              </span>
              {done[lab.id] && (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs text-ok">
                  <CheckCircle2 size={14} /> Done
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
