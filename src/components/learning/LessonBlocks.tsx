import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, Briefcase, ChevronDown, Factory, GraduationCap, Info, KeyRound } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { getTerm } from '@/content/glossary';
import { cn } from '@/lib/cn';

type CalloutType = 'info' | 'key' | 'warning' | 'exam';

const calloutStyle: Record<CalloutType, { icon: ReactNode; label: string; cls: string; tag: string }> = {
  info: {
    icon: <Info size={15} />,
    label: 'Note',
    cls: 'border-l3/35 bg-l3/6',
    tag: 'text-l3',
  },
  key: {
    icon: <KeyRound size={15} />,
    label: 'Key idea',
    cls: 'border-accent/40 bg-accent/7',
    tag: 'text-accent',
  },
  warning: {
    icon: <AlertTriangle size={15} />,
    label: 'Watch out',
    cls: 'border-warn/40 bg-warn/7',
    tag: 'text-warn',
  },
  exam: {
    icon: <GraduationCap size={15} />,
    label: 'Exam tip',
    cls: 'border-link/35 bg-link/6',
    tag: 'text-link',
  },
};

/** A tinted, labelled block for the facts worth remembering (Key idea), notes, warnings and exam tips. */
export function Callout({
  type = 'info',
  title,
  children,
}: {
  type?: CalloutType;
  title?: string;
  children: ReactNode;
}) {
  const s = calloutStyle[type] ?? calloutStyle.info;
  return (
    <aside className={cn('my-6 rounded-lg border px-5 py-4 shadow-1 [&>div>p:last-child]:mb-0', s.cls)}>
      <p
        className={cn('mb-1.5 flex items-center gap-2 font-mono text-2xs tracking-[0.12em] uppercase', s.tag)}
      >
        <span aria-hidden="true">{s.icon}</span>
        {s.label}
      </p>
      {title && <p className="mb-1 font-display font-semibold">{title}</p>}
      <div>{children}</div>
    </aside>
  );
}

export function Deeper({ title = 'Go deeper', children }: { title?: string; children: ReactNode }) {
  return (
    <details className="group my-5 rounded-lg border border-border bg-surface">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-semibold select-none">
        <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
        {title}
      </summary>
      <div className="border-t border-border px-4 pt-3 pb-1">{children}</div>
    </details>
  );
}

export function ProductionNote({ children }: { children: ReactNode }) {
  return (
    <aside className="my-5 rounded-lg border border-dashed border-border-strong bg-surface p-4 [&>div>p:last-child]:mb-0">
      <p className="mb-1.5 flex items-center gap-2 text-2xs font-semibold tracking-[0.08em] text-muted uppercase">
        <Factory size={14} /> Real networks vs this simulation
      </p>
      <div className="text-[0.95rem]">{children}</div>
    </aside>
  );
}

export function ConsultantLens({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <section className="my-8 rounded-xl border border-sec/40 bg-sec/5" aria-labelledby={id}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-5 py-4 text-left"
      >
        <span className="grid size-9 place-items-center rounded-lg bg-sec/15 text-sec">
          <Briefcase size={18} />
        </span>
        <span>
          <span id={id} className="block font-semibold">
            Consultant lens
          </span>
          <span className="block text-sm text-muted">How this shows up in security assessments</span>
        </span>
        <ChevronDown size={18} className={cn('ml-auto transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="border-t border-sec/25 px-5 pb-3 [&_h3:first-child]:mt-3">{children}</div>}
    </section>
  );
}

/** Glossary term with a hover/focus definition card. */
/** Where a glossary link came from, so the glossary can offer a way back. */
export interface GlossaryReturn {
  from: string;
  fromTitle: string;
  /** Scroll position when the term was clicked. */
  y: number;
}

/**
 * A glossary term in a lesson. Hover or focus shows the definition; a click opens the full entry in
 * the glossary, which offers a way back to this spot. On a touch screen the first tap shows the
 * definition and a second tap opens the glossary.
 */
export function Term({ id, children }: { id: string; children: ReactNode }) {
  const term = getTerm(id);
  const tipId = useId();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const touch = useRef(false);
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  if (!term) {
    if (import.meta.env.DEV) console.warn(`Unknown glossary term: ${id}`);
    return <>{children}</>;
  }
  const back: GlossaryReturn = {
    from: location.pathname + location.search + location.hash,
    fromTitle: document.title.split(' · ')[0] || 'the lesson',
    y: 0,
  };
  return (
    <span ref={box} className="group relative inline" data-open={open || undefined}>
      <Link
        to={`/glossary#${id}`}
        aria-describedby={tipId}
        onPointerDown={(e) => (touch.current = e.pointerType === 'touch')}
        onClick={(e) => {
          // Let modified clicks (new tab, new window) through untouched.
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          if (touch.current && !open) setOpen(true);
          else navigate(`/glossary#${id}`, { state: { ...back, y: window.scrollY } });
        }}
        className="text-inherit underline decoration-faint decoration-dotted underline-offset-4 hover:decoration-accent"
      >
        {children}
      </Link>
      <span
        role="tooltip"
        id={tipId}
        className={cn(
          'pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-72 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg border border-border bg-surface-3 p-3 text-left text-[0.82rem] leading-snug font-normal text-text shadow-xl group-focus-within:block group-hover:block',
          open ? 'block' : 'hidden',
        )}
      >
        <span className="block font-semibold">
          {term.term}
          {term.expansion && <span className="font-normal text-muted">: {term.expansion}</span>}
        </span>
        <span className="mt-1 block text-muted">{term.definition}</span>
        <span className="mt-2 block text-xs text-faint">
          {open ? 'Tap again for the full glossary entry' : 'Click for the full glossary entry'}
        </span>
      </span>
    </span>
  );
}
