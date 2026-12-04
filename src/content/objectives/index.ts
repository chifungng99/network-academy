/**
 * Certification objective lists used for mapping lessons and questions. Each blueprint records when
 * and against what it was last verified (`verified`); docs/COVERAGE.md is generated from these lists
 * and the content, and a test keeps it current.
 */

export interface SubObjective {
  id: string;
  title: string;
  /** Lessons ("module/topic") that teach this sub-item. */
  lessons: string[];
}

export interface Objective {
  id: string;
  /** The objective, shortened where the official wording runs on (used in tags and lists). */
  title: string;
  /** The official wording in full, where it is longer than the title. */
  detail?: string;
  /** Official sub-items (CCNA's 1.5.a, 1.5.b…), each mapped to the lessons that teach it. */
  subs?: SubObjective[];
}

export interface Verification {
  /** ISO date the list was last checked. */
  on: string;
  /** What it was checked against. */
  against: string;
  /** Anything a later check should know. */
  notes?: string;
}

export interface Domain {
  id: string;
  title: string;
  weight: number;
  objectives: Objective[];
}

export interface Blueprint {
  id: 'ccna2' | 'np009';
  name: string;
  source: string;
  verified: Verification;
  /** Exam facts from the official page, as checked on `verified.on`. */
  facts: { label: string; value: string }[];
  domains: Domain[];
}

