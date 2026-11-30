import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, XCircle } from 'lucide-react';
import { isCorrect, useQuestionBanks } from '@/content/checks';
import { lessonIndex } from '@/content/lessons';
import type { Question } from '@/content/schema';
import { Button, StatusPill } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { playCue } from '@/lib/sound';
import { PASS_MARK, topicStatus } from '@/state/mastery';
import { useProgress } from '@/state/progress';

export type Answer = string | string[] | undefined;

/** Deterministic shuffle (so the starting order of an ordering question is never the answer). */
function shuffled<T>(items: T[], seed: string): T[] {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  if (out.every((x, i) => x === items[i])) out.push(out.shift()!);
  return out;
}

export function KnowledgeCheck({ topic }: { topic: string }) {
  const keys = useMemo(() => [topic], [topic]);
  const banks = useQuestionBanks(keys);
  if (!banks) return <p className="text-muted">Loading questions…</p>;
  return <KnowledgeCheckBody key={topic} topic={topic} questions={banks[topic] ?? []} />;
}

function KnowledgeCheckBody({ topic, questions }: { topic: string; questions: Question[] }) {
  const [answers, setAnswers] = useState<Record<string, Answer>>(() => initialAnswers(questions));
  const [submitted, setSubmitted] = useState<{ score: number; correct: Record<string, boolean> } | null>(
    null,
  );
  const submitCheck = useProgress((s) => s.submitCheck);
  const progress = useProgress((s) => s.topics[topic]);
  const lesson = lessonIndex[topic];

  if (questions.length === 0) return <p className="text-muted">No questions for this topic yet.</p>;

  const allAnswered = questions.every((q) => isAnswered(answers[q.id]));

  const submit = () => {
    const correct = Object.fromEntries(questions.map((q) => [q.id, isCorrect(q, answers[q.id])]));
    const score = Object.values(correct).filter(Boolean).length / questions.length;
    submitCheck(
      topic,
      score,
      questions.map((q) => ({ questionId: q.id, correct: correct[q.id]!, tags: q.tags })),
    );
    setSubmitted({ score, correct });
    playCue(score >= PASS_MARK ? 'correct' : 'wrong');
  };

  const retry = () => {
    setAnswers(initialAnswers(questions));
    setSubmitted(null);
  };

  const status = lesson
    ? topicStatus({ simulations: lesson.simulations, hasCheck: true }, progress, Date.now())
    : null;
  const simsMissing = lesson ? lesson.simulations.filter((s) => !progress?.simsCompleted.includes(s)) : [];

  return (
    <div className="not-prose my-6 space-y-4" data-testid="knowledge-check">
      {questions.map((q, i) => (
        <QuestionCard
          key={q.id}
          n={i + 1}
          q={q}
          value={answers[q.id]}
          onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
          result={submitted ? submitted.correct[q.id]! : null}
        />
      ))}

      {!submitted ? (
        <div className="flex items-center gap-3">
          <Button variant="primary" disabled={!allAnswered} onClick={submit}>
            Submit answers
          </Button>
          {!allAnswered && <span className="text-sm text-muted">Answer every question to submit.</span>}
        </div>
      ) : (
        <div
          className={cn(
            'rounded-lg border p-4',
            submitted.score >= PASS_MARK
              ? 'anim-pop border-ok/50 bg-ok/8'
              : 'anim-shake border-warn/50 bg-warn/8',
          )}
          role="status"
        >
          <p className="text-lg font-semibold">
            {Math.round(submitted.score * 100)}% — {Object.values(submitted.correct).filter(Boolean).length}{' '}
            of {questions.length} correct
          </p>
          <p className="mt-1 text-sm text-muted">
            {submitted.score >= PASS_MARK
              ? simsMissing.length
                ? 'Passed. Finish the simulation (including its predictions) to mark this topic as practised.'
                : 'Passed. This topic is now practised; come back for the re-check in a few days to master it.'
              : `You need ${PASS_MARK * 100}% to pass. Review the explanations above, revisit the simulation, then try again.`}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {status && <StatusPill status={status} />}
            <Button onClick={retry}>Try again</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function isAnswered(a: Answer): boolean {
  return Array.isArray(a) ? a.length > 0 : typeof a === 'string' && a.trim() !== '';
}

export function initialAnswers(questions: Question[]): Record<string, Answer> {
  return Object.fromEntries(
    questions.map((q) => [
      q.id,
      q.type === 'order' ? shuffled(q.items, q.id).map((i) => i.id) : q.type === 'multi' ? [] : undefined,
    ]),
  );
}

export function QuestionCard({
  n,
  q,
  value,
  onChange,
  result,
}: {
  n: number;
  q: Question;
  value: Answer;
  onChange(v: Answer): void;
  result: boolean | null;
}) {
  const done = result !== null;
  return (
    <fieldset
      className={cn(
        'rounded-lg border bg-surface p-4',
        !done && 'border-border',
        done && result && 'border-ok/50',
        done && !result && 'border-bad/50',
      )}
    >
      <legend className="sr-only">Question {n}</legend>
      <p className="mb-3 font-medium">
        <span className="mr-2 font-mono text-sm text-faint">Q{n}</span>
        {q.prompt}
        {q.type === 'multi' && (
          <span className="ml-1 text-sm font-normal text-muted">(select all that apply)</span>
        )}
      </p>

      {(q.type === 'single' || q.type === 'multi') && (
        <div className="space-y-1.5">
          {q.options.map((o) => {
            const checked =
              q.type === 'single' ? value === o.id : Array.isArray(value) && value.includes(o.id);
            const isAnswer = q.type === 'single' ? q.answer === o.id : q.answer.includes(o.id);
            return (
              <label
                key={o.id}
                className={cn(
                  'flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2 text-sm',
                  !done &&
                    (checked ? 'border-accent bg-accent/8' : 'border-border hover:border-border-strong'),
                  done && isAnswer && 'border-ok/60 bg-ok/8',
                  done && checked && !isAnswer && 'border-bad/60 bg-bad/8',
                  done && !checked && !isAnswer && 'border-border opacity-70',
                  done && 'cursor-default',
                )}
              >
                <input
                  type={q.type === 'single' ? 'radio' : 'checkbox'}
                  name={q.id}
                  checked={checked}
                  disabled={done}
                  onChange={() => {
                    if (q.type === 'single') onChange(o.id);
                    else {
                      const cur = Array.isArray(value) ? value : [];
                      onChange(cur.includes(o.id) ? cur.filter((x) => x !== o.id) : [...cur, o.id]);
                    }
                  }}
                  className="mt-0.5 accent-[var(--accent)]"
                />
                <span>
                  {o.label}
                  {done && o.why && (checked || isAnswer) && (
                    <span className="mt-0.5 block text-muted">{o.why}</span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      )}

      {q.type === 'input' && (
        <input
          type="text"
          value={typeof value === 'string' ? value : ''}
          disabled={done}
          placeholder={q.placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`Answer to question ${n}`}
          className="w-full max-w-xs rounded-md border border-border bg-surface-2 px-3 py-1.5 font-mono text-sm"
        />
      )}

      {q.type === 'order' && Array.isArray(value) && (
        <ol className="space-y-1.5">
          {value.map((id, i) => {
            const item = q.items.find((x) => x.id === id)!;
            const right = done && q.answer[i] === id;
            return (
              <li
                key={id}
                className={cn(
                  'flex items-center gap-2 rounded-md border px-2 py-1.5 text-sm',
                  done ? (right ? 'border-ok/60' : 'border-bad/60') : 'border-border',
                )}
              >
                <span className="w-5 text-center font-mono text-faint">{i + 1}</span>
                <span className="flex-1">{item.label}</span>
                {!done && (
                  <span className="flex gap-1">
                    <Button
                      variant="ghost"
                      className="px-1.5 py-1"
                      aria-label={`Move "${item.label}" up`}
                      disabled={i === 0}
                      onClick={() => onChange(move(value, i, -1))}
                    >
                      <ArrowUp size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      className="px-1.5 py-1"
                      aria-label={`Move "${item.label}" down`}
                      disabled={i === value.length - 1}
                      onClick={() => onChange(move(value, i, 1))}
                    >
                      <ArrowDown size={14} />
                    </Button>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {done && (
        <div className="mt-3 flex gap-2 text-sm">
          {result ? (
            <CheckCircle2 size={18} className="shrink-0 text-ok" />
          ) : (
            <XCircle size={18} className="shrink-0 text-bad" />
          )}
          <div>
            {!result && q.type === 'input' && (
              <p className="mb-1">
                Accepted answer: <code className="font-mono">{q.accept[0]}</code>
              </p>
            )}
            {!result && q.type === 'order' && (
              <p className="mb-1">
                Correct order: {q.answer.map((id) => q.items.find((x) => x.id === id)!.label).join(' → ')}
              </p>
            )}
            <p className="text-muted">{q.explanation}</p>
          </div>
        </div>
      )}
    </fieldset>
  );
}

function move(arr: string[], i: number, d: number): string[] {
  const out = [...arr];
  [out[i], out[i + d]] = [out[i + d]!, out[i]!];
  return out;
}
