import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  initialAnswers,
  isAnswered,
  QuestionCard,
  type Answer,
} from '@/components/assessment/KnowledgeCheck';
import { Button, StatusPill } from '@/components/ui/primitives';
import { computeTopicRows } from '@/lib/topic-status';
import { isCorrect, useQuestionBanks } from '@/content/checks';
import { getModule } from '@/content/curriculum';
import { lessonIndex } from '@/content/lessons';
import { cn } from '@/lib/cn';
import { playCue } from '@/lib/sound';
import { useToasts } from '@/state/toasts';
import type { Question } from '@/content/schema';
import { computeModuleStatus, moduleQuestionTopics, moduleStatusLabel } from '@/lib/module-status';
import {
  ASSESSMENT_PASS,
  drawAssessment,
  gradeAssessment,
  questionsPerTopic,
  TOPIC_FLOOR,
  type AssessmentItem,
  type AssessmentResult,
} from '@/state/assessment';
import { useProgress } from '@/state/progress';
import { NotFoundPage } from '../layout/NotFoundPage';

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** A module assessment: questions drawn from every published topic's bank, graded at 80% with a 60% per-topic floor. */
export function AssessmentPage() {
  const { moduleId = '' } = useParams();
  const keys = useMemo(() => moduleQuestionTopics(moduleId), [moduleId]);
  const banks = useQuestionBanks(keys);
  if (!banks) return <p className="mx-auto max-w-3xl text-muted">Loading questions…</p>;
  return <Assessment key={moduleId} moduleId={moduleId} banks={banks} />;
}

