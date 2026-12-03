import { ln, row, type Case } from '../types';

const RULES = [
  [
    '1',
    'Allow-Web-In',
    'Internet',
    'DMZ-Web (203.0.113.10)',
    'HTTPS',
    'Allow',
    'Yes',
    '1,204,331',
    '2026-11-29',
  ],
  [
    '2',
    'Allow-Mail-In',
    'Internet',
    'DMZ-Mail (203.0.113.25)',
    'SMTP',
    'Allow',
    'Yes',
    '88,410',
    '2026-11-29',
  ],
  ['3', 'Temp-Vendor', '198.51.100.0/24', 'Any', 'Any', 'Allow', 'No', '0', '2019-06-14'],
  ['4', 'Staff-Out', 'Staff-LAN', 'Any', 'Web (HTTP, HTTPS)', 'Allow', 'No', '9,872,005', '2026-11-29'],
  ['5', 'Block-Social', 'Staff-LAN', 'Social-Media-Sites', 'HTTPS', 'Deny', 'Yes', '0', 'Never'],
  ['6', 'Admin-Any', 'IT-Admins', 'Any', 'Any', 'Allow', 'No', '51,220', '2026-11-28'],
  [
    '7',
    'Web-to-DB',
    'DMZ-Web (203.0.113.10)',
    'DB-01 (10.60.30.40)',
    'TCP 1433',
    'Allow',
    'Yes',
    '310,447',
    '2026-11-29',
  ],
  ['8', 'Legacy-Access', 'Any', 'FS-01 (10.60.30.15)', 'Svc-Legacy', 'Allow', 'No', '4,019', '2026-11-27'],
  [
    '9',
    'ICMP-Internal',
    'Internal-Nets',
    'Internal-Nets',
    'ICMP echo',
    'Allow',
    'No',
    '22,118',
    '2026-11-29',
  ],
  ['10', 'Default-Deny', 'Any', 'Any', 'Any', 'Deny', 'No', '2,551,980', '2026-11-29'],
];

const OBJECTS = [
  [
    'Svc-Legacy',
    'Service group',
    'TCP 21 (FTP), TCP 23 (Telnet), TCP 445 (SMB), TCP 3389 (RDP), UDP 161 (SNMP)',
  ],
  ['Web', 'Service group', 'TCP 80, TCP 443'],
  ['Staff-LAN', 'Network', '10.60.10.0/24'],
  ['IT-Admins', 'Network', '10.60.99.0/27'],
  ['Internal-Nets', 'Network', '10.60.0.0/16'],
  ['Social-Media-Sites', 'URL category', 'Vendor-maintained category'],
];

const NOTES = [
  'Rule changes are requested by email to the network team.',
  'The rulebase has never had a formal review.',
  'Firewall logs are kept on the firewall for 7 days.',
  'Rule 3 was added for a vendor upgrade project.',
  'The web server needs its database; nothing else in the DMZ talks inside.',
];

const r = (n: string) => row(RULES, n);
const o = (n: string) => row(OBJECTS, n);
const n = (t: string) => ln(NOTES, t);

