import { useMemo, useState } from 'react';
import { ArrowRight, Target } from 'lucide-react';
import { Link } from 'react-router';
import { questionTopics, useQuestionBanks } from '@/content/checks';
import { getModule } from '@/content/curriculum';
import { lessonIndex } from '@/content/lessons';
import { blueprints, getObjective } from '@/content/objectives';
import {
  accuracyByObjective,
  accuracyByTopic,
  domainSummaries,
  MIN_ANSWERS,
  RECENT_ASSESSMENTS,
  RECENT_CHECKS,
  WEAK_BELOW,
  weakest,
} from '@/lib/analytics';
import { cn } from '@/lib/cn';
import { objectiveShort } from '@/lib/module-summary';
import { Panel, Tabs } from '@/components/ui/primitives';
import { useProgress } from '@/state/progress';

const pct = (r: number) => `${Math.round(r * 100)}%`;

function Bar({ rate, label }: { rate: number; label: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-surface-3" role="img" aria-label={label}>
      <div
        className={cn('h-full', rate < WEAK_BELOW ? 'bg-warn' : 'bg-ok')}
        style={{ width: `${Math.max(2, rate * 100)}%` }}
      />
    </div>
  );
}

/**
 * Lessons that cover an objective (or one of its sub-objectives). Lessons you've answered come first,
 * weakest first, so the list starts where the wrong answers came from; then the rest in course order.
 */
function lessonsFor(objective: string, byTopic: Map<string, { rate: number }>) {
  return Object.entries(lessonIndex)
    .filter(([, l]) => l.objectives.some((o) => o === objective || o.startsWith(`${objective}.`)))
    .map(([key, l], i) => ({ key, title: l.title, rate: byTopic.get(key)?.rate ?? Infinity, i }))
    .sort((a, b) => a.rate - b.rate || a.i - b.i);
}

