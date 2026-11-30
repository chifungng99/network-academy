import { useEffect } from 'react';
import { CircleCheckBig, Info, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useToasts, type Toast } from '@/state/toasts';

function ToastItem({ t }: { t: Toast }) {
  const dismiss = useToasts((s) => s.dismiss);
  useEffect(() => {
    const id = window.setTimeout(() => dismiss(t.id), 6000);
    return () => window.clearTimeout(id);
  }, [t.id, dismiss]);
  const Icon = t.tone === 'success' ? CircleCheckBig : Info;
  return (
    <div
      className={cn(
        'anim-rise pointer-events-auto flex w-80 max-w-[calc(100vw-2rem)] items-start gap-3 rounded-lg border bg-surface p-4 shadow-3',
        t.tone === 'success' ? 'border-ok/50' : 'border-border-strong',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-full',
          t.tone === 'success' ? 'anim-glow bg-ok/15 text-ok' : 'bg-surface-2 text-muted',
        )}
      >
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display font-semibold">{t.title}</p>
        {t.body && <p className="mt-0.5 text-sm text-muted">{t.body}</p>}
      </div>
      <button
        type="button"
        onClick={() => dismiss(t.id)}
        aria-label="Dismiss"
        className="rounded p-1 text-faint hover:bg-surface-2 hover:text-text"
      >
        <X size={16} />
      </button>
    </div>
  );
}

/** Bottom-right stack of toasts, announced politely to screen readers. */
export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="toasts"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} t={t} />
      ))}
    </div>
  );
}
