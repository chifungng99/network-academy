import { defineScenario } from '@/engine';
import { automationLab } from './topologies/automation-lab';

/** The management standard, as the playbook's desired state. */
export const STANDARD = {
  'logging host': '10.0.99.50',
  'logging trap': 'informational',
  'ntp server': '10.0.99.123',
  'transport input': 'ssh',
};

const run = (at: number, check = false) => ({
  at,
  device: 'CTRL',
  action: {
    type: 'ansible-run' as const,
    playbook: 'mgmt-standard',
    targets: ['R1', 'R2'],
    desired: STANDARD,
    check,
  },
});
const fail = (at: number, link: string) => ({
  at,
  device: 'R1',
  action: { type: 'link-down' as const, link },
});
const handEdit = {
  at: 3500,
  device: 'R2',
  action: {
    type: 'set-config' as const,
    facts: { 'transport input': 'telnet ssh' },
    who: 'An engineer',
    why: 'To troubleshoot from an old jump host that only has Telnet, an engineer enables it on R2’s VTY lines — and forgets to switch it back.',
  },
};

/** Module 20 flagship: configuration drift, found by a check run and fixed by an idempotent playbook. */
export const configDrift = defineScenario({
  id: 'config-drift',
  title: 'Configuration drift and an idempotent playbook',
  summary:
    'Two routers should match one management standard. A check run finds that R1 has drifted; a link failure on R1 then goes unreported. The playbook fixes R1, the next failure reaches the SIEM — and when someone enables Telnet on R2 by hand, the next run puts it back and leaves R1 alone.',
  defaultLabel: 'Default: check, apply, and a later run after a manual change',
  topology: automationLab,
  actions: [run(0, true), fail(1000, 'L1'), run(2000), fail(3000, 'L2'), handEdit, run(4000)],
  untilMs: 5_000,
  assumptions: [
    'The standard (the playbook’s desired state): logging host 10.0.99.50, logging trap informational, ntp server 10.0.99.123, and SSH only on the VTY lines. Only these settings are managed; everything else on the routers is left alone.',
    'The control node reaches each router over SSH. Those sessions aren’t drawn as packets here — the SSH lesson in Module 13 shows what they look like.',
    'The logging settings are real in the simulator: they decide whether a router’s log messages reach SIEM1. NTP and VTY transport are shown in the running configuration but have no other effect in these scenarios.',
  ],
  narration: [
    {
      exceptVariants: ['no-automation'],
      match: { kind: 'automation', device: 'CTRL', rule: 'ansible-would-change' },
      title: 'Measure first: a check run',
      body: '`ansible-playbook --check --diff` logs in to each router, reads the running configuration and compares it with the desired state — without changing anything. R1 has drifted on three settings: no logging host, an old NTP server, and Telnet allowed. R2 matches. Check mode is how you measure drift safely, and a good first step before any change.',
    },
    {
      exceptVariants: ['check-only', 'no-automation'],
      match: { kind: 'app', device: 'R1', rule: 'syslog-local' },
      title: 'Drift has consequences',
      body: 'A link on R1 goes down. R1 logs it — but with no logging host, the messages stay in its local buffer. SIEM1 never hears about the outage. The drifted setting wasn’t cosmetic.',
    },
    {
      variants: ['default'],
      match: { kind: 'automation', device: 'CTRL', rule: 'ansible-changed', nth: 1 },
      title: 'Apply: only what differs',
      body: 'The real run pushes exactly the three lines R1 is missing — nothing else on the device is touched, and R2 is left alone because it already complies. Open R1’s device tables to see the running configuration change.',
    },
    {
      variants: ['default'],
      match: { kind: 'app', device: 'R1', rule: 'syslog-sent' },
      title: 'Now the SIEM hears',
      body: 'The second link failure on R1 is logged and sent to 10.0.99.50. Same router, same event — the difference is one configuration line, applied consistently.',
    },
    {
      match: { kind: 'automation', device: 'R2', rule: 'manual-change' },
      title: 'How drift begins',
      body: 'An engineer enables Telnet on R2 for a quick troubleshooting session and forgets to switch it back. No change request, no record — R2 now quietly breaks the standard. Multiply this by hundreds of devices and years, and you have the typical network.',
    },
    {
      variants: ['default'],
      match: { kind: 'automation', device: 'CTRL', rule: 'ansible-ok', nth: 3 },
      title: 'Idempotent',
      body: 'Running the same playbook again changes nothing on R1: it already matches, so the run reports **ok** and sends nothing. That property — **idempotence** — is what makes it safe to run automation on a schedule.',
    },
    {
      variants: ['default'],
      match: { kind: 'automation', device: 'CTRL', rule: 'ansible-changed', nth: 2 },
      title: 'Drift corrected',
      body: 'The same run finds the hand edit on R2 and puts SSH-only back. Scheduled runs turn the standard from a document into something enforced — and their reports show who has been changing things by hand.',
    },
    {
      variants: ['check-only'],
      match: { kind: 'app', device: 'R1', rule: 'syslog-local', nth: 2 },
      title: 'Reported, never fixed',
      body: 'Every run was a check run, so the drift was reported three times — and R1 still has no logging host. The second failure goes unseen too. Measuring is only half of configuration management.',
    },
    {
      variants: ['no-automation'],
      match: { kind: 'app', device: 'R1', rule: 'syslog-local', nth: 2 },
      title: 'Nobody notices',
      body: 'Without automation or audits, R1’s missing logging host and R2’s Telnet stay unnoticed — until an incident investigation finds there are no logs to investigate.',
    },
  ],
  checkpoints: [
    {
      id: 'check-mode',
      exceptVariants: ['no-automation'],
      match: { kind: 'automation', device: 'CTRL', rule: 'ansible-would-change' },
      prompt: 'This run uses --check. What happens to R1’s configuration?',
      options: [
        { id: 'nothing', label: 'Nothing — the differences are only reported' },
        { id: 'changed', label: 'The three lines are changed' },
        { id: 'backup', label: 'It is replaced with a backup' },
      ],
      answer: () => 'nothing',
      explanation:
        'Check mode (a dry run) reports what would change. Combined with --diff it shows the exact lines.',
    },
    {
      id: 'idempotent',
      variants: ['default'],
      match: { kind: 'automation', device: 'R2', rule: 'manual-change' },
      prompt: 'Someone has just changed R2 by hand. When the playbook runs again, what will it do to R1?',
      options: [
        { id: 'ok', label: 'Nothing — R1 already matches, so it reports ok' },
        { id: 'reapply', label: 'Push the three lines to R1 again' },
        { id: 'revert', label: 'Undo the earlier change on R1' },
      ],
      answer: () => 'ok',
      explanation:
        'Idempotent automation compares the desired state with the current state and changes only what differs. R1 is compliant, so it is left alone; only R2 is changed.',
    },
    {
      id: 'why-syslog',
      exceptVariants: ['check-only', 'no-automation'],
      match: { kind: 'app', device: 'R1', rule: 'syslog-local' },
      prompt: 'R1’s link went down. Why doesn’t SIEM1 receive the log message?',
      options: [
        { id: 'nohost', label: 'R1 has no logging host configured' },
        { id: 'route', label: 'R1 has no route to SIEM1' },
        { id: 'level', label: 'The message is below the trap level' },
      ],
      answer: () => 'nohost',
      explanation:
        'The drifted configuration is missing logging host 10.0.99.50, so messages stay in R1’s local buffer.',
    },
  ],
  variants: [
    {
      id: 'check-only',
      label: 'Only ever run in check mode',
      description: 'Every run uses --check: drift is reported but never fixed.',
      actions: [run(0, true), fail(1000, 'L1'), run(2000, true), fail(3000, 'L2'), handEdit, run(4000, true)],
    },
    {
      id: 'no-automation',
      label: 'No automation',
      description: 'Nobody runs the playbook: the drift is never noticed.',
      actions: [fail(1000, 'L1'), fail(3000, 'L2'), handEdit],
    },
  ],
});
