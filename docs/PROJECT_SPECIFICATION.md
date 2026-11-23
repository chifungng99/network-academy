# Network Academy — Project Specification (Phase 1)

|               |                                                                                                                                                |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Status**    | Draft for approval — no code written yet                                                                                                       |
| **Date**      | 23 November 2026                                                                                                                               |
| **Scope**     | Discovery findings, curriculum, architecture, simulation engine, design system, assessment model, labs, consulting integration, roadmap, risks |
| **Next step** | On approval, begin Phase 2 (Foundation)                                                                                                        |

---

## 1. Executive summary

Network Academy will be an open-source, browser-based networking course in which **every important concept is shown as a working simulation rather than a drawing**. A learner can watch an ARP broadcast flood a switch, open the frame and read every header field, step backwards, change a VLAN or a firewall rule, and replay to see what changes.

The six recommendations that shape everything else:

1. **Build a small, real simulation engine, not a library of hand-made animations.** Each scenario is a topology plus a set of user actions. A deterministic TypeScript engine works out what each device does (MAC learning, ARP, routing lookup, NAT, firewall decision) and records it as an event trace. The animations, packet inspector, device tables and step explanations are all _views of that trace_. This is the single most important decision: it keeps diagrams technically correct, makes them testable, lets you change inputs and see new outcomes, and lets later modules reuse earlier ones. (Details: §7.)
2. **Target CCNA 200-301 v2.0, not v1.1.** Cisco's v2.0 blueprint goes live on **3 February 2027**, and v1.1 can only be sat until 2 February 2027. Starting from beginner level today, you will not be ready by then. Network+ N10-009 is current, but CompTIA has published draft N10-010 objectives and is expected to launch it around mid-2027. The curriculum maps to **CCNA v2.0 and Network+ N10-009**, with an N10-010 mapping added once CompTIA finalises it. (Details: §2.3.)
3. **Make cybersecurity consulting a pathway, not an add-on.** Your real goal is to be a stronger security consultant; the certification is a milestone along the way. A third **Security Consultant pathway** sits alongside the CCNA and Network+ pathways, with a "Consultant Lens" on every relevant topic and a casebook of assessment scenarios.
4. **Expand the 13 modules to 24, grouped into 7 parts.** Your list misses things both exams test heavily: physical media and interface faults, IPv6 as its own topic (NDP, SLAAC, RA Guard), Spanning Tree as its own topic, first-hop redundancy, Layer 2 security, virtualisation, QoS and network automation. Each module stays small enough to finish in one or two sittings. (Details: §4.)
5. **Teach troubleshooting throughout, not only at the end.** Troubleshooting is 24% of Network+, and the CCNA v2.0 verbs have moved from "describe" to "troubleshoot" and "diagnose". Every module includes broken-network exercises; Module 22 then pulls the method together.
6. **Revisit the "what happens when I visit google.com" journey three times.** First as a simplified overview in Module 0, then layer by layer as each module adds detail, and finally at full depth in the Capstone. Seeing the same journey again with more understanding each time is how the pieces fit together.

Recommended stack: **Vite + React + TypeScript, Tailwind CSS, a custom SVG rendering layer for guided simulations, React Flow only for the free-build sandbox, Motion for interface transitions, MDX for lesson content, Zustand for state with versioned localStorage persistence, Vitest and Playwright for tests, and GitHub Pages hosting through GitHub Actions.** Trade-offs are in §8.

---

## 2. Discovery findings

### 2.1 Working directory and environment

| Item                | Finding                                                                       | Implication                                                                                                                                                                                                                                                               |
| ------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project folder      | The project folder was **empty**; not a git repository | Greenfield: no legacy code to work around. Phase 2 starts with `git init`.                                                                                                                                                                                                |
| Node / npm          | Node 24.21, npm 11.19                                                         | Fine for every recommended tool. No pnpm; npm is enough.                                                                                                                                                                                                                  |
| Git                 | 2.39 (Apple). `gh` CLI **not installed**                                      | Installing `gh` makes the Phase 7 GitHub publication smoother (optional).                                                                                                                                                                                                 |
| Hardware            | Apple **M2 (arm64), 8 GB RAM**, macOS 14.2                                    | Lab tooling matters (§10): **EVE-NG will not run** (it needs x86 virtualisation); GNS3 and Cisco Modeling Labs are impractical; 8 GB makes running several VMs at once painful. Packet Tracer, Wireshark and Docker-based Linux/FRRouting labs are the practical options. |
| Lab tools installed | None (no Wireshark, Packet Tracer, Docker/OrbStack, UTM)                      | Lab 0 is a setup lab.                                                                                                                                                                                                                                                     |

### 2.2 Reference site analysis — Protocol Explorer

I used the site at `protocol-explorer-alpha.vercel.app` in a browser: I played the HTTP walkthrough, stepped through it, switched views, opened the packet inspector and browsed the protocol catalogue. I did not view its source code.

**What it is.** A catalogue of 39 protocols (Core, Application, Security), each presented as a single guided scenario. The screen has three synchronised parts:

1. **Scene panel** with a toggle between two views:
   - _Network_: an isometric topology in which the camera zooms to the devices involved in each step.
   - _Sequence_: a ladder diagram with time stamps.
2. **Step Details / Protocol Overview panel**: a step heading, a plain-English paragraph, and key-value facts (layer, port, transport, RFC).
3. **Packet Flow table**: Wireshark-style columns (No., Time, Source, Destination, Protocol, Info, Size), filled in as packets are sent, with Play/Pause, Back, Step, speed (1×) and Reset controls.

**What makes it effective (patterns to adopt):**

| Pattern                                                                                                                                                                                                                                                                            | Why it works                                                                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Three synchronised views of one event** (topology, sequence ladder, packet list)                                                                                                                                                                                                 | Each view answers a different question: _where_ the packet goes, _when_ things happen, and _what_ is on the wire. Seeing all three together builds the right mental model. |
| **Wireshark-style packet inspector** — click a row to open a layered breakdown (Ethernet 14 B → IPv4 20 B → UDP 8 B → DNS), each field with a one-line meaning, plus a hex dump with the selected field's bytes highlighted and a proportional bar showing the size of each header | This is the strongest feature. It joins the concept to the real bytes, and it prepares you to read Wireshark itself.                                                       |
| **"e.g." badges** on values that would differ in a real capture (transaction IDs, checksums)                                                                                                                                                                                       | Honest about what is illustrative and what is fixed by the protocol.                                                                                                       |
| **Camera focus per step**                                                                                                                                                                                                                                                          | Draws attention to the devices that matter right now.                                                                                                                      |
| **Short, accurate prose with caveats** ("browsers now try https:// first; this is the plain version")                                                                                                                                                                              | States its assumptions instead of hiding them.                                                                                                                             |
| **Documentation-reserved addresses** (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24 under RFC 5737; AS 64500–64511 under RFC 5398)                                                                                                                                                 | Realistic, and never points at a real organisation. **We will do the same.**                                                                                               |
| ⌘K search, OSI-layer filter, light/dark themes, keyboard shortcuts                                                                                                                                                                                                                 | Small touches that make it feel like a polished tool.                                                                                                                      |

**Where it stops short of what you need (gaps we fill):**

| Gap                                                                                                                                                                                                     | Network Academy's answer                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Each protocol is **one fixed, pre-scripted scene**; you cannot change anything and see a different result.                                                                                              | Scenarios run on a simulation engine. Change an input (mask, VLAN, rule, route) and the outcome is recomputed.                                                                             |
| The HTTP journey **skips Layer 2 in the narrative**: no ARP for the gateway, no switch forwarding, no NAT on the home router (the inspector shows an Ethernet header, but the story never explains it). | Every remote-destination journey shows the ARP for the gateway, switch forwarding, MAC rewrite at each hop, and NAT translation, because these are exactly the points beginners get wrong. |
| No device state: you cannot see MAC tables, ARP caches, routing tables or NAT tables change.                                                                                                            | A **Device Inspector** shows every table, with changes highlighted at each step.                                                                                                           |
| No curriculum, sequencing, assessment or progress tracking. It is a reference, not a course.                                                                                                            | Full curriculum, mastery model, labs and certification pathways.                                                                                                                           |
| No enterprise, security, wireless or cloud architecture.                                                                                                                                                | Parts E–F of the curriculum.                                                                                                                                                               |
| No "predict before you see" interaction.                                                                                                                                                                | **Prediction checkpoints**: the simulation pauses and asks "which port will the switch send this frame out of?" before revealing the answer.                                               |

**Our visual identity will be deliberately different.** The reference uses an isometric, blueprint-blue, light-first style. We will use a **dark-first, schematic, top-down style** close to real enterprise network diagrams (the Visio/draw.io-style documents you review on engagements), with our own icon set. Recognising real network diagrams is a consulting skill, so the visual style should train it.

### 2.3 Certification landscape (verified 23 Nov 2026)

#### Cisco CCNA 200-301

Source: Cisco Learning Network official exam topics pages.

| Version  | Status                                                        | Domains (weight)                                                                                                                                                                                                |
| -------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **v1.1** | Current; **last test date 2 Feb 2027**                        | Network Fundamentals 20% · Network Access 20% · IP Connectivity 25% · IP Services 10% · Security Fundamentals 15% · Automation & Programmability 10%                                                            |
| **v2.0** | **First test date 3 Feb 2027** (blueprint published May 2026) | **1.0 Network Infrastructure & Connectivity 25%** · **2.0 Switching & Network Access 25%** · **3.0 IP Routing 20%** · **4.0 Network Services & Security 20%** · **5.0 AI, Network Operations & Management 10%** |

Notable v2.0 objectives:

- **Infrastructure:** diagnose cable and interface faults; hypervisors, VMs and containers; troubleshoot IPv4 and IPv6 addressing; troubleshoot client connectivity on Windows, macOS and Linux; troubleshoot DHCPv4 relay.
- **Switching:** trunks, SVIs, LACP, CDP and LLDP; _configure_ Rapid PVST+ (root guard, loop guard, BPDU guard).
- **Routing:** single-area OSPFv2 **and OSPFv3**; HSRP and VRRP status; floating static routes.
- **Services:** AAA (TACACS+ and RADIUS); SFTP and SCP; NAT/PAT on IOS XE; DNS record diagnosis; IPsec; ACLs.
- **Layer 2 security:** DHCP snooping, Dynamic ARP Inspection (DAI), storm control, RA Guard, port security.
- **Operations:** agentic AI in network operations, writing prompts for generative AI, management approaches, SNMP, Ansible, syslog.

