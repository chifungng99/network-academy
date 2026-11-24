import { useMemo, useRef, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import {
  checkDrillAnswer,
  createRng,
  DRILL_KINDS,
  generateDrill,
  type DrillKind,
  type DrillLevel,
} from '@/engine';
import { Button, Tabs } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { ExplainerFrame, inputClass } from './ExplainerFrame';

/**
 * Unlimited subnetting practice. Questions are generated and checked by the engine; every answer
 * comes with a worked solution. Practice only — results are not recorded towards mastery.
 */
export function SubnetDrill({ level: initialLevel = 'foundation' as DrillLevel }: { level?: DrillLevel }) {
  const rng = useMemo(() => createRng(Date.now() >>> 0), []);
  const [level, setLevel] = useState<DrillLevel>(initialLevel);
  const [kinds, setKinds] = useState<DrillKind[]>(DRILL_KINDS.map((k) => k.id));
  const [q, setQ] = useState(() => generateDrill(rng, initialLevel));
  const [input, setInput] = useState('');
  const [result, setResult] = useState<boolean | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0 });
  const inputRef = useRef<HTMLInputElement>(null);

  const next = (lv = level, ks = kinds) => {
    setQ(generateDrill(rng, lv, ks.length ? ks : DRILL_KINDS.map((k) => k.id)));
    setInput('');
    setResult(null);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const check = () => {
    if (result !== null || !input.trim()) return;
    const ok = checkDrillAnswer(q, input);
    setResult(ok);
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1, streak: ok ? s.streak + 1 : 0 }));
  };

  const toggleKind = (k: DrillKind) => {
    const ks = kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k];
    setKinds(ks);
  };

  return (
    <ExplainerFrame
      title="Subnetting drill"
      hint={`${score.right}/${score.total} correct · streak ${score.streak}`}
      testId="subnet-drill"
    >
      <div className="flex flex-wrap items-center gap-3">
        <Tabs<DrillLevel>
          label="Difficulty"
          value={level}
          onChange={(lv) => {
            setLevel(lv);
            next(lv);
          }}
          items={[
            { id: 'foundation', label: 'Last octet (/24–/30)' },
            { id: 'core', label: 'Any octet (/17–/30)' },
            { id: 'stretch', label: 'Stretch (/9–/30)' },
          ]}
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Question types">
        {DRILL_KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={kinds.includes(k.id)}
            onClick={() => toggleKind(k.id)}
            className={cn(
              'rounded-full border px-2.5 py-0.5 text-xs',
              kinds.includes(k.id) ? 'border-accent bg-accent/12 text-text' : 'border-border text-faint',
            )}
          >
            {k.label}
          </button>
        ))}
      </div>

      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (result === null) check();
          else next();
        }}
      >
        <p className="text-base font-medium" data-testid="drill-prompt">
          {q.prompt}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            ref={inputRef}
            className={cn(
              inputClass,
              'w-56',
              result === true && 'border-ok',
              result === false && 'border-bad',
            )}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={q.inputHint}
            readOnly={result !== null}
            aria-label="Your answer"
            autoComplete="off"
            spellCheck={false}
          />
          {result === null ? (
            <Button type="submit" variant="primary" disabled={!input.trim()}>
              Check
            </Button>
          ) : (
            <Button type="submit" variant="primary" autoFocus>
              <RefreshCw size={14} /> Next question
            </Button>
          )}
        </div>
      </form>

      {result !== null && (
        <div
          className={cn(
            'mt-3 rounded-md border p-3 text-sm',
            result ? 'border-ok/40 bg-ok/8' : 'border-bad/40 bg-bad/8',
          )}
          role="status"
        >
          <p className="flex items-center gap-1.5 font-semibold">
            {result ? (
              <CheckCircle2 size={16} className="text-ok" />
            ) : (
              <XCircle size={16} className="text-bad" />
            )}
            {result ? 'Correct' : `Not quite — the answer is ${q.answer}`}
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
            {q.steps.filter(Boolean).map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      )}
    </ExplainerFrame>
  );
}
