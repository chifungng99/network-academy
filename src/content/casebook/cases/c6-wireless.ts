import { ln, row, type Case } from '../types';

const WLANS = [
  ['KV-CORP', 'WPA2-Personal (PSK)', '10', 'Staff laptops and phones; contractors use it too'],
  ['KV-GUEST', 'Open, captive portal', '60', 'Visitors; client isolation on'],
  ['KV-CORP-NEW', 'WPA3-Enterprise (802.1X)', '10', 'Pilot with 15 IT staff'],
  ['KV-IOT', 'WPA2-Personal (PSK)', '70', 'Meeting-room displays and printers'],
];

const SVI = [
  'interface Vlan60',
  ' description Guest Wi-Fi',
  ' ip address 10.80.60.1 255.255.255.0',
  ' ip helper-address 10.80.30.5',
  'interface Vlan70',
  ' description IoT',
  ' ip address 10.80.70.1 255.255.255.0',
  ' ip access-group IOT-IN in',
  '!',
  'ip access-list extended IOT-IN',
  ' permit udp any host 10.80.30.5 eq bootps',
  ' deny ip any 10.80.0.0 0.0.255.255',
  ' permit ip any any',
];

const NOTES = [
  'The KV-CORP passphrase was set in 2021 and has never changed.',
  'It is written on the whiteboard in each meeting room so contractors can join.',
  'Guests get an address from the internal DHCP server, 10.80.30.5.',
  'Management frame protection is set to “optional” on all WLANs.',
  'A wireless survey last month found no unknown access points.',
];

const TESTS = [
  ['Guest laptop on KV-GUEST', 'File server 10.80.30.20, TCP 445', 'Open'],
  ['Guest laptop on KV-GUEST', 'Another guest, 10.80.60.44', 'No reply'],
  ['Guest laptop on KV-GUEST', 'Internet web site', 'Works'],
];

const w = (ssid: string) => row(WLANS, ssid);
const v = (t: string) => ln(SVI, t);
const n = (t: string) => ln(NOTES, t);

