# Objective coverage

_Generated from the objective lists and the course content by `tests/unit/coverage.test.ts`. Do not edit by hand: run `npx vitest run tests/unit/coverage.test.ts -u` after changing lessons, questions or objectives._

Target (specification §14): every objective has at least 1 lesson and 3 questions. A question counts towards its own objectives, or its lesson's if it lists none; sub-items count towards their parent.

## Cisco CCNA 200-301 v2.0

**29 of 29 objectives meet the target.** Verified 2026-12-04 against Cisco Learning Network, “200-301 CCNA v2.0 Exam Topics” (official page; links the exam topics PDF).

First test date 3 February 2027; 120 minutes. Domain weights 25/25/20/20/10. Wording and sub-items match the official page.

### 1.0 Network Infrastructure and Connectivity (25%)

| Objective | Lessons | Questions | Target |
| --- | ---: | ---: | :---: |
| 1.1 Diagnose interface and cable (copper and fiber) issues | 5 | 14 | met |
| 1.2 Describe the role and function of hypervisors, virtual machines, and containers | 1 | 6 | met |
| 1.3 Troubleshoot IPv4 address configuration, assignment, and subnetting | 8 | 51 | met |
| 1.4 Troubleshoot IPv6 address configuration, assignment, and prefix sizing | 8 | 47 | met |
| 1.5 Describe wireless principles | 6 | 20 | met |
| 1.6 Troubleshoot wired and wireless client connectivity on Windows, macOS, and Linux | 5 | 22 | met |
| 1.7 Troubleshoot DHCPv4 client, server, and relay on IOS devices | 3 | 18 | met |

Sub-items and the lessons that teach them:

- 1.5.a Band and channel selection: Bands, channels and interference
- 1.5.b RF characteristics: RF fundamentals
- 1.5.c Security protocols: WPA2 and WPA3; Enterprise Wi-Fi and roaming
- 1.5.d Cause of interference: RF fundamentals; Bands, channels and interference

### 2.0 Switching and Network Access (25%)

| Objective | Lessons | Questions | Target |
| --- | ---: | ---: | :---: |
| 2.1 Configure network infrastructure connectivity (switch-to-switch and switch-to-router) | 9 | 42 | met |
| 2.2 Configure Layer 2 switch port attributes for edge-host connectivity | 4 | 10 | met |
| 2.3 Validate the accuracy of network documentation using CDP and LLDP | 1 | 7 | met |
| 2.4 Troubleshoot basic Layer 2/Layer 3 connectivity and device operations | 13 | 34 | met |
| 2.5 Configure operations of Rapid PVST+ | 4 | 21 | met |

Sub-items and the lessons that teach them:

- 2.1.a Layer 2/Layer 3 physical interfaces: Access and trunk ports; Inter-VLAN routing
- 2.1.b Layer 2 802.1Q trunk interfaces: 802.1Q tagging and the native VLAN; Access and trunk ports
- 2.1.c Layer 2/Layer 3 LACP port-channel/EtherChannel: EtherChannel and LACP
- 2.1.d Switch virtual interface (SVI): Inter-VLAN routing
- 2.2.a Desktop, printer, and IOT appliances: VLANs; Power over Ethernet
- 2.2.b Wireless access points (standalone and controller based): Autonomous, controller-based and cloud APs; Access and trunk ports
- 2.2.c Voice over IP phone: Voice VLANs
- 2.2.d Virtualized hosts: Virtualisation: hypervisors, containers, VRFs
- 2.2.e Network appliances: Access and trunk ports; EtherChannel and LACP
- 2.5.a Root port, root bridge (primary/secondary), and other port names: Spanning Tree: root election and port roles
- 2.5.b Port states and roles: Spanning Tree: root election and port roles; RSTP and Rapid PVST+
- 2.5.c PortFast: PortFast, BPDU guard, root guard, loop guard
- 2.5.d Root guard, loop guard, and BPDU guard: PortFast, BPDU guard, root guard, loop guard

### 3.0 IP Routing (20%)

| Objective | Lessons | Questions | Target |
| --- | ---: | ---: | :---: |
| 3.1 Interpret a routing table to identify the next hop for a packet | 11 | 55 | met |
| 3.2 Troubleshoot IPv4 and IPv6 static routing | 3 | 11 | met |
| 3.3 Configure single area OSPFv2 for IPv4 and OSPFv3 for IPv6 | 5 | 33 | met |
| 3.4 Interpret the operational status of FHRPs (HSRP and VRRP) | 2 | 11 | met |

Sub-items and the lessons that teach them:

- 3.2.a Default route: Static, default and floating static routes
- 3.2.b Network route: Static, default and floating static routes
- 3.2.c Host route: Reading a routing table
- 3.2.d Floating static: Static, default and floating static routes
- 3.3.a Neighbor adjacencies (excluding authentication): OSPF neighbours and adjacencies
- 3.3.b Point-to-point: DR/BDR election
- 3.3.c Broadcast (DR/BDR selection): DR/BDR election
- 3.3.d Router ID: OSPF neighbours and adjacencies; OSPFv3 for IPv6

### 4.0 Network Services and Security (20%)

