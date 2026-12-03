import { ln, row, type Case } from '../types';

const CORE = [
  'hostname CORE1',
  'ip routing',
  '!',
  'vlan 10',
  ' name STAFF',
  'vlan 20',
  ' name FINANCE',
  'vlan 30',
  ' name SERVERS',
  'vlan 40',
  ' name PRINTERS',
  'vlan 50',
  ' name GUEST',
  '!',
  'ip access-list extended INTER-VLAN',
  ' remark allow internal traffic between departments',
  ' permit ip any any',
  'ip access-list extended GUEST-IN',
  ' permit udp any any eq bootps',
  ' deny ip any 10.20.0.0 0.0.255.255',
  ' permit ip any any',
  '!',
  'interface Vlan10',
  ' ip address 10.20.10.1 255.255.255.0',
  ' ip access-group INTER-VLAN in',
  'interface Vlan20',
  ' ip address 10.20.20.1 255.255.255.0',
  ' ip access-group INTER-VLAN in',
  'interface Vlan30',
  ' ip address 10.20.30.1 255.255.255.0',
  'interface Vlan40',
  ' ip address 10.20.40.1 255.255.255.0',
  'interface Vlan50',
  ' ip address 10.20.50.1 255.255.255.0',
  ' ip access-group GUEST-IN in',
  '!',
  'spanning-tree mode rapid-pvst',
  'ip dhcp pool GUEST',
  ' network 10.20.50.0 255.255.255.0',
  ' dns-server 198.51.100.53',
];

const NOTES = [
  'Each department has its own VLAN and subnet in 10.20.0.0/16.',
  'Finance (VLAN 20) is isolated from the rest of the network.',
  'Guests are on VLAN 50 and can only reach the internet.',
  'The ACLs on the SVIs control traffic between VLANs.',
  'Printers are shared by all departments.',
  'We have no network diagram yet; it’s on the list.',
];

const TESTS = [
  ['Finance file server', '10.20.20.15', 'TCP 445 (SMB)', 'Open'],
  ['Finance PC', '10.20.20.101', 'TCP 3389 (RDP)', 'Open'],
  ['Accounts database', '10.20.30.40', 'TCP 1433 (SQL Server)', 'Open'],
  ['Intranet server', '10.20.30.10', 'TCP 443 (HTTPS)', 'Open'],
  ['Printer', '10.20.40.21', 'TCP 9100 (printing)', 'Open'],
  ['Guest client', '10.20.50.77', 'ICMP echo', 'No reply'],
];

const c = (t: string, nth = 1) => ln(CORE, t, nth);
const n = (t: string) => ln(NOTES, t);
const t = (first: string) => row(TESTS, first);