export const wireless: Case = {
  id: 'wireless',
  number: 6,
  title: 'Wireless review',
  summary:
    'Four SSIDs, one shared passphrase on every whiteboard, and a guest network that reaches the file server. Find what a visitor in reception can do.',
  client: 'Kestrel & Vale (fictional), the accounting practice from Module 23',
  brief:
    'Following their network assessment, Kestrel & Vale asked for a focused wireless review. You have the wireless controller’s WLAN list, the core switch configuration for the wireless VLANs, notes from the office manager, and the results of tests you ran with authorisation from a laptop joined to the guest network.',
  scope: ['Wireless LANs, their VLANs, and guest separation'],
  task: 'Flag what puts the network or its data at risk. Some settings here are deliberately good: leave those alone.',
  artefacts: [
    {
      id: 'wlans',
      title: 'Wireless controller: WLANs',
      kind: 'table',
      description: 'From the controller’s WLAN summary.',
      columns: ['SSID', 'Security', 'VLAN', 'Notes'],
      rows: WLANS,
    },
    {
      id: 'svi',
      title: 'Core switch: wireless VLAN interfaces',
      kind: 'text',
      description: 'The interfaces for the guest and IoT VLANs, from the core switch configuration.',
      lines: SVI,
    },
    {
      id: 'notes',
      title: 'Office manager’s notes',
      kind: 'text',
      description: 'From your interview.',
      lines: NOTES,
    },
    {
      id: 'tests',
      title: 'Tests from the guest network',
      kind: 'table',
      description: 'Run by you, with authorisation, from a laptop on KV-GUEST (10.80.60.51).',
      columns: ['From', 'To', 'Result'],
      rows: TESTS,
    },
  ],
  findings: [
    {
      id: 'guest-routable',
      title: 'Guest network can reach internal systems',
      severity: 'High',
      evidence: [
        { artefact: 'svi', lines: [v('interface Vlan60'), v('ip address 10.80.60.1 255.255.255.0')] },
        { artefact: 'tests', lines: [1] },
      ],
      observation:
        'The guest VLAN’s interface on the core switch has no access list, unlike the IoT VLAN. From a guest laptop, SMB on the file server (10.80.30.20) answered.',
      risk: 'Anyone in range of the guest network, with no credentials at all, can reach client files and internal systems. For an accounting practice holding confidential client data, this is serious.',
      recommendation:
        'Apply an inbound ACL to Vlan60 like IOT-IN (permit DHCP, deny the internal range, permit the rest), or better, put guest traffic in its own VRF or straight to the internet; then re-test from the guest network.',
      frameworks: ['ISO/IEC 27001:2022 A.8.22', 'NIST CSF 2.0 PR.IR-01', 'CIS Controls v8.1 12.2, 13.4'],
    },
    {
      id: 'shared-psk',
      title: 'Corporate Wi-Fi uses one passphrase, shared with contractors and on display',
      severity: 'High',
      evidence: [
        { artefact: 'wlans', lines: [w('KV-CORP')] },
        {
          artefact: 'notes',
          lines: [
            n('The KV-CORP passphrase was set in 2021 and has never changed.'),
            n('It is written on the whiteboard in each meeting room so contractors can join.'),
          ],
        },
      ],
      observation:
        'KV-CORP, the staff network in VLAN 10, uses WPA2-Personal with one passphrase that hasn’t changed since 2021, is shared with contractors, and is written on meeting-room whiteboards.',
      risk: 'Anyone who has ever visited a meeting room, including former contractors, can join the staff network. With WPA2-Personal, anyone who knows the passphrase can also decrypt other users’ traffic they capture, and nobody can be removed without changing it for everyone.',
      recommendation:
        'Move staff to WPA3-Enterprise (802.1X with individual credentials), as the KV-CORP-NEW pilot already does. Give contractors their own network, separated like guests, with access only to what they need.',
      frameworks: ['ISO/IEC 27001:2022 A.8.5, A.8.20', 'CIS Controls v8.1 12.6', 'NIST CSF 2.0 PR.AA-01'],
    },
    {
      id: 'guest-dhcp',
      title: 'Guest DHCP is served by an internal server',
      severity: 'Low',
      evidence: [
        { artefact: 'svi', lines: [v('ip helper-address 10.80.30.5')] },
        { artefact: 'notes', lines: [n('Guests get an address from the internal DHCP server, 10.80.30.5.')] },
      ],
      observation:
        'Guest devices get their addresses from the internal DHCP server, relayed by the core switch.',
      risk: 'Untrusted devices interact with an internal server, so a guest ACL must always leave a hole for it. A vulnerability in that server is exposed to anyone on the guest network.',
      recommendation:
        'Serve guest addresses from the wireless controller, the internet router or a dedicated guest DHCP service, so guests need nothing internal at all.',
      frameworks: ['ISO/IEC 27001:2022 A.8.22'],
    },
    {
      id: 'mfp',
      title: 'Management frame protection is optional',
      severity: 'Low',
      evidence: [
        { artefact: 'notes', lines: [n('Management frame protection is set to “optional” on all WLANs.')] },
      ],
      observation:
        'Protected management frames (802.11w) are optional rather than required on the corporate WLANs.',
      risk: 'Clients that don’t use management frame protection can be disconnected with forged deauthentication frames, which attackers use to force reconnections to an evil-twin access point.',
      recommendation:
        'Require management frame protection on the corporate WLANs (WPA3 makes it mandatory); keep it optional only where old clients genuinely need it.',
      frameworks: ['CIS Controls v8.1 12.6'],
    },
  ],
  decoys: [
    {
      evidence: { artefact: 'wlans', lines: [w('KV-CORP-NEW')] },
      why: 'WPA3-Enterprise with 802.1X is the target state: individual credentials, and management frame protection built in.',
    },
    {
      evidence: { artefact: 'wlans', lines: [w('KV-GUEST')] },
      why: 'An open guest network with a captive portal and client isolation is a normal design: the risk is what it can reach, which is the VLAN’s problem, not the SSID’s.',
    },
    {
      evidence: {
        artefact: 'svi',
        lines: [
          v('ip access-group IOT-IN in'),
          v('ip access-list extended IOT-IN'),
          v('permit udp any host 10.80.30.5 eq bootps'),
          v('deny ip any 10.80.0.0 0.0.255.255'),
        ],
      },
      why: 'The IoT VLAN is filtered properly: DHCP to the server, nothing else internal, then the internet. This is the model for fixing the guest VLAN.',
    },
    {
      evidence: { artefact: 'tests', lines: [2] },
      why: 'No reply between guests means client isolation is working.',
    },
    {
      evidence: { artefact: 'tests', lines: [3] },
      why: 'Guests reaching the internet is the guest network’s job.',
    },
    {
      evidence: { artefact: 'wlans', lines: [w('KV-IOT')] },
      why: 'Many displays and printers can’t do 802.1X, so a passphrase is often the only option. It’s acceptable here because VLAN 70 is filtered from the internal network (IOT-IN); keep the passphrase off whiteboards and rotate it.',
    },
    {
      evidence: {
        artefact: 'notes',
        lines: [n('A wireless survey last month found no unknown access points.')],
      },
      why: 'A recent survey with no rogue access points is good evidence. Recommend repeating it regularly, but it isn’t a finding.',
    },
  ],
  takeaway:
    'Wireless findings are usually about two things: who can join (shared passphrases versus individual identities) and what they can reach once joined (the VLAN behind each SSID). Test from the guest network itself: configuration tells you intent, tests tell you reality.',
  topics: ['18-wireless/wpa', '18-wireless/wireless-attacks', '15-firewalls/segmentation'],
};