> **Decision:** map the CCNA pathway to **v2.0**. Its emphasis on troubleshooting and Layer 2 security suits a security consultant well.

#### CompTIA Network+

Source: CompTIA certification page and CompTIA's "exam objectives under development" page, as summarised by a training provider. The N10-010 details are a draft and must be re-checked before Phase 6.

| Version     | Status                                                                                            | Domains (weight)                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **N10-009** | Current (launched 20 Jun 2024); retirement expected around 2027                                   | 1.0 Networking Concepts 23% · 2.0 Network Implementation 20% · 3.0 Network Operations 19% · 4.0 Network Security 14% · 5.0 Network Troubleshooting 24%                                                                                                                                                                                                                                                                                 |
| **N10-010** | **Draft objectives published**; launch not announced (estimated mid-2027); weightings not yet set | Same five domain names. Adds: AI (generative, non-generative and agentic), business impact of attacks, governance and vendor management, deeper STP, CDP/LLDP, MLAG, Wi-Fi 6E and Wi-Fi 7, more on physical installations, telephony troubleshooting, containers and microservices. Drops: the port table (reduced to well-known vs dynamic), the formal troubleshooting methodology, SASE/SSE, and several media and connector types. |

> **Decision:** map to **N10-009** now. Tag content that N10-010 adds or drops so the pathway can switch over without rewriting lessons. Re-verify both blueprints at the start of Phase 6.

**Exam integrity rule.** Cisco and CompTIA exam content is covered by non-disclosure agreements. Every practice question in this project will be **original**, written against the public objectives. Nothing will be sourced from brain-dumps or "real exam question" sites.

---

## 3. Assumptions I'm challenging

| Your assumption                                                                       | My challenge                                                                                                                                                                                                                                                        | Proposal                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Build diagrams and animations for each concept."                                     | Hand-scripted animations are where inaccuracy creeps in. The reference site's HTTP flow quietly skips ARP and NAT because nothing forces a script to be complete. Scripts also cannot answer "what if I change this?".                                              | A **simulation engine** produces the events, and the animations replay them (§7). Narration is attached to engine events, not drawn by hand.                                                                                                                                                                                                                                                                                                                              |
| "Every concept must have its own interactive visualisation."                          | Yes in spirit, but a fully simulated scene for every bullet point would take years and spread effort thin. Some concepts (LAN vs WAN, bandwidth vs throughput) are better as small interactive explainers.                                                          | **Three tiers** of interactive (§5.2): _Flagship simulations_ (about 25, engine-driven), _Interactive explainers_ (calculators, sliders, toggles), and _Annotated diagrams_ (clickable static topologies). Every topic gets at least an explainer; every core concept gets a flagship simulation.                                                                                                                                                                         |
| "Build a switch simulation where I create devices, connect them and configure VLANs." | A full Packet Tracer clone is a multi-year project and Packet Tracer is free anyway. Parsing a real Cisco IOS command line is also a trap.                                                                                                                          | A **sandbox** where you place hosts, switches and routers, then configure VLANs, IP addresses, routes and ACLs **through forms**, with **read-only simulated `show` commands** (`show mac address-table`, `show ip route`, `show vlan brief`, `show ip arp`, `show interfaces trunk`). Interpreting `show` output is examined on CCNA; typing configuration you will practise in real Packet Tracer labs. A configuration CLI can be added later if it proves worthwhile. |
| "Visit google.com" as a single TCP + TLS animation.                                   | Chrome talking to Google today usually uses **HTTP/3 over QUIC (UDP 443)**, not TCP; the browser may use DNS-over-HTTPS; DNS may return HTTPS/SVCB records. A pure TCP story would teach something that is no longer typical.                                       | The journey states its assumptions and offers **toggles**: HTTP/2 over TLS 1.3/TCP (default, best for learning) vs HTTP/3 over QUIC; operating-system DNS vs browser DoH; cold vs warm caches; IPv4 + NAT vs IPv6. The engine runs the variants and you compare them.                                                                                                                                                                                                     |
| The Essential Eight as a key network-security framework.                              | The Essential Eight is almost entirely about endpoints and identity (patching, MFA, admin privileges, application control, macros, backups). It says very little about network segmentation or firewalls. Using it as the network benchmark would weaken a finding. | Map network findings primarily to **ISO/IEC 27001:2022 Annex A 8.20–8.23**, **NIST CSF 2.0** (PR.IR, DE.CM, PR.PS), the **ACSC ISM** networking and gateway guidelines, **CIS Controls v8.1** (Controls 12 and 13) and **PCI DSS v4.0.1** (Requirement 1, segmentation testing in 11.4.5). Mention Essential Eight only where it genuinely applies (patching network devices, MFA on remote access, restricting admin privileges on management planes).                   |
| Learn in module order 1→13, troubleshooting last.                                     | Troubleshooting is a skill you build in every module, and both exams weight it heavily.                                                                                                                                                                             | Every module has troubleshooting exercises; Module 22 adds the method and mixed-fault scenarios.                                                                                                                                                                                                                                                                                                                                                                          |
| "Mastered" once tests are passed.                                                     | Passing a quiz straight after reading measures short-term recall.                                                                                                                                                                                                   | Mastery needs a **delayed re-check** (§9): a topic is _mastered_ only after passing again 3 or more days later, and it can _decay_ back to _needs review_.                                                                                                                                                                                                                                                                                                                |
| Next.js                                                                               | Server rendering and a server add nothing for a static course hosted on GitHub Pages, and they bring deployment constraints.                                                                                                                                        | Vite single-page app (§8).                                                                                                                                                                                                                                                                                                                                                                                                                                                |

---

## 4. Curriculum

### 4.1 Teaching model

Each **topic** (the smallest teachable unit, roughly 10–25 minutes) follows the same arc:

```
1. Why?        The problem this technology solves; what broke before it existed
2. Concept     First-principles explanation; every acronym spelled out on first use; glossary hover
3. See it      Interactive simulation or explainer, with prediction checkpoints
4. Do it       Change inputs, break it, fix it (sandbox / what-if)
5. Check       Knowledge check (4–8 questions, mixed types)
6. Apply       Enterprise scenario + Consultant Lens (where relevant)
7. Deeper      Optional: real-world variations, RFC references, production caveats
```

**Spiral structure.** The google.com journey appears in Module 0 (overview), comes back zoomed in within Modules 2, 5, 9, 11–14 (each adds its layer), and appears at full depth in Module 23.

**Two distinctions repeated everywhere** (as you asked):

- Logical vs physical communication.
- Layer 2 vs Layer 3 addressing.
- Frame vs packet vs segment.
- Local vs remote delivery.
- Broadcast vs unicast.
- Encapsulation vs decapsulation.
- Control plane vs data plane.

These are built into the visual language (§6.3), not left to the prose.

### 4.2 Module map (24 modules in 7 parts)

Legend:

- **C** = CCNA 200-301 v2.0 objective
- **N** = Network+ N10-009 objective
- ★ = flagship simulation

#### Part A — Foundations

| #      | Module                                        | Key topics                                                                                                                                                                                                                                                                                                                                                                                         | Flagship interactive                                                                                                                                                                                                   | Exam map                         |
| ------ | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| **00** | **Orientation: the journey of a web request** | How to use the platform; the google.com journey at summary level; what the rest of the course zooms into                                                                                                                                                                                                                                                                                           | ★ _Web Request Journey_ (summary mode)                                                                                                                                                                                 | —                                |
| **01** | **Networking fundamentals**                   | What a network is; LAN/WAN/WLAN/MAN/PAN; topologies (star, mesh, bus, ring, hybrid, hub-and-spoke); client-server vs peer-to-peer; physical vs logical; devices and their roles (NIC, switch, router, firewall, AP, WLC, load balancer, server, endpoint); bandwidth vs throughput vs latency vs jitter; packet vs circuit switching; unicast/multicast/broadcast/anycast; first look at MAC vs IP | ★ _Packet vs Circuit Switching race_; _Cast-type explorer_ (same topology, four delivery types); _Bandwidth/latency pipe_ explainer                                                                                    | N 1.1–1.2, 1.6–1.7; C 1.x        |
| **02** | **OSI & TCP/IP models**                       | 7 OSI layers and 4/5-layer TCP/IP; job of each layer; PDUs (bits, frame, packet, segment/datagram, data); encapsulation and decapsulation; how the models map; real protocols at each layer; layer-based troubleshooting (bottom-up, top-down, divide-and-conquer)                                                                                                                                 | ★ _Protocol Stack Elevator_: data goes down the sender's stack, across the wire as bits, through a switch (to L2) and a router (to L3), and up the receiver's stack, with each header added or removed and inspectable | N 1.1; N10-010 adds TCP/IP model |
| **03** | **IPv4 addressing & subnetting**              | Binary and dotted-decimal; network vs host portion; masks and CIDR; network, broadcast and usable range; classful history (on N10-010); private (RFC 1918), APIPA (169.254/16), loopback, CGNAT (100.64/10), documentation ranges; static vs dynamic; default gateway and _why_ hosts need it; subnetting method; VLSM design; summarisation                                                       | ★ _Subnet Calculator & IP Explorer_ (bit-level view, edit any octet or prefix); ★ _VLSM Planner_ (allocate subnets to departments); _Subnetting drill_ (endless generated questions)                                   | C 1.3; N 1.7                     |

#### Part B — The local network

