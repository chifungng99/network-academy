import { Check, Clock } from 'lucide-react';
import { Link } from 'react-router';
import { Tag } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/cards/ProgressRing';
import { labCode, labs } from '@/content/labs';
import type { LabFrontmatter } from '@/content/schema';
import { cn } from '@/lib/cn';
import { formatMinutes } from '@/lib/module-summary';
import { useProgress } from '@/state/progress';

const levels: { id: LabFrontmatter['level']; blurb: string }[] = [
  { id: 'Setup', blurb: 'Install the tools once.' },
  { id: 'Beginner', blurb: 'One idea per lab, with every step spelled out.' },
  { id: 'Intermediate', blurb: 'Configure, verify, then break it on purpose and explain what you see.' },
  { id: 'Advanced', blurb: 'Bigger builds and fault-finding with less guidance.' },
];

/** Practical labs with real tools. */
export function LabsPage() {
  const done = useProgress((s) => s.labs);
  const list = labs();
  const doneCount = list.filter((l) => done[l.id]).length;
  const next = list.find((l) => !done[l.id]);
  const minutes = list.reduce((n, l) => n + l.estMinutes, 0);

  return (
    <div className="mx-auto max-w-4xl">
      <header className="flex flex-wrap items-start gap-6 rounded-lg border border-border bg-surface p-6 shadow-1">
        <div className="min-w-0 flex-[999_1_420px]">
          <h1 className="text-3xl font-semibold">Practical labs</h1>
          <p className="mt-2 text-muted">
            Hands-on labs with free tools: Cisco Packet Tracer, Wireshark, your own terminal, and Linux
            containers with Ansible. Each one has you build something, verify it, then break it on purpose and
            predict what happens, with full solutions to check your answers.
          </p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <span>{list.length} labs</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock size={15} aria-hidden="true" /> {formatMinutes(minutes)}
            </span>
          </p>
          {next && (
            <Link
              to={`/labs/${next.id}`}
              className="mt-5 inline-flex min-h-11 items-center gap-1.5 rounded-md bg-accent px-5 font-semibold text-accent-contrast shadow-1 hover:bg-accent-strong hover:shadow-2"
            >
              {doneCount ? 'Next lab' : 'Start with'} {labCode(next.number)}
            </Link>
          )}
        </div>
        <div className="flex flex-col items-center gap-2">
          <ProgressRing
            done={doneCount}
            total={list.length}
            size={96}
            stroke={9}
            label={`${doneCount} of ${list.length} labs done`}
          >
            <span className="font-display text-xl font-semibold">
              {doneCount}/{list.length}
            </span>
          </ProgressRing>
          <span className="text-xs text-muted">labs done</span>
        </div>
      </header>

      {levels.map((lv) => {
        const group = list.filter((l) => l.level === lv.id);
        if (!group.length) return null;
        return (
          <section key={lv.id} aria-labelledby={`level-${lv.id}`} className="mt-8">
            <h2 id={`level-${lv.id}`} className="font-mono text-2xs tracking-[0.14em] text-muted uppercase">
              {lv.id}
            </h2>
            <p className="mt-1 mb-3 text-sm text-muted">{lv.blurb}</p>
            <ol className="space-y-2.5">
              {group.map((lab) => {
                const isDone = Boolean(done[lab.id]);
                const isNext = next?.id === lab.id;
                return (
                  <li key={lab.id}>
                    <Link
                      to={`/labs/${lab.id}`}
                      className={cn(
                        'group flex items-start gap-4 rounded-lg border bg-surface px-4 py-3.5 shadow-1 transition-[border-color,box-shadow] hover:shadow-2',
                        isNext ? 'border-accent/60' : 'border-border hover:border-border-strong',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 grid h-8 min-w-11 shrink-0 place-items-center rounded-md border px-1 font-mono text-xs',
                          isDone
                            ? 'border-ok bg-ok/15 text-ok'
                            : isNext
                              ? 'border-accent text-accent'
                              : 'border-border-strong text-faint',
                        )}
                        aria-hidden="true"
                      >
                        {isDone ? <Check size={15} /> : labCode(lab.number)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium group-hover:text-accent">
                          <span className="sr-only">{labCode(lab.number)} · </span>
                          {lab.title}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{lab.summary}</span>
                        <span className="mt-2 flex flex-wrap items-center gap-1.5">
                          {lab.tools.map((t) => (
                            <Tag key={t}>{t}</Tag>
                          ))}
                          <span className="inline-flex items-center gap-1 text-xs text-faint">
                            <Clock size={13} aria-hidden="true" /> ~{lab.estMinutes} min
                          </span>
                        </span>
                      </span>
                      {isDone && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-ok/15 px-2 py-0.5 text-2xs font-medium whitespace-nowrap text-ok">
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-ok" />
                          Done
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