export const ccnaV2: Blueprint = {
  id: 'ccna2',
  name: 'Cisco CCNA 200-301 v2.0',
  source: 'https://learningnetwork.cisco.com/s/ccna-v2-exam-topics',
  verified: {
    on: '2026-12-04',
    against:
      'Cisco Learning Network, “200-301 CCNA v2.0 Exam Topics” (official page; links the exam topics PDF)',
    notes:
      'First test date 3 February 2027; 120 minutes. Domain weights 25/25/20/20/10. Wording and sub-items match the official page.',
  },
  facts: [
    { label: 'Exam', value: '200-301 CCNA v2.0' },
    { label: 'First test date', value: '3 February 2027' },
    { label: 'Length', value: '120 minutes' },
    { label: 'Question types', value: 'Multiple choice, drag-and-drop and performance-based' },
  ],
  domains: [
    {
      id: '1',
      title: 'Network Infrastructure and Connectivity',
      weight: 25,
      objectives: [
        {
          id: 'ccna2:1.1',
          title: 'Diagnose interface and cable (copper and fiber) issues',
          detail:
            'Diagnose interface and cable (copper and fiber) issues such as collisions, errors, mismatched duplex, speed, distance, interface, signal levels, pin out, and cable types',
        },
        {
          id: 'ccna2:1.2',
          title: 'Describe the role and function of hypervisors, virtual machines, and containers',
        },
        {
          id: 'ccna2:1.3',
          title: 'Troubleshoot IPv4 address configuration, assignment, and subnetting',
          detail: 'Troubleshoot IPv4 address configuration, assignment, and subnetting (public and private)',
        },
        {
          id: 'ccna2:1.4',
          title: 'Troubleshoot IPv6 address configuration, assignment, and prefix sizing',
          detail:
            'Troubleshoot IPv6 address configuration, assignment, and prefix sizing (unicast and modified EUI 64)',
        },
        {
          id: 'ccna2:1.5',
          title: 'Describe wireless principles',
          subs: [
            {
              id: 'ccna2:1.5.a',
              title: 'Band and channel selection',
              lessons: ['18-wireless/bands-channels'],
            },
            { id: 'ccna2:1.5.b', title: 'RF characteristics', lessons: ['18-wireless/rf'] },
            {
              id: 'ccna2:1.5.c',
              title: 'Security protocols',
              lessons: ['18-wireless/wpa', '18-wireless/enterprise-wifi'],
            },
            {
              id: 'ccna2:1.5.d',
              title: 'Cause of interference',
              lessons: ['18-wireless/rf', '18-wireless/bands-channels'],
            },
          ],
        },
        {
          id: 'ccna2:1.6',
          title: 'Troubleshoot wired and wireless client connectivity on Windows, macOS, and Linux',
          detail:
            'Troubleshoot wired and wireless client connectivity (IP configuration, network reachability, and wireless security parameters on Windows, MacOS, and Linux)',
        },
        { id: 'ccna2:1.7', title: 'Troubleshoot DHCPv4 client, server, and relay on IOS devices' },
      ],
    },
    {
      id: '2',
      title: 'Switching and Network Access',
      weight: 25,
      objectives: [
        {
          id: 'ccna2:2.1',
          title: 'Configure network infrastructure connectivity (switch-to-switch and switch-to-router)',
          subs: [
            {
              id: 'ccna2:2.1.a',
              title: 'Layer 2/Layer 3 physical interfaces',
              lessons: ['07-switching/access-trunk', '09-routing/inter-vlan'],
            },
            {
              id: 'ccna2:2.1.b',
              title: 'Layer 2 802.1Q trunk interfaces',
              lessons: ['07-switching/dot1q', '07-switching/access-trunk'],
            },
            {
              id: 'ccna2:2.1.c',
              title: 'Layer 2/Layer 3 LACP port-channel/EtherChannel',
              lessons: ['08-stp-lag/etherchannel'],
            },
            {
              id: 'ccna2:2.1.d',
              title: 'Switch virtual interface (SVI)',
              lessons: ['09-routing/inter-vlan'],
            },
          ],
        },
        {
          id: 'ccna2:2.2',
          title: 'Configure Layer 2 switch port attributes for edge-host connectivity',
          detail:
            'Configure Layer 2 switch port attributes for edge-host connectivity (VLAN, PoE, port channel, and LACP)',
          subs: [
            {
              id: 'ccna2:2.2.a',
              title: 'Desktop, printer, and IOT appliances',
              lessons: ['07-switching/vlans', '04-physical/poe'],
            },
            {
              id: 'ccna2:2.2.b',
              title: 'Wireless access points (standalone and controller based)',
              lessons: ['18-wireless/wlan-architecture', '07-switching/access-trunk'],
            },
            { id: 'ccna2:2.2.c', title: 'Voice over IP phone', lessons: ['07-switching/voice-vlan'] },
            { id: 'ccna2:2.2.d', title: 'Virtualized hosts', lessons: ['19-enterprise/virtualisation'] },
            {
              id: 'ccna2:2.2.e',
              title: 'Network appliances',
              lessons: ['07-switching/access-trunk', '08-stp-lag/etherchannel'],
            },
          ],
        },
        { id: 'ccna2:2.3', title: 'Validate the accuracy of network documentation using CDP and LLDP' },
        {
          id: 'ccna2:2.4',
          title: 'Troubleshoot basic Layer 2/Layer 3 connectivity and device operations',
          detail:
            'Troubleshoot basic Layer 2/Layer 3 connectivity and device operations using show commands (including show logs), ping, extended ping, trace route, and packet capture output',
        },
        {
          id: 'ccna2:2.5',
          title: 'Configure operations of Rapid PVST+',
          detail: 'Configure operations of the Rapid Per VLAN Spanning Tree Protocol (Rapid PVST+)',
          subs: [
            {
              id: 'ccna2:2.5.a',
              title: 'Root port, root bridge (primary/secondary), and other port names',
              lessons: ['08-stp-lag/stp'],
            },
            {
              id: 'ccna2:2.5.b',
              title: 'Port states and roles',
              lessons: ['08-stp-lag/stp', '08-stp-lag/rstp'],
            },
            { id: 'ccna2:2.5.c', title: 'PortFast', lessons: ['08-stp-lag/stp-protection'] },
            {
              id: 'ccna2:2.5.d',
              title: 'Root guard, loop guard, and BPDU guard',
              lessons: ['08-stp-lag/stp-protection'],
            },
          ],
        },
      ],
    },
    {
      id: '3',
      title: 'IP Routing',
      weight: 20,
      objectives: [
        {
          id: 'ccna2:3.1',
          title: 'Interpret a routing table to identify the next hop for a packet',
          detail:
            'Interpret a routing table to identify the next hop for a packet (routing protocol, prefix/mask, administrative distance, metric, and default route)',
        },
        {
          id: 'ccna2:3.2',
          title: 'Troubleshoot IPv4 and IPv6 static routing',
          subs: [
            { id: 'ccna2:3.2.a', title: 'Default route', lessons: ['09-routing/static-routes'] },
            { id: 'ccna2:3.2.b', title: 'Network route', lessons: ['09-routing/static-routes'] },
            { id: 'ccna2:3.2.c', title: 'Host route', lessons: ['09-routing/routing-table'] },
            { id: 'ccna2:3.2.d', title: 'Floating static', lessons: ['09-routing/static-routes'] },
          ],
        },
        {
          id: 'ccna2:3.3',
          title: 'Configure single area OSPFv2 for IPv4 and OSPFv3 for IPv6',
          subs: [
            {
              id: 'ccna2:3.3.a',
              title: 'Neighbor adjacencies (excluding authentication)',
              lessons: ['10-dynamic-routing/ospf-neighbours'],
            },
            { id: 'ccna2:3.3.b', title: 'Point-to-point', lessons: ['10-dynamic-routing/ospf-dr'] },
            {
              id: 'ccna2:3.3.c',
              title: 'Broadcast (DR/BDR selection)',
              lessons: ['10-dynamic-routing/ospf-dr'],
            },
            {
              id: 'ccna2:3.3.d',
              title: 'Router ID',
              lessons: ['10-dynamic-routing/ospf-neighbours', '10-dynamic-routing/ospfv3'],
            },
          ],
        },
        {
          id: 'ccna2:3.4',
          title: 'Interpret the operational status of FHRPs (HSRP and VRRP)',
          detail: 'Interpret the operational status of First Hop Redundancy Protocols (HSRP and VRRP)',
        },
      ],
    },
    {
      id: '4',
      title: 'Network Services and Security',
      weight: 20,
      objectives: [
        {
          id: 'ccna2:4.1',
          title: 'Configure network devices with local usernames and as an AAA client',
          detail:
            'Configure network devices with local usernames and as an AAA client (TACACS+ and RADIUS) for management',
        },
        {
          id: 'ccna2:4.2',
          title: 'Manage device configuration and software files using SFTP/SCP',
          detail:
            'Manage device configuration and software files using secure file transfer operations with SFTP/SCP',
        },
        { id: 'ccna2:4.3', title: 'Configure NAT/PAT on IOS XE routers' },
        {
          id: 'ccna2:4.4',
          title: 'Diagnose issues with DNS records',
          detail:
            'Diagnose issues with DNS records (A, AAAA, CNAME, MX, NS, and PTR) to support host, web application, and mail server access by name',
        },
        {
          id: 'ccna2:4.5',
          title: 'Describe IPsec remote access and site-to-site VPNs',
          detail: 'Describe IPsec remote access and site-to-site VPNs (protocols and transport modes)',
        },
        {
          id: 'ccna2:4.6',
          title: 'Configure IPv4 access control lists',
          detail: 'Configure IPv4 access control lists (standard, extended, numbered, and named ACLs)',
        },
        {
          id: 'ccna2:4.7',
          title: 'Configure Layer 2 security features',
          subs: [
            {
              id: 'ccna2:4.7.a',
              title: 'DHCP snooping',
              lessons: ['16-secure-access/l2-security', '12-dns-dhcp/dhcp-relay'],
            },
            { id: 'ccna2:4.7.b', title: 'Dynamic ARP inspection', lessons: ['16-secure-access/l2-security'] },
            {
              id: 'ccna2:4.7.c',
              title: 'Storm control',
              lessons: ['16-secure-access/l2-security', '08-stp-lag/loops'],
            },
            {
              id: 'ccna2:4.7.d',
              title: 'RA guard',
              lessons: ['06-ipv6/ipv6-security', '16-secure-access/l2-security'],
            },
            { id: 'ccna2:4.7.e', title: 'Port security', lessons: ['07-switching/port-security'] },
          ],
        },
      ],
    },
    {
      id: '5',
      title: 'AI, and Network Operations and Management',
      weight: 10,
      objectives: [
        { id: 'ccna2:5.1', title: 'Describe the role of agentic AI in network operations' },
        {
          id: 'ccna2:5.2',
          title: 'Select a prompt to send to a generative AI system to support network operations',
          detail:
            'Select a prompt to send to a generative AI system to support network operations considering prompt components such as data classification, output format, persona, and instructions',
        },
        {
          id: 'ccna2:5.3',
          title: 'Describe network management approaches',
          detail:
            'Describe network management approaches (device-based, cloud-based, controller-based, automation-based, and infrastructure as code)',
        },
        { id: 'ccna2:5.4', title: 'Describe the function of SNMP in network operations' },
        {
          id: 'ccna2:5.5',
          title: 'Use configuration management mechanisms such as Ansible',
          detail: 'Use configuration management mechanisms such as Ansible to execute commands',
        },
        { id: 'ccna2:5.6', title: 'Interpret syslog message content, severity levels, and facilities' },
      ],
    },
  ],
};

