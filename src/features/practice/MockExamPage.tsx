import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Clock, Flag, Timer } from 'lucide-react';
import { Link, useBlocker, useParams } from 'react-router';
import {
  initialAnswers,
  isAnswered,
  QuestionCard,
  type Answer,
} from '@/components/assessment/KnowledgeCheck';
import { Button } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/cards/ProgressRing';
import { isCorrect, questionTopics, useQuestionBanks } from '@/content/checks';
import { lessonIndex } from '@/content/lessons';
import { blueprints, type Blueprint } from '@/content/objectives';
import type { Question } from '@/content/schema';
import { cn } from '@/lib/cn';
import {
  drawMock,
  formatClock,
  gradeMock,
  mockFormats,
  type MockItem,
  type MockLength,
  type MockResult,
} from '@/lib/mock-exam';
import { playCue } from '@/lib/sound';
import { useProgress } from '@/state/progress';
import { NotFoundPage } from '../layout/NotFoundPage';

const pct = (r: number) => `${Math.round(r * 100)}%`;
const lessonObjectives = (k: string) => lessonIndex[k]?.objectives ?? [];
const NO_ATTEMPTS: never[] = [];

export function MockExamPage() {
  const { exam = '' } = useParams();
  const blueprint = blueprints.find((b) => b.id === exam);
  const keys = useMemo(() => questionTopics(), []);
  const banks = useQuestionBanks(keys);
  if (!blueprint) return <NotFoundPage />;
  if (!banks) return <p className="mx-auto max-w-3xl text-muted">Loading the question banks…</p>;
  return <MockExam blueprint={blueprint} banks={banks} />;
}

type Stage =
  | { kind: 'setup' }
  | { kind: 'running'; length: MockLength; items: MockItem[]; deadline: number; allowed: number }
  | {
      kind: 'done';
      length: MockLength;
      items: MockItem[];
      result: MockResult;
      correct: Record<string, boolean>;
      used: number;
      allowed: number;
      timedOut: boolean;
    };

