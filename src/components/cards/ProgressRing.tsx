import type { ReactNode } from 'react';

/**
 * A ring that fills green for finished work and amber for work in progress, like a port's link
 * lights. Everything it shows is also given as text through `label`.
 */
export function ProgressRing({
  done,
  started = 0,
  total,
  size = 44,
  stroke = 5,
  label,
  children,
}: {
  done: number;
  started?: number;
  total: number;
  size?: number;
  stroke?: number;
  label: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const share = (n: number) => (total > 0 ? Math.min(1, n / total) : 0);
  const doneLen = share(done) * c;
  const startedLen = Math.min(c - doneLen, share(started) * c);
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`} fill="none" strokeWidth={stroke}>
          <circle cx={size / 2} cy={size / 2} r={r} className="stroke-surface-3" />
          {startedLen > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              className="stroke-accent"
              strokeDasharray={`${startedLen} ${c}`}
              strokeDashoffset={-doneLen}
              strokeLinecap="butt"
            />
          )}
          {doneLen > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              className="stroke-ok"
              strokeDasharray={`${doneLen} ${c}`}
              strokeLinecap="butt"
            />
          )}
        </g>
      </svg>
      {children && (
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-center">
          {children}
        </span>
      )}
    </span>
  );
}
