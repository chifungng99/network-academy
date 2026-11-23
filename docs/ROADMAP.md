# Roadmap

The full rationale is in [PROJECT_SPECIFICATION.md §14](PROJECT_SPECIFICATION.md#14-roadmap). This file tracks status.

| Phase                             | Status                | Notes                                              |
| --------------------------------- | --------------------- | -------------------------------------------------- |
| **1 · Discovery & planning**      | ✅ Done (23 Nov 2026) | Specification approved                             |
| **2 · Foundation**                | ✅ Done (23 Nov 2026) | v0.1.0. Vertical slice: the ARP lesson, end to end |
| **3 · First complete experience** | 🚧 In progress        | Milestone 3.1 (routing) built; see below           |
| 4 · Expand curriculum             | Planned               | 4a–4f groups                                       |
| 5 · Labs & assessment depth       | Planned               |                                                    |
| 6 · Certification pathways        | Planned               | Re-verify blueprints first                         |
| 7 · Publication                   | Planned               | Licence decision, public repo, v1.0.0              |

## Phase 2 — exit criteria

| Criterion                                                                                                        | Result                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| ARP simulation fully playable: play, pause, step, back, scrub, speed, reset, inspectors, a prediction checkpoint | ✅ Plus 4 checkpoints and 4 what-if variants                                                                                           |
| Embedded in a real lesson page, followed by a graded knowledge check that updates the dashboard                  | ✅ Covered by end-to-end test                                                                                                          |
| Deployed to GitHub Pages                                                                                         | ⚠ Workflow written and the production build verified locally. **Not deployed:** there is no GitHub repository yet (by design; Phase 7) |
| Engine test coverage ≥ 90%                                                                                       | ✅ Engine 95% lines / 93–100% per folder; whole project 96% lines (`npm run test:coverage`)                                            |

## Phase 3 — milestones

| Milestone                                                                                                | Status                                    |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| **3.1 Routing:** router engine, remote-delivery simulation, lesson _Local vs remote delivery_            | ✅ Built (branch `phase-3/router-engine`) |
| **3.2 Subnetting:** subnet calculator and IP explorer, VLSM planner, subnetting drill, Module 03 lessons | Next                                      |
| 3.3 Transport and services engine: UDP, DNS, TCP, NAT, TLS structure                                     | Planned                                   |
| 3.4 Web request journey and Module 00                                                                    | Planned                                   |
| 3.5 Modules 01–02, plus the Layers (encapsulation) view                                                  | Planned                                   |
| 3.6 Module assessments, sandbox v1, labs L00–L03, accessibility audit, mobile diagram zoom               | Planned                                   |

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

## Backlog / ideas

- Export a simulation trace as `.pcap` and open it in Wireshark (also validates the serialisers).
- Read-only simulated `show` and host commands in a terminal panel.
- Optional AI-assisted grading for written answers (never required).
- Translations.
