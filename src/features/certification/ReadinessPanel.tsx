import { Gauge } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import {
  BAND_LABEL,
  CAP_WITHOUT_MOCK,
  RECENT_MOCKS,
  type Band,
  type Confidence,
  type Readiness,
} from '@/lib/readiness';

const bandClass: Record<Band, string> = {
  'not-yet': 'border-border-strong text-muted',
  'getting-there': 'border-accent/60 text-accent',
  'likely-ready': 'border-ok/60 text-ok',
};
const confidenceLabel: Record<Confidence, string> = {
  low: 'low confidence',
  medium: 'medium confidence',
  high: 'high confidence',
};

/** Readiness for one exam: overall, by domain, what to work on, and exactly how it's worked out. */
export function ReadinessPanel({ readiness, exam }: { readiness: Readiness; exam: string }) {
  const { score, band, domains, focus, strongMocks } = readiness;
  const noMocks = domains.every((d) => !d.mock || d.mock.total === 0);
  return (
    <section
      aria-labelledby={`readiness-${exam}`}
      className="rounded-lg border border-border bg-surface p-5 shadow-1"
    >
      <div className="flex flex-wrap items-center gap-4">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-full border border-border-strong text-muted"
          aria-hidden="true"
        >
          <Gauge size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`readiness-${exam}`} className="text-xl font-semibold">
            Readiness
          </h2>
          <p className="text-sm text-muted">
            An estimate from your own practice. It isn’t a prediction of a scaled exam score.
          </p>
        </div>
        <p className="flex items-baseline gap-2">
          <span className="font-display text-3xl font-semibold tabular-nums">{score}</span>
          <span className="text-faint">/ 100</span>
          <span className={cn('rounded-full border px-2.5 py-0.5 text-xs font-medium', bandClass[band])}>
            {BAND_LABEL[band]}
          </span>
        </p>
      </div>

      {noMocks ? (
        <p className="mt-3 rounded-md border border-accent/40 bg-accent/5 px-3 py-2 text-sm">
          No mock exam yet, so every domain is capped at {CAP_WITHOUT_MOCK}: knowledge checks are easier than
          exam conditions.{' '}
          <Link
            to={`/practice/mock/${exam}`}
            className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
          >
            Take a mock exam
          </Link>{' '}
          to measure the rest.
        </p>
      ) : (
        band !== 'likely-ready' && (
          <p className="mt-3 text-sm text-muted">
            “Likely ready” needs 80 or more overall, high confidence in every domain, and two recent half- or
            full-length mock exams at 80% or more ({strongMocks} so far).
          </p>
        )
      )}

      <ul className="mt-4 space-y-3">
        {domains.map((d) => (
          <li key={d.id} className="text-sm">
            <div className="flex flex-wrap justify-between gap-x-3">
              <span>
                <span className="font-mono text-faint">{d.id}.0</span> {d.title}
                <span className="text-faint"> · {d.weight}%</span>
              </span>
              <span className="font-mono text-2xs text-muted">
                {d.score} · {confidenceLabel[d.confidence]}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
              <div
                className={cn('h-full', d.score >= 80 ? 'bg-ok' : d.score >= 60 ? 'bg-accent' : 'bg-warn')}
                style={{ width: `${Math.max(2, d.score)}%` }}
              />
            </div>
            <p className="mt-0.5 text-2xs text-faint">
              From {d.basis}
              {d.mock && d.mock.total > 0 && ` · mocks ${d.mock.correct}/${d.mock.total}`}
              {d.accuracy && ` · checks ${d.accuracy.correct}/${d.accuracy.total}`}
              {` · lessons ${Math.round(d.coverage * 100)}% practised`}
              {d.capped && ' · capped without a mock exam'}
            </p>
          </li>
        ))}
      </ul>

      {focus.length > 0 && (
        <p className="mt-4 text-sm">
          <span className="font-medium">Work on first: </span>
          {focus.map((f, i) => (
            <span key={f.id}>
              {i > 0 && ' and '}
              {f.title} ({f.weight}% of the exam, {f.score} now)
            </span>
          ))}
          . The objectives below show which parts.
        </p>
      )}

      <details className="mt-4 text-sm text-muted">
        <summary className="cursor-pointer text-text">How this is worked out</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            Each domain blends your last {RECENT_MOCKS} mock exams (60%), recent knowledge-check accuracy
            (25%) and lessons practised (15%). Mock exams count most because they’re closest to the real
            thing.
          </li>
          <li>
            Without a mock exam, a domain uses checks (60%) and lessons (40%), and can’t go above{' '}
            {CAP_WITHOUT_MOCK}. With neither, lessons practised count for up to 50.
          </li>
          <li>
            Confidence is high with at least 20 mock questions and 10 check answers in the domain, and medium
            with some of either.
          </li>
          <li>The overall score weights each domain by its share of the exam.</li>
        </ul>
      </details>
    </section>
  );
}
