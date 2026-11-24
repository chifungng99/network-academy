import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { parseCidr, planVlsm, type VlsmRequest } from '@/engine';
import { Button } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Field, inputClass } from './ExplainerFrame';

const COLOURS = [
  'var(--l3)',
  'var(--l4)',
  'var(--l7)',
  'var(--l2)',
  'var(--sec)',
  'var(--accent)',
  'var(--l1)',
];

const DEFAULT_REQUESTS: VlsmRequest[] = [
  { name: 'Staff', hosts: 100 },
  { name: 'Servers', hosts: 50 },
  { name: 'Printers', hosts: 20 },
  { name: 'Management', hosts: 10 },
  { name: 'WAN link', hosts: 2 },
];

/** Variable-length subnet mask planner: largest requirement first, aligned blocks, visual map. */
export function VlsmPlanner({
  base = '192.168.1.0/24',
  requests = DEFAULT_REQUESTS,
}: {
  base?: string;
  requests?: VlsmRequest[];
}) {
  const [baseText, setBaseText] = useState(base);
  const [rows, setRows] = useState(requests);
  const valid = useMemo(() => {
    try {
      parseCidr(baseText);
      return true;
    } catch {
      return false;
    }
  }, [baseText]);
  const cleanRows = rows.filter((r) => r.name.trim() && Number.isInteger(r.hosts) && r.hosts > 0);
  const plan = useMemo(() => (valid ? planVlsm(baseText, cleanRows) : null), [valid, baseText, cleanRows]);

  const update = (i: number, patch: Partial<VlsmRequest>) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <ExplainerFrame
      title="VLSM planner"
      hint="Allocates the largest requirement first, so every subnet lands on its own boundary"
      testId="vlsm-planner"
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <div>
          <Field label="Address block to divide">
            <input
              className={inputClass}
              value={baseText}
              onChange={(e) => setBaseText(e.target.value)}
              aria-invalid={!valid}
              spellCheck={false}
            />
          </Field>
          <p className="mt-3 mb-1 text-xs text-muted">Requirements (hosts per subnet)</p>
          <ul className="space-y-1.5">
            {rows.map((r, i) => (
              <li key={i} className="flex gap-1.5">
                <input
                  className={cn(inputClass, 'min-w-0 flex-1 font-sans')}
                  value={r.name}
                  onChange={(e) => update(i, { name: e.target.value })}
                  aria-label={`Name of requirement ${i + 1}`}
                />
                <input
                  type="number"
                  min={1}
                  className={cn(inputClass, 'w-20 text-right')}
                  value={Number.isNaN(r.hosts) ? '' : r.hosts}
                  onChange={(e) => update(i, { hosts: Math.floor(Number(e.target.value)) })}
                  aria-label={`Hosts needed for ${r.name || `requirement ${i + 1}`}`}
                />
                <Button
                  variant="ghost"
                  className="px-1.5"
                  aria-label={`Remove ${r.name}`}
                  onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                >
                  <Trash2 size={14} />
                </Button>
              </li>
            ))}
          </ul>
          <Button
            className="mt-2 text-xs"
            onClick={() => setRows((rs) => [...rs, { name: `Subnet ${rs.length + 1}`, hosts: 10 }])}
          >
            <Plus size={14} /> Add requirement
          </Button>
        </div>

        <div className="min-w-0">
          {!plan ? (
            <p className="text-sm text-bad">Enter an address block like 10.10.0.0/22.</p>
          ) : (
            <>
              {/* Address space map */}
              <div
                className="flex h-9 overflow-hidden rounded-md border border-border"
                role="img"
                aria-label="Address space map"
              >
                {plan.allocations.map((a, i) => (
                  <div
                    key={a.network}
                    title={`${a.name}: ${a.network}/${a.prefix}`}
                    style={{
                      width: `${(a.size / plan.base.size) * 100}%`,
                      background: `color-mix(in srgb, ${COLOURS[i % COLOURS.length]} 35%, transparent)`,
                      borderRight: '1px solid var(--canvas)',
                    }}
                    className="truncate px-1 text-[10px] leading-9 text-text"
                  >
                    {a.name}
                  </div>
                ))}
                <div className="flex-1 bg-surface-3 text-center text-[10px] leading-9 text-faint">
                  {plan.free.length ? 'free' : ''}
                </div>
              </div>
              <p className="mt-1 text-xs text-muted">
                {plan.usedAddresses.toLocaleString()} of {plan.base.size.toLocaleString()} addresses allocated
                ({Math.round((plan.usedAddresses / plan.base.size) * 100)}%).
              </p>

              <div className="mt-3 overflow-x-auto rounded-md border border-border" tabIndex={0}>
                <table className="w-full font-mono text-xs">
                  <thead className="bg-surface-2 text-left text-faint">
                    <tr>
                      <th className="px-2 py-1.5 font-medium">Name</th>
                      <th className="px-2 py-1.5 font-medium">Needs</th>
                      <th className="px-2 py-1.5 font-medium">Subnet</th>
                      <th className="px-2 py-1.5 font-medium">Usable range</th>
                      <th className="px-2 py-1.5 font-medium">Broadcast</th>
                      <th className="px-2 py-1.5 font-medium">Spare</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.allocations.map((a, i) => (
                      <tr key={a.network} className="border-t border-border/60">
                        <td className="px-2 py-1 font-sans">
                          <span
                            className="mr-1.5 inline-block size-2 rounded-sm"
                            style={{ background: COLOURS[i % COLOURS.length] }}
                          />
                          {a.name}
                        </td>
                        <td className="px-2 py-1">{a.hostsRequired}</td>
                        <td className="px-2 py-1 font-semibold">
                          {a.network}/{a.prefix}
                        </td>
                        <td className="px-2 py-1">
                          {a.firstHost} – {a.lastHost}
                        </td>
                        <td className="px-2 py-1">{a.broadcast}</td>
                        <td className="px-2 py-1 text-muted">{a.spare}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {plan.unallocated.length > 0 && (
                <p className="mt-2 text-sm text-bad" role="alert">
                  Does not fit: {plan.unallocated.map((u) => `${u.name} (needs a /${u.prefix})`).join(', ')}.
                  Use a larger block or smaller requirements.
                </p>
              )}
              {plan.free.length > 0 && (
                <p className="mt-2 text-xs text-muted">
                  Free for growth:{' '}
                  <span className="font-mono">
                    {plan.free.map((f) => `${f.network}/${f.prefix}`).join(', ')}
                  </span>
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </ExplainerFrame>
  );
}
