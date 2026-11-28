import { useState } from 'react';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Field } from './ExplainerFrame';
import { joinNetwork, type Security } from './wpa';

const selectClass = 'rounded-md border border-border bg-surface-2 px-2 py-1.5 text-sm';
const TONE = {
  ok: 'border-border bg-surface-2',
  fail: 'border-bad/60 bg-bad/10',
  attack: 'border-warn/60 bg-warn/10',
  blocked: 'border-ok/50 bg-ok/10',
} as const;
const ARROW = { Client: '→', AP: '←', Attacker: '⚡' } as const;

/** Joining a WPA2- or WPA3-Personal network, one message at a time, with what-ifs. */
export function WpaHandshake() {
  const [security, setSecurity] = useState<Security>('wpa2');
  const [wrong, setWrong] = useState(false);
  const [attacker, setAttacker] = useState(false);
  const [pmf, setPmf] = useState(false);
  const [shown, setShown] = useState(1);
  const run = joinNetwork({ security, wrongPassphrase: wrong, attacker, pmf });
  const visible = run.messages.slice(0, shown);
  const done = shown >= run.messages.length;
  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setShown(1);
    };

  return (
    <ExplainerFrame
      title="Joining a Wi-Fi network"
      hint="Step through, then change one thing"
      testId="wpa-handshake"
    >
      <div className="flex flex-wrap items-end gap-3 text-sm">
        <Field label="Security">
          <select
            value={security}
            onChange={(e) => reset(setSecurity)(e.target.value as Security)}
            className={selectClass}
          >
            <option value="wpa2">WPA2-Personal (PSK)</option>
            <option value="wpa3">WPA3-Personal (SAE)</option>
          </select>
        </Field>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={wrong} onChange={(e) => reset(setWrong)(e.target.checked)} />
          Client types the wrong passphrase
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={attacker} onChange={(e) => reset(setAttacker)(e.target.checked)} />
          An attacker is listening nearby
        </label>
        <label className={cn('flex items-center gap-1.5', security === 'wpa3' && 'text-faint')}>
          <input
            type="checkbox"
            checked={security === 'wpa3' || pmf}
            disabled={security === 'wpa3'}
            onChange={(e) => reset(setPmf)(e.target.checked)}
          />
          Protected Management Frames (802.11w){security === 'wpa3' ? ' — required by WPA3' : ''}
        </label>
      </div>

      <ol className="mt-4 space-y-2">
        {visible.map((m) => (
          <li key={m.id} className={cn('rounded-lg border p-3 text-sm', TONE[m.status])}>
            <p className="font-semibold">
              <span className="mr-2 font-mono text-muted">
                {m.from} {ARROW[m.from]} {m.to === 'everyone' ? 'all' : m.to}
              </span>
              {m.name}
            </p>
            <ul className="mt-1 font-mono text-xs text-muted">
              {m.fields.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <p className="mt-1.5 text-muted">{m.note}</p>
          </li>
        ))}
      </ol>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={done}
          onClick={() => setShown(shown + 1)}
          className="rounded-md border border-accent/50 bg-accent/10 px-3 py-1.5 text-sm font-medium disabled:opacity-50"
        >
          Next message
        </button>
        <button
          type="button"
          disabled={done}
          onClick={() => setShown(run.messages.length)}
          className="rounded-md border border-border px-3 py-1.5 text-sm disabled:opacity-50"
        >
          Show all
        </button>
        <span className="text-xs text-faint">
          {Math.min(shown, run.messages.length)} of {run.messages.length}
        </span>
      </div>
      {done && (
        <p
          role="status"
          className={cn(
            'mt-3 rounded-md border px-3 py-2 text-sm',
            run.connected ? 'border-ok/40 bg-ok/10' : 'border-bad/40 bg-bad/10',
          )}
        >
          {run.summary}
        </p>
      )}
    </ExplainerFrame>
  );
}
