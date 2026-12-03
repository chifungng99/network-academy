import { row, type Case } from '../types';

const SG = [
  ['web-sg', 'Inbound', 'TCP 443', '0.0.0.0/0', 'Public website'],
  ['web-sg', 'Inbound', 'TCP 22', '0.0.0.0/0', 'Admin SSH'],
  ['app-sg', 'Inbound', 'TCP 8080', 'web-sg', 'From web tier'],
  ['app-sg', 'Inbound', 'TCP 3389', '0.0.0.0/0', 'Vendor support (temp)'],
  ['db-sg', 'Inbound', 'TCP 5432', 'app-sg', 'From app tier'],
  ['db-sg', 'Inbound', 'TCP 5432', '10.0.0.0/8', 'Reporting'],
  ['all-sg', 'Outbound', 'All', '0.0.0.0/0', 'Default'],
].map((r, i) => [String(i + 1), ...r]);

const STORAGE = [
  ['web-assets', 'Public read', 'Site images and CSS'],
  ['customer-exports', 'Public read', 'Nightly CSV exports of customer orders'],
  ['app-backups', 'Private; reached through a VPC endpoint', 'Database backups'],
];

const LOGGING = [
  ['VPC flow logs (prod-vpc)', 'Disabled'],
  ['Management API audit log', 'Enabled, 90 days, in the same account'],
  ['Load balancer access logs', 'Enabled'],
  ['Storage access logging (customer-exports)', 'Disabled'],
];

const g = (n: string) => row(SG, n);
const b = (name: string) => row(STORAGE, name);
const l = (name: string) => row(LOGGING, name);

