import { defineScenario, type DeviceSpec, type Topology } from '@/engine';
import { vpnSites } from './topologies/vpn-sites';

const patch = (t: Topology, id: string, f: (d: DeviceSpec) => DeviceSpec): Topology => ({
  ...t,
  devices: t.devices.map((d) => (d.id === id ? f(d) : d)),
});

/** Module 16 flagship: a site-to-site IPsec VPN coming up, carrying traffic, and failing. */
export const ipsecTunnel = defineScenario({
  id: 'ipsec-tunnel',
  title: 'A site-to-site IPsec VPN',
  summary:
    'A branch laptop reaches the head-office intranet server across the internet. The first ping triggers IKEv2 between the two gateways; once the tunnel is up, every packet crosses the internet inside ESP. Then break it: mismatched proposals, a wrong key, or no VPN at all.',
  defaultLabel: 'Default: IKEv2 with AES-GCM-256, DH group 19, pre-shared key',
  topology: vpnSites,
  actions: [
    { at: 0, device: 'PC-BR', action: { type: 'ping', to: '10.1.0.10', count: 1 } },
    { at: 5000, device: 'PC-BR', action: { type: 'ping', to: '10.1.0.10', count: 2 } },
    { at: 8000, device: 'PC-BR', action: { type: 'http-get', url: 'http://10.1.0.10/' } },
  ],
  untilMs: 12_000,
  assumptions: [
    'Both gateways: IKEv2 with AES-GCM-256, PRF SHA-384 and DH group 19, authenticated with a pre-shared key; ESP in tunnel mode protecting 10.2.0.0/24 ↔ 10.1.0.0/24. The key names are illustrative labels.',
    'IPsec is modelled structurally: the messages, states, SPIs and headers are real, but the “ciphertext” is stand-in bytes, not AES output.',
    'IKE_SA_INIT and IKE_AUTH are shown as single messages each way, with no fragmentation, cookies or retransmission. NAT traversal isn’t needed here: there is no NAT between the gateways.',
    'The ISP stands in for the whole internet. It knows only the gateways’ public link addresses — never the private 10.x networks.',
  ],
  narration: [
    {
      match: { kind: 'ipsec', device: 'R-BR', rule: 'ipsec-trigger', nth: 1 },
      exceptVariants: ['no-vpn'],
      title: 'Interesting traffic, no tunnel yet',
      body: 'PC-BR’s ping is going from 10.2.0.0/24 to 10.1.0.0/24 — exactly the traffic R-BR’s IPsec policy protects (the “interesting traffic”). There is no tunnel yet, so R-BR **drops this packet** and starts IKE. That’s why the first ping over a new VPN usually times out.',
    },
    {
      variants: ['default', 'wrong-key'],
      match: { kind: 'ipsec', device: 'R-HQ', rule: 'ike-init-response', nth: 1 },
      title: 'IKE_SA_INIT: agree, then share a secret',
      body: 'The first exchange is in the clear on UDP 500: R-BR offered its proposal, a **Diffie-Hellman** public value and a nonce; R-HQ accepts the proposal and answers with its own. Each side combines its private value with the other’s public one and arrives at the **same shared secret** — which never crossed the network. Everything from here is encrypted with keys derived from it.',
    },
    {
      variants: ['default', 'wrong-key'],
      match: { kind: 'ipsec', device: 'R-BR', rule: 'ike-auth-request', nth: 1 },
      title: 'IKE_AUTH: who are you?',
      body: 'Diffie-Hellman alone doesn’t prove who is at the other end. In the encrypted IKE_AUTH exchange each gateway proves it has the **pre-shared key** (or a certificate), and they agree the IPsec SA for the actual traffic: algorithms, SPIs and the protected networks (traffic selectors).',
    },
    {
      variants: ['default'],
      match: { kind: 'ipsec', device: 'R-BR', rule: 'ipsec-established' },
      title: 'Tunnel up: four messages',
      body: 'Two round trips, and the tunnel is up. Open R-BR’s device tables for `show crypto ikev2 sa` / `show crypto ipsec sa`: the peer, the algorithms, the SPI for each direction and the packet counters.',
    },
    {
      variants: ['default'],
      match: { kind: 'ipsec', device: 'R-BR', rule: 'esp-encrypt', nth: 1 },
      title: 'Inside ESP',
      body: 'The second ping is protected traffic and the SA is up, so R-BR **encrypts the whole packet** and wraps it in ESP inside a new IP header, 198.51.100.2 → 203.0.113.2, protocol 50. Select it in the packet list on the ISP link: the private addresses, the ICMP — everything — is inside the encrypted payload.',
    },
    {
      variants: ['default'],
      match: { kind: 'ipsec', device: 'R-HQ', rule: 'esp-decrypt', nth: 1 },
      title: 'Out the other end',
      body: 'R-HQ checks the integrity tag and sequence number, decrypts, strips the outer header, and routes the original packet to the server as if it had arrived on the LAN. The reply makes the same trip in reverse with the other SPI.',
    },
    {
      variants: ['default'],
      match: { kind: 'complete', device: 'PC-BR', rule: 'http-received' },
      title: 'A private network across a public one',
      body: 'The web page loads over the tunnel. PC-BR and the server never know: to them it is ordinary routing between 10.2.0.0/24 and 10.1.0.0/24. That’s a site-to-site VPN — the gateways do all the work.',
    },
    {
      variants: ['proposal-mismatch'],
      match: { kind: 'ipsec', device: 'R-HQ', rule: 'ike-no-proposal', nth: 1 },
      title: 'Nothing in common',
      body: 'R-BR offers only AES-CBC-128 with SHA-1 and DH group 14; R-HQ only accepts AES-GCM-256 with DH group 19. R-HQ answers **NO_PROPOSAL_CHOSEN** and the tunnel never starts. Every packet that needs it is dropped — and R-BR tries again, and fails again, each time.',
    },
    {
      variants: ['wrong-key'],
      match: { kind: 'ipsec', device: 'R-HQ', rule: 'ike-auth-failed', nth: 1 },
      title: 'Same algorithms, different key',
      body: 'IKE_SA_INIT worked — the proposals match. But R-HQ computes what R-BR’s AUTH value should be from its own pre-shared key and gets something different: **AUTHENTICATION_FAILED**. Which exchange fails tells you where to look: SA_INIT → proposals; AUTH → keys, certificates or identities.',
    },
    {
      variants: ['no-vpn'],
      match: { kind: 'no-route', device: 'ISP', nth: 1 },
      title: 'The internet can’t carry it',
      body: 'Without a VPN, R-BR sends the packet as it is — to 10.1.0.10 — and the ISP has **no route** to a private address. Nobody on the internet does. A VPN is what lets two private networks use the internet between them, and it encrypts the traffic on the way.',
    },
  ],
  checkpoints: [
    {
      id: 'first-ping',
      variants: ['default'],
      match: { kind: 'ipsec', device: 'R-BR', rule: 'ipsec-trigger', nth: 1 },
      prompt:
        'The first ping needs the VPN, but the tunnel isn’t up yet. What does R-BR do with this packet?',
      options: [
        { id: 'drop', label: 'Drops it and starts IKE' },
        { id: 'queue', label: 'Holds it until the tunnel is up' },
        { id: 'clear', label: 'Sends it unencrypted' },
      ],
      answer: () => 'drop',
      explanation:
        'IOS drops traffic that needs an SA that doesn’t exist yet, and starts negotiating. The first ping times out; the next ones work.',
    },
    {
      id: 'outer',
      variants: ['default'],
      match: { kind: 'ipsec', device: 'R-BR', rule: 'esp-encrypt', nth: 1 },
      prompt: 'Which source and destination addresses will the ISP see on this ping?',
      options: [
        { id: 'gw', label: '198.51.100.2 → 203.0.113.2 (the gateways)' },
        { id: 'inner', label: '10.2.0.10 → 10.1.0.10 (the PC and server)' },
        { id: 'both', label: 'Both, one after the other' },
      ],
      answer: () => 'gw',
      explanation:
        'Tunnel mode puts the original packet, addresses included, inside the encrypted ESP payload. Only the new outer header is visible.',
    },
    {
      id: 'which-exchange',
      variants: ['wrong-key'],
      match: { kind: 'ipsec', device: 'R-HQ', rule: 'ike-auth-failed', nth: 1 },
      prompt: 'The proposals matched. With different pre-shared keys, which exchange fails?',
      options: [
        { id: 'init', label: 'IKE_SA_INIT' },
        { id: 'auth', label: 'IKE_AUTH' },
        { id: 'esp', label: 'None — ESP fails later' },
      ],
      answer: () => 'auth',
      explanation:
        'The key is used to authenticate, in IKE_AUTH. IKE_SA_INIT only agrees algorithms and does Diffie-Hellman.',
    },
    {
      id: 'fix-mismatch',
      variants: ['proposal-mismatch'],
      match: { kind: 'ipsec', device: 'R-BR', rule: 'ike-failed', nth: 1 },
      prompt: 'R-HQ answered NO_PROPOSAL_CHOSEN. What fixes it?',
      options: [
        { id: 'proposals', label: 'Configure a proposal both gateways accept' },
        { id: 'key', label: 'Change the pre-shared key' },
        { id: 'route', label: 'Add a route on the ISP' },
      ],
      answer: () => 'proposals',
      explanation:
        'The two ends must share at least one combination of encryption, integrity/PRF and DH group. Ideally they use the same strong one: AES-GCM with DH 19 or 20.',
    },
    {
      id: 'no-vpn-why',
      variants: ['no-vpn'],
      match: { kind: 'no-route', device: 'ISP', nth: 1 },
      prompt: 'Without the VPN, why does the ISP drop PC-BR’s ping?',
      options: [
        { id: 'private', label: 'It has no route to the private network 10.1.0.0/24' },
        { id: 'firewall', label: 'It blocks ICMP' },
        { id: 'ttl', label: 'The TTL ran out' },
      ],
      answer: () => 'private',
      explanation:
        'RFC 1918 addresses aren’t routed on the internet. The VPN carries them inside packets addressed to the gateways’ public addresses.',
    },
  ],
  variants: [
    {
      id: 'proposal-mismatch',
      label: 'Mismatched proposals',
      description:
        'The branch only offers AES-CBC-128 with SHA-1 and DH group 14; head office only accepts AES-GCM-256 with DH group 19.',
      patchTopology: (t) =>
        patch(t, 'R-BR', (d) => ({
          ...d,
          ipsec: {
            ...d.ipsec!,
            proposals: [{ encryption: 'aes-cbc-128', integrity: 'sha1', prf: 'sha1', dh: 14 }],
          },
        })),
    },
    {
      id: 'wrong-key',
      label: 'Different pre-shared keys',
      description: 'The branch was configured with an old pre-shared key.',
      patchTopology: (t) =>
        patch(t, 'R-BR', (d) => ({ ...d, ipsec: { ...d.ipsec!, pskId: 'site-key-old' } })),
    },
    {
      id: 'no-vpn',
      label: 'No VPN',
      description:
        'Neither gateway has a crypto configuration: the private traffic goes to the internet as it is.',
      patchTopology: (t) =>
        patch(
          patch(t, 'R-BR', (d) => ({ ...d, ipsec: undefined })),
          'R-HQ',
          (d) => ({ ...d, ipsec: undefined }),
        ),
    },
  ],
});
