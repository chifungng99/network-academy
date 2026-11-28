/**
 * Configuration management, as an Ansible-style control node does it:
 *   - A router's running configuration is summarised as a few "facts" — the settings a
 *     configuration standard cares about (logging host and level, NTP server, VTY transport).
 *     The logging settings are the real ones the syslog engine uses, so drift has consequences.
 *   - A playbook run compares each target's facts with the desired state and reports per device:
 *     ok (already compliant) or changed (with a diff). In check mode nothing is applied.
 *     Running it again when everything is compliant changes nothing: idempotence.
 *   - Someone can also change a router by hand, which is how drift usually starts.
 * The SSH sessions between the control node and the devices are not modelled as packets.
 */
import type { SimContext } from '../core/simulator';
import { SYSLOG_SEVERITY } from '../pdu/types';
import type { DeviceSpec, RouterState, StateChange } from '../core/types';
import { printLine } from './host-ip';

/** The configuration lines each fact stands for, in show running-config style. */
export const FACT_LINE: Record<string, (v: string) => string> = {
  'logging host': (v) => (v === '(none)' ? 'no logging host' : `logging host ${v}`),
  'logging trap': (v) => `logging trap ${v}`,
  'ntp server': (v) => (v === '(none)' ? 'no ntp server' : `ntp server ${v}`),
  'transport input': (v) => `line vty 0 4 / transport input ${v}`,
};

/** A router's running-configuration facts as they stand now. */
export function configFacts(ctx: SimContext, d: DeviceSpec): Record<string, string> {
  const live = d.kind === 'router' ? ctx.state<RouterState>(d.id).runningConfig : undefined;
  if (live) return live;
  return specFacts(d);
}

/** Facts read from a device's configuration (the scenario's starting point). */
export function specFacts(d: DeviceSpec): Record<string, string> {
  return {
    'logging host': d.logging?.host ?? '(none)',
    'logging trap': SYSLOG_SEVERITY[d.logging?.trapLevel ?? 6]!,
    'ntp server': d.mgmt?.ntpServer ?? '(none)',
    'transport input': d.mgmt?.transportInput ?? 'all',
  };
}

/** Writes facts back into the run's copy of the device, so behaviours (syslog) see the change. */
function apply(ctx: SimContext, d: DeviceSpec, facts: Record<string, string>) {
  const host = facts['logging host'];
  const trap = SYSLOG_SEVERITY.indexOf(facts['logging trap'] as (typeof SYSLOG_SEVERITY)[number]);
  ctx.configure(d.id, {
    logging: { host: host && host !== '(none)' ? host : undefined, trapLevel: trap >= 0 ? trap : 6 },
    mgmt: {
      ntpServer: facts['ntp server'] && facts['ntp server'] !== '(none)' ? facts['ntp server'] : undefined,
      transportInput: facts['transport input'] as NonNullable<DeviceSpec['mgmt']>['transportInput'],
    },
  });
  const s = ctx.state<RouterState>(d.id);
  ctx.setState(d.id, { ...s, runningConfig: facts });
}

const WHY: Record<string, string> = {
  'logging host': 'without it, the router’s log messages never leave the router',
  'logging trap': 'the level decides which messages reach the syslog server',
  'ntp server': 'a wrong time source breaks log correlation and certificate checks',
  'transport input': 'Telnet sends passwords in clear text; the standard is SSH only',
};

