import { useMemo, useState } from 'react';
import { Briefcase, ChevronDown, ExternalLink, FlaskConical, GraduationCap } from 'lucide-react';
import { Link } from 'react-router';
import { StatusPill, Tabs } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/cards/ProgressRing';
import { cases } from '@/content/casebook';
import { consultantLensLessons } from '@/content/consultant-lens';
import { labCode, labIndex } from '@/content/labs';
import { lessonIndex } from '@/content/lessons';
import { cn } from '@/lib/cn';
import { STATUS_LABEL, trackerSummary, type ObjectiveStatus, type TrackedObjective } from '@/lib/tracker';
import { useProgress } from '@/state/progress';
import { useSettings, type Exam } from '@/state/settings';
import { useTracker } from './useTracker';
import { ReadinessPanel } from './ReadinessPanel';
import { examReadiness } from '@/lib/readiness';

type View = Exam | 'consultant';

const statusClass: Record<ObjectiveStatus, string> = {
  'not-started': 'border-border text-faint',
  learning: 'border-accent/50 text-accent',
  practised: 'border-l7/50 text-l7',
  strong: 'border-ok/50 text-ok',
  'needs-work': 'border-warn/60 text-warn',
};

function ObjectiveStatusTag({ s }: { s: ObjectiveStatus }) {
  return (
    <span className={cn('shrink-0 rounded-full border px-2 py-0.5 text-2xs font-medium', statusClass[s])}>
      {STATUS_LABEL[s]}
    </span>
  );
}

