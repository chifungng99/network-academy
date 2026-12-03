import { ln, row, type Case } from '../types';

const SCOPE = [
  'Cardholder data environment (CDE): VLAN 100, 10.90.100.0/24 — the payment application (10.90.100.10) and card database (10.90.100.20).',
  'Out of scope: staff (10.90.10.0/24), guest Wi-Fi (10.90.60.0/24), backup (10.90.40.0/24), IT administration (10.90.99.0/27).',
  'Only the IT jump host, 10.90.99.10, may connect to the CDE: RDP, with MFA.',
  'Firewall FW-CDE filters all traffic into and out of VLAN 100.',
  'Segmentation was last tested: never. This is the first test.',
];

const RULES = [
  ['1', 'Staff-LAN', 'CDE-DB (10.90.100.20)', 'TCP 1433', 'Allow', 'Finance reports (legacy)'],
  [
    '2',
    'IT-Admin-Net (10.90.99.0/27)',
    'CDE (10.90.100.0/24)',
    'TCP 3389',
    'Allow',
    'Admin access via jump host',
  ],
  ['3', 'Backup-Net (10.90.40.0/24)', 'CDE (10.90.100.0/24)', 'Any', 'Allow', 'Backups'],
  ['4', 'Any', 'CDE (10.90.100.0/24)', 'Any', 'Deny', 'Default'],
];

const SCAN = [
  ['Staff (10.90.10.57)', '10.90.100.10', 'TCP 443', 'Filtered'],
  ['Staff (10.90.10.57)', '10.90.100.20', 'TCP 1433', 'Open'],
  ['Guest Wi-Fi (10.90.60.31)', '10.90.100.0/24', 'All TCP and UDP ports', 'Filtered'],
  ['Backup (10.90.40.12)', '10.90.100.20', 'All TCP ports', 'Open: 22, 445, 1433, 3389'],
  ['IT jump host (10.90.99.10)', '10.90.100.10', 'TCP 3389', 'Open'],
  ['IT admin laptop (10.90.99.15)', '10.90.100.10', 'TCP 3389', 'Open'],
  ['Staff (10.90.10.57)', '10.90.100.1 (FW-CDE interface)', 'ICMP echo', 'Reply'],
].map((r, i) => [String(i + 1), ...r]);

const s = (t: string) => ln(SCOPE, t);
const r = (n: string) => row(RULES, n);
const x = (n: string) => row(SCAN, n);