export function ansibleRun(
  ctx: SimContext,
  ctrl: DeviceSpec,
  playbook: string,
  targets: string[],
  desired: Record<string, string>,
  check: boolean,
) {
  printLine(ctx, ctrl, `$ ansible-playbook ${playbook}.yml${check ? ' --check --diff' : ' --diff'}`);
  printLine(ctx, ctrl, `PLAY [Enforce the management standard] ***`);
  printLine(ctx, ctrl, `TASK [cisco.ios.ios_config: management lines] ***`);
  const recap: string[] = [];
  for (const id of targets) {
    const d = ctx.device(id);
    const before = configFacts(ctx, d);
    const diff = Object.entries(desired).filter(([k, v]) => before[k] !== v);
    if (diff.length && !check) apply(ctx, d, { ...before, ...desired });
    printLine(ctx, ctrl, `${diff.length ? 'changed' : 'ok'}: [${d.label}]`);
    for (const [k, v] of diff) {
      printLine(ctx, ctrl, `  - ${FACT_LINE[k]!(before[k]!)}`);
      printLine(ctx, ctrl, `  + ${FACT_LINE[k]!(v)}`);
    }
    recap.push(`${d.label.padEnd(8)}: ok=1    changed=${diff.length ? 1 : 0}    unreachable=0    failed=0`);
    const changes: StateChange[] = check
      ? []
      : diff.map(([k, v]) => ({
          device: d.id,
          table: 'config',
          op: 'update',
          key: k,
          before: before[k],
          after: v,
        }));
    ctx.step({
      device: ctrl.id,
      kind: 'automation',
      layer: 7,
      summary: diff.length
        ? `${ctrl.label}: ${d.label} ${check ? 'would change' : 'changed'} — ${diff.map(([k]) => k).join(', ')}`
        : `${ctrl.label}: ${d.label} is ok — already matches the standard`,
      decision: {
        rule: diff.length ? (check ? 'ansible-would-change' : 'ansible-changed') : 'ansible-ok',
        detail: diff.length
          ? `The control node logs in to ${d.label} (over SSH), reads its running configuration and compares it with the desired state in the playbook. ${diff
              .map(
                ([k, v]) =>
                  `${k}: “${before[k]}” should be “${v}” (${WHY[k] ?? 'it differs from the standard'})`,
              )
              .join(
                '; ',
              )}. ${check ? 'This is a check run (--check): nothing is changed, only reported — a safe way to measure drift.' : `It pushes just those ${diff.length === 1 ? 'line' : 'lines'} — nothing else on the device is touched.`}`
          : `${d.label}’s running configuration already matches every setting in the playbook, so nothing is sent. That is idempotence: running the same playbook again is safe, and only makes changes where the device has drifted.`,
        data: { changed: diff.length },
      },
      changes,
    });
  }
  printLine(ctx, ctrl, 'PLAY RECAP ***');
  for (const r of recap) printLine(ctx, ctrl, r);
  const changed = recap.filter((r) => /changed=1/.test(r)).length;
  ctx.step({
    device: ctrl.id,
    kind: 'automation',
    layer: 7,
    summary: `${ctrl.label}: play recap — ${changed} of ${targets.length} device${targets.length === 1 ? '' : 's'} ${check ? 'would change' : 'changed'}`,
    decision: {
      rule: 'ansible-recap',
      detail: `The recap is the run's report: per device, the tasks that were ok and those that ${check ? 'would have' : ''} changed something. Kept from scheduled runs, it is a record of drift over time — which devices keep changing, and when.`,
    },
  });
}

/** A person changes a router by hand. */
export function manualChange(
  ctx: SimContext,
  d: DeviceSpec,
  facts: Record<string, string>,
  who?: string,
  why?: string,
) {
  const before = configFacts(ctx, d);
  const after = { ...before, ...facts };
  apply(ctx, d, after);
  const diff = Object.keys(facts).filter((k) => before[k] !== facts[k]);
  ctx.step({
    device: d.id,
    kind: 'automation',
    layer: 7,
    summary: `${who ?? 'An engineer'} changes ${d.label} by hand: ${diff.map((k) => FACT_LINE[k]!(facts[k]!)).join('; ')}`,
    decision: {
      rule: 'manual-change',
      detail: `${why ? `${why} ` : ''}A change typed straight into the CLI, outside the change process and the automation. The device now differs from the standard — this is how configuration drift begins: a quick fix, never reverted, invisible until someone compares.`,
    },
    changes: diff.map((k) => ({
      device: d.id,
      table: 'config',
      op: 'update',
      key: k,
      before: before[k],
      after: facts[k],
    })),
  });
}
