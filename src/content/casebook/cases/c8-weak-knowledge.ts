import { ln, type Case } from '../types';

const CONFIG = [
  'hostname EDGE1',
  'interface GigabitEthernet0/0',
  ' description Internet',
  ' ip address 203.0.113.2 255.255.255.252',
  ' ip nat outside',
  ' ip access-group OUTSIDE-IN in',
  'interface GigabitEthernet0/1',
  ' description Inside LAN',
  ' ip address 10.40.1.1 255.255.255.0',
  ' ip nat inside',
  ' ip access-group INSIDE-OUT in',
  '!',
  'ip nat inside source list NAT-USERS interface GigabitEthernet0/0 overload',
  'ip nat inside source static tcp 10.40.1.20 3389 interface GigabitEthernet0/0 3389',
  '!',
  'ip access-list extended OUTSIDE-IN',
  ' permit tcp any any established',
  ' permit tcp any host 203.0.113.2 eq 3389',
  ' deny ip any any log',
  'ip access-list extended INSIDE-OUT',
  ' deny tcp any any eq smtp',
  ' permit ip any any',
  'ip access-list standard NAT-USERS',
  ' permit 10.40.1.0 0.0.0.255',
  '!',
  'access-list 30 permit 10.40.1.0 0.0.0.255',
  'line vty 0 4',
  ' access-class 30 in',
  ' transport input telnet',
];

const REPORT = [
  'Executive summary: the perimeter is well configured and presents a low risk overall.',
  'F1 (Low) — NAT hides every internal host from the internet, so inbound filtering needs no further work.',
  'F2 (High) — OUTSIDE-IN contains “permit tcp any any established”, which lets any internet host open a connection to any internal host.',
  'F3 (High) — INSIDE-OUT is applied inbound on the inside interface, so it filters traffic arriving from the internet; it fails to block inbound SMTP.',
  'F4 (Informational) — Telnet is used to manage the router, but access-class 30 limits it to the internal LAN, so the risk is negligible.',
  'Observation: OUTSIDE-IN ends with a deny that logs everything not explicitly permitted.',
  'Observation: NAT overload translates the internal LAN to the router’s public address.',
  'Observation: router management is limited to the internal LAN by access-list 30.',
  'Recommendation: replace OUTSIDE-IN with a stateful firewall policy (zone-based firewall or a dedicated firewall).',
];

const c = (t: string) => ln(CONFIG, t);
const d = (start: string) => {
  const i = REPORT.findIndex((l) => l.startsWith(start));
  if (i < 0) throw new Error(`No report line starting "${start}"`);
  return i + 1;
};

