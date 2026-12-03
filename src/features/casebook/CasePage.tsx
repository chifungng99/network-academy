import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Flag, RotateCcw, X } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { Button, Tabs } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/cards/ProgressRing';
import {
  flagKey,
  getCase,
  scoreCase,
  type Artefact,
  type Case,
  type CaseResult,
  type ModelFinding,
  type Severity,
} from '@/content/casebook';
import { lessonIndex } from '@/content/lessons';
import { cn } from '@/lib/cn';
import { useProgress } from '@/state/progress';
import { NotFoundPage } from '../layout/NotFoundPage';

type Mark = 'hit' | 'missed' | 'false-positive' | undefined;

const severityClass: Record<Severity, string> = {
  High: 'border-bad/50 bg-bad/10 text-bad',
  Medium: 'border-warn/50 bg-warn/10 text-warn',
  Low: 'border-border-strong bg-surface-2 text-muted',
};

function SeverityTag({ s }: { s: Severity }) {
  return (
    <span className={cn('rounded-sm border px-1.5 py-px font-mono text-2xs', severityClass[s])}>{s}</span>
  );
}

const markClass: Record<NonNullable<Mark>, string> = {
  hit: 'bg-ok/12 shadow-[inset_3px_0_0_var(--ok)]',
  missed: 'bg-warn/12 shadow-[inset_3px_0_0_var(--warn)]',
  'false-positive': 'bg-bad/12 shadow-[inset_3px_0_0_var(--bad)]',
};
const markLabel: Record<NonNullable<Mark>, string> = {
  hit: 'flagged: part of a finding',
  missed: 'evidence of a finding you missed',
  'false-positive': 'flagged, but not a finding',
};

