import { useState } from 'react';
import { cn } from '@/lib/cn';
import { ExplainerFrame, Field } from './ExplainerFrame';
import { DEFAULT_SETTINGS, FLOWS, HOSTS, SETTING_LABELS, walk, type WalkSettings } from './vpc-walk';

const selectClass = 'rounded-md border border-border bg-surface-2 px-2 py-1.5 text-sm';

/** Follow a request and its reply through route tables, NACLs, security groups and gateways. */
export function VpcPacketWalk() {
  const [flowId, setFlowId] = useState(FLOWS[0]!.id);
  const [settings, setSettings] = useState<WalkSettings>(DEFAULT_SETTINGS);
  const result = walk(flowId, settings);
  const keys = Object.keys(SETTING_LABELS) as (keyof WalkSettings)[];

  return (
    <ExplainerFrame
      title="VPC packet walk"
      hint="VPC 10.0.0.0/16 · peered VPC 10.1.0.0/16 · on premises 172.16.0.0/16"
      testId="vpc-walk"
    >
      <Field label="Connection">
        <select value={flowId} onChange={(e) => setFlowId(e.target.value)} className={selectClass}>
          {FLOWS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </Field>

      <fieldset className="mt-3">
        <legend className="text-xs text-faint">Configuration — untick one to break it</legend>
        <div className="mt-1 grid gap-1 sm:grid-cols-2">
          {keys.map((k) => (
            <label key={k} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={settings[k]}
                onChange={(e) => setSettings({ ...settings, [k]: e.target.checked })}
              />
              <span className="font-mono text-xs leading-5">{SETTING_LABELS[k]}</span>
            </label>
          ))}
        </div>
        <button
          type="button"
          className="mt-2 rounded-md border border-border bg-surface-2 px-2 py-1 text-xs hover:border-border-strong"
          onClick={() => setSettings(DEFAULT_SETTINGS)}
        >
          Reset configuration
        </button>
      </fieldset>

      <ol className="mt-4 space-y-1 text-sm" aria-label="Steps">
        {result.steps.map((s, i) => (
          <li
            key={i}
            className={cn(
              'grid grid-cols-[4.5rem_1fr] gap-2 rounded-md border px-2 py-1.5 sm:grid-cols-[4.5rem_11rem_1fr]',
              s.ok ? 'border-border' : 'border-bad text-bad',
            )}
          >
            <span className={cn('text-xs uppercase', s.leg === 'reply' ? 'text-l3' : 'text-faint')}>
              {s.leg}
            </span>
            <span className="font-mono text-xs sm:leading-5">{s.where}</span>
            <span className="col-span-2 sm:col-span-1">{s.text}</span>
          </li>
        ))}
      </ol>

      <p role="status" className="mt-3 text-sm text-muted">
        {result.outcome === 'ok'
          ? 'The connection works: the request and its reply both get through.'
          : result.outcome === 'request'
            ? 'The request never arrives, so the client gives up — a timeout, or a refusal if something answers.'
            : 'The request arrived, but the reply was dropped — from the client’s side it just times out. Missing return routes and stateless NACL rules cause exactly this.'}
      </p>

      <details className="mt-3 text-xs text-muted">
        <summary className="cursor-pointer">Addresses</summary>
        <ul className="mt-1 space-y-0.5 font-mono">
          {HOSTS.map((h) => (
            <li key={h.id}>
              {h.label}: {h.ip}
              {h.publicIp ? ` (public IP ${h.publicIp})` : ''}
            </li>
          ))}
          <li>NAT gateway: 10.0.1.5 (public IP 203.0.113.50)</li>
        </ul>
      </details>
    </ExplainerFrame>
  );
}
