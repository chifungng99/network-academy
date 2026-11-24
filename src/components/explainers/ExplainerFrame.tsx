import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Common frame for interactive explainers embedded in lessons. */
export function ExplainerFrame({
  title,
  hint,
  children,
  testId,
}: {
  title: string;
  hint?: ReactNode;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <section className="not-prose my-6 rounded-xl border border-border bg-surface" data-testid={testId}>
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-4 py-2.5">
        <h3 className="text-[0.75rem] font-semibold tracking-[0.08em] text-muted uppercase">{title}</h3>
        {hint && <p className="text-xs text-faint">{hint}</p>}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('flex flex-col gap-1 text-xs text-muted', className)}>
      {label}
      {children}
    </label>
  );
}

export const inputClass =
  'rounded-md border border-border bg-surface-2 px-2.5 py-1.5 font-mono text-sm text-text outline-none focus:border-accent aria-[invalid=true]:border-bad';

export function Stat({
  label,
  value,
  mono = true,
  emphasis,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  emphasis?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-md border border-border bg-surface-2 px-3 py-2">
      <div className="text-[0.68rem] font-semibold tracking-[0.06em] text-faint uppercase">{label}</div>
      <div
        className={cn(
          'mt-0.5 truncate text-sm',
          mono && 'font-mono',
          emphasis && 'font-semibold text-accent',
        )}
      >
        {value}
      </div>
    </div>
  );
}