export const firewallReview: Case = {
  id: 'firewall-review',
  number: 2,
  title: 'Firewall rule review',
  summary:
    'A ten-rule perimeter firewall with years of history. Find the rules that are stale, shadowed, too broad or unlogged, and the process gap behind them.',
  client: 'Larkspur Health Partners (fictional), a clinic group preparing for an ISO/IEC 27001 audit',
  brief:
    'You’ve been asked for a firewall rule review before the certification audit. The network team exported the perimeter firewall’s rulebase with 90-day hit counts, the address and service objects it uses, and answered a few questions about how rules are managed.',
  scope: ['Perimeter firewall FW-01: rulebase, objects and rule-management process'],
  task: 'Flag the rules, objects and notes that show a weakness. Not every broad-looking rule is a problem: check what each one is for.',
  artefacts: [
    {
      id: 'rules',
      title: 'FW-01 rulebase (evaluated top down)',
      kind: 'table',
      description: 'Exported from the firewall’s management console. Hits are for the last 90 days.',
      columns: ['#', 'Name', 'Source', 'Destination', 'Service', 'Action', 'Log', 'Hits (90 d)', 'Last hit'],
      rows: RULES,
    },
    {
      id: 'objects',
      title: 'Objects used by the rules',
      kind: 'table',
      description: 'Address and service objects referenced in the rulebase.',
      columns: ['Object', 'Type', 'Contains'],
      rows: OBJECTS,
    },
    {
      id: 'notes',
      title: 'Answers from the network team',
      kind: 'text',
      description: 'From your interview with the network lead.',
      lines: NOTES,
    },
  ],
  findings: [
    {
      id: 'temp-vendor',
      title: 'Stale “temporary” rule allows a vendor network full access',
      severity: 'High',
      evidence: [
        { artefact: 'rules', lines: [r('3')] },
        { artefact: 'notes', lines: [n('Rule 3 was added for a vendor upgrade project.')] },
      ],
      observation:
        'Rule 3, Temp-Vendor, allows any traffic from 198.51.100.0/24 to any destination. It was added for a 2019 project, hasn’t matched any traffic in the last 90 days, and its last hit was in June 2019.',
      risk: 'Anyone who controls an address in that range (the vendor, or whoever holds it now) can reach every system behind the firewall on every port.',
      recommendation:
        'Remove rule 3. Require an expiry date on temporary rules, and review rules with no hits in 90 days for removal.',
      frameworks: [
        'ISO/IEC 27001:2022 A.8.20 Networks security',
        'PCI DSS v4.0.1 1.2.7',
        'CIS Controls v8.1 4.2',
      ],
    },
    {
      id: 'shadowed',
      title: 'Block-Social is shadowed and never matches',
      severity: 'Medium',
      evidence: [{ artefact: 'rules', lines: [r('4'), r('5')] }],
      observation:
        'Rule 4 allows staff all web traffic to any destination. Rule 5, which denies social media, comes after it, so rule 4 always matches first. Rule 5 has 0 hits.',
      risk: 'A control the organisation believes is enforced isn’t. Shadowed rules also hide intent and make the rulebase harder to reason about.',
      recommendation:
        'Move rule 5 above rule 4, then confirm it starts to match. Use a rule-analysis tool, or the hit counts, to find other shadowed rules.',
      frameworks: ['PCI DSS v4.0.1 1.2.7', 'CIS Controls v8.1 4.2'],
    },
    {
      id: 'admin-any',
      title: 'Administrators have unrestricted access to everything',
      severity: 'Medium',
      evidence: [{ artefact: 'rules', lines: [r('6')] }],
      observation: 'Rule 6 allows the IT-Admins subnet any service to any destination, internal or external.',
      risk: 'A compromised admin workstation becomes a route to every system, which is exactly what attackers look for. Unrestricted rules also make it impossible to tell legitimate admin traffic from abuse.',
      recommendation:
        'Replace rule 6 with rules for the management protocols and destinations administrators need (for example SSH and HTTPS to management interfaces), ideally from a hardened jump host.',
      frameworks: ['ISO/IEC 27001:2022 A.8.20', 'NIST CSF 2.0 PR.AA-05', 'CIS Controls v8.1 12.8'],
    },
    {
      id: 'legacy',
      title: 'Insecure legacy services allowed from anywhere to the file server',
      severity: 'High',
      evidence: [
        { artefact: 'rules', lines: [r('8')] },
        { artefact: 'objects', lines: [o('Svc-Legacy')] },
      ],
      observation:
        'Rule 8 allows any source to reach FS-01 on the Svc-Legacy group: FTP, Telnet, SMB, RDP and SNMP. The source is “Any”, which includes the internet.',
      risk: 'Cleartext protocols (FTP, Telnet, SNMPv2c) expose credentials, and SMB and RDP exposed to the internet are a leading cause of ransomware incidents.',
      recommendation:
        'Remove rule 8. Allow only the services the file server needs, from the internal networks that need them, and never SMB or RDP from the internet.',
      frameworks: ['ISO/IEC 27001:2022 A.8.20, A.8.21', 'PCI DSS v4.0.1 1.3.1', 'CIS Controls v8.1 4.2, 4.8'],
    },
    {
      id: 'no-log',
      title: 'Denied traffic isn’t logged, and logs are kept for only 7 days',
      severity: 'Medium',
      evidence: [
        { artefact: 'rules', lines: [r('10')] },
        { artefact: 'notes', lines: [n('Firewall logs are kept on the firewall for 7 days.')] },
      ],
      observation:
        'The default-deny rule, which drops 2.5 million connections in 90 days, has logging off. The firewall keeps its logs locally for 7 days.',
      risk: 'Scans, attacks and misconfigurations that the firewall blocks leave no record, and an incident discovered after a week can’t be investigated.',
      recommendation:
        'Log the default-deny rule (with rate limiting if volume is a concern), send firewall logs to a central log server or SIEM, and keep them for at least 12 months.',
      frameworks: [
        'ISO/IEC 27001:2022 A.8.15 Logging',
        'NIST CSF 2.0 DE.CM-01',
        'CIS Controls v8.1 8.2, 8.10',
      ],
    },
    {
      id: 'no-review',
      title: 'No formal rule review or change control',
      severity: 'Medium',
      evidence: [
        {
          artefact: 'notes',
          lines: [
            n('Rule changes are requested by email to the network team.'),
            n('The rulebase has never had a formal review.'),
          ],
        },
      ],
      observation:
        'Rule changes are requested informally by email, and the rulebase has never been reviewed.',
      risk: 'This is the root cause of the other findings: rules accumulate, nobody owns them, and nothing removes them.',
      recommendation:
        'Introduce change control for firewall rules (owner, business reason, expiry for temporary rules) and review the rulebase at least every six months.',
      frameworks: ['PCI DSS v4.0.1 1.2.2, 1.2.7', 'ISO/IEC 27001:2022 A.8.9, A.8.32'],
    },
  ],
  decoys: [
    {
      evidence: { artefact: 'rules', lines: [r('1'), r('2')] },
      why: 'Publishing a web server on HTTPS and a mail server on SMTP to the internet is their job. These rules are specific (one host, one service) and logged.',
    },
    {
      evidence: { artefact: 'rules', lines: [r('7')] },
      why: 'The web server needs its database, and this rule allows exactly that: one source, one destination, one port, logged.',
    },
    {
      evidence: { artefact: 'rules', lines: [r('9')] },
      why: 'Allowing ping between internal networks helps troubleshooting and is generally accepted. It doesn’t reach the internet.',
    },
    {
      evidence: { artefact: 'objects', lines: [o('Social-Media-Sites')] },
      why: 'A vendor-maintained URL category is normal; the problem is rule 5’s position, not the object.',
    },
  ],
  takeaway:
    'A rule review is about intent, not just syntax. For each rule ask: what is it for, who owns it, is it still used (hit counts), is it as narrow as it can be, and is it reachable at all (shadowing)? Process findings explain why the technical ones exist.',
  topics: ['15-firewalls/rule-design', '15-firewalls/packet-filtering', '15-firewalls/acl-config'],
};
