import { ln, type Case } from '../types';

const CONFIG = [
  'hostname VPN-GW1',
  'aaa new-model',
  'aaa authentication login VPN-USERS group radius',
  'aaa authorization network VPN-GROUPS local',
  'radius server NPS1',
  ' address ipv4 10.70.20.5 auth-port 1812 acct-port 1813',
  '!',
  'crypto isakmp policy 10',
  ' encr 3des',
  ' hash sha',
  ' authentication pre-share',
  ' group 2',
  'crypto isakmp client configuration group STAFF',
  ' key RemoteAccess2020',
  ' dns 10.70.20.10',
  ' pool VPN-POOL',
  ' acl SPLIT-TUNNEL',
  '!',
  'ip access-list extended SPLIT-TUNNEL',
  ' permit ip 10.70.0.0 0.0.255.255 any',
  '!',
  'crypto ipsec transform-set TS esp-3des esp-sha-hmac',
  'ip local pool VPN-POOL 10.70.200.10 10.70.200.250',
  'logging host 10.70.20.50',
];

const NOTES = [
  'About 300 staff and 40 contractors use the VPN, all in the same group (STAFF).',
  'The group key has not changed since 2020; it is printed in the onboarding guide.',
  'Users sign in with their normal Windows password.',
  'Contractors connect from their own laptops; we don’t manage those devices.',
  'The VPN gateway’s software was last updated in March 2023. Three vendor security advisories for it are outstanding.',
  'Only traffic for 10.70.0.0/16 goes through the VPN; internet traffic goes direct.',
  'VPN connections are logged to the central log server.',
];

const c = (t: string) => ln(CONFIG, t);
const n = (t: string) => ln(NOTES, t);