function ObjectiveRow({ o }: { o: TrackedObjective }) {
  const pct = o.accuracy ? Math.round(o.accuracy.rate * 100) : undefined;
  return (
    <li>
      <details className="group rounded-md border border-border bg-surface">
        <summary className="flex cursor-pointer list-none items-start gap-3 px-3 py-2.5 hover:bg-surface-2">
          <span className="w-10 shrink-0 pt-0.5 font-mono text-xs text-faint">{o.id.split(':')[1]}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm">{o.title}</span>
            <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-2xs text-muted">
              <span>
                {o.practised} of {o.lessons.length} lesson{o.lessons.length === 1 ? '' : 's'} practised
              </span>
              <span>
                {pct === undefined
                  ? 'no answers yet'
                  : `${pct}% right (${o.accuracy!.correct}/${o.accuracy!.total})`}
              </span>
              {o.labs.length > 0 && (
                <span>
                  {o.labs.length} lab{o.labs.length === 1 ? '' : 's'}
                </span>
              )}
            </span>
          </span>
          <ObjectiveStatusTag s={o.status} />
          <ChevronDown
            size={16}
            className="mt-0.5 shrink-0 text-faint transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="space-y-3 border-t border-border px-3 py-3 pl-16 text-sm">
          {o.detail && <p className="text-muted">Official wording: “{o.detail}”</p>}
          <div>
            <p className="text-2xs font-medium tracking-[0.08em] text-faint uppercase">Lessons</p>
            <ul className="mt-1 space-y-1">
              {o.lessons.map((l) => (
                <li key={l.key} className="flex items-center justify-between gap-3">
                  <Link
                    to={`/learn/${l.key}`}
                    className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                  >
                    {lessonIndex[l.key]?.title ?? l.key}
                  </Link>
                  <StatusPill status={l.status} />
                </li>
              ))}
            </ul>
          </div>
          {o.labs.length > 0 && (
            <div>
              <p className="text-2xs font-medium tracking-[0.08em] text-faint uppercase">Labs</p>
              <ul className="mt-1 space-y-1">
                {o.labs.map((id) => (
                  <li key={id}>
                    <Link
                      to={`/labs/${id}`}
                      className="inline-flex items-center gap-1.5 text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                    >
                      <FlaskConical size={13} aria-hidden="true" />
                      {labIndex[id] ? `${labCode(labIndex[id].number)} · ${labIndex[id].title}` : id}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </details>
    </li>
  );
}

function ExamTracker({ exam }: { exam: Exam }) {
  const { blueprint, domains, accuracy, loading } = useTracker(exam);
  const allMocks = useProgress((s) => s.mocks);
  const readiness = useMemo(
    () => examReadiness(blueprint, domains, accuracy, allMocks?.[exam] ?? []),
    [blueprint, domains, accuracy, allMocks, exam],
  );
  const myExam = useSettings((s) => s.exam);
  const setExam = useSettings((s) => s.setExam);
  const sum = trackerSummary(domains);
  return (
    <div className="space-y-6">
      <section
        aria-label={`${blueprint.name} summary`}
        className="flex flex-wrap items-start gap-6 rounded-lg border border-border bg-surface p-5 shadow-1"
      >
        <div className="min-w-0 flex-[999_1_380px]">
          <h2 className="text-xl font-semibold">{blueprint.name}</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {blueprint.facts.map((f) => (
              <div key={f.label}>
                <dt className="text-2xs text-faint">{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-2xs text-faint">
            Objectives verified {blueprint.verified.on} against the official source.{' '}
            <a
              href={blueprint.source}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-link underline decoration-link/40 underline-offset-2"
            >
              Official page <ExternalLink size={11} aria-hidden="true" />
            </a>
          </p>
          <Link
            to={`/practice/mock/${exam}`}
            className="mt-4 mr-4 inline-flex min-h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast shadow-1 hover:bg-accent-strong"
          >
            Take a mock exam
          </Link>
          <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={myExam === exam}
              onChange={(e) => e.target.checked && setExam(exam)}
              className="size-4 accent-[var(--accent)]"
            />
            This is the exam I’m preparing for
          </label>
        </div>
        <div className="flex flex-col items-center gap-2">
          <ProgressRing
            done={sum.onTrack}
            started={sum.started - sum.onTrack}
            total={sum.total}
            size={96}
            stroke={9}
            label={`${sum.onTrack} of ${sum.total} objectives practised`}
          >
            <span className="font-display text-xl font-semibold">
              {sum.onTrack}/{sum.total}
            </span>
          </ProgressRing>
          <span className="text-xs text-muted">objectives practised</span>
          {sum.needsWork > 0 && <span className="text-xs text-warn">{sum.needsWork} need work</span>}
        </div>
      </section>

      {!loading && <ReadinessPanel readiness={readiness} exam={exam} />}

      <p className="text-sm text-muted">
        An objective is <strong>practised</strong> when at least half its lessons are, <strong>strong</strong>{' '}
        when most are and your recent answers on it are at least 80% right, and it <strong>needs work</strong>{' '}
        when recent answers fall below 70%.{loading && ' Loading your answers…'} This tracks progress; it
        doesn’t predict an exam score.
      </p>

      {domains.map((d) => (
        <section key={d.id} aria-labelledby={`domain-${exam}-${d.id}`}>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h3 id={`domain-${exam}-${d.id}`} className="font-display font-semibold">
              <span className="mr-2 font-mono text-faint">{d.id}.0</span>
              {d.title}
            </h3>
            <span className="text-xs text-muted">
              {d.weight}% of the exam · {d.counts.practised + d.counts.strong} of {d.objectives.length}{' '}
              practised
            </span>
          </div>
          <ul className="space-y-1.5">
            {d.objectives.map((o) => (
              <ObjectiveRow key={o.id} o={o} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function ConsultantPathway() {
  const reviews = useProgress((s) => s.cases) ?? {};
  const topics = useProgress((s) => s.topics);
  const reviewed = cases.filter((c) => reviews[c.id]?.length).length;
  const lensOpened = consultantLensLessons.filter((k) => topics[k]?.openedAt).length;
  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-sec/40 bg-sec/5 p-5">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <Briefcase size={18} aria-hidden="true" /> Security consultant pathway
        </h2>
        <p className="mt-2 text-sm text-muted">
          This pathway runs alongside either exam. It turns what you learn into assessment work: the
          Consultant lens on {consultantLensLessons.length} lessons (what to ask, what evidence to request,
          what good looks like) and a casebook of fictional engagements to review.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link
            to="/casebook"
            className="rounded-md border border-border bg-surface px-4 py-3 shadow-1 hover:border-border-strong"
          >
            <span className="block font-medium">Casebook</span>
            <span className="text-sm text-muted">
              {reviewed} of {cases.length} cases reviewed
            </span>
          </Link>
          <Link
            to="/casebook#lens-index"
            className="rounded-md border border-border bg-surface px-4 py-3 shadow-1 hover:border-border-strong"
          >
            <span className="block font-medium">Consultant lens index</span>
            <span className="text-sm text-muted">
              {lensOpened} of {consultantLensLessons.length} lessons opened
            </span>
          </Link>
        </div>
      </section>
      <p className="text-sm text-muted">
        Framework references in the casebook stay at control level: ISO/IEC 27001:2022 Annex A, NIST CSF 2.0,
        CIS Controls v8.1, PCI DSS v4.0.1, the ACSC Essential Eight and the ACSC ISM.
      </p>
    </div>
  );
}

/** Certification pathways: objective trackers for each exam, and the security consultant pathway. */
export function CertificationPage() {
  const myExam = useSettings((s) => s.exam);
  const [view, setView] = useState<View>(myExam);
  return (
    <div className="mx-auto max-w-4xl">
      <header>
        <p className="flex items-center gap-2 font-mono text-2xs tracking-[0.14em] text-muted uppercase">
          <GraduationCap size={14} aria-hidden="true" /> Certification pathways
        </p>
        <h1 className="mt-2 text-3xl font-semibold">Certification</h1>
        <p className="mt-2 text-muted">
          Every exam objective, the lessons and labs behind it, and how you’re doing on it. Pathways are views
          of the same course, not separate courses.
        </p>
      </header>
      <div className="mt-6 mb-5">
        <Tabs<View>
          label="Pathway"
          value={view}
          onChange={setView}
          items={[
            { id: 'ccna2', label: `CCNA v2.0${myExam === 'ccna2' ? ' · my exam' : ''}` },
            { id: 'np009', label: `Network+ N10-009${myExam === 'np009' ? ' · my exam' : ''}` },
            { id: 'consultant', label: 'Security consultant' },
          ]}
        />
      </div>
      {view === 'consultant' ? <ConsultantPathway /> : <ExamTracker key={view} exam={view} />}
    </div>
  );
}
