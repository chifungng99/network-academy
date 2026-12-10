import { useMemo, useState } from 'react';
import { parseCidr, splitNetwork } from '@/engine';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Field, inputClass } from './ExplainerFrame';

const LIMIT = 64;

/** Split a network into equal subnets by borrowing host bits. */
export function SubnetSplitter({
  base = '192.168.10.0/24',
  newPrefix = 26,
}: {
  base?: string;
  newPrefix?: number;
}) {
  const [baseText, setBaseText] = useState(base);
  const [p, setP] = useState(newPrefix);
  const parsed = useMemo(() => {
    try {
      return parseCidr(baseText);
    } catch {
      return null;
    }
  }, [baseText]);
  const result = useMemo(() => {
    if (!parsed || p < parsed.prefix || p > 32) return null;
    return splitNetwork(baseText, p, LIMIT);
  }, [baseText, parsed, p]);
  const borrowed = parsed ? p - parsed.prefix : 0;

  return (
    <ExplainerFrame
      title="Subnet splitter"
      hint="Borrow host bits to make more, smaller subnets"
      testId="subnet-splitter"
    >
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Network to split">
          <input
            className={cn(inputClass, 'w-48')}
            value={baseText}
            onChange={(e) => setBaseText(e.target.value)}
            aria-invalid={!parsed}
            spellCheck={false}
          />
        </Field>
        <Field label="New prefix">
          <input
            type="number"
            min={parsed?.prefix ?? 0}
            max={32}
            className={cn(inputClass, 'w-20 text-center')}
            value={p}
            onChange={(e) => setP(Number(e.target.value))}
          />
        </Field>
        {parsed && (
          <input
            type="range"
            min={parsed.prefix}
            max={Math.min(32, parsed.prefix + 12)}
            value={Math.min(p, parsed.prefix + 12)}
            onChange={(e) => setP(Number(e.target.value))}
            className="min-w-40 flex-1 accent-[var(--accent)]"
            aria-label="New prefix slider"
          />
        )}
      </div>
      {!parsed && <p className="mt-2 text-xs text-bad">Enter a network like 10.0.0.0/16.</p>}
      {parsed && !result && (
        <p className="mt-2 text-xs text-bad">The new prefix must be between /{parsed.prefix} and /32.</p>
      )}
      {result && (
        <>
          <p className="mt-3 text-sm">
            Borrowing <strong>{borrowed}</strong> bit{borrowed === 1 ? '' : 's'} → 2^{borrowed} ={' '}
            <strong>{result.count.toLocaleString()}</strong> subnets of /{p}, each with{' '}
            <strong>{result.subnets[0]!.usable.toLocaleString()}</strong> usable host
            {result.subnets[0]!.usable === 1 ? '' : 's'} (block size{' '}
            {result.subnets[0]!.size.toLocaleString()}).
          </p>
          <div className="mt-3 max-h-72 overflow-auto rounded-md border border-border" tabIndex={0}>
            <table className="w-full font-mono text-xs">
              <thead className="sticky top-0 bg-surface-2 text-left text-faint">
                <tr>
                  <th className="px-2 py-1.5 font-medium">#</th>
                  <th className="px-2 py-1.5 font-medium">Subnet</th>
                  <th className="px-2 py-1.5 font-medium">Usable range</th>
                  <th className="px-2 py-1.5 font-medium">Broadcast</th>
                </tr>
              </thead>
              <tbody>
                {result.subnets.map((s, i) => (
                  <tr key={s.network} className="border-t border-border/60">
                    <td className="px-2 py-1 text-faint">{i + 1}</td>
                    <td className="px-2 py-1">
                      {s.network}/{s.prefix}
                    </td>
                    <td className="px-2 py-1">
                      {s.firstHost} – {s.lastHost}
                    </td>
                    <td className="px-2 py-1">{p >= 31 ? 'none' : s.broadcast}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.count > LIMIT && (
            <p className="mt-1 text-xs text-faint">
              Showing the first {LIMIT} of {result.count.toLocaleString()}.
            </p>
          )}
        </>
      )}
    </ExplainerFrame>
  );
}
