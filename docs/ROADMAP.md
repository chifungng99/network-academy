# Roadmap

The full rationale is in [PROJECT_SPECIFICATION.md §14](PROJECT_SPECIFICATION.md#14-roadmap). This file tracks status.

| Phase                             | Status                | Notes                                                                     |
| --------------------------------- | --------------------- | ------------------------------------------------------------------------- |
| **1 · Discovery & planning**      | ✅ Done (23 Nov 2026) | Specification approved                                                    |
| **2 · Foundation**                | ✅ Done (23 Nov 2026) | v0.1.0. Vertical slice: the ARP lesson, end to end                        |
| **3 · First complete experience** | ✅ Done (24 Nov 2026) | v0.2.0. Modules 00–03, assessments, labs, sandbox                         |
| **4 · Expand curriculum**         | ✅ Done (30 Nov 2026) | v0.3.0–v0.8.0. All 24 modules; then the redesign (R1–R6), v0.9.0          |
| **5 · Labs & assessment depth**   | ✅ Done (4 Dec 2026)  | v0.10.0. Labs L04–L17, tickets 7–10, analytics, pcap export, casebook     |
| **6 · Certification pathways**    | ✅ Done (5 Dec 2026)  | v0.11.0. Trackers, mock exams, readiness scoring                          |
| **7 · Publication**               | ✅ Done (6 Dec 2026)  | v1.0.0. Live, open source, three browser engines; the name (7.3) deferred |

## Phase 2 — exit criteria

| Criterion                                                                                                        | Result                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| ARP simulation fully playable: play, pause, step, back, scrub, speed, reset, inspectors, a prediction checkpoint | ✅ Plus 4 checkpoints and 4 what-if variants                                                                                           |
| Embedded in a real lesson page, followed by a graded knowledge check that updates the dashboard                  | ✅ Covered by end-to-end test                                                                                                          |
| Deployed to GitHub Pages                                                                                         | ⚠ Workflow written and the production build verified locally. **Not deployed:** there is no GitHub repository yet (by design; Phase 7) |
| Engine test coverage ≥ 90%                                                                                       | ✅ Engine 95% lines / 93–100% per folder; whole project 96% lines (`npm run test:coverage`)                                            |

## Phase 3 — milestones

| Milestone                                                                                                | Status            |
| -------------------------------------------------------------------------------------------------------- | ----------------- |
| **3.1 Routing:** router engine, remote-delivery simulation, lesson _Local vs remote delivery_            | ✅ Merged (PR #1) |
| **3.2 Subnetting:** subnet calculator and IP explorer, VLSM planner, subnetting drill, Module 03 lessons | ✅ Merged (PR #2) |
| **3.3 Transport and services:** UDP, DNS, TCP, NAT/PAT                                                   | ✅ Merged (PR #3) |
| **3.4 Web request journey and Module 00:** TLS 1.3, HTTP/3 over QUIC, key-moments playback               | ✅ Merged (PR #4) |
| **3.5 Modules 01–02, plus the Layers (encapsulation) view**                                              | ✅ Merged (PR #5) |
| **3.6 Module assessments, sandbox v1, labs L00–L03, accessibility audit, mobile diagram zoom**           | ✅ Merged (PR #6) |

## Phase 4a — local network (Modules 04–08)

| Milestone                                                                                                         | Status             |
| ----------------------------------------------------------------------------------------------------------------- | ------------------ |
| **4.1 Module 04 (physical layer) and the rest of Module 05:** 10 lessons, 3 explainers                            | ✅ Merged (PR #7)  |
| **4.2 Module 06 IPv6: engine IPv6, NDP and SLAAC; SLAAC & NDP simulation; address anatomy; compression drill**    | ✅ Merged (PR #8)  |
| **4.3 Module 07 switching and VLANs: engine trunks and tagging; sandbox v2 switch lab; trunk-tagging simulation** | ✅ Merged (PR #9)  |
| **4.4 Module 08 STP and EtherChannel: engine spanning tree; broadcast-storm and root-election simulations**       | ✅ Merged (PR #10) |
| **4.5 Release v0.3.0 (group 4a): review pass, version bump, release notes**                                       | ✅ Merged (PR #11) |

## Phase 4b — routing (Modules 09–10)

| Milestone                                                                                                                  | Status             |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **4.6 Module 09 IP routing fundamentals: static routes (IPv4 and IPv6), floating statics, route selection**                | ✅ Merged (PR #12) |
| **4.7 Module 10 part 1 — OSPF in the engine: neighbours, DR/BDR, LSAs, SPF, link failure; ospf-spf simulation; 4 lessons** | ✅ Merged (PR #13) |
| **4.8 Module 10 part 2 — HSRP in the engine, hsrp-failover simulation; FHRP, OSPFv3 and BGP lessons**                      | ✅ Merged (PR #14) |
| **4.9 Release v0.4.0 (group 4b): review pass, version bump, release notes**                                                | ✅ Merged (PR #15) |

## Phase 4c — services (Modules 11–14)

| Milestone                                                                                                                          | Status             |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **4.10 Module 11 transport: TCP windowing, flow control and retransmission in the engine; tcp-window simulation; 7 lessons**       | ✅ Merged (PR #16) |
| **4.11 Module 12 DNS, DHCP and NTP: DHCP DORA, relay and snooping in the engine; dhcp-dora and rogue-dhcp simulations; 9 lessons** | ✅ Merged (PR #17) |
| **4.12 Module 13 application and management protocols: traceroute, syslog and SNMP traps in the engine; 2 simulations; 8 lessons** | ✅ Merged (PR #18) |
| **4.13 Module 14 NAT and PAT: static NAT and dynamic pools in the engine; nat-types simulation; 6 lessons**                        | ✅ Merged (PR #19) |
| **4.14 Release v0.5.0 (group 4c): review pass, version bump, release notes, tag**                                                  | ✅ Merged (PR #20) |

## Phase 4d — security (Modules 15–17)

CCNA v2.0 is the priority, so IOS access lists come first. Between 4.14 and 4.15, a code-splitting change (PR #21) cut first-load JavaScript from 246 kB to 138 kB.

| Milestone                                                                                                                                                                   | Status             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **4.15 Module 15 part 1: standard and extended IPv4 ACLs in the engine (wildcards, implicit deny, placement, `show access-lists` hit counts)**                              | ✅ Merged (PR #22) |
| **4.16 Module 15 part 2: stateful zone-based firewall in the engine; stateful-vs-stateless simulation; stateful, NGFW, DMZ and segmentation lessons**                       | ✅ Merged (PR #23) |
| **4.17 Module 16 part 1: ARP spoofing, DHCP snooping bindings and Dynamic ARP Inspection in the engine; arp-spoofing simulation; Layer 2 security, 802.1X and AAA lessons** | ✅ Merged (PR #24) |
| **4.18 Module 16 part 2: site-to-site IPsec (IKEv2, ESP tunnel mode) in the engine; ipsec-tunnel simulation; IPsec, VPN types and ZTNA/SASE lessons**                       | ✅ Merged (PR #25) |
| **4.19 Module 17: port scan, SPAN, IDS sensor and NetFlow in the engine; attack-and-defend simulation; 5 lessons**                                                          | ✅ Merged (PR #26) |
| **4.20 Release v0.6.0 (group 4d): review pass, version bump, release notes, tag**                                                                                           | ✅ Merged (PR #27) |

## Phase 4e — operations, wireless, enterprise and cloud (Modules 18–21)

Ordered by CCNA v2.0 priority: Module 20 carried three of the five CCNA objectives still uncovered at v0.6.0. At v0.7.0 every tracked objective has lessons.

| Milestone                                                                                                                                                                                                   | Status             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **4.21 Module 20: configuration management (drift, check mode, idempotent playbooks) in the engine; config-drift simulation; 7 lessons including AI in network operations (CCNA 5.1, 5.2, 5.5)**            | ✅ Merged (PR #28) |
| **4.22 Module 18: wireless — channel planner and WPA handshake explainers; 7 lessons (CCNA 1.5, Network+ 2.3)**                                                                                             | ✅ Merged (PR #29) |
| **4.23 Module 19: enterprise and data-centre architecture — three-tier, spine-leaf, WAN/SD-WAN, load balancers, proxies, HA, virtualisation and containers, QoS; spine-leaf and QoS explainers (CCNA 1.2)** | ✅ Merged (PR #30) |
| **4.24 Module 21: cloud networking — VPCs/VNets, route tables, security groups, gateways, peering, private endpoints, hybrid connectivity; VPC packet walk**                                                | ✅ Merged (PR #31) |
| **4.25 Release v0.7.0 (group 4e): review pass, version bump, release notes, tag**                                                                                                                           | ✅ Merged (PR #32) |

## Phase 4f — troubleshooting and capstone (Modules 22–23)

| Milestone                                                                                                                                              | Status             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ |
| **4.26 Module 22: troubleshooting — method and tools; `troubleshooting-tickets` (six help-desk tickets, one injected fault each); 7 lessons**          | ✅ Merged (PR #33) |
| **4.27 Module 23: capstone — the full web request journey, a segmented enterprise build (`enterprise-reference` simulation), a consulting case study** | ✅ Merged (PR #34) |
| **4.28 Release v0.8.0 (group 4f): review pass, version bump, release notes, tag**                                                                      | Built (on branch)  |

**Phase 4 is complete with v0.8.0:** all 24 modules are published, and every tracked objective has lessons.

## Redesign (between Phases 4 and 5)

From the UI audit of v0.8.0 (30 Nov 2026), and inspiration from another visual learning site. Direction A, "Patch Panel", with Direction C's rewards and Direction B's light theme, was chosen in R1.

| Step                                                                                                                                         | Status             |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| R1 Choose a direction (three directions on a design canvas)                                                                                  | ✅ Done            |
| R2 Design tokens: palette, type scale, heading font, elevation, radius, status pills, link colour                                            | ✅ Merged (PR #36) |
| R3 Cards and dashboard: rich module, lesson and practice cards; a "what next" dashboard; module overview; progress rings and streak          | ✅ Merged (PR #37) |
| R4 Lessons: module tree beside lessons, contents with reading progress, callouts, chapter track and "what changed" in simulations, takeaways | ✅ Merged (PR #38) |
| R5 Feedback, motion and sound: answer and checkpoint animations, completion moments, guided mode, optional read-aloud and sound cues         | ✅ Merged (PR #39) |
| R6 Mobile and polish: phone-friendly simulations and tables, and the defects from the audit                                                  | ✅ Merged (PR #40) |
| **Release v0.9.0: the redesign**                                                                                                             | ✅ Merged (PR #41) |

## Phase 5 — labs and assessment depth

From the specification's Phase 5, built CCNA first. Every lab can be completed with free tools (the project lead's decision: no paid services for now).

| Milestone                                                                                                                                                                               | Status             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| **5.1 Labs L04–L09 (switching through routing, plus a TCP/TLS capture); a redesigned labs list; lessons link to their labs**                                                            | ✅ Merged (PR #42) |
| **5.2 Tickets 7–10 (native VLAN mismatch, DHCP relay/APIPA, missing static route, duplex mismatch) and a Terminal view of the device tables (simulated `show`/`ipconfig`/`ip` output)** | ✅ Merged (PR #43) |
| **5.3 Labs L10–L17 (DNS/DHCP capture, DHCP/NAT/ACLs, nftables tiers, Layer 2 security, a design brief, break/fix, cloud VPC, Ansible with FRR)**                                        | ✅ Merged (PR #44) |
| **5.4 Weak-area analytics (by lesson and exam objective); Module 00 questions to ≥ 20; pcapng export from the packet list**                                                             | ✅ Merged (PR #45) |
| **5.5 Casebook: eight consulting cases with artefact review, model findings and decoys; Consultant lens index**                                                                         | ✅ Merged (PR #46) |
| **5.6 Release v0.10.0**                                                                                                                                                                 | Built (on branch)  |

## Phase 6 — certification pathways

| Milestone                                                                                                                                                                                        | Status             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ |
| **6.1 Re-verify the CCNA v2.0 and Network+ N10-009 blueprints; official wording and CCNA sub-items mapped to lessons; generated coverage report (docs/COVERAGE.md) with a test for the targets** | ✅ Merged (PR #48) |
| **6.2 Certification page: objective trackers for each exam, exam facts, your chosen exam on the dashboard, and the security consultant pathway**                                                 | ✅ Merged (PR #49) |
| **6.3 Timed mock exams: weighted by exam domain, exam-simulation mode, results by domain and a full review**                                                                                     | ✅ Merged (PR #50) |
| **6.4 Readiness scoring: per-domain and overall, from mocks, checks and lessons, with confidence and what to work on first**                                                                     | ✅ Merged (PR #51) |
| **6.5 Release v0.11.0**                                                                                                                                                                          | Built (on branch)  |

## Phase 7 — publication

From the specification's §13 and Phase 7. Exit criteria: a public repository (or a private one with a public site), a live site, and a clean secret scan, released as v1.0.0. Nothing is published until the project lead says so, and everything stays free (a custom domain is the only optional cost).

7.1 and 7.2 needed no decisions. 7.5 went first among the rest, on 6 Dec 2026, once the project lead chose a public repository on GitHub Pages; 7.4 followed once the licence was chosen (MIT and CC BY-SA 4.0); 7.3 waits on the name: the project lead chose to release v1.0.0 as "Network Academy" and rename in a later release.

| Milestone                                                                                                                                                                                                                                                                                                                                          | Status                 | Waits on                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | --------------------------------- |
| **7.1 Works everywhere, keeps your progress:** Safari/WebKit and Firefox added to the end-to-end suite (iPhones use WebKit; only Chromium is tested today); ask the browser to keep stored progress (`navigator.storage.persist()`) and remind learners to export it, because Safari may clear a site's storage after about a week without a visit | ✅ Merged (PR #53)     | —                                 |
| **7.2 Pre-launch quality:** a manual VoiceOver pass (macOS and iOS) with fixes; ESLint if TypeScript 7 tooling allows; a secret and personal-data scan of the whole git history (gitleaks, free, in Docker); the deploy workflow rehearsed locally under a sub-path, with deep links checked through the 404 fallback                              | ✅ Merged (PR #54)     | —                                 |
| **7.3 Name and identity:** the chosen name through the app, README, `package.json`, page titles and favicon; the GitHub repository renamed (old links redirect); optionally the Disco mascot                                                                                                                                                       | Deferred               | Final name (after v1.0.0)         |
| **7.4 Licences and repository hygiene:** `LICENSE` (MIT, code) and `LICENSE-CONTENT` (CC BY-SA 4.0, content) or whatever is chosen; `package.json` licence; CODE_OF_CONDUCT, SECURITY.md, issue and PR templates; a README for newcomers with screenshots, a privacy note and the trademark notice                                                 | ✅ Merged (PRs #56–57) | — (decided: MIT + CC BY-SA 4.0)   |
| **7.5 Go live:** make the repository public and switch on the existing GitHub Pages workflow, or connect a free host that accepts private repositories (for example Cloudflare Pages); a smoke test against the live URL; optional custom domain                                                                                                   | ✅ Merged (PR #55)     | — (decided: public, GitHub Pages) |
| **7.6 Release v1.0.0**                                                                                                                                                                                                                                                                                                                             | Built (on branch)      | —                                 |

**Learner feedback** from the project lead's own study runs alongside: fixes go into whichever milestone is open, or a small milestone of their own.

## Phase 3 — plan (detail)

1. **Engine:**
   - Router behaviour: routing table, longest prefix match, MAC rewrite, TTL, ICMP time-exceeded and unreachable.
   - NAT/PAT.
   - UDP and DNS (stub resolver, recursive resolver, authoritative server).
   - TCP: handshake, data, teardown; sequence and acknowledgement numbers.
   - TLS 1.3 (structure only).
2. **Flagship: the web request journey,** in summary and full modes, with toggles: HTTP/2 over TLS/TCP vs HTTP/3 over QUIC, operating-system DNS vs browser DNS-over-HTTPS, cold vs warm caches.
3. **Module 00** (orientation) and **Modules 01–03** at production quality, using all three tiers of interactive.
4. **Explainers:** subnet calculator and IP explorer, VLSM planner, unlimited subnetting drill.
5. **Module assessments** (pass mark 80%, no topic below 60%), and module completion.
6. **Labs L00–L03.**
7. **Sandbox v1:** hosts and switches, built with React Flow and running on the same engine.
8. **Quality:** accessibility audit with axe in Playwright; Layers view (encapsulation) in the workspace.

## After v1.0: open tasks

Learner feedback from the project lead (11 Dec 2026), fixed in steps:

| Task                                                                                                                                                                                    | Status        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| **Slower simulations:** default playback 0.5× (a stored 1×, the old default, moves to 0.5×)                                                                                             | Done (merged) |
| **Show where the page changed:** a soft glow around the content area after in-app navigation                                                                                            | Done (merged) |
| **Writing style:** remove em dashes from everything a learner reads (lessons, questions, examples, quizzes, simulation narration, the interface), and add the rule to the content guide | Done (merged) |

Second round (11 Dec 2026):

| Task                                                                                    | Status            |
| --------------------------------------------------------------------------------------- | ----------------- |
| **Speeds:** the old 0.5× becomes 1×; no 2× or 4×                                        | Built (on branch) |
| **Packet list:** new frames no longer scroll the page                                   | Built (on branch) |
| **Glossary terms:** hover for the definition, click for the glossary with a Back button | Built (on branch) |
| **Room to read:** hide and restore the menu and the module guide                        | Built (on branch) |

Still open (none started):

1. **Housekeeping:** move the GitHub Actions workflows off Node 20.
2. **The name (7.3):** ships as v1.1.0, with a redirect page at the old Pages address so saved links keep working.
3. **Network+ N10-010:** map the course once CompTIA publishes the final objectives (launch expected around mid-2027).
4. **Simulator features:** EtherChannel, VRRP or BGP in the engine.
5. **The project lead's own checks:** the VoiceOver checklist (`docs/ACCESSIBILITY.md`); the official Network+ objectives PDF against the course; labs L11 and L13–L15 in Packet Tracer.

## Backlog / ideas

- Optional AI-assisted grading for written answers (never required).
- Translations.
