import { ln, type Case } from '../types';

const CONFIG = [
  'hostname DIST-SW1',
  'enable password Summer2021',
  'username netadmin privilege 15 secret 9 $9$8Qv1example$hashedvalueexample',
  '!',
  'interface Vlan99',
  ' description Management',
  ' ip address 10.30.99.2 255.255.255.0',
  'interface Vlan10',
  ' description Staff',
  ' ip address 10.30.10.1 255.255.255.0',
  '!',
  'ip http server',
  'no ip http secure-server',
  'ip ssh version 2',
  '!',
  'snmp-server community public RO',
  'snmp-server community private RW',
  'snmp-server location Comms room 2',
  '!',
  'logging host 10.30.99.50',
  'ntp server 10.30.99.10',
  '!',
  'line con 0',
  ' login local',
  'line vty 0 15',
  ' password netops',
  ' login',
  ' transport input telnet ssh',
];

const SCAN = [
  ['10.30.10.1', 'TCP 22', 'open', 'SSH-2.0-Cisco-1.25'],
  ['10.30.10.1', 'TCP 23', 'open', 'Telnet: “User Access Verification”'],
  ['10.30.10.1', 'TCP 80', 'open', 'HTTP: device web interface login page'],
  ['10.30.10.1', 'UDP 161', 'open', 'SNMP: community “public” accepted, sysDescr returned'],
  ['10.30.10.1', 'TCP 443', 'closed', ''],
];

const NOTES = [
  'All network engineers share the vty password.',
  'There is no RADIUS or TACACS+ server.',
  'Switch configs are backed up manually “when we remember”.',
  'Engineers manage switches from their normal laptops on the staff VLAN.',
];

const c = (t: string) => ln(CONFIG, t);
const s = (port: string) => {
  const i = SCAN.findIndex((r) => r[1] === port);
  if (i < 0) throw new Error(`No scan row for ${port}`);
  return i + 1;
};
const n = (t: string) => ln(NOTES, t);

