import { useState } from 'react';
import { ExplainerFrame, Field } from './ExplainerFrame';
import { pickMedia } from './physical';

const SPEEDS = [1, 2.5, 10, 25, 40, 100];

/** Distance + speed + environment → which cable and transceiver options work. */
export function CablePicker() {
  const [metres, setMetres] = useState(80);
  const [speed, setSpeed] = useState(10);
  const [harsh, setHarsh] = useState(false);
  const options = pickMedia({ metres, speedGbps: speed, harshEnvironment: harsh });

  return (
    <ExplainerFrame
      title="Cable and transceiver picker"
      hint="What can carry this link?"
      testId="cable-picker"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={`Distance: ${metres >= 1000 ? `${metres / 1000} km` : `${metres} m`}`}>
          <input
            type="range"
            min={0}
            max={STEPS.length - 1}
            value={STEPS.indexOf(metres)}
            onChange={(e) => setMetres(STEPS[Number(e.target.value)]!)}
            className="accent-[var(--accent)]"
          />
        </Field>
        <Field label="Speed">
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="rounded-md border border-border bg-surface-2 px-2 py-1.5 text-sm"
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s} Gb/s
              </option>
            ))}
          </select>
        </Field>
        <label className="flex items-center gap-2 self-end pb-1.5 text-xs text-muted">
          <input
            type="checkbox"
            checked={harsh}
            onChange={(e) => setHarsh(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          Between buildings, or near heavy electrical interference
        </label>
      </div>

      {options.length === 0 ? (
        <p className="mt-3 text-sm text-warn" role="status">
          Nothing in this catalogue reaches {metres} m at {speed} Gb/s
          {harsh ? ' in that environment' : ''}. Longer reaches need single-mode optics with more power (ZR,
          coherent) or an intermediate switch.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto" tabIndex={0}>
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-1 pr-3 font-medium">Standard</th>
                <th className="py-1 pr-3 font-medium">Medium</th>
                <th className="py-1 pr-3 font-medium">Connector</th>
                <th className="py-1 pr-3 font-medium">Max reach</th>
              </tr>
            </thead>
            <tbody>
              {options.map((o) => (
                <tr key={`${o.standard}-${o.medium}`} className="border-t border-border align-top">
                  <td className="py-1.5 pr-3 font-mono text-xs text-text">{o.standard}</td>
                  <td className="py-1.5 pr-3 text-muted">
                    {o.medium}
                    {o.notes && <span className="block text-xs text-faint">{o.notes}</span>}
                  </td>
                  <td className="py-1.5 pr-3 text-muted">{o.connector}</td>
                  <td className="py-1.5 pr-3 font-mono text-xs text-muted">
                    {o.maxMetres >= 1000 ? `${o.maxMetres / 1000} km` : `${o.maxMetres} m`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-muted">
        Listed cheapest kind first: direct-attach copper, then twisted pair, multimode fibre, single-mode
        fibre. Copper between buildings is avoided because of lightning and ground-potential differences, not
        just interference.
      </p>
    </ExplainerFrame>
  );
}

const STEPS = [1, 3, 5, 10, 30, 50, 80, 100, 150, 300, 400, 550, 1000, 5000, 10000, 40000];
