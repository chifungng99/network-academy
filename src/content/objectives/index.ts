/**
 * Certification objective lists used for mapping lessons and questions.
 *
 * CCNA 200-301 v2.0 — taken from Cisco Learning Network "CCNA v2.0 Exam Topics" (first test date
 * 3 Feb 2027), read 23 Nov 2026.
 * Network+ N10-009 — domain-level objective titles. To be re-verified against the official CompTIA
 * objectives PDF at the start of Phase 6 (and N10-010 added when final).
 */

export interface Objective {
  id: string;
  title: string;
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
  domains: Domain[];
}

export const ccnaV2: Blueprint = {
  id: 'ccna2',
  name: 'Cisco CCNA 200-301 v2.0',
  source: 'https://learningnetwork.cisco.com/s/ccna-v2-exam-topics',
  domains: [
    {
      id: '1',
      title: 'Network Infrastructure and Connectivity',
      weight: 25,
      objectives: [
        { id: 'ccna2:1.1', title: 'Diagnose interface and cable (copper and fiber) issues' },
        {
          id: 'ccna2:1.2',
          title: 'Describe the role and function of hypervisors, virtual machines, and containers',
        },
        { id: 'ccna2:1.3', title: 'Troubleshoot IPv4 address configuration, assignment, and subnetting' },
        { id: 'ccna2:1.4', title: 'Troubleshoot IPv6 address configuration, assignment, and prefix sizing' },
        { id: 'ccna2:1.5', title: 'Describe wireless principles' },
        {
          id: 'ccna2:1.6',
          title: 'Troubleshoot wired and wireless client connectivity on Windows, macOS, and Linux',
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
        },
        { id: 'ccna2:2.2', title: 'Configure Layer 2 switch port attributes for edge-host connectivity' },
        { id: 'ccna2:2.3', title: 'Validate the accuracy of network documentation using CDP and LLDP' },
        { id: 'ccna2:2.4', title: 'Troubleshoot basic Layer 2/Layer 3 connectivity and device operations' },
        { id: 'ccna2:2.5', title: 'Configure operations of Rapid PVST+' },
      ],
    },
    {
      id: '3',
      title: 'IP Routing',
      weight: 20,
      objectives: [
        { id: 'ccna2:3.1', title: 'Interpret a routing table to identify the next hop for a packet' },
        { id: 'ccna2:3.2', title: 'Troubleshoot IPv4 and IPv6 static routing' },
        { id: 'ccna2:3.3', title: 'Configure single area OSPFv2 for IPv4 and OSPFv3 for IPv6' },
        { id: 'ccna2:3.4', title: 'Interpret the operational status of FHRPs (HSRP and VRRP)' },
      ],
    },
    {
      id: '4',
      title: 'Network Services and Security',
      weight: 20,
      objectives: [
        { id: 'ccna2:4.1', title: 'Configure network devices with local usernames and as an AAA client' },
        { id: 'ccna2:4.2', title: 'Manage device configuration and software files using SFTP/SCP' },
        { id: 'ccna2:4.3', title: 'Configure NAT/PAT on IOS XE routers' },
        { id: 'ccna2:4.4', title: 'Diagnose issues with DNS records' },
        { id: 'ccna2:4.5', title: 'Describe IPsec remote access and site-to-site VPNs' },
        { id: 'ccna2:4.6', title: 'Configure IPv4 access control lists' },
        { id: 'ccna2:4.7', title: 'Configure Layer 2 security features' },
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
        },
        { id: 'ccna2:5.3', title: 'Describe network management approaches' },
        { id: 'ccna2:5.4', title: 'Describe the function of SNMP in network operations' },
        { id: 'ccna2:5.5', title: 'Use configuration management mechanisms such as Ansible' },
        { id: 'ccna2:5.6', title: 'Interpret syslog message content, severity levels, and facilities' },
      ],
    },
  ],
};

export const networkPlus009: Blueprint = {
  id: 'np009',
  name: 'CompTIA Network+ N10-009',
  source: 'https://www.comptia.org/en-us/certifications/network/',
  domains: [
    {
      id: '1',
      title: 'Networking Concepts',
      weight: 23,
      objectives: [
        { id: 'np009:1.1', title: 'Explain concepts related to the OSI reference model' },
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
