import { CheckCircle2, FlaskConical } from 'lucide-react';
import { Link } from 'react-router';
import { labCode, type LabMeta } from '@/content/labs';
import { useProgress } from '@/state/progress';

/** "Practise it in a lab": the hands-on labs that use this lesson, shown beside it. */
export function LabLinks({ labs }: { labs: LabMeta[] }) {
  const done = useProgress((s) => s.labs);
  if (!labs.length) return null;
  return (
    <section
      aria-label="Practise it in a lab"
      className="rounded-lg border border-border bg-surface p-4 shadow-1"
    >
      <p className="flex items-center gap-1.5 font-mono text-2xs tracking-[0.12em] text-link uppercase">
        <FlaskConical size={13} aria-hidden="true" /> Practise it in a lab
      </p>
      <ul className="mt-2 space-y-1">
        {labs.map((l) => (
          <li key={l.id}>
            <Link
              to={`/labs/${l.id}`}
              className="flex items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-2"
            >
              <span className="font-mono text-xs leading-5 text-faint">{labCode(l.number)}</span>
              <span className="min-w-0 flex-1">
                <span className="block">{l.title}</span>
                <span className="block text-2xs text-faint">
                  {l.tools.join(' · ')} · ~{l.estMinutes} min
                </span>
              </span>
              {done[l.id] && <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-ok" aria-label="Done" />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
