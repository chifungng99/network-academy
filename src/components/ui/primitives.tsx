import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { MasteryStatus } from '@/state/mastery';
import { statusLabel } from '@/lib/topic-status';

type Variant = 'primary' | 'secondary' | 'ghost';

export function Button({
  variant = 'secondary',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-[background-color,border-color,box-shadow,transform] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40',
        variant === 'primary' &&
          'bg-accent font-semibold text-accent-contrast shadow-1 hover:bg-accent-strong hover:shadow-2',
        variant === 'secondary' &&
          'border border-border bg-surface-2 text-text hover:border-border-strong hover:bg-surface-3',
        variant === 'ghost' && 'text-muted hover:bg-surface-2 hover:text-text',
        className,
      )}
    />
  );
}

export function Panel({
  title,
  titleAs: Title = 'h3',
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  /** The title's element: a heading level to fit the page's outline, or `div` when it isn't a heading
   * (a tab strip, say). */
  titleAs?: 'h2' | 'h3' | 'div';
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn('flex min-w-0 flex-col rounded-lg border border-border bg-surface shadow-1', className)}
    >
      {(title || actions) && (
        <header className="flex min-h-10 items-center justify-between gap-2 border-b border-border px-3 py-1.5">
          <Title
            className={
              typeof title === 'string'
                ? 'font-mono text-2xs font-medium tracking-[0.12em] text-muted uppercase'
                : 'text-xs font-medium text-muted'
            }
          >
            {title}
          </Title>
          {actions && <div className="flex items-center gap-1">{actions}</div>}
        </header>
      )}
      {/* Focusable so keyboard users can scroll it (WCAG 2.1.1). */}
      <div
        className={cn('min-h-0 flex-1', bodyClassName)}
        tabIndex={bodyClassName?.includes('overflow') ? 0 : undefined}
      >
        {children}
      </div>
    </section>
  );
}

const layerClasses: Record<number, string> = {
  1: 'bg-l1/15 text-l1 border-l1/40',
  2: 'bg-l2/15 text-l2 border-l2/40',
  3: 'bg-l3/15 text-l3 border-l3/40',
  4: 'bg-l4/15 text-l4 border-l4/40',
  7: 'bg-l7/15 text-l7 border-l7/40',
};

export function LayerBadge({ layer, label }: { layer: number; label?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded border px-1.5 py-px font-mono text-2xs font-semibold',
        layerClasses[layer],
      )}
    >
      {label ?? `L${layer}`}
    </span>
  );
}

const statusClasses: Record<MasteryStatus, string> = {
  'not-started': 'bg-surface-3 text-faint',
  'in-progress': 'bg-accent/15 text-accent',
  practised: 'bg-l7/15 text-l7',
  mastered: 'bg-ok/15 text-ok',
  'needs-review': 'bg-warn/15 text-warn',
};

/** The status dot reads like a port's link light: lit and glowing when there's activity. */
const statusDot: Record<MasteryStatus, string> = {
  'not-started': 'border border-faint',
  'in-progress': 'bg-accent shadow-[0_0_6px_var(--accent)]',
  practised: 'bg-l7',
  mastered: 'bg-ok shadow-[0_0_6px_var(--ok)]',
  'needs-review': 'bg-warn',
};

export function StatusPill({ status }: { status: MasteryStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-2xs font-medium whitespace-nowrap',
        statusClasses[status],
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', statusDot[status])} />
      {statusLabel[status]}
    </span>
  );
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border border-border bg-surface-2 px-1.5 py-px font-mono text-2xs text-muted',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
  label,
}: {
  value: T;
  onChange(v: T): void;
  items: { id: T; label: ReactNode }[];
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex rounded-md border border-border bg-surface-2 p-0.5"
    >
      {items.map((it) => (
        <button
          key={it.id}
          role="tab"
          type="button"
          aria-selected={value === it.id}
          onClick={() => onChange(it.id)}
          className={cn(
            'rounded-sm px-3 py-1.5 text-xs font-medium transition-colors',
            value === it.id ? 'bg-surface text-text shadow-1' : 'text-muted hover:text-text',
          )}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
