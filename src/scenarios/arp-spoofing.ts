import { defineScenario, type DeviceSpec, type Topology } from '@/engine';
import { l2Attack } from './topologies/l2-attack';

const patch = (t: Topology, id: string, f: (d: DeviceSpec) => DeviceSpec): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === id ? f(d) : d)),
});

/** Module 16 flagship: ARP poisoning on an access LAN, and Dynamic ARP Inspection stopping it. */
export const arpSpoofing = defineScenario({
  id: 'arp-spoofing',
  title: 'ARP spoofing and Dynamic ARP Inspection',
  summary:
    'MALLORY, plugged into the same access switch as PC-V, tells everyone that the gateway’s IP is at her MAC. PC-V believes it, and its traffic to the intranet starts flowing through her laptop. Then turn on Dynamic ARP Inspection.',
  defaultLabel: 'Default: DHCP snooping only, no ARP inspection',
  topology: l2Attack,
  actions: [
    { at: 0, device: 'PC-V', action: { type: 'dhcp-start' } },
    { at: 100, device: 'MALLORY', action: { type: 'dhcp-start' } },
    { at: 1000, device: 'PC-V', action: { type: 'ping', to: '10.0.50.10', count: 1 } },
    { at: 2000, device: 'MALLORY', action: { type: 'ping', to: '192.168.10.1', count: 1 } },
    {
      at: 3000,
      device: 'MALLORY',
      action: { type: 'arp-spoof', impersonate: '192.168.10.1', count: 2, intervalMs: 2000 },
    },
    { at: 4000, device: 'PC-V', action: { type: 'http-get', url: 'http://10.0.50.10/' } },
  ],
  untilMs: 9_000,
  assumptions: [
    'SW1: ip dhcp snooping (VLAN 1), with the uplink Gi1/0/24 trusted. The DAI what-if adds ip arp inspection vlan 1 and ip arp inspection trust on Gi1/0/24.',
    'MALLORY’s forged replies are broadcast, like a gratuitous ARP, so they reach every host in the VLAN; tools can also target one victim with unicast replies.',
    'Only the victim is poisoned, not the router, so MALLORY sees PC-V’s traffic to the server but not the replies. Real attacks usually poison both sides.',
    'The intranet site is plain HTTP, so MALLORY can read it. Over HTTPS she would see only encrypted records — and a certificate warning if she tried to impersonate the site.',
  ],
  narration: [
    {
      match: { kind: 'l2-security', device: 'SW1', rule: 'snooping-binding', nth: 1 },
      title: 'Snooping builds its table',
      body: 'The DHCP Ack for PC-V came in on SW1’s trusted uplink, so it is genuine. DHCP snooping records the facts in its **binding table**: MAC 00:1a:a0:10:00:0a leased 192.168.10.100, VLAN 1, port Gi1/0/1. Open SW1’s device tables to see it. It’s about to matter.',
    },
    {
      match: { kind: 'attack', device: 'MALLORY', rule: 'arp-spoof', nth: 1 },
      title: 'A lie nobody checks',
      body: 'MALLORY broadcasts an ARP reply nobody asked for: “192.168.10.1 is at 00:1a:a0:66:00:0e” — her own MAC. ARP has no authentication and no way to check who is speaking. Free tools do this with one command.',
    },
    {
      exceptVariants: ['dai'],
      match: { kind: 'arp-learn', device: 'PC-V', rule: 'arp-merge', nth: 1 },
      title: 'PC-V believes it',
      body: 'PC-V already had an entry for its gateway, so it **overwrites** it with MALLORY’s MAC — standard ARP behaviour (RFC 826 “merge”). Nothing on screen changes. From now on, every packet PC-V sends off its subnet goes to MALLORY’s laptop.',
    },
    {
      variants: ['default'],
      match: { kind: 'attack', device: 'MALLORY', rule: 'mitm-forward', nth: 1 },
      title: 'Through the attacker',
      body: 'PC-V’s connection to the intranet server arrives at MALLORY — the frame is addressed to her MAC. Her laptop has IP forwarding on, so it reads the packet and sends it on to the real gateway. She is now **in the middle**.',
    },
    {
      variants: ['default'],
      match: { kind: 'complete', device: 'PC-V', rule: 'http-received' },
      title: 'The victim notices nothing',
      body: 'The page loads normally. Meanwhile MALLORY has read the request, cookies included, in clear text. HTTPS would protect the content — she’d see only encrypted records — which is one reason everything should use TLS, even inside the network. The network fix is to stop the lie at the switch.',
    },
    {
      variants: ['dai'],
      match: { kind: 'l2-security', device: 'SW1', rule: 'dai-drop', nth: 1 },
      title: 'DAI catches the lie',
      body: 'With **Dynamic ARP Inspection** on, SW1 checks every ARP message arriving on an untrusted port against the snooping binding table. MALLORY’s MAC, on Gi1/0/2, leased 192.168.10.101 — not 192.168.10.1. The forged reply is dropped and logged; PC-V never sees it.',
    },
    {
      variants: ['dai'],
      match: { kind: 'complete', device: 'PC-V', rule: 'http-received' },
      title: 'Business as usual',
      body: 'PC-V’s ARP entry for the gateway still points to R1, so its web request goes straight there. Note what DAI needs: DHCP snooping’s bindings (or static ARP ACLs for statically addressed hosts) and the uplink marked trusted — otherwise it would drop the router’s own ARP replies.',
    },
    {
      variants: ['no-forwarding'],
      match: { kind: 'nic-drop', device: 'MALLORY', rule: 'not-my-ip', nth: 1 },
      title: 'A black hole',
      body: 'Without IP forwarding, MALLORY’s laptop drops PC-V’s traffic: the web page never loads. ARP poisoning is a **denial of service** as easily as an interception — and the symptom (“the network’s broken for this one PC”) looks like an ordinary fault.',
    },
  ],
  checkpoints: [
    {
      id: 'merge',
      exceptVariants: ['dai'],
      match: { kind: 'attack', device: 'MALLORY', rule: 'arp-spoof', nth: 1 },
      prompt:
        'PC-V already has an ARP entry for 192.168.10.1 (R1’s MAC). What does it do with this unsolicited reply?',
      options: [
        { id: 'ignore', label: 'Ignores it — it never asked' },
        { id: 'overwrite', label: 'Overwrites its entry with MALLORY’s MAC' },
        { id: 'check', label: 'ARPs for 192.168.10.1 again to check' },
        { id: 'alert', label: 'Warns the user about a conflict' },
      ],
      answer: () => 'overwrite',
      explanation:
        'RFC 826’s merge rule: if the sender’s IP is already in the cache, update it. Operating systems accept this so that changed MACs (a replaced NIC, a failover) are picked up — which is exactly what the attacker exploits.',
    },
    {
      id: 'dai-check',
      variants: ['dai'],
      match: { kind: 'attack', device: 'MALLORY', rule: 'arp-spoof', nth: 1 },
      prompt:
        'SW1 runs DAI. Its binding table says MALLORY’s MAC, on Gi1/0/2, leased 192.168.10.101. What happens to her forged reply?',
      options: [
        { id: 'drop', label: 'SW1 drops it: the IP/MAC pair doesn’t match a binding' },
        { id: 'flood', label: 'SW1 floods it — ARP replies aren’t checked' },
        { id: 'router', label: 'R1 rejects it' },
      ],
      answer: () => 'drop',
      explanation:
        'DAI validates the sender IP and MAC of every ARP message on untrusted ports against the bindings for that port.',
    },
    {
      id: 'frame-dst',
      variants: ['default'],
      match: { kind: 'attack', device: 'MALLORY', rule: 'mitm-forward', nth: 1 },
      prompt:
        'PC-V sends its web request to 10.0.50.10. To which MAC address did it address the Ethernet frame?',
      options: [
        { id: 'mallory', label: 'MALLORY’s — that’s what its ARP cache says the gateway is' },
        { id: 'r1', label: 'R1’s, as always' },
        { id: 'srv', label: 'SRV1’s' },
        { id: 'bcast', label: 'Broadcast' },
      ],
      answer: (s) => (s.frame?.dst === '00:1a:a0:66:00:0e' ? 'mallory' : 'r1'),
      explanation:
        'The IP destination is still the server, but the frame goes to whatever MAC PC-V has for its gateway — now MALLORY’s.',
    },
  ],
  variants: [
    {
      id: 'dai',
      label: 'Turn on Dynamic ARP Inspection',
      description: 'ip arp inspection vlan 1 on SW1, with the uplink Gi1/0/24 trusted.',
      patchTopology: (t) => patch(t, 'SW1', (d) => ({ ...d, dai: { trusted: ['Gi1/0/24'] } })),
    },
    {
      id: 'no-forwarding',
      label: 'The attacker doesn’t forward',
      description: 'MALLORY has IP forwarding off: the poisoned traffic stops at her laptop.',
      patchTopology: (t) => patch(t, 'MALLORY', (d) => ({ ...d, ipForward: false })),
    },
  ],
});