export const weakKnowledge: Case = {
  id: 'weak-knowledge-trap',
  number: 8,
  title: 'The weak-knowledge trap',
  summary:
    'A junior consultant’s draft report on an edge router. Some of its findings are wrong, and the worst risk isn’t in it at all. Review the draft against the configuration before it reaches the client.',
  client: 'Your own firm: a colleague’s draft for Tollgate Pharmacies (fictional)',
  brief:
    'A colleague reviewed the edge router of Tollgate Pharmacies, a small pharmacy chain, and wrote the draft below. You’re the reviewer. A report with false positives damages the firm’s credibility; a report that misses a real risk leaves the client exposed. You have the router’s configuration and the draft.',
  scope: ['Edge router EDGE1: configuration', 'The colleague’s draft report'],
  task: 'Flag every statement in the draft that’s technically wrong, and the configuration lines that prove it. Correct statements should stay.',
  artefacts: [
    {
      id: 'draft',
      title: 'Draft report (for review)',
      kind: 'text',
      description: 'Your colleague’s findings and observations, before peer review.',
      lines: REPORT,
    },
    {
      id: 'config',
      title: 'EDGE1 configuration',
      kind: 'text',
      description: 'The router configuration your colleague reviewed.',
      lines: CONFIG,
    },
  ],
  findings: [
    {
      id: 'missed-rdp',
      title: 'Missed: RDP on an internal server is published to the internet',
      severity: 'High',
      evidence: [
        { artefact: 'draft', lines: [d('F1 (Low)'), d('Executive summary')] },
        {
          artefact: 'config',
          lines: [
            c('ip nat inside source static tcp 10.40.1.20 3389 interface GigabitEthernet0/0 3389'),
            c('permit tcp any host 203.0.113.2 eq 3389'),
          ],
        },
      ],
      observation:
        'The draft says NAT hides every internal host. But a static NAT entry forwards TCP 3389 on the router’s public address to 10.40.1.20, and OUTSIDE-IN explicitly permits it: RDP on an internal server is reachable from the whole internet.',
      risk: 'The most serious exposure on the router, an internet-facing RDP service of the kind ransomware groups scan for constantly, is missing from the report, and the executive summary tells the client they’re at low risk.',
      recommendation:
        'Replace F1 with a High finding on the published RDP service (remove it; provide remote access through a VPN with MFA). Revise the executive summary. NAT is address translation, not a security control: always check for static entries.',
      frameworks: ['ISO/IEC 27001:2022 A.8.20', 'CIS Controls v8.1 4.4, 12.2'],
    },
    {
      id: 'established',
      title: 'False positive: “established” doesn’t let anyone open connections',
      severity: 'Medium',
      evidence: [
        { artefact: 'draft', lines: [d('F2 (High)')] },
        { artefact: 'config', lines: [c('permit tcp any any established')] },
      ],
      observation:
        'The draft says `permit tcp any any established` lets internet hosts open connections to internal hosts. It doesn’t: `established` matches only TCP segments with the ACK or RST flag set, so a connection request (a SYN without ACK) never matches. It does let crafted packets with ACK set through, because the router doesn’t track connections.',
      risk: 'Reported as High, this would be a false positive the client’s engineers can disprove in minutes, and it would undermine trust in every other finding.',
      recommendation:
        'Drop F2 as written. If anything, note as Low that the ACL approximates statefulness rather than tracking connections, and keep the existing recommendation for a stateful policy.',
      frameworks: [],
    },
    {
      id: 'direction',
      title: 'Wrong: the ACL direction is misread',
      severity: 'Medium',
      evidence: [
        { artefact: 'draft', lines: [d('F3 (High)')] },
        { artefact: 'config', lines: [c('ip access-group INSIDE-OUT in'), c('deny tcp any any eq smtp')] },
      ],
      observation:
        'The draft says INSIDE-OUT, applied inbound on the inside interface, filters traffic arriving from the internet. “In” on an interface means traffic entering the router through that interface: here, traffic from the LAN heading out. INSIDE-OUT blocks the LAN from sending SMTP to the internet, which is a sensible egress control (it stops infected PCs sending spam directly).',
      risk: 'A High finding about something that is actually good practice: a false positive that also suggests the reviewer doesn’t understand ACL direction.',
      recommendation: 'Delete F3. Optionally mention outbound SMTP blocking as a positive observation.',
      frameworks: [],
    },
    {
      id: 'telnet',
      title: 'Understated: Telnet management is a real risk, even internally',
      severity: 'Medium',
      evidence: [
        { artefact: 'draft', lines: [d('F4 (Informational)')] },
        { artefact: 'config', lines: [c('transport input telnet')] },
      ],
      observation:
        'The draft rates Telnet as informational because access-class limits it to the LAN. But the LAN is where users, and any malware on their PCs, are: Telnet sends the router’s login credentials in cleartext across it.',
      risk: 'Anyone who can capture traffic on the LAN, or who compromises one PC, can steal the router’s credentials and take over the perimeter.',
      recommendation:
        'Rate as Medium: enable SSH (`transport input ssh`), and restrict management to an admin host or VLAN rather than the whole LAN.',
      frameworks: ['CIS Controls v8.1 4.6', 'PCI DSS v4.0.1 2.2.7'],
    },
  ],
  decoys: [
    {
      evidence: { artefact: 'draft', lines: [d('Observation: OUTSIDE-IN ends')] },
      why: 'Correct: `deny ip any any log` drops and logs everything not permitted above it.',
    },
    {
      evidence: { artefact: 'draft', lines: [d('Observation: NAT overload')] },
      why: 'Correct: NAT-USERS covers the LAN, and overload translates it to Gi0/0’s address (PAT).',
    },
    {
      evidence: { artefact: 'draft', lines: [d('Observation: router management')] },
      why: 'Correct as a description: access-class 30 does limit the vty lines to the LAN. The error is in F4’s conclusion, not here.',
    },
    {
      evidence: { artefact: 'draft', lines: [d('Recommendation: replace OUTSIDE-IN')] },
      why: 'A sound recommendation: a stateful policy tracks connections properly instead of approximating with the established keyword.',
    },
    {
      evidence: { artefact: 'config', lines: [c('deny ip any any log'), c('access-class 30 in')] },
      why: 'Both are good practice: a logged final deny on the internet interface, and management restricted by source.',
    },
  ],
  takeaway:
    'Weak knowledge fails in both directions: false positives (established, ACL direction) cost credibility, and false reassurance (NAT as a security control) leaves real risk unreported. Peer review every finding against the evidence, and be most suspicious of the comfortable conclusions.',
  topics: ['14-nat/nat-security', '15-firewalls/stateful', '15-firewalls/acl-config', '13-app-protocols/ssh'],
};