| Objective | Lessons | Questions | Target |
| --- | ---: | ---: | :---: |
| 4.1 Configure network devices with local usernames and as an AAA client | 3 | 12 | met |
| 4.2 Manage device configuration and software files using SFTP/SCP | 1 | 3 | met |
| 4.3 Configure NAT/PAT on IOS XE routers | 7 | 26 | met |
| 4.4 Diagnose issues with DNS records | 5 | 16 | met |
| 4.5 Describe IPsec remote access and site-to-site VPNs | 2 | 12 | met |
| 4.6 Configure IPv4 access control lists | 5 | 26 | met |
| 4.7 Configure Layer 2 security features | 9 | 38 | met |

Sub-items and the lessons that teach them:

- 4.7.a DHCP snooping: Layer 2 security: DHCP snooping, DAI, storm control and RA Guard; DHCP relay
- 4.7.b Dynamic ARP inspection: Layer 2 security: DHCP snooping, DAI, storm control and RA Guard
- 4.7.c Storm control: Layer 2 security: DHCP snooping, DAI, storm control and RA Guard; Layer 2 loops and broadcast storms
- 4.7.d RA guard: IPv6 security considerations; Layer 2 security: DHCP snooping, DAI, storm control and RA Guard
- 4.7.e Port security: Port security

### 5.0 AI, and Network Operations and Management (10%)

| Objective | Lessons | Questions | Target |
| --- | ---: | ---: | :---: |
| 5.1 Describe the role of agentic AI in network operations | 1 | 4 | met |
| 5.2 Select a prompt to send to a generative AI system to support network operations | 1 | 4 | met |
| 5.3 Describe network management approaches | 4 | 11 | met |
| 5.4 Describe the function of SNMP in network operations | 2 | 3 | met |
| 5.5 Use configuration management mechanisms such as Ansible | 3 | 13 | met |
| 5.6 Interpret syslog message content, severity levels, and facilities | 2 | 5 | met |

## CompTIA Network+ N10-009

**25 of 25 objectives meet the target.** Verified 2026-12-04 against CompTIA’s Network+ page (exam code, dates and domain weights, official); objective titles cross-checked against the Common Standards Project transcription of the N10-009 objectives, because the official objectives PDF needs registration.

N10-009 launched 20 June 2024; CompTIA says exams usually retire about three years after launch (around mid-2027). No N10-010 announced as of this check. Re-check the titles against the official PDF when it can be obtained.

### 1.0 Networking Concepts (23%)

| Objective | Lessons | Questions | Target |
| --- | ---: | ---: | :---: |
| 1.1 Explain concepts related to the OSI reference model | 18 | 108 | met |
| 1.2 Compare and contrast networking appliances, applications, and functions | 10 | 36 | met |
| 1.3 Summarize cloud concepts and connectivity options | 11 | 68 | met |
| 1.4 Explain common networking ports, protocols, services, and traffic types | 20 | 67 | met |
| 1.5 Compare and contrast transmission media and transceivers | 4 | 25 | met |
| 1.6 Compare and contrast network topologies, architectures, and types | 11 | 66 | met |
| 1.7 Given a scenario, use appropriate IPv4 network addressing | 9 | 54 | met |
| 1.8 Summarize evolving use cases for modern network environments | 7 | 14 | met |

### 2.0 Network Implementation (20%)

| Objective | Lessons | Questions | Target |
| --- | ---: | ---: | :---: |
| 2.1 Explain characteristics of routing technologies | 17 | 48 | met |
| 2.2 Given a scenario, configure switching technologies and features | 13 | 19 | met |
| 2.3 Given a scenario, select and configure wireless devices and technologies | 7 | 23 | met |
| 2.4 Explain important factors of physical installations | 3 | 11 | met |

### 3.0 Network Operations (19%)

| Objective | Lessons | Questions | Target |
| --- | ---: | ---: | :---: |
| 3.1 Explain the purpose of organizational processes and procedures | 3 | 15 | met |
| 3.2 Given a scenario, use network monitoring technologies | 5 | 23 | met |
| 3.3 Explain disaster recovery (DR) concepts | 2 | 13 | met |
| 3.4 Given a scenario, implement IPv4 and IPv6 network services | 10 | 31 | met |
| 3.5 Compare and contrast network access and management methods | 2 | 5 | met |

### 4.0 Network Security (14%)

| Objective | Lessons | Questions | Target |
| --- | ---: | ---: | :---: |
| 4.1 Explain the importance of basic network security concepts | 13 | 43 | met |
| 4.2 Summarize various types of attacks and their impact to the network | 9 | 40 | met |
| 4.3 Given a scenario, apply network security features, defense techniques, and solutions | 21 | 63 | met |

### 5.0 Network Troubleshooting (24%)

| Objective | Lessons | Questions | Target |
| --- | ---: | ---: | :---: |
| 5.1 Explain the troubleshooting methodology | 2 | 12 | met |
| 5.2 Given a scenario, troubleshoot common cabling and physical interface issues | 3 | 8 | met |
| 5.3 Given a scenario, troubleshoot common issues with network services | 7 | 23 | met |
| 5.4 Given a scenario, troubleshoot common performance issues | 5 | 18 | met |
| 5.5 Given a scenario, use the appropriate tool or protocol to solve networking issues | 16 | 50 | met |