export const pciSegmentation: Case = {
  id: 'pci-segmentation',
  number: 7,
  title: 'Segmentation test (PCI DSS)',
  summary:
    'Prove that nothing outside the cardholder data environment can reach it. Read the scan results from each network against the firewall rules, and decide what’s really in scope.',
  client: 'Mossgiel Hotels (fictional), a hotel group that takes card payments at its front desks',
  brief:
    'Mossgiel uses network segmentation to reduce the scope of its PCI DSS assessment. You’ve run the segmentation test: an authorised scan from a host in each out-of-scope network towards the CDE. You have the client’s scope definition, the CDE firewall’s rules, and the scan results.',
  scope: ['Segmentation between the CDE (VLAN 100) and every out-of-scope network'],
  task: 'Flag the scan results, rules and scope statements that show segmentation failing or the scope being wrong. Some results are the controls working: leave those alone.',
  artefacts: [
    {
      id: 'scope',
      title: 'Scope definition',
      kind: 'text',
      description: 'From the client’s PCI DSS scoping document.',
      lines: SCOPE,
    },
    {
      id: 'rules',
      title: 'FW-CDE rules (inbound to the CDE)',
      kind: 'table',
      description: 'Exported from the CDE firewall.',
      columns: ['#', 'Source', 'Destination', 'Service', 'Action', 'Comment'],
      rows: RULES,
    },
    {
      id: 'scan',
      title: 'Segmentation scan results',
      kind: 'table',
      description:
        'From a host in each network towards the CDE. “Filtered” means no response (dropped); “Open” means a service answered.',
      columns: ['#', 'From', 'Target', 'Ports tested', 'Result'],
      rows: SCAN,
    },
  ],
  findings: [
    {
      id: 'staff-db',
      title: 'The staff network can reach the card database: segmentation fails',
      severity: 'High',
      evidence: [
        { artefact: 'rules', lines: [r('1')] },
        { artefact: 'scan', lines: [x('2')] },
        {
          artefact: 'scope',
          lines: [
            s(
              'Out of scope: staff (10.90.10.0/24), guest Wi-Fi (10.90.60.0/24), backup (10.90.40.0/24), IT administration (10.90.99.0/27).',
            ),
          ],
        },
      ],
      observation:
        'Rule 1 allows the whole staff network to reach the card database on SQL Server (TCP 1433), and the scan from a staff PC confirmed it open. The comment says it’s for legacy finance reports.',
      risk: 'Every staff device can connect to the database holding cardholder data. The staff network therefore isn’t segmented from the CDE, so it’s in PCI DSS scope, and any compromised staff PC is one step from the card data.',
      recommendation:
        'Remove rule 1. If finance reports need card data, produce them inside the CDE or from a specific in-scope reporting server. Re-test, and until then treat the staff network as in scope.',
      frameworks: ['PCI DSS v4.0.1 1.3.1, 11.4.5', 'ISO/IEC 27001:2022 A.8.22'],
    },
    {
      id: 'backup-any',
      title: 'The backup network has unrestricted access to the CDE',
      severity: 'High',
      evidence: [
        { artefact: 'rules', lines: [r('3')] },
        { artefact: 'scan', lines: [x('4')] },
      ],
      observation:
        'Rule 3 allows the backup network any service into the CDE. From a backup server, SSH, SMB, SQL Server and RDP on the card database all answered.',
      risk: 'Backup systems that can connect to the CDE, and that hold copies of its data, are in scope themselves, and they’re rarely hardened to CDE standards. A compromised backup server has administrative paths into the CDE.',
      recommendation:
        'Restrict the rule to the backup agent’s port from the specific backup server, and bring that server (and its backups of card data) into scope with CDE-level controls; or back up the CDE from a backup system inside it.',
      frameworks: ['PCI DSS v4.0.1 1.3.1, 11.4.5', 'ISO/IEC 27001:2022 A.8.13, A.8.22'],
    },
    {
      id: 'admin-subnet',
      title: 'Admin access is allowed from the whole IT subnet, not only the jump host',
      severity: 'Medium',
      evidence: [
        { artefact: 'rules', lines: [r('2')] },
        { artefact: 'scan', lines: [x('6')] },
        {
          artefact: 'scope',
          lines: [s('Only the IT jump host, 10.90.99.10, may connect to the CDE: RDP, with MFA.')],
        },
      ],
      observation:
        'The scope document says only the jump host may connect to the CDE. Rule 2 allows the whole IT administration subnet, and RDP answered from an ordinary IT admin laptop.',
      risk: 'Admin laptops, which browse the web and read email, can connect directly to CDE systems, bypassing the jump host and its MFA. They’re also in scope as a result.',
      recommendation:
        'Change rule 2’s source to the jump host (10.90.99.10) only, and confirm with a re-test from an admin laptop.',
      frameworks: ['PCI DSS v4.0.1 1.3.1, 8.4.2', 'CIS Controls v8.1 12.8'],
    },
    {
      id: 'never-tested',
      title: 'Segmentation has never been tested before',
      severity: 'Medium',
      evidence: [
        { artefact: 'scope', lines: [s('Segmentation was last tested: never. This is the first test.')] },
      ],
      observation:
        'This is the first segmentation test, although segmentation has been used to reduce scope.',
      risk: 'The reduced scope has never been proven, and rule changes since it was designed (like rule 1) went unnoticed.',
      recommendation:
        'Test segmentation at least every 12 months and after any change to the segmentation controls (every six months for service providers), and make the test part of change management.',
      frameworks: ['PCI DSS v4.0.1 11.4.5, 11.4.6'],
    },
  ],
  decoys: [
    {
      evidence: { artefact: 'scan', lines: [x('1'), x('3')] },
      why: '“Filtered” in every direction is what a working segmentation control looks like: no response at all.',
    },
    {
      evidence: { artefact: 'scan', lines: [x('5')] },
      why: 'The jump host is the documented, MFA-protected route into the CDE. It’s in scope, by design, and this result is expected.',
    },
    {
      evidence: { artefact: 'scan', lines: [x('7')] },
      why: 'A reply from the firewall’s own interface isn’t access to a CDE system. It’s worth noting (the firewall could ignore pings from staff), but segmentation testing is about reaching the systems in the CDE.',
    },
    {
      evidence: { artefact: 'rules', lines: [r('4')] },
      why: 'A final deny-all rule is exactly right. The problem is the allow rules above it.',
    },
    {
      evidence: {
        artefact: 'scope',
        lines: [
          s('Firewall FW-CDE filters all traffic into and out of VLAN 100.'),
          s(
            'Cardholder data environment (CDE): VLAN 100, 10.90.100.0/24 — the payment application (10.90.100.10) and card database (10.90.100.20).',
          ),
        ],
      },
      why: 'A clearly defined CDE behind a dedicated firewall is a sound design. The findings are about the rules, not the architecture.',
    },
  ],
  takeaway:
    'Segmentation testing proves a negative: that nothing out of scope can reach the CDE. One open port from a network brings that network into scope. Read every “Open” against the rule that allowed it, and check the rules match what the scope document claims.',
  topics: ['15-firewalls/segmentation', '15-firewalls/dmz', '17-threats-monitoring/misconfigurations'],
};
