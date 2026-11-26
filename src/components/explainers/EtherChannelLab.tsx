import { useState } from 'react';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Field } from './ExplainerFrame';
import {
  distribution,
  memberOf,
  METHODS,
  MODES,
  negotiate,
  SAMPLE_FLOWS,
  type ChannelMode,
  type HashMethod,
} from './etherchannel';

const selectClass = 'rounded-md border border-border bg-surface-2 px-2 py-1.5 text-sm';
const LINK_COLOURS = ['var(--l2)', 'var(--l3)', 'var(--l4)', 'var(--l7)'];

/** Channel-group modes on each end → does the bundle form; then how flows hash onto member links. */
export function EtherChannelLab() {
  const [a, setA] = useState<ChannelMode>('active');
  const [b, setB] = useState<ChannelMode>('passive');
  const [method, setMethod] = useState<HashMethod>('dst-mac');
  const [links, setLinks] = useState(4);
  const n = negotiate(a, b);
  const dist = distribution(SAMPLE_FLOWS, method, links);
  const max = Math.max(...dist, 1);

  return (
    <ExplainerFrame
      title="EtherChannel lab"
      hint="Negotiation, then load balancing"
      testId="etherchannel-lab"
    >
      <h4 className="mb-2 text-sm font-semibold text-text">1. Will the bundle form?</h4>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="SW1: channel-group 1 mode">
          <select value={a} onChange={(e) => setA(e.target.value as ChannelMode)} className={selectClass}>
            {MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="SW2: channel-group 1 mode">
          <select value={b} onChange={(e) => setB(e.target.value as ChannelMode)} className={selectClass}>
            {MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div
        role="status"
        className={cn(
          'mt-3 rounded-md border px-3 py-2 text-sm',
          n.forms ? 'border-ok/40 bg-ok/10' : 'border-warn/40 bg-warn/10',
        )}
      >
        <p className={cn('font-semibold', n.forms ? 'text-ok' : 'text-warn')}>
          {n.forms
            ? `Port-channel 1 forms (${n.protocol === 'static' ? 'static' : n.protocol})`
            : 'No bundle'}
        </p>
        <p className="mt-1 text-muted">{n.reason}</p>
      </div>

      <h4 className="mt-5 mb-2 text-sm font-semibold text-text">2. Which link does each flow use?</h4>
      <p className="mb-3 text-xs text-muted">
        Ten PCs in VLAN 10 send to one server in VLAN 20, so every frame going up the bundle is addressed to
        the default gateway’s MAC. The switch hashes the chosen fields of each frame to pick a member link.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="port-channel load-balance">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as HashMethod)}
            className={selectClass}
          >
            {METHODS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Member links">
          <select value={links} onChange={(e) => setLinks(Number(e.target.value))} className={selectClass}>
            {[2, 3, 4].map((x) => (
              <option key={x} value={x}>
                {x} × 1 Gb/s
              </option>
            ))}
          </select>
        </Field>
      </div>
      <ul className="mt-3 flex flex-col gap-1.5" aria-label="Flows per member link">
        {dist.map((count, i) => (
          <li key={i} className="flex items-center gap-2 text-xs">
            <span className="w-16 shrink-0 font-mono text-muted">Gi1/0/{i + 1}</span>
            <span className="h-3 flex-1 rounded-sm bg-surface-2">
              <span
                className="block h-3 rounded-sm"
                style={{ width: `${(count / max) * 100}%`, background: LINK_COLOURS[i] }}
              />
            </span>
            <span className="w-16 shrink-0 text-right font-mono text-text">
              {count} flow{count === 1 ? '' : 's'}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 overflow-x-auto" tabIndex={0}>
        <table className="w-full text-left font-mono text-xs">
          <thead className="text-faint">
            <tr>
              <th className="py-0.5 pr-3 font-normal">Flow</th>
              <th className="py-0.5 pr-3 font-normal">Source</th>
              <th className="py-0.5 pr-3 font-normal">Destination</th>
              <th className="py-0.5 font-normal">Link</th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE_FLOWS.map((f) => {
              const ip = method.includes('ip');
              return (
                <tr key={f.name} className="border-t border-border">
                  <td className="py-0.5 pr-3 text-muted">{f.name}</td>
                  <td className="py-0.5 pr-3">{ip ? f.srcIp : f.srcMac}</td>
                  <td className="py-0.5 pr-3">{ip ? f.dstIp : f.dstMac}</td>
                  <td className="py-0.5">Gi1/0/{memberOf(f, method, links) + 1}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">
        Illustrative hash: the low 3 bits of the chosen fields (XORed for src-dst) pick one of 8 buckets,
        dealt out to the links in turn — so 3 links split 3:3:2. Real switches hash more fields, but the
        lesson holds: one flow always uses one link, so a single big transfer never gets more than 1 Gb/s.
      </p>
    </ExplainerFrame>
  );
}