export const remoteAccess: Case = {
  id: 'remote-access',
  number: 5,
  title: 'Remote access VPN',
  summary:
    'A remote-access VPN that has worked unchanged since 2020. Review its configuration and how it’s used, and find what an attacker on the internet would target first.',
  client: 'Ashcombe Engineering (fictional), 340 remote users across staff and contractors',
  brief:
    'Ashcombe’s cyber insurer has asked for evidence that remote access is secure. You have the VPN gateway’s configuration and the IT team’s answers about how remote access is used and maintained.',
  scope: ['Remote-access VPN gateway VPN-GW1: configuration, authentication, maintenance'],
  task: 'Flag the configuration lines and notes that show real weaknesses. Some design choices here are reasonable: leave them unless the context makes them a problem.',
  artefacts: [
    {
      id: 'config',
      title: 'VPN-GW1 configuration (extract)',
      kind: 'text',
      description: 'The remote-access parts of `show running-config` (an IKEv1 group-based VPN).',
      lines: CONFIG,
    },
    {
      id: 'notes',
      title: 'How remote access is used',
      kind: 'text',
      description: 'From your interview with the IT manager.',
      lines: NOTES,
    },
  ],
  findings: [
    {
      id: 'no-mfa',
      title: 'No multi-factor authentication for remote access',
      severity: 'High',
      evidence: [
        { artefact: 'config', lines: [c('aaa authentication login VPN-USERS group radius')] },
        { artefact: 'notes', lines: [n('Users sign in with their normal Windows password.')] },
      ],
      observation:
        'VPN users authenticate with their Windows password alone, checked by RADIUS. There is no second factor.',
      risk: 'A password obtained by phishing, reuse or guessing gives an attacker a connection inside the network from anywhere in the world. This is one of the most common initial-access routes in real incidents.',
      recommendation:
        'Require MFA for all remote access, preferably phishing-resistant (FIDO2 security keys or certificate plus device check); most RADIUS servers can add a second factor.',
      frameworks: [
        'ACSC Essential Eight: multi-factor authentication',
        'PCI DSS v4.0.1 8.4.3',
        'CIS Controls v8.1 6.4',
        'NIST CSF 2.0 PR.AA-03',
      ],
    },
    {
      id: 'group-psk',
      title: 'One widely known group key for all users',
      severity: 'High',
      evidence: [
        { artefact: 'config', lines: [c('key RemoteAccess2020')] },
        {
          artefact: 'notes',
          lines: [
            n('About 300 staff and 40 contractors use the VPN, all in the same group (STAFF).'),
            n('The group key has not changed since 2020; it is printed in the onboarding guide.'),
          ],
        },
      ],
      observation:
        'All 340 users share one IKEv1 pre-shared group key, unchanged since 2020 and printed in the onboarding guide.',
      risk: 'Anyone with the key, including former staff and contractors, can impersonate the VPN gateway to users (an on-path attack that can capture their passwords). With IKEv1 aggressive mode, the key can also be cracked offline from a captured exchange.',
      recommendation:
        'Move to IKEv2 (or an SSL/TLS VPN) with certificate-based gateway authentication and per-user authentication; retire the group key.',
      frameworks: ['ISO/IEC 27001:2022 A.8.5, A.5.17', 'CIS Controls v8.1 12.7'],
    },
    {
      id: 'weak-crypto',
      title: 'Legacy IKEv1 with deprecated cryptography',
      severity: 'Medium',
      evidence: [
        {
          artefact: 'config',
          lines: [
            c('encr 3des'),
            c('hash sha'),
            c('group 2'),
            c('crypto ipsec transform-set TS esp-3des esp-sha-hmac'),
          ],
        },
      ],
      observation:
        'IKE phase 1 uses 3DES, SHA-1 and Diffie-Hellman group 2 (1024-bit); IPsec uses 3DES with HMAC-SHA1.',
      risk: '3DES and 1024-bit Diffie-Hellman are deprecated and below current minimums, and IKEv1 itself is obsolete. Weak parameters undermine the confidentiality of all remote-access traffic.',
      recommendation:
        'Use IKEv2 with AES-GCM (or AES-CBC with SHA-256 or better) and Diffie-Hellman group 19, 20 or 21 (elliptic curve), as current vendor and national guidance recommends.',
      frameworks: [
        'ISO/IEC 27001:2022 A.8.24',
        'PCI DSS v4.0.1 4.2.1',
        'ACSC ISM: Guidelines for Cryptography',
      ],
    },
    {
      id: 'unpatched',
      title: 'Internet-facing VPN gateway is unpatched',
      severity: 'High',
      evidence: [
        {
          artefact: 'notes',
          lines: [
            n(
              'The VPN gateway’s software was last updated in March 2023. Three vendor security advisories for it are outstanding.',
            ),
          ],
        },
      ],
      observation:
        'The gateway hasn’t been updated since March 2023, and three vendor advisories are outstanding.',
      risk: 'VPN gateways are among the most targeted devices on the internet: published vulnerabilities in them are often exploited within days, without needing any password.',
      recommendation:
        'Patch the gateway now, then treat internet-facing devices as the highest patching priority (critical fixes within 48 hours when exploits exist).',
      frameworks: [
        'ACSC Essential Eight: patch applications',
        'CIS Controls v8.1 7.3, 7.4',
        'ISO/IEC 27001:2022 A.8.8',
      ],
    },
    {
      id: 'unmanaged',
      title: 'Unmanaged contractor devices get the same access as staff',
      severity: 'Medium',
      evidence: [
        {
          artefact: 'notes',
          lines: [n('Contractors connect from their own laptops; we don’t manage those devices.')],
        },
      ],
      observation:
        'Contractors connect from laptops the company doesn’t manage, into the same group as staff, with access to all of 10.70.0.0/16.',
      risk: 'A malware-infected contractor laptop is connected straight into the internal network, with nothing checking its health and nothing limiting what it can reach.',
      recommendation:
        'Put contractors in their own group with access only to the systems they need, and check device posture before connecting (or provide them with managed devices or a virtual desktop).',
      frameworks: ['ISO/IEC 27001:2022 A.8.22', 'CIS Controls v8.1 12.7', 'NIST CSF 2.0 PR.AA-05'],
    },
  ],
  decoys: [
    {
      evidence: {
        artefact: 'config',
        lines: [c('acl SPLIT-TUNNEL'), c('permit ip 10.70.0.0 0.0.255.255 any')],
      },
      why: 'Split tunnelling is a design choice, not automatically a flaw: sending only internal traffic through the VPN is common and saves bandwidth, as long as the devices are managed and protected on their own. The real issue here is the unmanaged contractor laptops, not the tunnel policy.',
    },
    {
      evidence: {
        artefact: 'notes',
        lines: [n('Only traffic for 10.70.0.0/16 goes through the VPN; internet traffic goes direct.')],
      },
      why: 'This describes the split-tunnel design, which is acceptable with managed devices. See the contractor finding for where it becomes a risk.',
    },
    {
      evidence: {
        artefact: 'config',
        lines: [c('logging host 10.70.20.50'), c('ip local pool VPN-POOL 10.70.200.10 10.70.200.250')],
      },
      why: 'Logging to a central server and giving VPN clients their own address pool are both good practice: the pool makes VPN users easy to identify and filter.',
    },
    {
      evidence: { artefact: 'notes', lines: [n('VPN connections are logged to the central log server.')] },
      why: 'Central logging of VPN sessions is what you want to see.',
    },
  ],
  takeaway:
    'For remote access, check in this order: is it patched, does it need MFA, how is the gateway authenticated, what crypto does it use, and what can each kind of user reach once connected. The first two cause most real breaches.',
  topics: ['16-secure-access/vpn-types', '16-secure-access/ipsec', '16-secure-access/aaa'],
};
