import { useState } from 'react';
import { Button, Tabs } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { ExplainerFrame, inputClass } from './ExplainerFrame';
import { grade, makeQuestion, type DrillMode, type Grade } from './ipv6-drill';

/** Unlimited practice compressing and expanding IPv6 addresses. */
export function Ipv6CompressionDrill() {
  const [mode, setMode] = useState<DrillMode>('compress');
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const [input, setInput] = useState('');
  const [result, setResult] = useState<Grade | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const q = makeQuestion(seed, mode);

  const check = () => {
    const g = grade(q, input);
    setResult(g);
    setScore((s) => ({ right: s.right + (g.correct ? 1 : 0), total: s.total + 1 }));
  };
  const next = () => {
    setSeed((s) => s + 1);
    setInput('');
    setResult(null);
  };

  return (
    <ExplainerFrame
      title="IPv6 compression drill"
      hint={`${score.right}/${score.total} correct`}
      testId="ipv6-drill"
    >
      <Tabs<DrillMode>
        label="Drill mode"
        value={mode}
        onChange={(m) => {
          setMode(m);
          next();
        }}
        items={[
          { id: 'compress', label: 'Compress' },
          { id: 'expand', label: 'Expand' },
        ]}
      />
      <p className="mt-3 text-sm text-muted">
        {mode === 'compress'
          ? 'Write this address in its shortest standard form:'
          : 'Write this address out in full (eight groups of four hex digits):'}
      </p>
      <p className="mt-1 font-mono text-base break-all text-text" data-testid="ipv6-drill-question">
        {q.given}
      </p>
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (result) next();
          else check();
        }}
      >
        <input
          className={cn(inputClass, 'min-w-0 flex-1')}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Your answer"
          spellCheck={false}
          autoComplete="off"
          readOnly={Boolean(result)}
        />
        <Button variant="primary" type="submit">
          {result ? 'Next' : 'Check'}
        </Button>
      </form>
      {result && (
        <p className={cn('mt-2 text-sm', result.correct ? 'text-ok' : 'text-warn')} role="status">
          {result.message}
        </p>
      )}
      <p className="mt-3 text-xs text-faint">
        The rules (RFC 5952): lower case; drop leading zeros in each group; replace the longest run of two or
        more all-zero groups with “::” (the first run if two are equally long); use “::” only once.
      </p>
    </ExplainerFrame>
  );
}
