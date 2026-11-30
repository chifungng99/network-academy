import { useEffect, useState, type RefObject } from 'react';
import { Check, ChevronDown, Circle, MonitorPlay, ListChecks, BookOpen, ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import type { ModuleDef } from '@/content/curriculum';
import { lessonIndex } from '@/content/lessons';
import { cn } from '@/lib/cn';
import type { TopicRow } from '@/lib/topic-status';
import { moduleNumber } from '@/components/cards/ModuleCard';

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export interface Section {
  id: string;
  title: string;
}

/**
 * Gives the lesson's h2 headings stable ids (MDX doesn't) and tracks which one is being read.
 * `ready` changes when the lesson body has rendered.
 */
export function useLessonSections(root: RefObject<HTMLElement | null>, ready: unknown) {
  const [sections, setSections] = useState<Section[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || !ready) return;
    const heads = [...el.querySelectorAll<HTMLHeadingElement>('h2')].filter((h) => !h.closest('.not-prose'));
    const seen = new Set<string>();
    const list = heads.map((h) => {
      let id = h.id || slug(h.textContent ?? 'section');
      while (seen.has(id)) id += '-2';
      seen.add(id);
      h.id = id;
      h.style.scrollMarginTop = '1.5rem';
      return { id, title: h.textContent ?? '' };
    });
    setSections(list);
    setActive(list[0]?.id ?? null);
    if (typeof IntersectionObserver === 'undefined' || !heads.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '0px 0px -70% 0px' },
    );
    heads.forEach((h) => obs.observe(h));
    return () => obs.disconnect();
  }, [root, ready]);

  return { sections, active };
}