/** Lines (or rows) as flaggable items; after submitting, marked by how they scored. */
function ArtefactView({
  a,
  flags,
  onToggle,
  marks,
}: {
  a: Artefact;
  flags: Set<string>;
  onToggle?: (key: string) => void;
  marks?: Map<string, Mark>;
}) {
  const items =
    a.kind === 'text'
      ? a.lines.map((l, i) => ({ n: i + 1, cells: [l] }))
      : a.rows.map((r, i) => ({ n: i + 1, cells: r }));
  return (
    <div className="overflow-x-auto rounded-md border border-border bg-canvas">
      <table className="w-full border-collapse font-mono text-2xs">
        {a.kind === 'table' && (
          <thead className="bg-surface-2 text-left text-faint">
            <tr>
              <th className="w-10 px-2 py-1.5 font-medium">
                <span className="sr-only">Flag</span>
              </th>
              {a.columns.map((c) => (
                <th key={c} className="px-2 py-1.5 font-medium whitespace-nowrap">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {items.map(({ n, cells }) => {
            const key = flagKey(a.id, n);
            const flagged = flags.has(key);
            const mark = marks?.get(key);
            const text = cells.join(' · ');
            return (
              <tr
                key={n}
                className={cn('border-b border-border/50 align-top', mark && markClass[mark])}
                title={mark ? markLabel[mark] : undefined}
              >
                <td className="px-1.5 py-0.5">
                  {onToggle ? (
                    <button
                      type="button"
                      aria-pressed={flagged}
                      aria-label={`Flag ${a.kind === 'text' ? 'line' : 'row'} ${n}: ${text}`}
                      onClick={() => onToggle(key)}
                      className={cn(
                        'grid h-6 w-8 place-items-center rounded border',
                        flagged
                          ? 'border-accent bg-accent/20 text-accent'
                          : 'border-transparent text-faint hover:border-border-strong hover:text-text',
                      )}
                    >
                      {flagged ? <Flag size={12} fill="currentColor" aria-hidden="true" /> : <span>{n}</span>}
                    </button>
                  ) : (
                    <span className="grid h-6 w-8 place-items-center text-faint">
                      {flagged ? <Flag size={12} aria-label="you flagged this" /> : n}
                    </span>
                  )}
                </td>
                {cells.map((c, i) => (
                  <td
                    key={i}
                    className={cn(
                      'px-2 py-1 text-text',
                      a.kind === 'text' ? 'whitespace-pre' : 'whitespace-nowrap',
                    )}
                  >
                    {c}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function evidenceText(c: Case, f: ModelFinding) {
  return f.evidence
    .map((e) => {
      const a = c.artefacts.find((x) => x.id === e.artefact)!;
      return `${a.title}, ${a.kind === 'text' ? 'line' : 'row'}${e.lines.length > 1 ? 's' : ''} ${e.lines.join(', ')}`;
    })
    .join('; ');
}

function FindingCard({ c, f, found }: { c: Case; f: ModelFinding; found: boolean }) {
  return (
    <li className={cn('rounded-lg border p-4', found ? 'border-ok/40' : 'border-warn/50')}>
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <span className={cn('inline-flex items-center gap-1 font-medium', found ? 'text-ok' : 'text-warn')}>
          {found ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
          {found ? 'You found this' : 'You missed this'}
        </span>
        <SeverityTag s={f.severity} />
      </p>
      <h3 className="mt-1.5 font-display font-semibold">{f.title}</h3>
      <dl className="mt-2 space-y-1.5 text-sm">
        <div>
          <dt className="inline font-medium">Observation. </dt>
          <dd className="inline text-muted">{f.observation}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Risk. </dt>
          <dd className="inline text-muted">{f.risk}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Recommendation. </dt>
          <dd className="inline text-muted">{f.recommendation}</dd>
        </div>
      </dl>
      <p className="mt-2 text-2xs text-faint">Evidence: {evidenceText(c, f)}</p>
      {f.frameworks.length > 0 && (
        <p className="mt-0.5 text-2xs text-faint">Controls: {f.frameworks.join(' · ')}</p>
      )}
    </li>
  );
}

export function CasePage() {
  const { caseId = '' } = useParams();
  const c = getCase(caseId);
  const submitCase = useProgress((s) => s.submitCase);
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<CaseResult | null>(null);
  const [tab, setTab] = useState(c?.artefacts[0]?.id ?? '');

  const marks = useMemo(() => {
    if (!c || !result) return undefined;
    const m = new Map<string, Mark>();
    for (const f of c.findings) {
      const found = result.found.includes(f.id);
      for (const e of f.evidence)
        for (const l of e.lines) {
          const k = flagKey(e.artefact, l);
          if (found) {
            if (flags.has(k)) m.set(k, 'hit');
          } else m.set(k, 'missed');
        }
    }
    for (const fp of result.falsePositives) m.set(fp.key, 'false-positive');
    return m;
  }, [c, result, flags]);

  if (!c) return <NotFoundPage />;
  const artefact = c.artefacts.find((a) => a.id === tab) ?? c.artefacts[0]!;

  const toggle = (k: string) =>
    setFlags((s) => {
      const next = new Set(s);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const submit = () => {
    const r = scoreCase(c, flags);
    setResult(r);
    submitCase(c.id, {
      at: Date.now(),
      found: r.found,
      missed: r.missed,
      falsePositives: r.falsePositives.length,
      score: r.score,
    });
    requestAnimationFrame(() => document.getElementById('case-results')?.scrollIntoView({ block: 'start' }));
  };

  const describeKey = (k: string) => {
    const [aid, n] = k.split(':');
    const a = c.artefacts.find((x) => x.id === aid);
    if (!a) return k;
    const i = Number(n) - 1;
    const text = a.kind === 'text' ? a.lines[i] : a.rows[i]?.join(' · ');
    return `${a.title}, ${a.kind === 'text' ? 'line' : 'row'} ${n}: ${text?.trim()}`;
  };

  return (
    <div className="mx-auto max-w-5xl">
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link to="/casebook" className="inline-flex items-center gap-1 hover:text-text">
          <ArrowLeft size={14} aria-hidden="true" /> Casebook
        </Link>{' '}
        / Case {c.number}
      </nav>

      <header className="mt-3">
        <p className="font-mono text-2xs tracking-[0.14em] text-muted uppercase">Case {c.number}</p>
        <h1 className="mt-1 text-3xl font-semibold">{c.title}</h1>
        <p className="mt-1 text-sm text-faint">Client: {c.client}</p>
      </header>

      <section className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-3 text-[0.95rem] leading-relaxed">
          <p>{c.brief}</p>
          <p className="rounded-md border border-accent/40 bg-accent/5 px-3 py-2 text-sm">
            <span className="font-medium">Your task. </span>
            {c.task}
          </p>
        </div>
        <aside className="rounded-lg border border-border bg-surface p-4 text-sm shadow-1">
          <p className="font-mono text-2xs tracking-[0.12em] text-faint uppercase">Scope</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted">
            {c.scope.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p className="mt-3 font-mono text-2xs tracking-[0.12em] text-faint uppercase">Draws on</p>
          <ul className="mt-1.5 space-y-1">
            {c.topics.map((t) => (
              <li key={t}>
                <Link
                  to={`/learn/${t}`}
                  className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                >
                  {lessonIndex[t]?.title ?? t}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </section>

      <section aria-label="Artefacts" className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            label="Artefacts"
            value={artefact.id}
            onChange={setTab}
            items={c.artefacts.map((a) => ({ id: a.id, label: a.title }))}
          />
          <span className="text-sm text-muted" aria-live="polite">
            {flags.size} flagged
          </span>
        </div>
        <p className="mt-2 mb-2 text-sm text-muted">{artefact.description}</p>
        <ArtefactView a={artefact} flags={flags} onToggle={result ? undefined : toggle} marks={marks} />
        {result && (
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-2xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-ok" aria-hidden="true" /> flagged and part of a finding
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-warn" aria-hidden="true" /> evidence for a finding you
              missed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-bad" aria-hidden="true" /> flagged, but not a finding
            </span>
          </p>
        )}
        {!result && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={submit}>
              Submit my review
            </Button>
            {flags.size > 0 && (
              <Button variant="ghost" onClick={() => setFlags(new Set())}>
                Clear flags
              </Button>
            )}
            <span className="text-sm text-faint">Flags carry across the artefact tabs.</span>
          </div>
        )}
      </section>

      {result && (
        <section id="case-results" aria-labelledby="results-heading" className="mt-10 scroll-mt-6">
          <div className="flex flex-wrap items-center gap-5 rounded-lg border border-border bg-surface p-5 shadow-1">
            <ProgressRing
              done={result.found.length}
              total={c.findings.length}
              size={80}
              stroke={8}
              label={`Found ${result.found.length} of ${c.findings.length} findings`}
            >
              <span className="font-display text-lg font-semibold">
                {result.found.length}/{c.findings.length}
              </span>
            </ProgressRing>
            <div className="min-w-0 flex-1">
              <h2 id="results-heading" className="text-xl font-semibold">
                Your review against the model findings
              </h2>
              <p className="mt-1 text-sm text-muted">
                You found {result.found.length} of {c.findings.length} findings
                {result.falsePositives.length > 0 &&
                  `, with ${result.falsePositives.length} flag${result.falsePositives.length === 1 ? '' : 's'} that ${result.falsePositives.length === 1 ? 'isn’t' : 'aren’t'} a finding`}
                . The artefacts above now show which lines were which.
              </p>
            </div>
            <Button
              variant="ghost"
              onClick={() => {
                setResult(null);
                setFlags(new Set());
              }}
            >
              <RotateCcw size={15} aria-hidden="true" /> Review again
            </Button>
          </div>

          <h3 className="mt-8 mb-3 text-lg font-semibold">Model findings</h3>
          <ol className="space-y-3">
            {c.findings.map((f) => (
              <FindingCard key={f.id} c={c} f={f} found={result.found.includes(f.id)} />
            ))}
          </ol>

          {result.falsePositives.length > 0 && (
            <>
              <h3 className="mt-8 mb-3 text-lg font-semibold">Flags that aren’t findings</h3>
              <ul className="space-y-2">
                {result.falsePositives.map((fp) => (
                  <li key={fp.key} className="rounded-lg border border-bad/40 p-3 text-sm">
                    <p className="font-mono text-2xs break-words text-muted">{describeKey(fp.key)}</p>
                    <p className="mt-1">
                      {fp.why ??
                        'Not part of any model finding. If you think it is a risk, work out why, and what evidence would prove it: a finding you can’t evidence is one the client will reject.'}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="mt-8 rounded-lg border border-sec/40 bg-sec/5 p-4">
            <p className="font-mono text-2xs tracking-[0.12em] text-sec uppercase">The lesson</p>
            <p className="mt-1">{c.takeaway}</p>
          </div>
        </section>
      )}
    </div>
  );
}
