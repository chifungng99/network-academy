import { useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ipToInt, parseCidr, summarise } from '@/engine';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Stat } from './ExplainerFrame';

/** Finds the single summary route covering a list of networks, and shows the shared leading bits. */
export function SupernetFinder({
  networks = ['172.16.4.0/24', '172.16.5.0/24', '172.16.6.0/24', '172.16.7.0/24'],
}: {
  networks?: string[];
}) {
  const [text, setText] = useState(networks.join('\n'));
  const lines = text
    .split(/[\n,]+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const bad = lines.filter((l) => {
    try {
      parseCidr(l);
      return false;
    } catch {
      return true;
    }
  });
  const result = lines.length && bad.length === 0 ? summarise(lines) : null;

  return (
    <ExplainerFrame title="Summary route finder" hint="One network per line" testId="supernet-finder">
      <div className="grid gap-4 md:grid-cols-[14rem_minmax(0,1fr)]">
        <textarea
          className="h-40 rounded-md border border-border bg-surface-2 p-2 font-mono text-sm outline-none focus:border-accent"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Networks to summarise"
          spellCheck={false}
        />
        <div className="min-w-0">
          {bad.length > 0 && <p className="text-sm text-bad">Not valid: {bad.join(', ')}</p>}
          {result && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Stat
                  label="Summary route"
                  value={`${result.summary.network}/${result.summary.prefix}`}
                  emphasis
                />
                <Stat label="Shared leading bits" value={result.commonBits} />
              </div>
              <div
                className={cn(
                  'mt-3 flex gap-2 rounded-md border p-2.5 text-sm',
                  result.exact ? 'border-ok/40 bg-ok/8' : 'border-warn/40 bg-warn/8',
                )}
              >
                {result.exact ? (
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-ok" />
                ) : (
                  <AlertTriangle size={16} className="mt-0.5 shrink-0 text-warn" />
                )}
                <p>
                  {result.exact
                    ? 'Exact summary: it covers these networks and nothing else.'
                    : `Not exact: the summary also covers ${result.extraAddresses.toLocaleString()} addresses that are not in your list. Advertising it could attract traffic for networks that live elsewhere (or nowhere).`}
                </p>
              </div>
              <div className="mt-3 overflow-x-auto font-mono text-[11px] leading-5" tabIndex={0}>
                {lines.map((l) => {
                  const c = parseCidr(l);
                  const bits = ipToInt(c.address).toString(2).padStart(32, '0');
                  return (
                    <div key={l} className="whitespace-nowrap">
                      {bits.split('').map((b, i) => (
                        <span key={i} className={i < result.commonBits ? 'text-l3' : 'text-faint'}>
                          {i > 0 && i % 8 === 0 ? '.' : ''}
                          {b}
                        </span>
                      ))}
                      <span className="ml-3 text-muted">{l}</span>
                    </div>
                  );
                })}
                <p className="mt-1 font-sans text-xs text-muted">
                  Highlighted: the {result.commonBits} leading bits every network shares — these become the
                  summary’s prefix.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </ExplainerFrame>
  );
}