export const networkPlus009: Blueprint = {
  id: 'np009',
  name: 'CompTIA Network+ N10-009',
  source: 'https://www.comptia.org/en-us/certifications/network/',
  verified: {
    on: '2026-12-04',
    against:
      'CompTIA’s Network+ page (exam code, dates and domain weights, official); objective titles cross-checked against the Common Standards Project transcription of the N10-009 objectives, because the official objectives PDF needs registration',
    notes:
      'N10-009 launched 20 June 2024; CompTIA says exams usually retire about three years after launch (around mid-2027). No N10-010 announced as of this check. Re-check the titles against the official PDF when it can be obtained.',
  },
  facts: [
    { label: 'Exam', value: 'N10-009' },
    { label: 'Launched', value: '20 June 2024 (retirement expected around mid-2027)' },
    { label: 'Length', value: 'Up to 90 questions in 90 minutes' },
    { label: 'Passing score', value: '720 on a scale of 100–900' },
  ],
  domains: [
    {
      id: '1',
      title: 'Networking Concepts',
      weight: 23,
      objectives: [
        {
          id: 'np009:1.1',
          title: 'Explain concepts related to the OSI reference model',
          detail: 'Explain concepts related to the Open Systems Interconnection (OSI) reference model',
        },
        { id: 'np009:1.2', title: 'Compare and contrast networking appliances, applications, and functions' },
        { id: 'np009:1.3', title: 'Summarize cloud concepts and connectivity options' },
        { id: 'np009:1.4', title: 'Explain common networking ports, protocols, services, and traffic types' },
        { id: 'np009:1.5', title: 'Compare and contrast transmission media and transceivers' },
        { id: 'np009:1.6', title: 'Compare and contrast network topologies, architectures, and types' },
        { id: 'np009:1.7', title: 'Given a scenario, use appropriate IPv4 network addressing' },
        { id: 'np009:1.8', title: 'Summarize evolving use cases for modern network environments' },
      ],
    },
    {
      id: '2',
      title: 'Network Implementation',
      weight: 20,
      objectives: [
        { id: 'np009:2.1', title: 'Explain characteristics of routing technologies' },
        { id: 'np009:2.2', title: 'Given a scenario, configure switching technologies and features' },
        {
          id: 'np009:2.3',
          title: 'Given a scenario, select and configure wireless devices and technologies',
        },
        { id: 'np009:2.4', title: 'Explain important factors of physical installations' },
      ],
    },
    {
      id: '3',
      title: 'Network Operations',
      weight: 19,
      objectives: [
        { id: 'np009:3.1', title: 'Explain the purpose of organizational processes and procedures' },
        { id: 'np009:3.2', title: 'Given a scenario, use network monitoring technologies' },
        { id: 'np009:3.3', title: 'Explain disaster recovery (DR) concepts' },
        { id: 'np009:3.4', title: 'Given a scenario, implement IPv4 and IPv6 network services' },
        { id: 'np009:3.5', title: 'Compare and contrast network access and management methods' },
      ],
    },
    {
      id: '4',
      title: 'Network Security',
      weight: 14,
      objectives: [
        { id: 'np009:4.1', title: 'Explain the importance of basic network security concepts' },
        { id: 'np009:4.2', title: 'Summarize various types of attacks and their impact to the network' },
        {
          id: 'np009:4.3',
          title: 'Given a scenario, apply network security features, defense techniques, and solutions',
        },
      ],
    },
    {
      id: '5',
      title: 'Network Troubleshooting',
      weight: 24,
      objectives: [
        { id: 'np009:5.1', title: 'Explain the troubleshooting methodology' },
        {
          id: 'np009:5.2',
          title: 'Given a scenario, troubleshoot common cabling and physical interface issues',
        },
        { id: 'np009:5.3', title: 'Given a scenario, troubleshoot common issues with network services' },
        { id: 'np009:5.4', title: 'Given a scenario, troubleshoot common performance issues' },
        {
          id: 'np009:5.5',
          title: 'Given a scenario, use the appropriate tool or protocol to solve networking issues',
        },
      ],
    },
  ],
};

export const blueprints = [ccnaV2, networkPlus009];

const index = new Map(
  blueprints.flatMap((b) =>
    b.domains.flatMap((d) => d.objectives.map((o) => [o.id, { ...o, blueprint: b }] as const)),
  ),
);

/** Looks up an objective; sub-items like "ccna2:4.7.a" resolve to their parent objective. */
export function getObjective(id: string) {
  return index.get(id) ?? index.get(id.replace(/\.[a-z]$/, ''));
}
