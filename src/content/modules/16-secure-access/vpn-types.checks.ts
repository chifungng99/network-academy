import type { QuestionInput } from '@/content/schema';

/** Knowledge check for 16-secure-access/vpn-types. All questions are original. */
export const questions: QuestionInput[] = [
  {
    id: 'vt-s2s',
    type: 'single',
    prompt: 'Who builds the tunnel in a site-to-site VPN?',
    options: [
      {
        id: 'a',
        label: 'Each user’s laptop',
      },
      {
        id: 'b',
        label: 'The gateways (routers or firewalls) at each site',
      },
      {
        id: 'c',
        label: 'The ISP',
      },
      {
        id: 'd',
        label: 'The web server',
      },
    ],
    answer: 'b',
    explanation: 'Users and servers don’t know it exists.',
    tags: ['vpn'],
    objectives: ['ccna2:4.5'],
    difficulty: 'foundation',
  },
  {
    id: 'vt-ra',
    type: 'single',
    prompt: 'What does a remote-access VPN connect?',
    options: [
      {
        id: 'a',
        label: 'Two data centres',
      },
      {
        id: 'b',
        label: 'An individual device to the organisation’s network',
      },
      {
        id: 'c',
        label: 'Two VLANs',
      },
      {
        id: 'd',
        label: 'A switch to a router',
      },
    ],
    answer: 'b',
    explanation: 'A client on the device builds the tunnel to a headend.',
    tags: ['vpn'],
    objectives: ['ccna2:4.5'],
    difficulty: 'foundation',
  },
  {
    id: 'vt-tls',
    type: 'single',
    prompt: 'Why are TLS-based remote-access VPNs common?',
    options: [
      {
        id: 'a',
        label: 'They don’t encrypt',
      },
      {
        id: 'b',
        label: 'TCP 443 gets through almost any network, unlike UDP 500/4500 or ESP',
      },
      {
        id: 'c',
        label: 'They are faster than IPsec',
      },
      {
        id: 'd',
        label: 'They need no authentication',
      },
    ],
    answer: 'b',
    explanation: 'DTLS over UDP is often used for performance.',
    tags: ['vpn', 'tls'],
    objectives: ['ccna2:4.5'],
    difficulty: 'core',
  },
  {
    id: 'vt-split',
    type: 'single',
    prompt: 'What is split tunnelling?',
    options: [
      {
        id: 'a',
        label: 'Two VPNs at once',
      },
      {
        id: 'b',
        label: 'Only traffic for the organisation’s networks uses the VPN; internet traffic goes directly',
      },
      {
        id: 'c',
        label: 'Encrypting half the packet',
      },
      {
        id: 'd',
        label: 'Load balancing two headends',
      },
    ],
    answer: 'b',
    explanation: 'Faster, but bypasses central web controls.',
    tags: ['vpn'],
    objectives: ['np009:4.3'],
    difficulty: 'core',
  },
  {
    id: 'vt-gre',
    type: 'single',
    prompt: 'Why run GRE inside IPsec?',
    options: [
      {
        id: 'a',
        label: 'GRE encrypts',
      },
      {
        id: 'b',
        label: 'GRE carries multicast and routing protocols; IPsec adds the encryption GRE lacks',
      },
      {
        id: 'c',
        label: 'IPsec needs GRE to work',
      },
      {
        id: 'd',
        label: 'For NAT',
      },
    ],
    answer: 'b',
    explanation: 'GRE over IPsec gets both.',
    tags: ['vpn'],
    objectives: ['ccna2:4.5'],
    difficulty: 'stretch',
  },
  {
    id: 'vt-sdwan',
    type: 'single',
    prompt: 'What does SD-WAN add over plain site-to-site tunnels?',
    options: [
      {
        id: 'a',
        label: 'Nothing',
      },
      {
        id: 'b',
        label:
          'Central management of many tunnels over several links, choosing paths by application and link quality',
      },
      {
        id: 'c',
        label: 'Stronger encryption',
      },
      {
        id: 'd',
        label: 'A replacement for routing',
      },
    ],
    answer: 'b',
    explanation: 'Over broadband, LTE and MPLS.',
    tags: ['vpn', 'wan'],
    objectives: ['np009:1.3'],
    difficulty: 'core',
  },
  {
    id: 'vt-mfa',
    type: 'single',
    prompt: 'What is the single most important control for a remote-access VPN?',
    options: [
      {
        id: 'a',
        label: 'A long session timeout',
      },
      {
        id: 'b',
        label: 'Multi-factor authentication for every user',
      },
      {
        id: 'c',
        label: 'Split tunnelling',
      },
      {
        id: 'd',
        label: 'A custom port',
      },
    ],
    answer: 'b',
    explanation: 'Stolen passwords are the usual way in. Patch the headend quickly too.',
    tags: ['vpn', 'security'],
    objectives: ['np009:4.1'],
    difficulty: 'core',
  },
  {
    id: 'vt-headend',
    type: 'single',
    prompt: 'Why are VPN headends a frequent target?',
    options: [
      {
        id: 'a',
        label: 'They are slow',
      },
      {
        id: 'b',
        label:
          'They sit on the internet, guard the internal network, and several have had critical exploited vulnerabilities',
      },
      {
        id: 'c',
        label: 'They store backups',
      },
      {
        id: 'd',
        label: 'They aren’t',
      },
    ],
    answer: 'b',
    explanation: 'Patch fast; don’t expose their management interface.',
    tags: ['vpn', 'security'],
    objectives: ['np009:4.2'],
    difficulty: 'core',
  },
  {
    id: 'vpn-clientless',
    type: 'single',
    prompt:
      'Contractors need to use one internal web application from their own laptops, and nothing else on the network. Which remote-access method fits best?',
    options: [
      {
        id: 'a',
        label: 'A clientless VPN: a browser portal that publishes just that application',
        why: 'Right: it gives access to the web app without putting the laptop on the network.',
      },
      {
        id: 'b',
        label: 'A full-tunnel client-to-site VPN',
        why: 'That would put unmanaged laptops on the internal network, with far more access than they need.',
      },
      {
        id: 'c',
        label: 'A site-to-site VPN to each contractor',
        why: 'Site-to-site VPNs join networks, not individual laptops.',
      },
      {
        id: 'd',
        label: 'Port-forwarding the application on the firewall',
        why: 'That publishes the application to the whole internet.',
      },
    ],
    answer: 'a',
    explanation:
      'A clientless (browser-based) VPN gives access to specific web applications through a portal, with no VPN client and no network-level access. It suits unmanaged devices that need one or two applications.',
    tags: ['vpn', 'remote-access'],
    objectives: ['np009:3.5'],
    difficulty: 'core',
  },
];