/** Where the learner's answers go wrong: weakest lessons, and accuracy by exam objective. */
export function WeakAreas() {
  const topics = useProgress((s) => s.topics);
  const assessments = useProgress((s) => s.assessments);
  const keys = useMemo(() => questionTopics(), []);
  const banks = useQuestionBanks(keys);
  const [exam, setExam] = useState<'ccna2' | 'np009'>('ccna2');

  const byTopic = useMemo(() => accuracyByTopic(topics, assessments), [topics, assessments]);
  const byObjective = useMemo(
    () => (banks ? accuracyByObjective(topics, banks, (k) => lessonIndex[k]?.objectives ?? []) : new Map()),
    [topics, banks],
  );
  const weakLessons = weakest(byTopic).slice(0, 8);
  const blueprint = blueprints.find((b) => b.id === exam)!;
  const domains = domainSummaries(blueprint, byObjective);
  const weakObjectives = weakest(byObjective)
    .filter((w) => w.key.startsWith(`${exam}:`))
    .slice(0, 6);
  const answered = [...byTopic.values()].reduce((n, a) => n + a.total, 0);

  return (
    <section id="weak-areas" aria-labelledby="weak-areas-heading" className="scroll-mt-6 space-y-4">
      <div>
        <h2 id="weak-areas-heading" className="flex items-center gap-2 text-xl font-semibold">
          <Target size={18} aria-hidden="true" /> Weak areas
        </h2>
        <p className="mt-1 text-sm text-muted">
          From your last {RECENT_CHECKS} attempts at each knowledge check and your last {RECENT_ASSESSMENTS}{' '}
          attempts at each module assessment, so improvement shows. A lesson or objective is weak below{' '}
          {pct(WEAK_BELOW)} with at least {MIN_ANSWERS} answers. This is practice accuracy, not a prediction
          of an exam score.
        </p>
      </div>

      {answered === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted">
          Nothing to analyse yet. Answer a few knowledge checks and your weak areas will appear here.
        </p>
      ) : (
        <>
          <Panel title="Lessons to revisit" bodyClassName="p-4">
            {weakLessons.length === 0 ? (
              <p className="text-sm text-muted">
                No lesson is below {pct(WEAK_BELOW)}. Keep your re-checks up to date to hold that.
              </p>
            ) : (
              <ul className="space-y-3">
                {weakLessons.map((w) => {
                  const lesson = lessonIndex[w.key];
                  const mod = getModule(w.key.split('/')[0]!);
                  return (
                    <li key={w.key} className="grid gap-x-4 gap-y-1 sm:grid-cols-[1fr_auto]">
                      <div className="min-w-0">
                        <p className="text-sm">
                          <span className="font-medium">{lesson?.title ?? w.key}</span>
                          {mod && <span className="text-faint"> · {mod.title}</span>}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="flex-1">
                            <Bar rate={w.rate} label={`${pct(w.rate)} correct`} />
                          </div>
                          <span className="shrink-0 font-mono text-2xs text-muted">
                            {w.correct}/{w.total} · {pct(w.rate)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Link
                          to={`/learn/${w.key}`}
                          className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                        >
                          Review<span className="sr-only"> {lesson?.title}</span>
                        </Link>
                        <Link
                          to={`/learn/${w.key}#check-your-understanding`}
                          className="inline-flex items-center gap-1 text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                        >
                          Retake the check<span className="sr-only"> for {lesson?.title}</span>
                          <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel
            title={
              <Tabs<'ccna2' | 'np009'>
                label="Exam"
                value={exam}
                onChange={setExam}
                items={[
                  { id: 'ccna2', label: 'CCNA' },
                  { id: 'np009', label: 'Network+' },
                ]}
              />
            }
            bodyClassName="p-4 space-y-5"
          >
            {!banks ? (
              <p className="text-sm text-muted">Loading the question banks…</p>
            ) : (
              <>
                <div>
                  <h3 className="mb-2 text-sm font-medium">{blueprint.name}, by domain</h3>
                  <ul className="space-y-2.5">
                    {domains.map((d) => (
                      <li key={d.id} className="text-sm">
                        <div className="flex justify-between gap-3">
                          <span>
                            <span className="font-mono text-faint">{d.id}</span> {d.title}
                            <span className="text-faint"> · {d.weight}% of the exam</span>
                          </span>
                          <span className="shrink-0 font-mono text-2xs text-muted">
                            {d.rate === null ? 'not practised' : pct(d.rate)}
                          </span>
                        </div>
                        {d.rate !== null && (
                          <div className="mt-1">
                            <Bar rate={d.rate} label={`${pct(d.rate)} correct in domain ${d.id}`} />
                          </div>
                        )}
                        <p className="mt-0.5 text-2xs text-faint">
                          {d.practised} of {d.objectives} objectives practised · {d.answers} answers
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="mb-2 text-sm font-medium">Weakest objectives</h3>
                  {weakObjectives.length === 0 ? (
                    <p className="text-sm text-muted">
                      No objective is below {pct(WEAK_BELOW)} with {MIN_ANSWERS} or more answers.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {weakObjectives.map((w) => {
                        const obj = getObjective(w.key);
                        const lessons = lessonsFor(w.key, byTopic).slice(0, 3);
                        return (
                          <li key={w.key} className="text-sm">
                            <div className="flex justify-between gap-3">
                              <span>
                                <span className="font-mono text-faint">{objectiveShort(w.key)}</span>{' '}
                                {obj?.title ?? w.key}
                              </span>
                              <span className="shrink-0 font-mono text-2xs text-muted">
                                {w.correct}/{w.total} · {pct(w.rate)}
                              </span>
                            </div>
                            {lessons.length > 0 && (
                              <p className="mt-0.5 text-2xs text-muted">
                                Lessons:{' '}
                                {lessons.map((l, i) => (
                                  <span key={l.key}>
                                    {i > 0 && ', '}
                                    <Link
                                      to={`/learn/${l.key}`}
                                      className="text-link underline decoration-link/40 underline-offset-2 hover:decoration-link"
                                    >
                                      {l.title}
                                    </Link>
                                  </span>
                                ))}
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </>
            )}
          </Panel>
        </>
      )}
    </section>
  );
}