function MockExam({ blueprint, banks }: { blueprint: Blueprint; banks: Record<string, Question[]> }) {
  const formats = mockFormats(blueprint.id);
  // Select the stable store value, then derive: a fresh `[]` from the selector would re-render forever.
  const allMocks = useProgress((s) => s.mocks);
  const attempts = allMocks?.[blueprint.id] ?? NO_ATTEMPTS;
  const submitMock = useProgress((s) => s.submitMock);
  const [length, setLength] = useState<MockLength>('quick');
  const [stage, setStage] = useState<Stage>({ kind: 'setup' });
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [at, setAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [confirming, setConfirming] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const start = () => {
    const f = formats[length];
    const items = drawMock(
      blueprint,
      banks,
      lessonObjectives,
      f.questions,
      Math.floor(Math.random() * 2 ** 31),
    );
    setAnswers(initialAnswers(items.map((i) => i.question)));
    setFlags(new Set());
    setAt(0);
    setConfirming(false);
    const t = Date.now();
    setNow(t);
    setStage({ kind: 'running', length, items, deadline: t + f.minutes * 60_000, allowed: f.minutes * 60 });
    window.scrollTo({ top: 0 });
  };

  const finish = useCallback(
    (timedOut: boolean) => {
      if (stage.kind !== 'running') return;
      const correct = Object.fromEntries(
        stage.items.map((i) => [i.question.id, isCorrect(i.question, answers[i.question.id])]),
      );
      const result = gradeMock(stage.items, correct);
      const used = Math.min(
        stage.allowed,
        Math.round((Date.now() - (stage.deadline - stage.allowed * 1000)) / 1000),
      );
      submitMock(blueprint.id, {
        at: Date.now(),
        length: stage.length,
        questions: stage.items.length,
        allowed: stage.allowed,
        used,
        timedOut,
        score: result.score,
        domainScores: result.domainScores,
        objectiveScores: result.objectiveScores,
      });
      playCue('complete');
      setStage({
        kind: 'done',
        length: stage.length,
        items: stage.items,
        result,
        correct,
        used,
        allowed: stage.allowed,
        timedOut,
      });
      window.scrollTo({ top: 0 });
    },
    [stage, answers, submitMock, blueprint.id],
  );

  // The clock: tick every second; submit automatically when time runs out.
  useEffect(() => {
    if (stage.kind !== 'running') return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= stage.deadline) finish(true);
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, finish]);

  // Leaving mid-exam loses it: confirm in-app navigation here, and closing the tab through the browser.
  const blocker = useBlocker(stage.kind === 'running');
  useEffect(() => {
    if (stage.kind !== 'running') return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [stage.kind]);

  if (stage.kind === 'setup') {
    const best = attempts.length ? Math.max(...attempts.map((a) => a.score)) : undefined;
    return (
      <div className="mx-auto max-w-3xl">
        <nav className="text-sm text-muted" aria-label="Breadcrumb">
          <Link to="/practice" className="hover:text-text">
            Practice
          </Link>{' '}
          / Mock exam
        </nav>
        <h1 className="mt-3 text-3xl font-semibold">{blueprint.name} mock exam</h1>
        <p className="mt-2 text-muted">
          Questions from across the whole exam, in proportion to each domain’s weight, against the clock. Like
          the real exam, you get no feedback until you submit: you can move between questions, flag them, and
          change answers until then.
        </p>

        <fieldset className="mt-6">
          <legend className="mb-2 font-medium">Length</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(formats) as MockLength[]).map((k) => (
              <label
                key={k}
                className={cn(
                  'cursor-pointer rounded-lg border bg-surface px-4 py-3 shadow-1',
                  length === k
                    ? 'border-accent ring-1 ring-accent'
                    : 'border-border hover:border-border-strong',
                )}
              >
                <input
                  type="radio"
                  name="length"
                  value={k}
                  checked={length === k}
                  onChange={() => setLength(k)}
                  className="sr-only"
                />
                <span className="block font-medium">{formats[k].label}</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
                  <Clock size={14} aria-hidden="true" /> {formats[k].questions} questions,{' '}
                  {formats[k].minutes} min
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-5 rounded-lg border border-border bg-surface p-4 text-sm text-muted">
          <p>
            <span className="font-medium text-text">About scoring.</span> Aim for a consistent 80% or more.
            Real exams use scaled scores
            {blueprint.id === 'ccna2'
              ? ', and Cisco publishes neither the pass mark nor the number of questions (the 100 here is an approximation; the 120 minutes are official).'
              : ' (Network+ passes at 720 on a scale of 100–900), which don’t convert directly to a percentage.'}{' '}
            Results are saved, by domain and objective, for your Certification tracker.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Button variant="primary" onClick={start}>
            Start the {formats[length].label.toLowerCase()} mock exam
          </Button>
          <Link
            to="/certification"
            className="text-sm text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
          >
            See the objective tracker
          </Link>
        </div>

        {attempts.length > 0 && (
          <section aria-labelledby="past-mocks" className="mt-10">
            <h2 id="past-mocks" className="text-lg font-semibold">
              Your mock exams
            </h2>
            {best !== undefined && <p className="text-sm text-muted">Best score: {pct(best)}</p>}
            <ul className="mt-2 divide-y divide-border rounded-lg border border-border bg-surface">
              {[...attempts]
                .reverse()
                .slice(0, 8)
                .map((a) => (
                  <li
                    key={a.at}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm"
                  >
                    <span>
                      {new Date(a.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} ·{' '}
                      {formats[a.length].label}, {a.questions} questions
                    </span>
                    <span className="text-muted">
                      {pct(a.score)} · {formatClock(a.used)}
                      {a.timedOut && ' · time ran out'}
                    </span>
                  </li>
                ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  if (stage.kind === 'running') {
    const item = stage.items[at]!;
    // Rendered into <body>, so it sits above the slide-out menu on phones.
    const leaving =
      blocker.state === 'blocked'
        ? createPortal(
            <div
              role="alertdialog"
              aria-labelledby="leave-title"
              className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-lg rounded-lg border border-warn/60 bg-surface p-4 shadow-3"
            >
              <p id="leave-title" className="font-medium">
                Leave the mock exam?
              </p>
              <p className="mt-1 text-sm text-muted">
                It hasn’t been submitted, so your answers won’t be saved.
              </p>
              <div className="mt-3 flex gap-2">
                <Button variant="primary" onClick={() => blocker.reset?.()}>
                  Stay in the exam
                </Button>
                <Button variant="ghost" onClick={() => blocker.proceed?.()}>
                  Leave without saving
                </Button>
              </div>
            </div>,
            document.body,
          )
        : null;
    const left = Math.max(0, Math.round((stage.deadline - now) / 1000));
    const answered = stage.items.filter((i) => isAnswered(answers[i.question.id])).length;
    const unanswered = stage.items.length - answered;
    const flagged = flags.has(item.question.id);
    const go = (i: number) => {
      setAt(i);
      setConfirming(false);
      topRef.current?.scrollIntoView({ block: 'start' });
    };
    return (
      <div className="mx-auto max-w-3xl" ref={topRef}>
        {leaving}
        <div className="sticky top-0 z-20 -mx-4 border-b border-border bg-canvas/95 px-4 py-3 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-medium">
              Question {at + 1} <span className="text-muted">of {stage.items.length}</span>
            </p>
            <p
              role="timer"
              aria-label={`Time left: ${formatClock(left)}`}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-sm tabular-nums',
                left < 300 ? 'border-warn/60 text-warn' : 'border-border text-text',
              )}
            >
              <Timer size={15} aria-hidden="true" /> {formatClock(left)}
            </p>
          </div>
          <nav aria-label="Questions" className="mt-2 flex flex-wrap gap-1">
            {stage.items.map((it, i) => {
              const done = isAnswered(answers[it.question.id]);
              const fl = flags.has(it.question.id);
              return (
                <button
                  key={it.question.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === at ? 'step' : undefined}
                  aria-label={`Question ${i + 1}${done ? ', answered' : ', not answered'}${fl ? ', flagged' : ''}`}
                  className={cn(
                    'relative grid size-7 place-items-center rounded border font-mono text-2xs',
                    i === at
                      ? 'border-accent text-accent'
                      : done
                        ? 'border-border-strong bg-surface-3 text-text'
                        : 'border-border text-faint',
                  )}
                >
                  {i + 1}
                  {fl && (
                    <span
                      className="absolute -top-1 -right-1 size-2 rounded-full bg-warn"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-5">
          <QuestionCard
            key={item.question.id}
            n={at + 1}
            q={item.question}
            value={answers[item.question.id]}
            onChange={(v) => setAnswers((a) => ({ ...a, [item.question.id]: v }))}
            result={null}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button variant="ghost" onClick={() => go(at - 1)} disabled={at === 0}>
            <ArrowLeft size={15} aria-hidden="true" /> Previous
          </Button>
          <Button variant="ghost" onClick={() => go(at + 1)} disabled={at === stage.items.length - 1}>
            Next <ArrowRight size={15} aria-hidden="true" />
          </Button>
          <button
            type="button"
            aria-pressed={flagged}
            onClick={() =>
              setFlags((s) => {
                const n = new Set(s);
                if (n.has(item.question.id)) n.delete(item.question.id);
                else n.add(item.question.id);
                return n;
              })
            }
            className={cn(
              'inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-sm',
              flagged ? 'border-warn/60 text-warn' : 'border-border text-muted hover:text-text',
            )}
          >
            <Flag size={14} aria-hidden="true" /> {flagged ? 'Flagged for review' : 'Flag for review'}
          </button>
          <span className="ml-auto" />
          {!confirming ? (
            <Button variant="primary" onClick={() => (unanswered ? setConfirming(true) : finish(false))}>
              Submit exam
            </Button>
          ) : (
            <span className="flex flex-wrap items-center gap-2 text-sm" role="alert">
              {unanswered} question{unanswered === 1 ? ' is' : 's are'} unanswered and will count as wrong.
              <Button variant="primary" onClick={() => finish(false)}>
                Submit anyway
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Keep going
              </Button>
            </span>
          )}
        </div>
        <p className="mt-3 text-sm text-faint">
          {answered} of {stage.items.length} answered{flags.size > 0 && ` · ${flags.size} flagged`}.
        </p>
      </div>
    );
  }

  return (
    <MockResults
      blueprint={blueprint}
      stage={stage}
      answers={answers}
      flags={flags}
      onAgain={() => setStage({ kind: 'setup' })}
    />
  );
}

function MockResults({
  blueprint,
  stage,
  answers,
  flags,
  onAgain,
}: {
  blueprint: Blueprint;
  stage: Extract<Stage, { kind: 'done' }>;
  answers: Record<string, Answer>;
  flags: Set<string>;
  onAgain(): void;
}) {
  const [filter, setFilter] = useState<'wrong' | 'flagged' | 'all'>('wrong');
  const { result, items, correct } = stage;
  const shown = items.filter((i) =>
    filter === 'all' ? true : filter === 'flagged' ? flags.has(i.question.id) : !correct[i.question.id],
  );
  return (
    <div className="mx-auto max-w-3xl">
      <section
        aria-label="Mock exam result"
        className="flex flex-wrap items-center gap-6 rounded-lg border border-border bg-surface p-5 shadow-1"
      >
        <ProgressRing
          done={result.correct}
          total={result.total}
          size={96}
          stroke={9}
          label={`${result.correct} of ${result.total} correct`}
        >
          <span className="font-display text-xl font-semibold">{pct(result.score)}</span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold">{blueprint.name} mock exam</h1>
          <p className="mt-1 text-muted">
            {result.correct} of {result.total} correct · time used {formatClock(stage.used)} of{' '}
            {formatClock(stage.allowed)}
            {stage.timedOut && ' · time ran out, so the exam was submitted automatically'}
          </p>
          <p className="mt-1 text-sm text-muted">
            {result.score >= 0.8
              ? 'At or above the 80% to aim for. Keep it consistent across several attempts.'
              : 'Below the 80% to aim for. Review the questions below, and the weakest domains first.'}
          </p>
        </div>
      </section>

      <section aria-labelledby="by-domain" className="mt-6">
        <h2 id="by-domain" className="text-lg font-semibold">
          By domain
        </h2>
        <ul className="mt-2 space-y-2.5">
          {blueprint.domains.map((d) => {
            const s = result.domainScores[d.id];
            const r = s && s.total ? s.correct / s.total : 0;
            return (
              <li key={d.id} className="text-sm">
                <div className="flex justify-between gap-3">
                  <span>
                    <span className="font-mono text-faint">{d.id}.0</span> {d.title}
                    <span className="text-faint"> · {d.weight}% of the exam</span>
                  </span>
                  <span className="shrink-0 font-mono text-2xs text-muted">
                    {s ? `${s.correct}/${s.total} · ${pct(r)}` : 'no questions'}
                  </span>
                </div>
                {s && (
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
                    <div
                      className={cn('h-full', r >= 0.8 ? 'bg-ok' : r >= 0.7 ? 'bg-accent' : 'bg-warn')}
                      style={{ width: `${Math.max(2, r * 100)}%` }}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="review" className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="review" className="text-lg font-semibold">
            Review
          </h2>
          <div role="group" aria-label="Show" className="flex rounded-md border border-border p-0.5 text-sm">
            {(
              [
                ['wrong', `Wrong (${items.filter((i) => !correct[i.question.id]).length})`],
                ['flagged', `Flagged (${flags.size})`],
                ['all', `All (${items.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={cn(
                  'rounded px-2.5 py-1',
                  filter === id ? 'bg-surface-3 text-text' : 'text-muted hover:text-text',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 space-y-4">
          {shown.length === 0 && <p className="text-sm text-muted">Nothing to show here.</p>}
          {shown.map((it) => {
            const n = items.indexOf(it) + 1;
            const lesson = lessonIndex[it.topicKey];
            return (
              <div key={it.question.id}>
                <QuestionCard
                  n={n}
                  q={it.question}
                  value={answers[it.question.id]}
                  onChange={() => {}}
                  result={Boolean(correct[it.question.id])}
                />
                {lesson && (
                  <p className="mt-1.5 text-sm">
                    <Link
                      to={`/learn/${it.topicKey}`}
                      className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                    >
                      Review the lesson: {lesson.title}
                    </Link>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button variant="primary" onClick={onAgain}>
          Take another mock exam
        </Button>
        <Link
          to="/certification"
          className="inline-flex min-h-9 items-center text-sm text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
        >
          See the objective tracker
        </Link>
      </div>
    </div>
  );
}