function Assessment({ moduleId, banks }: { moduleId: string; banks: Record<string, Question[]> }) {
  const mod = getModule(moduleId);
  const attempts = useProgress((s) => s.assessments[moduleId]);
  const topics = useProgress((s) => s.topics);
  const submitAssessment = useProgress((s) => s.submitAssessment);
  const showToast = useToasts((s) => s.show);
  const [seed, setSeed] = useState<number | null>(null);
  const items = useMemo<AssessmentItem[]>(
    () => (seed === null ? [] : drawAssessment(banks, seed)),
    [banks, seed],
  );
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [result, setResult] = useState<(AssessmentResult & { correct: Record<string, boolean> }) | null>(
    null,
  );

  if (!mod) return <NotFoundPage />;
  const topicKeys = Object.keys(banks);
  if (topicKeys.length === 0) {
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight">Module {mod.number} assessment</h1>
        <p className="mt-2 text-muted">
          This module has no published lessons yet, so there is nothing to assess.
        </p>
      </div>
    );
  }

  const status = computeModuleStatus(moduleId, topics, attempts, Date.now());
  const topicRows = computeTopicRows(topics, Date.now()).filter((r) => r.moduleId === moduleId);
  const best = attempts?.length ? Math.max(...attempts.map((a) => a.score)) : null;
  const unpublished = mod.topics.length - topicKeys.length;
  const per = questionsPerTopic(topicKeys.length);
  const expected = Object.values(banks).reduce((n, qs) => n + Math.min(per, qs.length), 0);

  const start = () => {
    const s = Math.floor(Math.random() * 2 ** 31);
    const drawn = drawAssessment(banks, s);
    setSeed(s);
    setAnswers(initialAnswers(drawn.map((i) => i.question)));
    setResult(null);
    window.scrollTo({ top: 0 });
  };

  const submit = () => {
    const correct = Object.fromEntries(
      items.map((i) => [i.question.id, isCorrect(i.question, answers[i.question.id])]),
    );
    const graded = gradeAssessment(items, correct);
    submitAssessment(moduleId, { ...graded, at: Date.now(), questionIds: items.map((i) => i.question.id) });
    setResult({ ...graded, correct });
    if (graded.passed) {
      playCue('complete');
      showToast({
        tone: 'success',
        title: 'Module assessment passed',
        body: `${Math.round(graded.score * 100)}% — well done. Practise every lesson to complete the module.`,
      });
    } else playCue('wrong');
  };

  const allAnswered = items.length > 0 && items.every((i) => isAnswered(answers[i.question.id]));

  return (
    <div className="mx-auto max-w-3xl" data-testid="assessment">
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link to="/practice" className="hover:text-text">
          Practice
        </Link>{' '}
        /{' '}
        <Link to={`/learn/${mod.id}`} className="hover:text-text">
          Module {String(mod.number).padStart(2, '0')}
        </Link>
      </nav>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Module assessment: {mod.title}</h1>

      {seed === null && (
        <section className="mt-5 space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { k: 'Questions', v: String(expected), d: 'a different set each time' },
              { k: 'To pass', v: pct(ASSESSMENT_PASS), d: 'overall' },
              { k: 'Every topic', v: `≥ ${pct(TOPIC_FLOOR)}`, d: 'so no weak area hides' },
            ].map((t) => (
              <div key={t.k} className="rounded-lg border border-border bg-surface p-4 shadow-1">
                <p className="font-mono text-2xs tracking-[0.12em] text-faint uppercase">{t.k}</p>
                <p className="mt-1 font-display text-2xl font-semibold">{t.v}</p>
                <p className="text-xs text-muted">{t.d}</p>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-border bg-surface p-5 shadow-1">
            <p className="font-mono text-2xs tracking-[0.12em] text-faint uppercase">Topics covered</p>
            <ul className="mt-3 divide-y divide-border">
              {topicKeys.map((k) => {
                const l = lessonIndex[k];
                const tStatus = topicRows.find((r) => r.key === k)?.status ?? 'not-started';
                return (
                  <li key={k} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <Link
                      to={`/learn/${k}`}
                      className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                    >
                      {l?.title ?? k}
                    </Link>
                    <StatusPill status={tStatus} />
                  </li>
                );
              })}
            </ul>
            {unpublished > 0 && (
              <p className="mt-3 text-xs text-muted">
                {unpublished} more lesson{unpublished === 1 ? '' : 's'} still to come; the assessment covers
                the {topicKeys.length} published so far.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Button variant="primary" onClick={start} className="min-h-11 px-6 text-base">
              Start the assessment
            </Button>
            <p className="text-sm text-muted">
              Status: <strong className="text-text">{moduleStatusLabel[status]}</strong>
              {best !== null && (
                <>
                  {' '}
                  · best score {pct(best)} over {attempts!.length} attempt{attempts!.length === 1 ? '' : 's'}
                </>
              )}
            </p>
          </div>
          <p className="text-sm text-muted">
            Passing the assessment, with every lesson practised, completes the module.
          </p>
        </section>
      )}

      {seed !== null && (
        <div className="mt-4 space-y-4">
          {items.map((it, n) => (
            <QuestionCard
              key={it.question.id}
              n={n + 1}
              q={it.question}
              value={answers[it.question.id]}
              onChange={(v) => setAnswers((a) => ({ ...a, [it.question.id]: v }))}
              result={result ? result.correct[it.question.id]! : null}
            />
          ))}

          {!result ? (
            <div className="flex items-center gap-3">
              <Button variant="primary" disabled={!allAnswered} onClick={submit}>
                Submit assessment
              </Button>
              {!allAnswered && <span className="text-sm text-muted">Answer every question to submit.</span>}
            </div>
          ) : (
            <section
              className={cn(
                'rounded-lg border p-4',
                result.passed ? 'border-ok/50 bg-ok/8' : 'border-warn/50 bg-warn/8',
              )}
              role="status"
              aria-label="Assessment result"
            >
              <p className="text-lg font-semibold">
                {pct(result.score)} — {result.passed ? 'passed' : 'not passed yet'}
              </p>
              <p className="mt-1 text-sm text-muted">
                {result.passed
                  ? status === 'complete'
                    ? 'Module complete.'
                    : status === 'passed-so-far'
                      ? 'Passed. The module will be complete when its remaining lessons are published and practised.'
                      : 'Passed. Practise every lesson (simulation and knowledge check) to complete the module.'
                  : result.score < ASSESSMENT_PASS
                    ? `You need ${pct(ASSESSMENT_PASS)} overall. Review the topics below, then try again — you’ll get different questions.`
                    : `Your overall score is enough, but at least one topic is below ${pct(TOPIC_FLOOR)}. Review it, then try again.`}
              </p>
              <h2 className="mt-4 mb-2 text-2xs font-semibold tracking-[0.1em] text-muted uppercase">
                By topic
              </h2>
              <ul className="space-y-2">
                {Object.entries(result.topicScores).map(([key, t]) => {
                  const weak = t.score < TOPIC_FLOOR;
                  return (
                    <li key={key} className="text-sm">
                      <div className="flex items-baseline justify-between gap-2">
                        <Link to={`/learn/${key}`} className="text-text hover:underline">
                          {lessonIndex[key]?.title ?? key}
                        </Link>
                        <span className={cn('font-mono text-xs', weak ? 'text-bad' : 'text-muted')}>
                          {t.correct}/{t.total} · {pct(t.score)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                        <div
                          className={cn('h-full', weak ? 'bg-bad' : 'bg-ok')}
                          style={{ width: pct(t.score) }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 flex gap-2">
                <Button onClick={start}>Try a new set of questions</Button>
                <Link
                  to={`/learn/${mod.id}`}
                  className="self-center text-sm text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                >
                  Back to the module
                </Link>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