| #      | Module                                             | Key topics                                                                                                                                                                                                                                                                                                                                              | Flagship interactive                                                                                                                                                                     | Exam map                     |
| ------ | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| **04** | **Physical layer, media & interfaces** _(new)_     | Copper (Cat5e–Cat8, UTP/STP), fibre (single-mode vs multimode), connectors and transceivers (RJ45, LC/SC, SFP/SFP+/QSFP), PoE standards and power budgets, speed/duplex and auto-negotiation, interface errors (CRC, runts, giants, late collisions) and what they reveal, structured cabling                                                           | _Duplex-mismatch simulator_ (watch late collisions and CRC errors accumulate); _Cable and transceiver picker_; _Interface counter reader_                                                | C 1.1, 2.2; N 1.5, 2.x, 5.2  |
| **05** | **Ethernet, MAC & ARP**                            | Ethernet II frame format (preamble, addresses, EtherType, FCS); MAC structure (OUI, unicast vs multicast bit, locally administered bit); ARP request and reply; ARP cache and timeouts; gratuitous ARP; _local vs remote_ ARP (ARP for the gateway, not the destination); broadcast vs collision domains; MTU (1500), jumbo frames, 802.1Q tag overhead | ★ _ARP on a LAN_ (broadcast, reply, cache learned, unicast frame); ★ _Local vs Remote Delivery_ (same host sends to a neighbour, then to an off-subnet server; compare); Frame inspector | C 1.x, 2.x; N 1.x            |
| **06** | **IPv6** _(split out)_                             | Why IPv6; notation and compression; prefix sizes; global unicast, unique local, link-local, multicast, anycast; modified EUI-64; SLAAC vs DHCPv6 (stateful and stateless); Neighbor Discovery (NS/NA replaces ARP, RS/RA); dual-stack; security consequences (RA spoofing → RA Guard)                                                                   | ★ _IPv6 address anatomy_; ★ _SLAAC & NDP_ (a host joins and forms its addresses; contrast with ARP); _Compression drill_                                                                 | C 1.4, 3.2–3.3, 4.7.d; N 1.x |
| **07** | **Switching & VLANs**                              | Switch forwarding logic (learn, flood, forward, filter); MAC aging; MAC table; VLANs and why they exist; access vs trunk ports; 802.1Q tagging; native VLAN (and VLAN hopping); voice VLANs; SVIs; CDP/LLDP; port security (sticky MAC, violation modes)                                                                                                | ★ _Switch Lab sandbox_ (add hosts, cable to ports, assign VLANs, set trunks, send traffic; live MAC table + `show` output); ★ _Trunk tagging_ (watch tags added and removed at each hop) | C 2.1–2.4, 4.7.e; N 2.x      |
| **08** | **Spanning Tree & link aggregation** _(split out)_ | Why loops are fatal (broadcast storms, MAC table instability); STP root election (bridge ID), port roles and states; RSTP and Rapid PVST+; PortFast; BPDU guard, root guard, loop guard; EtherChannel with LACP; MLAG (N10-010)                                                                                                                         | ★ _Broadcast Storm_ (remove STP and watch it fail); ★ _Root Bridge Election_ (change priorities and watch the tree reconverge); _EtherChannel load-sharing_ explainer                    | C 2.1.c, 2.5; N 2.x          |

#### Part C — Routing

| #      | Module                                   | Key topics                                                                                                                                                                                                                                                                                                                                                    | Flagship interactive                                                                                                                                                                                         | Exam map                     |
| ------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| **09** | **IP routing fundamentals**              | What a router does; routing table anatomy (code, prefix, AD, metric, next hop, interface); connected and local routes; static, default, host and floating static routes; **longest prefix match → AD → metric**; recursive lookup; MAC rewrite at each hop and TTL decrement; inter-VLAN routing (router-on-a-stick vs Layer 3 switch SVIs); default gateways | ★ _Router Decision Engine_ (pick a destination IP, watch LPM against the table, see the frame rewritten); ★ _Multi-subnet journey_ (3 routers, 4 subnets); ★ _Inter-VLAN routing_ (two designs side by side) | C 3.1–3.2, 2.1.d; N 1.x, 2.x |
| **10** | **Dynamic routing & gateway redundancy** | Why dynamic routing exists; distance vector vs link state; OSPFv2/v3 single area (hello, neighbour states, DR/BDR, LSAs, SPF, cost, router ID); BGP fundamentals (AS, eBGP, path attributes at concept level, the internet as networks of networks, BGP hijacks and RPKI for security); FHRP (HSRP and VRRP, virtual IP and MAC)                              | ★ _OSPF Adjacency & SPF_ (neighbours form, LSAs flood, SPF tree computed, link fails and reconverges); ★ _HSRP failover_; _BGP internet map_ (AS paths, a route leak or hijack scenario)                     | C 3.3–3.4; N 1.x, 2.x        |

#### Part D — Services & protocols