export const cloudAssessment: Case = {
  id: 'cloud-assessment',
  number: 4,
  title: 'Cloud security assessment',
  summary:
    'A three-tier web application in one cloud network. Read the security groups, storage settings and logging, and find what is open to the whole internet.',
  client: 'Quillmark Retail (fictional), an online shop moving off its old hosting',
  brief:
    'Quillmark moved its shop to a public cloud six months ago. Before peak season, they want an independent review of the network exposure. You have exports of the security groups, the storage containers, and the logging settings for the production account. The architecture: web servers in a public subnet, app and database servers in private subnets.',
  scope: ['Production cloud account: security groups, storage, logging'],
  task: 'Flag the rules, containers and settings that create real exposure. A rule open to 0.0.0.0/0 isn’t automatically wrong: it depends on what it’s for.',
  artefacts: [
    {
      id: 'sg',
      title: 'Security group rules',
      kind: 'table',
      description: 'Exported from the production account. Security groups are stateful.',
      columns: ['#', 'Group', 'Direction', 'Protocol and port', 'Source or destination', 'Description'],
      rows: SG,
    },
    {
      id: 'storage',
      title: 'Storage containers',
      kind: 'table',
      description: 'Object storage in the production account.',
      columns: ['Container', 'Access', 'Contents'],
      rows: STORAGE,
    },
    {
      id: 'logging',
      title: 'Logging settings',
      kind: 'table',
      description: 'From the account’s logging and monitoring configuration.',
      columns: ['Log', 'Status'],
      rows: LOGGING,
    },
  ],
  findings: [
    {
      id: 'rdp-open',
      title: 'RDP open to the internet on the application tier',
      severity: 'High',
      evidence: [{ artefact: 'sg', lines: [g('4')] }],
      observation:
        'app-sg allows TCP 3389 (RDP) from 0.0.0.0/0, described as temporary vendor support. If any app server has a public address or is published, RDP is exposed to the whole internet.',
      risk: 'Internet-exposed RDP is constantly scanned and brute-forced, and is a leading initial-access route for ransomware. It also bypasses the intended web → app → database flow.',
      recommendation:
        'Remove the rule. Give vendors access through a bastion or session-manager service with MFA, time-limited, and logged.',
      frameworks: ['NIST CSF 2.0 PR.IR-01', 'CIS Controls v8.1 4.4, 12.2', 'ISO/IEC 27001:2022 A.8.20'],
    },
    {
      id: 'ssh-open',
      title: 'SSH open to the internet on the web tier',
      severity: 'High',
      evidence: [{ artefact: 'sg', lines: [g('2')] }],
      observation: 'web-sg allows TCP 22 (SSH) from 0.0.0.0/0 for administration.',
      risk: 'The web servers, which are public by design, also expose their administration service to every attacker on the internet. Weak or reused keys, or an SSH vulnerability, give direct shell access.',
      recommendation:
        'Remove the rule and administer through a bastion host or the provider’s session manager; if SSH must stay, restrict the source to the company’s fixed addresses and require key-based authentication.',
      frameworks: ['NIST CSF 2.0 PR.IR-01', 'CIS Controls v8.1 12.2', 'ISO/IEC 27001:2022 A.8.20'],
    },
    {
      id: 'public-exports',
      title: 'Customer order exports in a publicly readable container',
      severity: 'High',
      evidence: [
        { artefact: 'storage', lines: [b('customer-exports')] },
        { artefact: 'logging', lines: [l('Storage access logging (customer-exports)')] },
      ],
      observation:
        'customer-exports, which holds nightly CSV exports of customer orders, allows public read. Access logging for it is off.',
      risk: 'Anyone who finds or guesses the container name can download customer personal data, and there’s no record of whether they have. This is likely a notifiable data breach if accessed.',
      recommendation:
        'Make the container private immediately and block public access at the account level. Reach it through a private endpoint, turn on access logging, and investigate whether it has been accessed.',
      frameworks: ['ISO/IEC 27001:2022 A.8.3, A.8.12', 'NIST CSF 2.0 PR.DS-01', 'CIS Controls v8.1 3.3'],
    },
    {
      id: 'db-broad',
      title: 'Database reachable from all internal address space',
      severity: 'Medium',
      evidence: [{ artefact: 'sg', lines: [g('6')] }],
      observation:
        'db-sg allows TCP 5432 from 10.0.0.0/8 “for reporting”, in addition to the app tier. That range covers every private address the company might use, including any VPN or peered network.',
      risk: 'The database is reachable from far more systems than need it, so any compromised internal host can attempt to log in to it.',
      recommendation:
        'Replace 10.0.0.0/8 with the reporting server’s security group (or its specific address), so only the systems that need the database can reach it.',
      frameworks: ['ISO/IEC 27001:2022 A.8.22', 'CIS Controls v8.1 3.3, 13.4'],
    },
    {
      id: 'no-flow-logs',
      title: 'VPC flow logs disabled',
      severity: 'Medium',
      evidence: [{ artefact: 'logging', lines: [l('VPC flow logs (prod-vpc)')] }],
      observation: 'Flow logs are off for the production network.',
      risk: 'Without flow logs there is no record of which addresses talked to which, so an intrusion, data theft or scanning can’t be detected or investigated.',
      recommendation:
        'Enable flow logs for the production network (at least rejected traffic, ideally all), sent to a separate logging account with appropriate retention.',
      frameworks: [
        'ISO/IEC 27001:2022 A.8.15, A.8.16',
        'NIST CSF 2.0 DE.CM-01',
        'CIS Controls v8.1 8.2, 13.6',
      ],
    },
    {
      id: 'audit-same-account',
      title: 'Audit logs kept briefly, in the account they audit',
      severity: 'Low',
      evidence: [{ artefact: 'logging', lines: [l('Management API audit log')] }],
      observation:
        'The management API audit log is on, but it’s kept for 90 days in the production account itself.',
      risk: 'An attacker with administrative access to the account can delete the evidence of what they did, and incidents discovered after three months can’t be traced.',
      recommendation:
        'Send audit logs to a separate, locked-down logging account with longer retention (12 months is a common baseline) and alerts on changes to logging.',
      frameworks: ['ISO/IEC 27001:2022 A.8.15', 'CIS Controls v8.1 8.9, 8.10'],
    },
  ],
  decoys: [
    {
      evidence: { artefact: 'sg', lines: [g('1')] },
      why: 'A public website must accept HTTPS from anyone. 0.0.0.0/0 on port 443 for the web tier is the design, not a finding.',
    },
    {
      evidence: { artefact: 'sg', lines: [g('3'), g('5')] },
      why: 'Referencing another security group as the source is best practice: only members of web-sg reach the app tier, and only app-sg reaches the database.',
    },
    {
      evidence: { artefact: 'sg', lines: [g('7')] },
      why: 'Allow-all outbound is the provider’s default. Restricting egress is worth recommending as hardening, but it isn’t the exposure this review is about.',
    },
    {
      evidence: { artefact: 'storage', lines: [b('web-assets')] },
      why: 'Public images and stylesheets for a public website are meant to be public.',
    },
    {
      evidence: { artefact: 'storage', lines: [b('app-backups')] },
      why: 'Private storage reached through a VPC endpoint never touches the internet. This is what good looks like.',
    },
    {
      evidence: { artefact: 'logging', lines: [l('Load balancer access logs')] },
      why: 'Load balancer access logs are on, which is good.',
    },
  ],
  takeaway:
    '0.0.0.0/0 is only a finding when the service behind it isn’t meant for the public. Ask what each rule is for, prefer security-group references to address ranges, and check storage and logging: in the cloud, data exposure is often a setting, not a network path.',
  topics: ['21-cloud/cloud-filtering', '21-cloud/private-endpoints', '21-cloud/vpc-vnet'],
};