/** The module's lessons beside the lesson: status at a glance, the current one highlighted. */
export function ModuleTree({ mod, rows, current }: { mod: ModuleDef; rows: TopicRow[]; current: string }) {
  const done = rows.filter((r) => r.status === 'practised' || r.status === 'mastered').length;
  const list = (
    <ol className="space-y-0.5">
      {rows.map((r) => {
        const isCurrent = r.topicId === current;
        const isDone = r.status === 'practised' || r.status === 'mastered';
        const started = r.status === 'in-progress' || r.status === 'needs-review';
        const lesson = lessonIndex[r.key];
        const dot = (
          <span
            aria-hidden="true"
            className={cn(
              'mt-1.5 size-2.5 shrink-0 rounded-full',
              isDone && 'bg-ok shadow-[0_0_6px_var(--ok)]',
              !isDone && (isCurrent || started) && 'bg-accent shadow-[0_0_6px_var(--accent)]',
              !isDone && !isCurrent && !started && 'border border-border-strong',
            )}
          />
        );
        return (
          <li key={r.key}>
            {r.available ? (
              <Link
                to={`/learn/${r.moduleId}/${r.topicId}`}
                aria-current={isCurrent ? 'page' : undefined}
                className={cn(
                  'flex gap-2.5 rounded-md px-2.5 py-2 text-sm',
                  isCurrent
                    ? 'bg-surface-2 font-medium text-text'
                    : 'text-muted hover:bg-surface-2 hover:text-text',
                )}
              >
                {dot}
                <span className="min-w-0 flex-1">{r.title}</span>
                {lesson && <span className="font-mono text-2xs text-faint">{lesson.estMinutes}m</span>}
              </Link>
            ) : (
              <span className="flex gap-2.5 px-2.5 py-2 text-sm text-faint">
                {dot}
                {r.title}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
  const head = (
    <>
      <span className="block font-mono text-2xs tracking-[0.12em] text-faint uppercase">
        Module {moduleNumber(mod.number)}
      </span>
      <span className="mt-0.5 block font-display font-semibold">{mod.title}</span>
      <span
        className="mt-2 grid gap-1"
        style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}
        aria-hidden="true"
      >
        {rows.map((r) => (
          <span
            key={r.key}
            className={cn(
              'h-1.5 rounded-sm',
              r.status === 'practised' || r.status === 'mastered'
                ? 'bg-ok'
                : r.topicId === current || r.status === 'in-progress' || r.status === 'needs-review'
                  ? 'bg-accent'
                  : 'bg-surface-3',
            )}
          />
        ))}
      </span>
      <span className="mt-1.5 block text-xs text-muted">
        {done} of {rows.length} done
      </span>
    </>
  );
  return (
    <>
      <nav aria-label={`Module ${moduleNumber(mod.number)} lessons`} className="hidden lg:block">
        <Link to={`/learn/${mod.id}`} className="block rounded-md p-2.5 hover:bg-surface-2">
          {head}
        </Link>
        <div className="mt-2">{list}</div>
      </nav>
      <details className="mb-6 rounded-lg border border-border bg-surface shadow-1 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-3">
          <span className="min-w-0 flex-1">{head}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div className="border-t border-border p-2">{list}</div>
      </details>
    </>
  );
}

/** "On this page", with segmented reading progress. */
export function OnThisPage({ sections, active }: { sections: Section[]; active: string | null }) {
  if (sections.length < 2) return null;
  const at = Math.max(
    0,
    sections.findIndex((s) => s.id === active),
  );
  return (
    <nav aria-label="On this page">
      <p className="font-mono text-2xs tracking-[0.12em] text-faint uppercase">On this page</p>
      <div
        className="mt-2 grid gap-1"
        style={{ gridTemplateColumns: `repeat(${sections.length}, minmax(0, 1fr))` }}
        role="img"
        aria-label={`Reading section ${at + 1} of ${sections.length}`}
      >
        {sections.map((s, i) => (
          <span key={s.id} className={cn('h-1 rounded-sm', i <= at ? 'bg-accent' : 'bg-surface-3')} />
        ))}
      </div>
      <ol className="mt-3 space-y-0.5 text-sm">
        {sections.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              aria-current={s.id === active ? 'location' : undefined}
              className={cn(
                'block border-l-2 py-1 pr-1 pl-3',
                s.id === active ? 'border-accent text-text' : 'border-transparent text-muted hover:text-text',
              )}
            >
              {s.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** What finishing this lesson takes, and where it leads (Direction C's "unlock" card, without real locks). */
export function FinishLesson({
  simsTotal,
  simsDone,
  checkPassed,
  hasCheck,
  next,
}: {
  simsTotal: number;
  simsDone: number;
  checkPassed: boolean;
  hasCheck: boolean;
  next?: { to: string; title: string };
}) {
  const items = [
    { icon: BookOpen, label: 'Read the lesson', done: true },
    ...(simsTotal > 0
      ? [
          {
            icon: MonitorPlay,
            label: simsTotal > 1 ? `Run the simulations (${simsDone}/${simsTotal})` : 'Run the simulation',
            done: simsDone >= simsTotal,
          },
        ]
      : []),
    ...(hasCheck ? [{ icon: ListChecks, label: 'Pass the knowledge check (80%)', done: checkPassed }] : []),
  ];
  const done = items.filter((i) => i.done).length;
  const complete = done === items.length;
  return (
    <section
      aria-label="Finish this lesson"
      className={cn(
        'rounded-lg border p-4 shadow-1',
        complete ? 'border-ok/50 bg-ok/8' : 'border-border bg-surface',
      )}
    >
      <p
        className={cn('font-mono text-2xs tracking-[0.12em] uppercase', complete ? 'text-ok' : 'text-accent')}
      >
        {complete ? 'Lesson practised' : 'Finish this lesson'}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
        <div
          className={cn('h-full', complete ? 'bg-ok' : 'bg-accent')}
          style={{ width: `${(done / items.length) * 100}%` }}
        />
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {items.map((i) => (
          <li key={i.label} className={cn('flex items-center gap-2', i.done ? 'text-muted' : 'text-text')}>
            {i.done ? (
              <Check size={15} className="shrink-0 text-ok" aria-label="Done" />
            ) : (
              <Circle size={15} className="shrink-0 text-faint" aria-label="To do" />
            )}
            {i.label}
          </li>
        ))}
      </ul>
      {next && (
        <Link
          to={next.to}
          className="mt-3 flex items-center justify-between gap-2 rounded-md border border-border bg-surface-2 px-3 py-2 text-sm hover:border-border-strong"
        >
          <span className="min-w-0">
            <span className="block text-2xs text-faint">Up next</span>
            <span className="block truncate font-medium">{next.title}</span>
          </span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}