export const weAreSegmented: Case = {
  id: 'were-segmented',
  number: 1,
  title: '“We’re segmented”',
  summary:
    'Five VLANs, one core switch, and a client who believes finance is isolated. Read the config and the test results, and find out whether VLANs alone are segmentation.',
  client: 'Fernhill Freight (fictional), a 200-person logistics firm with one head office',
  brief:
    'The IT manager says: “Every department has its own VLAN, so finance is isolated from everyone else.” The finance director wants that confirmed before an audit. You have the core switch configuration, the IT manager’s description of the network, and the results of a reachability test you ran from a staff laptop with written permission.',
  scope: ['Head-office LAN: core switch CORE1 and its VLANs', 'Reachability from the staff VLAN'],
  task: 'Flag every line or row that shows a real weakness. Leave alone anything that only looks alarming. When you’re done, submit to compare with the model findings.',
  artefacts: [
    {
      id: 'core',
      title: 'CORE1 configuration (extract)',
      kind: 'text',
      description: 'From `show running-config` on the core multilayer switch, collected by the IT manager.',
      lines: CORE,
    },
    {
      id: 'notes',
      title: 'IT manager’s description',
      kind: 'text',
      description: 'Written answers to your pre-engagement questionnaire.',
      lines: NOTES,
    },
    {
      id: 'tests',
      title: 'Reachability tests from a staff laptop (VLAN 10)',
      kind: 'table',
      description:
        'Run by you, with written authorisation, using Test-NetConnection from a laptop in VLAN 10 (10.20.10.57).',
      columns: ['Target', 'Address', 'Port', 'Result'],
      rows: TESTS,
    },
  ],
  findings: [
    {
      id: 'any-any',
      title: 'Inter-VLAN ACL permits all traffic: the VLANs aren’t segmented',
      severity: 'High',
      evidence: [
        {
          artefact: 'core',
          lines: [
            c('ip access-list extended INTER-VLAN'),
            c('permit ip any any'),
            c('ip access-group INTER-VLAN in'),
            c('ip access-group INTER-VLAN in', 2),
          ],
        },
        {
          artefact: 'notes',
          lines: [
            n('Finance (VLAN 20) is isolated from the rest of the network.'),
            n('The ACLs on the SVIs control traffic between VLANs.'),
          ],
        },
      ],
      observation:
        'The ACL applied to the staff and finance SVIs, INTER-VLAN, contains a single rule: `permit ip any any`. The server and printer SVIs have no ACL at all. CORE1 routes between every internal VLAN without restriction.',
      risk: 'Any device in any internal VLAN can reach any other. Malware on one staff laptop can reach finance PCs, file servers and the accounts database directly. The control the business believes it has does not exist.',
      recommendation:
        'Define the flows each VLAN needs (for example, staff → intranet on 443; finance → accounts database on 1433) and replace INTER-VLAN with per-VLAN inbound ACLs that permit only those and deny the rest, with logging on the final deny. Consider a firewall between the user VLANs and the server VLAN. Re-run the reachability tests to prove it.',
      frameworks: [
        'ISO/IEC 27001:2022 A.8.22 Segregation of networks',
        'NIST CSF 2.0 PR.IR-01',
        'CIS Controls v8.1 12.2, 13.4',
      ],
    },
    {
      id: 'finance-reachable',
      title: 'Finance systems reachable from the staff VLAN',
      severity: 'High',
      evidence: [
        { artefact: 'tests', lines: [t('Finance file server'), t('Finance PC'), t('Accounts database')] },
      ],
      observation:
        'From a staff laptop, SMB on the finance file server, RDP on a finance PC and SQL Server on the accounts database all answered.',
      risk: 'Sensitive financial data and the systems that process payments are exposed to every staff device, and to anyone who compromises one. RDP and SMB are common routes for ransomware to spread.',
      recommendation:
        'Restrict access to finance systems to the finance VLAN and the specific application servers that need it. Block RDP and SMB between user VLANs entirely.',
      frameworks: ['ISO/IEC 27001:2022 A.8.22, A.8.20', 'CIS Controls v8.1 13.4'],
    },
    {
      id: 'no-diagram',
      title: 'No network diagram or documented flow matrix',
      severity: 'Low',
      evidence: [{ artefact: 'notes', lines: [n('We have no network diagram yet; it’s on the list.')] }],
      observation:
        'The organisation has no network diagram, and no record of which traffic should flow between VLANs.',
      risk: 'Without a documented design, nobody can tell whether the network matches the intent, and changes (like the any-any rule) go unnoticed.',
      recommendation:
        'Produce logical and physical diagrams and a flow matrix (source VLAN, destination, port, business reason), and keep them up to date through change management.',
      frameworks: ['CIS Controls v8.1 12.4', 'ISO/IEC 27001:2022 A.8.20'],
    },
  ],
  decoys: [
    {
      evidence: {
        artefact: 'core',
        lines: [
          c('ip access-list extended GUEST-IN'),
          c('permit udp any any eq bootps'),
          c('deny ip any 10.20.0.0 0.0.255.255'),
          c('permit ip any any', 2),
          c('ip access-group GUEST-IN in'),
        ],
      },
      why: 'GUEST-IN is correct: it lets DHCP in, denies the whole internal range, then allows the internet. The guest VLAN is genuinely separated.',
    },
    {
      evidence: { artefact: 'core', lines: [c('dns-server 198.51.100.53')] },
      why: 'Guests using an external DNS server is normal and desirable: it keeps them away from internal name servers.',
    },
    {
      evidence: { artefact: 'core', lines: [c('spanning-tree mode rapid-pvst')] },
      why: 'Rapid PVST+ is the recommended spanning-tree mode on Cisco switches.',
    },
    {
      evidence: { artefact: 'tests', lines: [t('Intranet server')] },
      why: 'Staff are meant to reach the intranet on HTTPS. Not every open port is a finding: compare each one with what the business needs.',
    },
    {
      evidence: { artefact: 'tests', lines: [t('Printer')] },
      why: 'Printers are shared by all departments, so staff reaching a printer’s print port is expected. (Printer management interfaces would be a different matter.)',
    },
    {
      evidence: { artefact: 'tests', lines: [t('Guest client')] },
      why: 'No reply is the guest separation working. The staff VLAN’s ACL let the ping out, but GUEST-IN dropped the reply on its way back into the core: ACLs are stateless, so the return traffic is checked like any other packet.',
    },
  ],
  takeaway:
    'VLANs separate broadcast domains; they don’t restrict traffic. A router or Layer 3 switch joins them back together unless something filters between them. Always test from the network’s point of view, not the diagram’s.',
  topics: ['15-firewalls/segmentation', '09-routing/inter-vlan', '15-firewalls/acl-config'],
};