export const managementPlane: Case = {
  id: 'management-plane',
  number: 3,
  title: 'Exposed management plane',
  summary:
    'A distribution switch you can log in to from any staff desk, over Telnet, with a shared password. Find every way the management plane is exposed.',
  client: 'Brightwater Council (fictional), a local authority’s corporate network',
  brief:
    'The council asked for a review of how network devices are managed, after an internal audit noted that “anyone could probably log in to the switches”. You have DIST-SW1’s configuration, an authorised scan of the switch from a desk on the staff VLAN, and notes from the network team.',
  scope: ['Distribution switch DIST-SW1: configuration and management access', 'Scan from the staff VLAN'],
  task: 'Flag the configuration lines, scan results and notes that expose the management plane. Some management settings here are good practice: leave those alone.',
  artefacts: [
    {
      id: 'config',
      title: 'DIST-SW1 configuration (extract)',
      kind: 'text',
      description: 'From `show running-config`, supplied by the network team.',
      lines: CONFIG,
    },
    {
      id: 'scan',
      title: 'Scan of DIST-SW1 from the staff VLAN',
      kind: 'table',
      description: 'Your authorised scan from a laptop at a staff desk (10.30.10.88).',
      columns: ['Target', 'Port', 'State', 'What answered'],
      rows: SCAN,
    },
    {
      id: 'notes',
      title: 'Notes from the network team',
      kind: 'text',
      description: 'From your interview with the network lead.',
      lines: NOTES,
    },
  ],
  findings: [
    {
      id: 'reachable',
      title: 'Device management is reachable from every staff desk',
      severity: 'High',
      evidence: [
        { artefact: 'scan', lines: [s('TCP 22'), s('TCP 23'), s('TCP 80')] },
        {
          artefact: 'notes',
          lines: [n('Engineers manage switches from their normal laptops on the staff VLAN.')],
        },
      ],
      observation:
        'SSH, Telnet and the web interface all answer on the switch’s staff-VLAN address (10.30.10.1). The vty lines have no access-class, and there is no dedicated management network in use: engineers manage switches from their everyday laptops.',
      risk: 'Every staff device, and anyone who compromises one, can attempt to log in to network infrastructure. A phished laptop becomes a path to reconfigure the network.',
      recommendation:
        'Restrict management to a dedicated management VLAN or jump host: apply an access-class to the vty lines permitting only that source, and administer from hardened admin workstations.',
      frameworks: ['ISO/IEC 27001:2022 A.8.20', 'CIS Controls v8.1 12.8', 'NIST CSF 2.0 PR.IR-01'],
    },
    {
      id: 'telnet',
      title: 'Telnet enabled for remote management',
      severity: 'High',
      evidence: [
        { artefact: 'config', lines: [c('transport input telnet ssh')] },
        { artefact: 'scan', lines: [s('TCP 23')] },
      ],
      observation: 'The vty lines accept Telnet as well as SSH, and Telnet answers from the staff VLAN.',
      risk: 'Telnet sends usernames, passwords and every command in cleartext. Anyone able to capture traffic on the path can take over the switch.',
      recommendation: 'Set `transport input ssh` on all vty lines and confirm Telnet no longer answers.',
      frameworks: ['CIS Controls v8.1 4.6', 'PCI DSS v4.0.1 2.2.7', 'ISO/IEC 27001:2022 A.8.5'],
    },
    {
      id: 'snmp',
      title: 'SNMPv2c with default communities, including read-write',
      severity: 'High',
      evidence: [
        {
          artefact: 'config',
          lines: [c('snmp-server community public RO'), c('snmp-server community private RW')],
        },
        { artefact: 'scan', lines: [s('UDP 161')] },
      ],
      observation:
        'SNMP uses the well-known communities “public” (read-only) and “private” (read-write), with no ACL, and answered the scan from the staff VLAN.',
      risk: 'Anyone can read the switch’s configuration details and, with the read-write community, change its configuration. Community strings also travel in cleartext.',
      recommendation:
        'Remove both communities. Use SNMPv3 with authentication and encryption, restricted by ACL to the monitoring server.',
      frameworks: ['CIS Controls v8.1 4.7', 'PCI DSS v4.0.1 2.2.2', 'ISO/IEC 27001:2022 A.8.9'],
    },
    {
      id: 'http',
      title: 'Unencrypted web management interface',
      severity: 'Medium',
      evidence: [
        { artefact: 'config', lines: [c('ip http server'), c('no ip http secure-server')] },
        { artefact: 'scan', lines: [s('TCP 80')] },
      ],
      observation:
        'The HTTP management interface is on and HTTPS is off; the login page answers from the staff VLAN.',
      risk: 'Credentials entered on the web interface travel in cleartext, and the interface adds attack surface the team doesn’t use.',
      recommendation:
        '`no ip http server`. If web management is needed, use HTTPS only, restricted to the management network.',
      frameworks: ['CIS Controls v8.1 4.6, 4.8', 'PCI DSS v4.0.1 2.2.7'],
    },
    {
      id: 'shared-creds',
      title: 'Shared password, no individual accounts or AAA',
      severity: 'High',
      evidence: [
        { artefact: 'config', lines: [c('password netops'), c('login')] },
        {
          artefact: 'notes',
          lines: [
            n('All network engineers share the vty password.'),
            n('There is no RADIUS or TACACS+ server.'),
          ],
        },
      ],
      observation:
        'The vty lines use a single line password shared by every engineer (`login`, not `login local`), and there is no AAA server.',
      risk: 'No change can be traced to a person, leavers keep access until the password changes, and a weak shared password is easily guessed or leaked.',
      recommendation:
        'Use individual accounts through AAA (TACACS+ or RADIUS) with a local fallback account, `login local` or AAA on the vty lines, and multi-factor authentication for administrative access where possible.',
      frameworks: ['ISO/IEC 27001:2022 A.8.5', 'NIST CSF 2.0 PR.AA-01', 'CIS Controls v8.1 5.2, 6.5'],
    },
    {
      id: 'enable-password',
      title: 'Enable password stored in cleartext',
      severity: 'Medium',
      evidence: [{ artefact: 'config', lines: [c('enable password Summer2021')] }],
      observation:
        '`enable password` is used instead of `enable secret`, so the privileged-mode password is stored in cleartext in the configuration, and it’s a guessable season-and-year password.',
      risk: 'Anyone who sees a configuration backup or a printout learns the privileged password.',
      recommendation:
        'Replace it with `enable secret` using a strong hashing algorithm (type 8 or 9) and a strong password.',
      frameworks: ['CIS Controls v8.1 4.7, 5.2', 'PCI DSS v4.0.1 8.3.2'],
    },
    {
      id: 'backups',
      title: 'Configuration backups are ad hoc',
      severity: 'Low',
      evidence: [
        { artefact: 'notes', lines: [n('Switch configs are backed up manually “when we remember”.')] },
      ],
      observation: 'Switch configurations are backed up manually and irregularly.',
      risk: 'After a failure or a bad change, there may be no recent configuration to restore, and unauthorised changes can’t be detected by comparison.',
      recommendation:
        'Back up configurations automatically after every change and nightly, and compare them with the approved baseline to detect drift (Module 20).',
      frameworks: ['ISO/IEC 27001:2022 A.8.9, A.8.13', 'NIST CSF 2.0 PR.PS-01'],
    },
  ],
  decoys: [
    {
      evidence: {
        artefact: 'config',
        lines: [c('username netadmin privilege 15 secret 9 $9$8Qv1example$hashedvalueexample')],
      },
      why: 'A local account with a type 9 (scrypt) secret is good practice, as a fallback when AAA is unavailable. The problem is that the vty lines don’t use it.',
    },
    {
      evidence: { artefact: 'config', lines: [c('ip ssh version 2')] },
      why: 'Forcing SSH version 2 is correct. SSH itself isn’t the issue; who can reach it is.',
    },
    {
      evidence: { artefact: 'config', lines: [c('logging host 10.30.99.50'), c('ntp server 10.30.99.10')] },
      why: 'Central logging and NTP on the management network are both good practice: logs with accurate timestamps are what incident responders need.',
    },
    {
      evidence: { artefact: 'config', lines: [c('login local')] },
      why: 'The console uses local accounts, which is correct. It’s the vty lines that use the shared password.',
    },
    {
      evidence: { artefact: 'scan', lines: [s('TCP 443')] },
      why: 'A closed HTTPS port is just consistent with the configuration (the secure server is off). Nothing is exposed there.',
    },
  ],
  takeaway:
    'The management plane is the keys to the network. Check four things on every device: who can reach it (access-class, management network), how they connect (SSH only), who they are (individual accounts, AAA, MFA) and what else listens (SNMP, HTTP).',
  topics: [
    '16-secure-access/aaa',
    '13-app-protocols/ssh',
    '13-app-protocols/snmp-syslog',
    '17-threats-monitoring/misconfigurations',
  ],
};
