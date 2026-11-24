import { useState } from 'react';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Field, inputClass } from './ExplainerFrame';

const PLACES = [128, 64, 32, 16, 8, 4, 2, 1];
const MASK_VALUES = [0, 128, 192, 224, 240, 248, 252, 254, 255];

/** One octet as eight switchable bits with their place values. */
export function OctetBits({ initial = 192 }: { initial?: number }) {
  const [value, setValue] = useState(initial);
  const [text, setText] = useState(String(initial));
  const bits = PLACES.map((p) => (value & p ? 1 : 0));
  const set = (v: number) => {
    setValue(v);
    setText(String(v));
  };
  const onText = (t: string) => {
    setText(t);
    const n = Number(t);
    if (/^\d{1,3}$/.test(t) && n <= 255) setValue(n);
  };
  const sum = PLACES.filter((p) => value & p);
  const isMask = MASK_VALUES.includes(value);

  return (
    <ExplainerFrame
      title="Binary octet"
      hint="Click a bit, or type a number from 0 to 255"
      testId="octet-bits"
    >
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex gap-1 sm:gap-1.5">
          {PLACES.map((p, i) => (
            <button
              key={p}
              type="button"
              onClick={() => set(value ^ p)}
              aria-pressed={bits[i] === 1}
              aria-label={`Place value ${p}: ${bits[i]}`}
              className={cn(
                'flex w-9 flex-col items-center rounded-md border py-1.5 font-mono transition-colors sm:w-11',
                bits[i] ? 'border-accent bg-accent/15 text-text' : 'border-border bg-surface-2 text-faint',
              )}
            >
              <span className="text-lg font-semibold">{bits[i]}</span>
              <span className="text-[10px]">{p}</span>
            </button>
          ))}
        </div>
        <Field label="Decimal">
          <input
            className={cn(inputClass, 'w-20 text-center')}
            value={text}
            onChange={(e) => onText(e.target.value)}
            aria-invalid={!/^\d{1,3}$/.test(text) || Number(text) > 255}
          />
        </Field>
      </div>
      <p className="mt-3 font-mono text-sm">
        {sum.length ? sum.join(' + ') : '0'} = <strong className="text-accent">{value}</strong>
        <span className="ml-3 text-muted">binary {bits.join('')}</span>
      </p>
      <p className="mt-1 text-xs text-muted">
        {isMask
          ? `${value} is a valid subnet-mask octet: its 1s are all on the left (${bits.join('')}).`
          : `${value} could never appear in a subnet mask: mask bits must be a run of 1s followed by 0s. Valid mask octets are ${MASK_VALUES.join(', ')}.`}
      </p>
    </ExplainerFrame>
  );
}