| #      | Module                                 | Key topics                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Flagship interactive                                                                                                                                                                                                                    | Exam map                         |
| ------ | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| **11** | **Transport layer**                    | Ports and sockets (5-tuple); well-known, registered and ephemeral ranges; UDP; TCP header; three-way handshake; sequence and acknowledgement numbers; windowing and flow control; retransmission; FIN/RST teardown; TIME_WAIT; QUIC (why it runs on UDP, 0-RTT/1-RTT, connection IDs)                                                                                                                                                                                                                                   | ★ _TCP Handshake & Data Transfer_ (sequence and ACK numbers live; drop a segment and watch retransmission); ★ _TCP vs UDP vs QUIC_ side by side; _Socket table_ explainer                                                               | C 1.x; N 1.4                     |
| **12** | **DNS, DHCP & NTP**                    | DNS hierarchy (root → TLD → authoritative); recursive vs iterative; stub resolvers; caching and TTL; record types (A, AAAA, CNAME, MX, TXT, NS, PTR, SOA, SRV, HTTPS/SVCB); reverse DNS; DoH and DoT; DNS security (poisoning, tunnelling, DNSSEC overview). DHCP DORA; leases and renewal (T1/T2); scopes, exclusions, reservations, options (3, 6, 15, 43); DHCP relay (`ip helper-address`); DHCP starvation and rogue servers → DHCP snooping. NTP stratum and why time matters for logs, Kerberos and certificates | ★ _DNS Resolution_ (cold cache, full iterative walk; warm cache comparison); ★ _DHCP DORA_ (including a relay across a router); ★ _Rogue DHCP attack & snooping defence_                                                                | C 1.7, 4.4, 4.7.a; N 1.x, 3.x    |
| **13** | **Application & management protocols** | HTTP semantics, versions 1.1/2/3; TLS 1.3 handshake, certificates and the chain of trust, SNI, why TLS ≠ "secure site"; SSH (and why not Telnet); FTP (active vs passive), SFTP, SCP, TFTP; SMTP, IMAP, POP3 (and SPF, DKIM, DMARC as DNS TXT); SNMP v1/v2c/v3; syslog severities and facilities; ICMP (echo, unreachable, time exceeded, how traceroute works); for each: purpose, process, ports, security implications, where you meet it                                                                            | ★ _TLS 1.3 Handshake_ (what is encrypted when); ★ _Traceroute explained_ (TTL expiry hop by hop); _Protocol Explorer catalogue_ (per-protocol sequence + packet inspector, similar to the reference site's format, built on our engine) | C 4.2, 4.4, 5.4, 5.6; N 1.4, 3.x |
| **14** | **NAT & PAT**                          | Why NAT exists (IPv4 exhaustion); static NAT, dynamic NAT, PAT/overload; inside/outside local/global terminology; NAT table; destination NAT and port forwarding; CGNAT; NAT is not a security control (but has security side effects); NAT and IPv6                                                                                                                                                                                                                                                                    | ★ _NAT/PAT translation_ (three internal hosts share one public IP; the NAT table grows; return traffic is matched); _Port-forward to DMZ_ scenario                                                                                      | C 4.3; N 1.x                     |

#### Part E — Security

| #      | Module                                               | Key topics                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Flagship interactive                                                                                                                                                                                                                                                                       | Exam map               |
| ------ | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| **15** | **Firewalls, ACLs & segmentation**                   | Stateless packet filtering vs stateful inspection (connection table); NGFW (App-ID, User-ID, TLS inspection, IPS); standard, extended and named ACLs and placement; implicit deny; rule ordering, shadowing and redundancy; zones; DMZ designs (single and dual firewall); segmentation vs microsegmentation; east-west vs north-south traffic                                                                                                                        | ★ _Firewall Rule Lab_ (write rules; fire test traffic; see _allow / deny (reject) / drop_ differ on the wire — RST or ICMP unreachable vs silence); ★ _Stateful vs stateless_ (return traffic handling); ★ _Segmentation designer_ (flat network → zoned network; replay lateral movement) | C 4.6; N 4.x           |
| **16** | **Secure access: VPN, ZTNA, NAC & Layer 2 security** | IPsec (IKEv2, ESP, transport vs tunnel mode, SAs); site-to-site vs remote access; SSL/TLS VPNs; split vs full tunnel; ZTNA vs VPN; SASE/SSE overview; 802.1X (supplicant, authenticator, authentication server, EAP); RADIUS vs TACACS+; AAA for device management; NAC posture; DHCP snooping, DAI, storm control, RA Guard, port security, BPDU guard as a security control                                                                                         | ★ _IPsec Tunnel_ (packet before and after ESP encapsulation; what an on-path observer sees); ★ _802.1X port authentication_; ★ _ARP spoofing attack & DAI defence_                                                                                                                         | C 4.1, 4.5, 4.7; N 4.x |
| **17** | **Threats, attacks & monitoring**                    | Attack catalogue mapped to layers (MAC flooding, ARP poisoning, VLAN hopping, rogue DHCP, DNS poisoning and tunnelling, DoS/DDoS, on-path, BGP hijack, wireless attacks, password sniffing); IDS vs IPS (signature, anomaly; inline vs tap/SPAN); NetFlow/IPFIX; syslog → SIEM; packet capture strategy; common misconfigurations (any-any rules, flat networks, exposed management planes, SNMP default communities, Telnet, default credentials, unused open ports) | ★ _Attack & Defend lab_ (choose an attack, watch it work on an unprotected network, enable the control, replay); _Where to place the IDS sensor_ explainer                                                                                                                                 | N 4.x; C 4.7           |

#### Part F — Enterprise, wireless, operations & cloud

| #      | Module                                    | Key topics                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Flagship interactive                                                                                                                                                                                                                              | Exam map                 |
| ------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| **18** | **Wireless networking**                   | RF basics (frequency, attenuation, SNR, RSSI); 2.4/5/6 GHz; channels and overlap; channel width; 802.11 standards to Wi-Fi 7; SSID/BSSID/ESSID; autonomous vs controller-based vs cloud-managed APs; CAPWAP; roaming; WPA2-PSK vs WPA2/WPA3-Enterprise; SAE; 802.1X on Wi-Fi; guest networks and captive portals; wireless attacks (evil twin, deauthentication, KRACK-class issues, PSK cracking)                                                                             | ★ _Channel planner_ (place APs; see co-channel interference on 2.4 vs 5 GHz); ★ _WPA2 4-way handshake vs WPA3-SAE_; _Roaming_ explainer                                                                                                           | C 1.5, 1.6, 2.2.b; N 2.x |
| **19** | **Enterprise & data-centre architecture** | Three-tier (core/distribution/access) vs collapsed core; spine-leaf and why east-west traffic drove it; WAN options (MPLS, broadband, SD-WAN); load balancers (L4 vs L7, health checks); forward vs reverse proxies; high availability (redundant links, devices, power; active/active vs active/passive); virtualisation (hypervisors, VMs, containers, VRFs, overlays such as VXLAN at concept level); QoS (classification, marking, queuing, policing vs shaping)           | ★ _Enterprise Reference Network_ (a full clickable HQ + branch + DC + cloud topology, the "map" the whole course returns to); ★ _Failover_ (kill a core link or device; watch convergence); ★ _Load balancer & reverse proxy_                     | C 1.2; N 1.x, 2.x, 3.x   |
| **20** | **Network operations & automation**       | Documentation (physical/logical diagrams, IPAM, asset inventory); configuration management (baselines, golden configs, drift, backups); change management; monitoring (SNMP polling vs traps, NetFlow, syslog, metrics); availability metrics (MTTR, MTBF, RPO, RTO); management approaches (device, controller, cloud, IaC); REST APIs and JSON; Ansible basics; AI in network operations (agentic AI, prompting with data-classification awareness)                          | _Config drift detector_ (compare running config to baseline); _Monitoring stack_ explainer; _Prompt-for-NetOps_ exercise (CCNA 5.2)                                                                                                               | C 5.1–5.6; N 3.x         |
| **21** | **Cloud networking (AWS & Azure)**        | VPC/VNet; subnets (public vs private is a _routing_ property); route tables; IGW, NAT gateway; Security Groups (stateful) vs NACLs (stateless) vs Azure NSGs and ASGs; peering (non-transitive); Transit Gateway / Virtual WAN / hub-spoke; private endpoints / PrivateLink; VPN gateways; Direct Connect / ExpressRoute; load balancers (ALB/NLB, Azure LB/Application Gateway); cloud DNS (Route 53, Azure DNS, private zones); shared responsibility; common cloud findings | ★ _On-prem ↔ Cloud equivalence map_ (toggle an enterprise topology into its AWS and Azure equivalents); ★ _VPC packet walk_ (an EC2 instance reaches the internet through the NAT gateway; trace each control it passes); ★ _Hybrid connectivity_ | N 1.x; C 1.2             |

#### Part G — Mastery

| #      | Module                                  | Key topics                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Flagship interactive                                                                                                                                                                                                     | Exam map          |
| ------ | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| **22** | **Troubleshooting methodology & tools** | CompTIA 7-step method; bottom-up, top-down and divide-and-conquer; tools in depth: `ping`, `traceroute`/`tracert`, `ipconfig`/`ifconfig`/`ip`, `nslookup`, `dig`, `arp`, `netstat`/`ss`, `route`, `curl`, `tcpdump`, Wireshark (filters, follow stream); reading the output; fault catalogue: physical, interface, IP config, DNS, routing, firewall, packet loss, latency, MTU/fragmentation (PMTUD black holes), DHCP, VLAN, routing loops, asymmetric routing | ★ _Troubleshooting Tickets_ (a broken network plus a simulated terminal; run commands whose output comes from the engine; find the fault); _Command reference_ with annotated sample output for Windows, macOS and Linux | N 5.x; C 1.6, 2.4 |
| **23** | **Capstone**                            | (1) The google.com journey at full depth, with all toggles; (2) build a segmented enterprise network in the sandbox to a brief; (3) consulting case: review a fictional client's diagrams, firewall rulebase and cloud configuration, then write findings                                                                                                                                                                                                        | ★ _Web Request Journey_ (full mode); case-study workbench                                                                                                                                                                | All               |

### 4.3 Mapping your original 13 modules to the new structure

| Your module                    | Where it lives now                                                                                                            |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| 01 Fundamentals                | 01 (plus physical media moved to 04)                                                                                          |
| 02 OSI/TCP-IP                  | 02                                                                                                                            |
| 03 IP addressing & subnetting  | 03 (IPv4) + 06 (IPv6)                                                                                                         |
| 04 Ethernet, MAC, ARP          | 05 (VLAN tagging detail in 07)                                                                                                |
| 05 Switching                   | 07 + 08 (STP/EtherChannel split out)                                                                                          |
| 06 Routing                     | 09 + 10 (OSPF/BGP/FHRP split out)                                                                                             |
| 07 Transport & application     | 11 + 13                                                                                                                       |
| 08 DNS & DHCP                  | 12                                                                                                                            |
| 09 Firewalls & security        | 14 (NAT) + 15 + 16 + 17                                                                                                       |
| 10 Wireless                    | 18                                                                                                                            |
| 11 Infrastructure & enterprise | 19 + 20                                                                                                                       |
| 12 Cloud                       | 21                                                                                                                            |
| 13 Troubleshooting             | 22 (and threaded through all modules)                                                                                         |
| —                              | **New:** 00 Orientation, 04 Physical layer, 06 IPv6, 08 STP, 10 Dynamic routing/FHRP, 20 Operations & automation, 23 Capstone |

### 4.4 Learning progression and prerequisites

```mermaid
graph LR
  M00[00 Orientation] --> M01[01 Fundamentals] --> M02[02 OSI/TCP-IP] --> M03[03 IPv4]
  M02 --> M04[04 Physical]
  M03 --> M05[05 Ethernet/ARP]
  M04 --> M05
  M05 --> M06[06 IPv6]
  M05 --> M07[07 Switching/VLANs] --> M08[08 STP/LACP]
  M03 --> M09[09 Routing]
  M07 --> M09 --> M10[10 OSPF/BGP/FHRP]
  M09 --> M11[11 Transport] --> M12[12 DNS/DHCP/NTP] --> M13[13 App protocols]
  M09 --> M14[14 NAT]
  M11 --> M15[15 Firewalls]
  M14 --> M15 --> M16[16 Secure access] --> M17[17 Attacks & monitoring]
  M07 --> M18[18 Wireless]
  M16 --> M18
  M10 --> M19[19 Enterprise arch]
  M15 --> M19 --> M20[20 Ops & automation]
  M19 --> M21[21 Cloud]
  M17 --> M22[22 Troubleshooting]
  M20 --> M22
  M21 --> M22 --> M23[23 Capstone]
```

Prerequisites are **advisory, not locked**. The dashboard recommends the next module and warns if prerequisites have not been mastered, but you can explore freely. Locking content frustrates curious learners.

### 4.5 Pathways

| Pathway                                | Contents                                                                                                                                                                                                                                                                                     |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Shared Core** (default)              | Every module at the depth both exams share (roughly 75–80% of the content)                                                                                                                                                                                                                   |
| **CCNA v2.0** (activate later)         | Cisco-specific depth: IOS/IOS XE configuration and verification syntax, Rapid PVST+ configuration, OSPFv3, HSRP/VRRP output, CDP, Cisco wireless architectures and WLC GUI, NAT on IOS XE, AAA client configuration, Ansible, AI prompting (5.2); Packet Tracer labs; v2.0 objective tracker |
| **Network+ N10-009** (activate later)  | Vendor-neutral breadth: physical installations, rack/power/environmental, documentation types, DR metrics, port-number recall, cloud concepts, SASE/SSE, 7-step method, tool identification; N10-010 delta tags                                                                              |
| **Security Consultant** (your pathway) | Consultant Lens panels, the casebook (§11), evidence-request templates, framework mappings, findings-writing exercises; can run alongside either exam pathway                                                                                                                                |

Pathways are **filters and overlays** on one body of content, not separate courses. Each lesson carries objective tags; a pathway selects tagged extensions and drives the readiness dashboard.

---

## 5. Learning experience

### 5.1 Application structure (navigation)

| Area              | Purpose                                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**     | Next recommended topic; overall progress; mastery heatmap by module; reviews due today (spaced re-checks); weak areas; pathway readiness |
| **Learn**         | Parts → Modules → Topics (lessons)                                                                                                       |
| **Simulations**   | Index of every flagship simulation, launchable on its own (the "Protocol Explorer" equivalent)                                           |
| **Sandbox**       | Free-build network lab                                                                                                                   |
| **Labs**          | Hands-on lab guides for real tools                                                                                                       |
| **Practice**      | Knowledge checks, subnetting drill, module assessments; mock exams in Phase 6                                                            |
| **Casebook**      | Consulting scenarios and Consultant Lens index                                                                                           |
| **Certification** | Pathway selection, objective trackers, readiness                                                                                         |
| **Glossary**      | Every term, with hover cards available throughout the app                                                                                |
| **Progress**      | Detailed history; export/import of progress                                                                                              |

### 5.2 Three tiers of interactive

| Tier                      | Example                                                                | Built from                                                          |
| ------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------- |
| **Flagship simulation**   | ARP on a LAN, OSPF SPF, Firewall Rule Lab, Web Request Journey         | Simulation engine + scenario definition + Simulation Workspace      |
| **Interactive explainer** | Subnet calculator, cast-type explorer, channel planner, bandwidth pipe | Custom React components; may use engine utilities (e.g. IP maths)   |
| **Annotated diagram**     | Enterprise reference network, three-tier vs spine-leaf                 | TopologyCanvas in static mode with clickable devices and info cards |

### 5.3 The Simulation Workspace (the centrepiece)

```
┌──────────────────────────────────────────────────────────────┬───────────────────────────┐
│ [Topology] [Sequence] [Layers]              assumptions ⓘ    │  STEP 6 / 23              │
│                                                              │  Switch forwards frame    │
│      PC-A ──── SW1 ──── R1 ──── (ISP) ──── … ──── Server     │  Why: SW1 knows 00:1a…    │
│        ●═══▶                                                 │  is on Gi0/24 (learned    │
│   (packet travels the link; colour = layer)                  │  in step 3) → forwards,   │
│                                                              │  doesn't flood.           │
│                                                              │  ── Facts ──              │
│                                                              │  Src MAC  …  Dst MAC  …   │
│                                                              │  [Predict ▸] [Deeper ▾]   │
├──────────────────────────────────────────────────────────────┴───────────────────────────┤
│ ◀◀  ◀  ▶ PLAY  ▶  ▶▶   speed 0.25×–4×   ─────●──────── timeline (scrubbable)   ⟲ reset   │
├────────────────────────────────────────────┬─────────────────────────────────────────────┤
│ PACKET LIST  No. Time Src Dst Proto Info   │ INSPECTOR  [Packet] [Device: SW1]            │
│  …                                         │ ▸ Ethernet II  ▸ 802.1Q  ▸ IPv4  ▸ TCP  ▸ … │
│                                            │ hex dump with field highlight                │
└────────────────────────────────────────────┴─────────────────────────────────────────────┘
```

- **Topology view:** devices, links and moving PDUs; click a device for its Device Inspector; click a link for its properties.
- **Sequence view:** a ladder diagram of the same trace.
- **Layers view:** the protocol stacks of the source and destination (and of intermediate devices up to the layer they process), showing encapsulation and decapsulation live.
- **Device Inspector:** interfaces, MAC table, ARP cache, routing table, NAT table, firewall connection table, DHCP leases, DNS cache. Rows that changed this step are highlighted, with a "why" tooltip.
- **Packet Inspector:** layered dissection, field explanations, hex with highlighting, "illustrative value" badges, header-size bar.
- **Step panel:** what happened, _why_ it happened (the decision logic, e.g. "LPM: /24 beats /0"), facts, an optional "Deeper" expander for production nuance, and **prediction checkpoints**.
- **Controls:** play/pause, step forward/back, jump to start/end, scrub, speed, reset, keyboard shortcuts (Space, ←, →, R). Under `prefers-reduced-motion`, packets jump between positions instead of gliding.
- **What-if panel** (on simulations that support it): change parameters (VLAN, mask, rule, cache state, protocol variant) → re-run.
- **Assumptions drawer:** every simulation lists its assumptions (e.g. "Windows 11 host; ARP cache empty; resolver has the answer cached; MTU 1500").

### 5.4 Lesson page anatomy

MDX lesson body (prose, callouts, glossary terms) with embedded components:

- `<Simulation id="arp-local" />`
- `<Explainer id="subnet-calculator" />`
- `<Check id="m05-arp-1" />`
- `<ConsultantLens topic="arp" />`
- `<Scenario id="…" />`
- `<Deeper>…</Deeper>`
- `<ProductionNote>…</ProductionNote>` (marks where real behaviour differs from the teaching model)

---

## 6. Design system

### 6.1 Principles

1. **Diagrams first.** The simulation takes the largest share of the screen; prose supports it.
2. **Every animation means something.** If an element moves, a network event happened. No decorative motion.
3. **Consistent visual grammar.** A colour or shape means the same thing in every module.
4. **Calm, technical, legible.** Dark by default, high contrast, monospace for anything on the wire.
5. **Accessible.** WCAG 2.2 AA contrast; colour is never the only signal (shape and label too); full keyboard operation; reduced-motion mode; screen-reader text for each step.

### 6.2 Foundations

| Token            | Proposal                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------- |
| Themes           | Dark (default) + Light; CSS variables; Tailwind v4 `@theme` tokens                                                  |
| Surfaces         | Near-black blue-grey canvas (`#0B1020`-ish), raised panels, subtle grid on the canvas only                          |
| Type             | **Inter** (UI), **JetBrains Mono** (addresses, hex, CLI) — both open-licence and self-hosted                        |
| Spacing / radius | 4 px base scale; 8 px radius panels; 4 px on chips                                                                  |
| Icons            | Original schematic device icons drawn as SVG components (top-down, line-based, Visio-familiar); Lucide for UI icons |

### 6.3 Network visual grammar (the most important part)

| Concept                                                           | Visual encoding                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Layer colour** (used on PDUs, headers, stack layers, inspector) | L1 physical = slate · L2 data link = **amber** · L3 network = **blue** · L4 transport = **green** · L5–7 application = **violet** · security wrapper (TLS/ESP) = **rose** with a lock glyph                                                                                    |
| **PDU shape**                                                     | Frame = rectangle with header and trailer notches (FCS) · Packet = rounded rectangle · Segment/datagram = pill · Bits on the wire = dotted stream (only in the physical-layer views)                                                                                           |
| **Unicast vs broadcast vs multicast**                             | Unicast = one PDU on one path · Broadcast = PDU copies fan out on _all_ ports in the VLAN, with a pulse ring at the switch · Multicast = copies only to subscribed ports · Flooded unknown unicast = fan-out with a dashed outline (distinguishes _flooding_ from _broadcast_) |
| **Control plane vs data plane**                                   | Control-plane messages (BPDU, OSPF Hello/LSA, ARP*, DHCP, routing updates) drawn as **diamonds** on a toggleable "control plane" overlay; data-plane traffic as normal PDUs. *ARP is treated as an L2/L3 helper and labelled explicitly.                                       |
| **Logical vs physical**                                           | Physical links = solid lines with port labels; logical relationships (end-to-end TCP session, IPsec tunnel, OSPF adjacency, VPC peering) = dashed arcs above the topology                                                                                                      |
| **Encapsulation**                                                 | Headers visibly wrap or unwrap the PDU (nested blocks), animated only when a device actually adds or removes a header                                                                                                                                                          |
| **Address changes**                                               | When a router rewrites MAC addresses or NAT rewrites an IP, the changed field flashes and its before/after shows in the step panel                                                                                                                                             |
| **Outcomes**                                                      | Allowed = green tick at the device · Denied with reject = red ✕ plus a returned RST or ICMP PDU · **Dropped silently** = PDU fades at the device with a hollow ✕ (no reply sent) — this difference matters in firewall work                                                    |
| **Device state**                                                  | Interface up = green port dot; down = red; blocking (STP) = amber with a bar; err-disabled = red with "!"                                                                                                                                                                      |

### 6.4 Motion

- One playback clock drives all simulation motion (no independent timers).
- Base step duration ~900 ms at 1×; a link traversal takes time proportional to the link's _drawn_ length, not real latency. Real latency is shown as a number, not as speed (stated in the assumptions).
- Interface motion (panels, drawers): 150–250 ms, ease-out.
- `prefers-reduced-motion`: no gliding, no pulsing; state changes are instant and highlighted.

---

## 7. Simulation engine

### 7.1 Core idea

```
Scenario definition ──▶ ENGINE (pure TS, deterministic) ──▶ Trace (ordered steps + state snapshots)
 (topology, config,        device behaviours, event queue,        │
  actions, narration,      PDU builders/serialisers               ▼
  checkpoints)                                          PLAYBACK (clock, cursor, speed)
                                                                    │
                     ┌──────────────┬──────────────┬───────────────┼──────────────┬─────────────┐
                     ▼              ▼              ▼               ▼              ▼             ▼
                 Topology       Sequence       Layers view    Packet list    Inspectors    Step panel
```

The engine **knows nothing about React or animation**. It turns inputs into a trace. The UI only reads the trace. This separation is what makes it testable, reusable and accurate.

### 7.2 Data model (sketch)

```ts
type Topology = { devices: Device[]; links: Link[] };

type Device =
  | Host | Switch | Router | L3Switch | Firewall | AccessPoint | Server | Cloud /* abstract internet */;

interface Interface {
  id: string; name: string;               // "Gi0/1", "eth0"
  mac: MacAddr; ipv4?: IfAddr[]; ipv6?: IfAddr[];
  mode?: 'access' | 'trunk' | 'routed';
  accessVlan?: number; allowedVlans?: number[]; nativeVlan?: number;
  adminUp: boolean; speed?: number; duplex?: 'full' | 'half';
}

interface Link { id: string; a: PortRef; b: PortRef; medium: 'copper' | 'fibre' | 'wireless' | 'wan'; up: boolean }

// PDUs are structured, nested, and serialisable to real bytes where feasible
type EthernetFrame = { dst: MacAddr; src: MacAddr; dot1q?: { vid: number; pcp: number }; etherType: number; payload: L3Pdu; fcs?: 'valid' | 'invalid' };
type IPv4Packet    = { src: Ip4; dst: Ip4; ttl: number; proto: number; id: number; flags: …; payload: L4Pdu | IcmpMsg };
type TcpSegment    = { srcPort: number; dstPort: number; seq: number; ack: number; flags: TcpFlags; window: number; payload: AppData };
// … ARP, ICMP, UDP, DNS, DHCP, TLS (structure only), ESP (opaque), OSPF, STP BPDU
```

**Device behaviours are modules that can be reused and combined:**

| Behaviour                                      | State it owns                                                            | Used by                                                |
| ---------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------ |
| `L2Switching`                                  | MAC table (with aging), VLAN membership, STP port states                 | Switch, L3Switch, AP (bridge)                          |
| `ArpNdp`                                       | ARP cache / neighbour cache, pending-resolution queue                    | Host, Router, L3Switch, Firewall                       |
| `IpForwarding`                                 | Routing table (connected/local/static/dynamic), LPM, AD, metric          | Router, L3Switch, Firewall, Host (host routing table!) |
| `Nat`                                          | NAT translation table (static/dynamic/PAT)                               | Router, Firewall                                       |
| `PacketFilter`                                 | ACLs (stateless) / connection table (stateful)                           | Router, Firewall, cloud SG/NACL                        |
| `DhcpClient` / `DhcpServer` / `DhcpRelay`      | Leases, scopes                                                           | Host / Server / Router                                 |
| `DnsStub` / `DnsResolver` / `DnsAuthoritative` | Cache with TTL / zone data                                               | Host / Server                                          |
| `TcpStack` / `UdpStack`                        | Socket table, TCP state machine (simplified but correct states, seq/ack) | Host, Server                                           |
| `Stp`, `Ospf`, `Fhrp`, `IpsecTunnel`, `Dot1x`  | Protocol-specific state                                                  | Added in their modules                                 |

### 7.3 Execution model

- **Discrete-event simulation.** A priority queue of events (`FrameArrives(port)`, `TimerFires`, `AppAction`) ordered by simulated time and then by a stable sequence number. Each event is handled by the receiving device's behaviours.
- **Every handler records trace steps**, each with:
  - `kind`: e.g. `frame-tx`, `mac-learned`, `arp-cache-update`, `route-lookup`, `nat-translate`, `fw-decision`, `drop`
  - `device` and `link` references
  - `pdu` (the full structured PDU at that moment)
  - `decision`: machine-readable reason, e.g. `{ rule: 'LPM', candidates: [...], chosen: '10.1.2.0/24' }`
  - `stateDiff` (which table rows changed)
  - `layer`: where the device processed the PDU (L2 for a switch, L3 for a router)
- **Snapshots.** Device state is immutable per step (structural sharing), so stepping backwards is just moving a cursor. No reverse execution logic is needed.
- **Determinism.** A seeded random number generator supplies ephemeral ports, TCP initial sequence numbers, DNS transaction IDs and DHCP transaction IDs. The same scenario always produces the same trace, which makes tests and screenshots stable. Such values carry the "illustrative" badge.
- **Narration binding.** A scenario attaches teaching text to trace steps by _matching_ step properties (e.g. `{ kind: 'mac-learned', device: 'SW1' }`), not by hard-coded step numbers. If the engine's behaviour changes, a mismatched narration fails a test instead of silently describing the wrong thing.
- **Checkpoints.** A scenario can pause at a matching step and ask a prediction question; the answer is checked against the trace (e.g. "which port does SW1 forward out of?" → the engine knows).
- **Bytes.** Serialisers produce real wire bytes (with correct checksums) for Ethernet, 802.1Q, ARP, IPv4, IPv6, ICMP, UDP, TCP, DNS and DHCP. Encrypted payloads are shown as opaque. **Stretch goal: export the trace as a `.pcap` file** and open it in real Wireshark. This bridges the platform and the tool directly, and it also lets us check our serialisers against Wireshark's dissectors.

### 7.4 Fidelity rules

| Modelled faithfully                                                                                                                                                                                                                                                      | Simplified (stated in the assumptions)                                                                                                                                                                        | Not modelled                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Addressing, MAC learning/aging, ARP/NDP, 802.1Q, LPM/AD/metric, TTL, MAC rewrite per hop, NAT/PAT tables, stateful/stateless filtering, TCP states + seq/ack, DHCP DORA + relay, DNS resolution chain + caching, STP election/roles, OSPF adjacency/LSA flood/SPF result | Timing (illustrative, not real latency); TCP congestion control (shown conceptually, not computed); OSPF timers compressed; TLS/IPsec crypto (structure and keys are symbolic); wireless RF (geometric model) | Real cryptography; full IOS feature parity; performance at scale; QoS queue maths |

### 7.5 Scenario definition (sketch)

```ts
export default defineScenario({
  id: 'arp-local',
  title: 'ARP on a local network',
  topology: smallOfficeLan,              // reusable topology preset
  initialState: { 'PC-A': { arp: [] }, 'SW1': { mac: [] } },
  actions: [{ at: 0, device: 'PC-A', do: { ping: '192.168.10.20', count: 1 } }],
  assumptions: ['Both hosts in VLAN 10, same /24', 'ARP caches and MAC table empty at start'],
  narration: [
    { match: { kind: 'arp-request-tx', device: 'PC-A' }, title: 'PC-A asks: who has 192.168.10.20?', why: '…' },
    { match: { kind: 'flood', device: 'SW1' }, title: 'SW1 floods the broadcast', why: '…' },
  ],
  checkpoints: [
    { before: { kind: 'frame-tx', device: 'SW1', pduType: 'arp-reply' }, ask: 'Which port will SW1 send the ARP reply out of?', type: 'pick-port' },
  ],
  whatIf: [{ id: 'cache-warm', label: 'PC-A already has the MAC cached', patch: { … } }],
});
```

Topologies are reusable presets (`smallOfficeLan`, `twoRouterWan`, `enterpriseReference`, `homeToInternet`, `awsVpcBasic`). Many scenarios share a few well-designed topologies, so you also become familiar with "the network" you keep working in.

---

## 8. Application architecture

### 8.1 Technology choices and trade-offs

| Need                               | Choice                                                                                                                                          | Why                                                                                                                                        | Alternatives considered                                                                                                                                                                                                   |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build / dev server                 | **Vite**                                                                                                                                        | Fast; simple static output; first-class React and MDX plugins                                                                              | **Next.js**: server features unused; static export has constraints on GitHub Pages. **Astro**: excellent for content and MDX, but cross-island shared state (progress, playback) adds friction in an app this interactive |
| UI                                 | **React + TypeScript (strict)**                                                                                                                 | Largest ecosystem for diagrams and animation; type-safe engine and content                                                                 | Svelte/Solid: smaller ecosystem, fewer contributors                                                                                                                                                                       |
| Routing                            | **React Router** (data router)                                                                                                                  | Mature; works on static hosts                                                                                                              | TanStack Router: excellent typing but less familiar to contributors                                                                                                                                                       |
| Styling                            | **Tailwind CSS v4** + CSS variables                                                                                                             | Fast iteration; design tokens via `@theme`; theming                                                                                        | CSS Modules: more boilerplate for a large UI                                                                                                                                                                              |
| Guided simulation rendering        | **Custom SVG layer** (`TopologyCanvas`)                                                                                                         | Full control over the exact visual grammar (§6.3), precise packet paths, deterministic layout, lightweight, prints and screenshots cleanly | React Flow for everything: its strength (editing nodes and edges) is unused in guided scenes, and packet overlays fight its rendering model                                                                               |
| Free-build sandbox                 | **React Flow (`@xyflow/react`)**                                                                                                                | Drag, drop and connect, pan/zoom, selection, minimap and accessibility for free                                                            | Building this ourselves would cost weeks. _Trade-off: two diagram layers._ Mitigation: both render the **same device and link components** and read the same engine; React Flow only supplies the editing frame           |
| Simulation motion                  | **Own playback clock** (`requestAnimationFrame`)                                                                                                | Scrubbing, reverse stepping and speed control need a single time source the engine trace drives                                            | GSAP timelines: powerful and now free, but a second source of truth for time; Motion's `animate` is not designed for scrubbing                                                                                            |
| Interface motion                   | **Motion** (formerly Framer Motion)                                                                                                             | Panel and drawer transitions, layout animations, reduced-motion support                                                                    | CSS only: fine for simple cases; Motion where layout changes                                                                                                                                                              |
| Content                            | **MDX** + frontmatter validated with **Zod**                                                                                                    | Prose with embedded live components; reviewable in pull requests; contributor-friendly                                                     | CMS: unnecessary; JSON content: hard to write prose in                                                                                                                                                                    |
| State                              | **Zustand** (+ `persist` middleware)                                                                                                            | Tiny; slices for progress, settings, playback                                                                                              | Redux Toolkit: heavier; React context: re-render problems with a playback clock                                                                                                                                           |
| Persistence                        | **localStorage**, versioned schema with migrations, **export/import JSON**                                                                      | No accounts and no server (privacy, free hosting); export protects against cleared browser data                                            | IndexedDB: not needed at this data size; accounts/sync: future option                                                                                                                                                     |
| Graph layout (sandbox auto-layout) | **ELK.js** (optional, later)                                                                                                                    | Good orthogonal layouts                                                                                                                    | dagre: unmaintained                                                                                                                                                                                                       |
| Tests                              | **Vitest** (engine, units), **Testing Library** (components), **Playwright** (end-to-end, screenshots for README, accessibility checks via axe) | Fast; same config as Vite                                                                                                                  | Jest: slower with ESM                                                                                                                                                                                                     |
| Lint/format                        | ESLint + Prettier (or Biome)                                                                                                                    | Standard                                                                                                                                   | —                                                                                                                                                                                                                         |
| Hosting                            | **GitHub Pages via GitHub Actions**                                                                                                             | Free; tied to the public repo; custom domain possible                                                                                      | Cloudflare Pages / Netlify / Vercel: also free; slightly nicer previews. Pages keeps everything in GitHub                                                                                                                 |

Versions will be pinned in Phase 2 to releases that are at least two weeks old. At the time of writing these are: React 19.x, Vite 8.x, TypeScript 7.x (the native-compiler release; we fall back to 5.x if tooling compatibility is poor), Tailwind 4.x, `@xyflow/react` 13.x, Motion 14.x, Zustand 5.x, React Router 8.x, Vitest 5.x, Playwright 1.6x, Zod 4.x.

### 8.2 Repository structure

```
network-academy/
├─ src/
│  ├─ engine/                     # PURE TypeScript. No React. 100% unit-tested.
│  │  ├─ core/                    # event queue, trace, snapshots, seeded RNG, scenario runner
│  │  ├─ addressing/              # MAC, IPv4, IPv6, CIDR/subnet maths
│  │  ├─ pdu/                     # PDU types, builders, serialisers (bytes), dissectors (field metadata)
│  │  ├─ behaviours/              # L2Switching, ArpNdp, IpForwarding, Nat, PacketFilter, Dhcp*, Dns*, Tcp, Stp, Ospf…
│  │  ├─ devices/                 # Host, Switch, Router, Firewall… = compositions of behaviours
│  │  └─ cli/                     # simulated read-only `show` / host-command output generators
│  ├─ scenarios/                  # scenario definitions + reusable topology presets
│  ├─ content/                    # LEARNING CONTENT (MDX + data). No logic.
│  │  ├─ curriculum.ts            # parts → modules → topics registry
│  │  ├─ modules/NN-slug/         # index.mdx, topic MDX files, checks.ts, consultant-lens.mdx
│  │  ├─ glossary/                # one entry per term
│  │  ├─ labs/                    # lab guides
│  │  ├─ casebook/                # consulting case studies
│  │  └─ objectives/              # CCNA v2.0 + Network+ N10-009 objective lists (for mapping)
│  ├─ components/
│  │  ├─ diagram/                 # TopologyCanvas, NetworkDevice (Router, Switch, Firewall, Server, Client,
│  │  │                           #   AccessPoint, Cloud…), NetworkLink, Packet, LogicalOverlay, SequenceView
│  │  ├─ simulation/              # SimulationWorkspace, AnimationControls, StepExplanation, PacketInspector,
│  │  │                           #   DeviceInspector, ProtocolStack, PacketList, WhatIfPanel, Checkpoint
│  │  ├─ sandbox/                 # React Flow editor wrapper, device config forms
│  │  ├─ learning/                # Lesson layout, Callout, Deeper, ProductionNote, ConsultantLens, GlossaryTerm
│  │  ├─ assessment/              # Question renderers, QuizRunner, SubnetDrill, results
│  │  └─ ui/                      # buttons, tabs, drawers, tooltips (design system primitives)
│  ├─ features/                   # pages/routes: dashboard, learn, simulations, sandbox, labs, practice,
│  │                              #   casebook, certification, glossary, progress
│  ├─ state/                      # Zustand stores: progress, mastery, settings, playback
│  ├─ styles/                     # Tailwind entry, tokens, themes
│  └─ main.tsx
├─ tests/e2e/                     # Playwright
├─ docs/                          # PROJECT_SPECIFICATION.md, ARCHITECTURE.md, CONTENT_GUIDE.md,
│                                 #   SCENARIO_AUTHORING.md, ROADMAP.md, HANDOVER.md, ACCURACY.md
├─ public/
├─ .github/workflows/             # ci.yml (lint, typecheck, test, build), deploy.yml (Pages)
├─ README.md  CHANGELOG.md  CONTRIBUTING.md  CODE_OF_CONDUCT.md  LICENSE  LICENSE-CONTENT  SECURITY.md
└─ package.json
```

**Separation rules** (checked by lint import boundaries):

- `engine/` imports nothing from `components/`, `features/`, `content/` or React.
- `content/` contains no logic beyond data.
- `components/` never computes network behaviour; it renders the trace.

### 8.3 Content authoring pipeline

- MDX files with Zod-validated frontmatter: `id`, `title`, `objectives[]` (e.g. `ccna2:2.5.d`, `np009:2.1`), `pathways[]`, `prerequisites[]`, `estMinutes`, `lastReviewed`, `sources[]` (RFCs and vendor documentation used as the source of truth).
- A build-time check fails if a lesson references a missing simulation, check, glossary term or objective ID.
- An **objective coverage report** (generated) shows every CCNA and Network+ objective and the lessons and questions covering it. Gaps are visible.

---

## 9. Assessment and mastery model

### 9.1 Question types

| Type                              | Auto-graded?      | Notes                                                                                                                                                                                                                                                  |
| --------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Multiple choice / multiple select | Yes               | With explanations for _every_ option (why each wrong answer is wrong)                                                                                                                                                                                  |
| Ordering / drag-and-drop          | Yes               | e.g. order DORA, order encapsulation                                                                                                                                                                                                                   |
| Matching                          | Yes               | port ↔ protocol, record ↔ purpose                                                                                                                                                                                                                      |
| Structured input                  | Yes               | IP, mask, prefix, MAC, port numbers; **generated subnetting questions (unlimited)**                                                                                                                                                                    |
| In-simulation prediction          | Yes               | "Which port?", "Which route wins?", "Allowed, denied or dropped?" — answered against the engine trace                                                                                                                                                  |
| Scenario / troubleshooting ticket | Yes               | Find the fault in a broken simulated network; graded on the identified fault and fix                                                                                                                                                                   |
| Short answer (written)            | **Self-assessed** | Shown with a model answer and marking rubric; you rate yourself. _Honest limitation: free-text cannot be reliably auto-graded offline without an AI service. An optional AI-graded mode could come later, but the core product will not depend on it._ |

### 9.2 Mastery states (per topic)

```
Not started → In progress → Practised → Mastered ⇄ Needs review
```

| State            | Rule                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **In progress**  | Lesson opened (opening alone _never_ counts as mastery)                                                                                                      |
| **Practised**    | Simulation completed (all checkpoints answered) **and** topic check ≥ 80%                                                                                    |
| **Mastered**     | Practised **and** a spaced re-check passed ≥ 80% at least **3 days later**                                                                                   |
| **Needs review** | Mastered topic whose re-check is overdue (intervals 3 → 7 → 21 → 60 days) or whose re-check failed; or any topic with errors clustered on its objective tags |

- **Module assessment** (required to mark a module complete): ≥ 80% overall **and** no individual topic below 60%. Questions are drawn from a larger bank so retakes differ.
- **Weak-area analysis:** errors are aggregated by topic **and** by objective tag (e.g. "Longest prefix match: 3 of 5 wrong"). This feeds revision recommendations that link straight to the lesson section and simulation.
- **Phase 6 additions:** timed mock exams weighted to each blueprint; readiness score per domain; "exam simulation" mode (no explanations until the end).

---

## 10. Practical labs

**Your hardware is the constraint:** Apple M2 with 8 GB RAM.

| Tool                                                                          | Use                                                                                                  | Notes for your Mac                                                                                            |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Cisco Packet Tracer**                                                       | All Cisco CLI labs (VLANs, trunks, STP, routing, OSPF, NAT, ACLs, DHCP relay)                        | Free with a Cisco Networking Academy account; macOS build available; light on RAM. **Primary CCNA lab tool.** |
| **Wireshark**                                                                 | Every capture lab                                                                                    | Native Apple Silicon build                                                                                    |
| **Your own Mac's terminal**                                                   | `ifconfig`, `ipconfig getifaddr`, `netstat -rn`, `arp -a`, `dig`, `traceroute`, `curl -v`, `tcpdump` | Zero setup; real traffic                                                                                      |
| **Docker (OrbStack or Docker Desktop) + Linux containers**                    | Linux networking, `ip`/`ss`/`nftables` firewalls, multi-network segmentation, DNS/DHCP servers       | Native arm64 images; light                                                                                    |
| **FRRouting in containers (optionally containerlab inside a small Linux VM)** | OSPF/BGP on real routing software                                                                    | arm64 images exist; keep topologies small                                                                     |
| **UTM** (Linux VM)                                                            | Linux host labs where containers aren't enough                                                       | One small VM at a time on 8 GB                                                                                |
| **AWS / Azure free tiers**                                                    | Cloud labs                                                                                           | ⚠ Billing risk: every cloud lab includes a teardown checklist and a budget alert step                         |
| GNS3 / EVE-NG / Cisco Modeling Labs                                           | —                                                                                                    | **Not recommended on this Mac** (x86 images and RAM). Mentioned for completeness.                             |

**Lab progression.** Each lab includes objectives, required software, topology, step-by-step configuration, expected results with sample output, troubleshooting hints, and a full solution with explanation.

| #   | Lab                                                                                                        | Tool                                       | Level        |
| --- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------ |
| L00 | Set up your lab environment                                                                                | Install Wireshark, Packet Tracer, OrbStack | Setup        |
| L01 | Know your own machine: interfaces, IP, gateway, DNS, ARP, routes                                           | macOS terminal                             | Beginner     |
| L02 | Capture ARP and ICMP; read every header                                                                    | Wireshark                                  | Beginner     |
| L03 | Two PCs on one subnet; break it with a wrong mask                                                          | Packet Tracer                              | Beginner     |
| L04 | Switch MAC learning; `show mac address-table`                                                              | Packet Tracer                              | Beginner     |
| L05 | VLANs and trunks across two switches; native VLAN mismatch                                                 | Packet Tracer                              | Intermediate |
| L06 | Inter-VLAN routing: router-on-a-stick, then L3 switch SVIs                                                 | Packet Tracer                              | Intermediate |
| L07 | Static, default and floating static routes                                                                 | Packet Tracer                              | Intermediate |
| L08 | Single-area OSPF; DR/BDR election; link failure                                                            | Packet Tracer (+ FRR stretch)              | Intermediate |
| L09 | TCP handshake, teardown and a TLS 1.3 handshake                                                            | Wireshark + `curl`                         | Intermediate |
| L10 | DNS deep-dive with `dig +trace`; DHCP DORA capture                                                         | Terminal + Wireshark                       | Intermediate |
| L11 | DHCP server and relay; NAT/PAT; standard and extended ACLs                                                 | Packet Tracer                              | Intermediate |
| L12 | Linux firewall segmentation: web / app / db tiers with `nftables`                                          | Docker                                     | Advanced     |
| L13 | Layer 2 security: port security, DHCP snooping, DAI, BPDU guard                                            | Packet Tracer                              | Advanced     |
| L14 | Build a segmented enterprise network to a brief                                                            | Packet Tracer                              | Advanced     |
| L15 | Break/fix: five faulty networks                                                                            | Packet Tracer + in-app tickets             | Advanced     |
| L16 | Hybrid cloud: AWS VPC with public/private subnets + NAT gateway + site-to-site VPN concept (Azure variant) | AWS/Azure (cost-guarded)                   | Advanced     |
| L17 | Automation: Ansible gathers facts and pushes config to FRR containers                                      | Docker + Ansible                           | Advanced     |

---

## 11. Cybersecurity consulting integration

### 11.1 The Consultant Lens (on every relevant topic)

A consistent panel with seven headings:

1. **What you need to understand** — the concept as it shows up in assessments.
2. **Evidence to request** — e.g. firewall rulebase export with hit counts, network diagrams (logical and physical), VLAN/IP plan, switch configs, change records, NetFlow/syslog retention settings, cloud SG/NSG exports.
3. **Questions to ask IT and network teams** — phrased the way you'd actually ask them in a workshop.
4. **Risks and misconfigurations to look for**.
5. **Relevant controls and frameworks** (see below).
6. **What good looks like**.
7. **Typical findings** — with a sample finding written in report style (title, observation, risk, recommendation).

### 11.2 Framework mapping (primary sources to be cited, and re-verified when content is written)

| Framework                        | Network-relevant controls                                                                                                                                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ISO/IEC 27001:2022 Annex A       | 8.20 Networks security · 8.21 Security of network services · 8.22 Segregation of networks · 8.23 Web filtering · 8.15 Logging · 8.16 Monitoring activities · 8.9 Configuration management · 8.5 Secure authentication |
| NIST CSF 2.0                     | PR.IR-01 (networks protected from unauthorised logical access) · DE.CM-01 (networks and network services monitored) · PR.PS-01 (configuration management) · PR.AA (identity, authentication and access)               |
| ACSC Information Security Manual | Guidelines for Networking; Guidelines for Gateways; Guidelines for System Hardening                                                                                                                                   |
| Essential Eight                  | Limited, specific relevance: patching internet-facing network devices; MFA for remote access; restricting admin privileges (management plane)                                                                         |
| CIS Controls v8.1                | 12 Network Infrastructure Management · 13 Network Monitoring and Defense · 4 Secure Configuration                                                                                                                     |
| PCI DSS v4.0.1                   | Requirement 1 (network security controls) · 11.4.5 segmentation testing                                                                                                                                               |

### 11.3 Casebook (consulting scenarios)

Each case gives you fictional client artefacts (diagram, configs, rulebase, cloud export) to review in-app, then compares your findings with model findings:

1. **"We're segmented"** — a flat /16 with VLANs but an any-any inter-VLAN ACL. Discovering that VLANs ≠ segmentation.
2. **Firewall rule review** — shadowed rules, any-any, temporary rules from 2019, no hit counts, unused objects, overly broad service groups.
3. **Exposed management plane** — Telnet, SNMPv2c "public", HTTP admin interfaces reachable from user VLANs; no AAA.
4. **Cloud security assessment** — SG allowing 3389/22 from 0.0.0.0/0; public storage endpoints vs private endpoints; flow logs disabled.
5. **Remote access** — VPN without MFA, split tunnel policy, legacy IKEv1 with weak crypto.
6. **Wireless** — WPA2-PSK shared with staff and contractors; guest network routable to corporate.
7. **Segmentation test (PCI)** — prove that the cardholder data environment cannot be reached; interpret scan results.
8. **The weak-knowledge trap** — the same engagement written up twice, by a consultant who misunderstands NAT, stateful return traffic and ACL direction, and by one who understands them. Shows how false positives, missed risks and credibility damage happen.

---

## 12. Quality, accuracy and testing

| Layer                               | Approach                                                                                                                                                                                                                                                                            |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Engine**                          | Vitest unit tests for every behaviour; golden-trace tests per scenario (trace snapshots reviewed on change); property tests for IP maths (subnet calculator vs known-good cases); serialiser checks against known byte sequences and, later, Wireshark dissection via exported pcap |
| **Narration integrity**             | Test that every narration and checkpoint matcher hits exactly the intended step(s)                                                                                                                                                                                                  |
| **Content**                         | Every lesson lists its sources (RFCs, vendor documentation, CompTIA/Cisco objectives, framework texts); `lastReviewed` date; an `ACCURACY.md` log of simplifications and their justifications                                                                                       |
| **UI**                              | Testing Library for components; Playwright end-to-end flows (complete a lesson, pass a check, mastery updates; play/step/scrub a simulation); axe accessibility checks; visual screenshots for regressions and README                                                               |
| **CI**                              | Lint, typecheck, unit tests, build and end-to-end tests on every push; Pages deploy on `main`                                                                                                                                                                                       |
| **Definition of done (per module)** | Content reviewed against sources; all flagship simulations have tests; knowledge checks ≥ 20 questions per module (bank); module assessment; consultant lens where relevant; labs linked; works at 375 px width; keyboard-only and reduced-motion pass; CHANGELOG updated           |

---

## 13. Publication

- **Licences (recommended):**
  - Code: **MIT** (simplest for reuse).
  - Learning content (MDX, diagrams, questions): **CC BY-SA 4.0**. Improvements stay open, and others can reuse with attribution.
  - The two licences are kept in separate `LICENSE` and `LICENSE-CONTENT` files.
- **Trademarks:** "Cisco", "CCNA", "CompTIA" and "Network+" are trademarks of their owners. The README states that the project is unaffiliated and contains no exam content. We do not use their logos.
- **Privacy:** no accounts, no analytics by default, all progress stays in the browser. Nothing personal in the repo; the author name can be a handle of your choice.
- **Repo hygiene:** README (overview, screenshots/GIFs, features, quick start, development, architecture link, roadmap, contributing, licence), CONTRIBUTING (content style guide, scenario authoring guide, accuracy policy), CODE_OF_CONDUCT, SECURITY.md, issue and PR templates, CHANGELOG (Keep a Changelog), semantic versioning.
- **Hosting:** GitHub Pages via an Actions workflow. Routing will use hash URLs (`/#/learn/...`) or a 404.html fallback to make deep links work. I recommend the **404 fallback**, which keeps clean URLs.

---

## 14. Roadmap

Each phase ends with a demo and a verification step; nothing moves forward until its exit criteria pass.

| Phase                           | Milestones                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Exit criteria                                                                                                                                                                                                                                                                                       |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1 Discovery** ✅              | This document                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Your approval                                                                                                                                                                                                                                                                                       |
| **2 Foundation**                | **2.1** Scaffold (git, Vite/React/TS, Tailwind, lint, Vitest, Playwright, CI, Pages deploy, docs skeleton: README, CHANGELOG, ROADMAP, HANDOVER) · **2.2** Design system tokens, themes, device icon set, UI primitives · **2.3** App shell, navigation, routes, dashboard (real data from the store), glossary framework · **2.4** Content framework: curriculum registry, MDX pipeline, frontmatter schema, objective IDs, build-time validation · **2.5** Engine core: addressing utilities, PDUs + serialisers (Ethernet, ARP, IPv4, ICMP, UDP), event queue, trace, snapshots, Host + Switch behaviours · **2.6** Simulation Workspace: TopologyCanvas, Packet, NetworkLink, AnimationControls, StepExplanation, PacketList, PacketInspector (with hex), DeviceInspector, SequenceView · **2.7** Progress and mastery store, persistence, export/import, question renderers | **Vertical slice deployed to GitHub Pages:** the "ARP on a LAN" simulation is fully playable (play/pause/step/back/scrub/speed/reset, inspectors, a prediction checkpoint), inside a real lesson page, followed by a graded knowledge check that updates the dashboard. Engine test coverage ≥ 90%. |
| **3 First complete experience** | Engine: Router (LPM, MAC rewrite, TTL), NAT, DNS stub/resolver, TCP (handshake/data/teardown), TLS structure · ★ Web Request Journey (summary + full modes with toggles) · Module 00, 01, 02, 03 at production quality (all three tiers of interactives, checks, assessments, consultant lens where relevant) · Subnet Calculator & IP Explorer, VLSM planner, subnetting drill · Labs L00–L03 · Sandbox v1 (hosts + switches)                                                                                                                                                                                                                                                                                                                                                                                                                                                   | A learner can complete Modules 00–03 end to end and reach "Mastered" through the spaced re-check; the google.com journey runs on the engine with all L2/L3 steps; accessibility and mobile checks pass. **Review point with you before Phase 4.**                                                   |
| **4 Expand curriculum**         | Releases in groups: **4a** M04–M08 (local network) · **4b** M09–M10 (routing) · **4c** M11–M14 (services) · **4d** M15–M17 (security) · **4e** M18–M21 (wireless, enterprise, operations, cloud) · **4f** M22–M23 (troubleshooting, capstone)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Each group meets the module definition of done; a group is released (versioned) before the next starts                                                                                                                                                                                              |
| **5 Labs & assessment depth**   | Remaining labs L04–L17; troubleshooting-ticket engine (simulated terminal output); casebook; pcap export; question bank to ≥ 20 per module; weak-area analytics                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Every objective in the coverage report has ≥ 1 lesson + ≥ 3 questions                                                                                                                                                                                                                               |
| **6 Certification pathways**    | **Re-verify** CCNA v2.0 and Network+ (N10-009/N10-010 status) against official PDFs; objective trackers; pathway-specific extensions; timed mock exams; readiness scoring                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Coverage report shows 100% objective mapping for selected pathways                                                                                                                                                                                                                                  |
| **7 Publication**               | README with screenshots and GIFs, contributing guides, licences, templates, custom domain (optional), v1.0.0 release                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Public repo + live site; clean secret scan                                                                                                                                                                                                                                                          |

**Sizing (honest):** Phase 2 is roughly 3–5 working sessions; Phase 3 roughly 6–10. Each Phase 4 group is roughly 4–8 sessions, depending on how many flagship simulations it needs. The whole curriculum to production quality is a **months-long project**, which is why the phases are vertical slices that each leave something usable.

**Suggested study approach while it's being built:** start on the modules as they ship. Your learning feedback (what confused you) is the best input for improving the next module.

---

## 15. Risks and limitations

| Risk                                                             | Impact                                               | Mitigation                                                                                                                                  |
| ---------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scope** — 24 modules, ~25 flagship simulations, 17 labs        | Project stalls before it's useful                    | Vertical slices; each phase ships usable value; tiers of interactive (§5.2) keep effort proportionate                                       |
| **Technical inaccuracy**                                         | Teaching wrong things is worse than teaching nothing | Engine-driven animations; golden-trace tests; sources per lesson; `ACCURACY.md`; ProductionNote callouts; pcap validation against Wireshark |
| **Exam blueprint churn** (CCNA v2.0 is new; N10-010 is in draft) | Pathway mappings go stale                            | Objective tags on content, not baked into lessons; re-verify at Phase 6; coverage report shows gaps after updates                           |
| **Engine complexity creep** (trying to emulate everything)       | Slow progress, bugs                                  | Fidelity table (§7.4) is the contract; add behaviours only when a module needs them                                                         |
| **Two diagram systems** (custom SVG + React Flow)                | Visual inconsistency, duplicated work                | Shared device/link components and tokens; React Flow limited to the sandbox; revisit after Phase 3                                          |
| **Browser storage loss**                                         | Progress lost                                        | Export/import; prompt to back up after milestones                                                                                           |
| **Animation performance** on low-end devices                     | Janky playback                                       | SVG with a single rAF clock; cap concurrent animated PDUs; reduced-motion mode; profile during Phase 2                                      |
| **Free-text answers can't be auto-graded offline**               | Weaker short-answer assessment                       | Structured question types where possible; rubric-based self-assessment; optional AI grading later                                           |
| **Cloud lab costs**                                              | Unexpected bills                                     | Teardown checklists, budget alerts, free-tier-only designs                                                                                  |
| **Trademark / exam-content concerns** for a public repo          | Takedown risk                                        | Original questions only; disclaimer; no logos                                                                                               |
| **Your 8 GB Mac**                                                | Heavy lab tools won't run                            | Packet Tracer + Wireshark + containers; no EVE-NG/GNS3 dependency                                                                           |
| **Single maintainer**                                            | Bus factor                                           | HANDOVER.md, authoring guides, clean module boundaries so contributors can add modules independently                                        |

---

## 16. Decisions needed from you

1. **Approve the architecture** (engine-driven simulations; Vite + React + TS + Tailwind; custom SVG + React Flow sandbox; MDX; localStorage).
2. **Approve the restructured 24-module curriculum** (or tell me which splits you'd rather merge).
3. **Certification priority.** My view: build to the Shared Core first (it is ~80% of both exams), then choose. Network+ is the faster, broader, vendor-neutral credential and maps well to consulting. CCNA v2.0 is harder and deeper, and its new emphasis on troubleshooting and Layer 2 security suits security work. If you only sit one, **CCNA gives the deeper understanding you said you want.** You do not need to decide this before Phase 2.
4. **Licences:** MIT (code) + CC BY-SA 4.0 (content)?
5. **Project / repo name:** "Network Academy" is generic and probably taken on GitHub. Keep it as a working title, or choose something more distinctive before Phase 7.
6. **GitHub account** the repo will eventually live under (not needed until Phase 7; nothing is pushed anywhere until you say so).
