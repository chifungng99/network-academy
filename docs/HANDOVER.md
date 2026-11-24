# Handover notes

_Last updated: 24 Nov 2026, Phase 3 milestone 3.5 (Modules 01–02 and the Layers view)._

## Where things stand

- **Phase 2 (Foundation) is complete.** v0.1.0 is a working vertical slice: the dashboard, the ARP lesson with its simulation, the knowledge check, mastery tracking and progress.
- **Tests:** 91 unit tests (96% line coverage; engine at least 93% per folder) and 16 end-to-end runs (8 scenarios × desktop and mobile) pass. The production build is clean (main bundle about 94 kB gzipped).
- **Phase 3, milestone 3.1 (routing)** is merged into `main` (PR #1).
- **Milestone 3.2 (subnetting)** is merged (PR #2).
- **Milestone 3.3 (transport and services)** is merged (PR #3): TCP, UDP, DNS, HTTP and NAT/PAT, plus the `tcp-handshake`, `dns-resolution` and `nat-pat` simulations.
- **Milestone 3.4 (web request journey)** is merged (PR #4): TLS 1.3, HTTP/3 over QUIC, key-moments playback, the journey simulation, and the Module 00 lessons.
- **Milestone 3.5 (Modules 01–02)** is built on branch `phase-3/foundations-models`, not yet committed:
  - the Layers view in every simulation;
  - the `protocol-stack-elevator` simulation;
  - the cast-type, packet-vs-circuit and bandwidth explainers;
  - 15 lessons with knowledge checks.

  See the CHANGELOG for counts. Modules 00, 01, 02, 03 and part of 05 now have lessons.

- **Git:** private repository at `github.com/chifungng99/network-academy`. `main` holds Phase 2. CI runs on every push. The Pages deploy workflow is **disabled** while the repo is private (free accounts cannot use Pages on private repos).

## Decisions still open (owner: project lead)

1. Licence: the proposal is MIT for code and CC BY-SA 4.0 for content. Until decided, `package.json` says `UNLICENSED` and there is no LICENSE file.
2. Certification priority: CCNA v2.0 vs Network+. This is not blocking until Phase 6.
3. Final project or repository name, and the GitHub account it will live under (Phase 7).

## How to run

```bash
npm install
npm run dev               # http://localhost:5173
npm test                  # unit
npx playwright install chromium && npm run test:e2e
```

`.claude/launch.json` defines the dev server for the Claude desktop preview.

## Known gaps and limitations

- **ESLint is not configured.** TypeScript 7 is very new and tooling compatibility is unverified. Prettier, strict TypeScript and the architecture-boundary test cover for now.
- **No automated accessibility audit yet.** It is planned for Phase 3 (axe in Playwright). The manual work so far covers keyboard controls, ARIA labels on devices, controls and tabs, reduced motion, and the focus ring.
- **Diagram text is small on phones.** The topology scales to fit at 375 px, and its labels become hard to read. Phase 3 should add pinch-to-zoom or a larger-label mobile layout.
- **Behaviours:** host (ICMP, TCP, UDP, DNS stub, HTTP client/server, DNS resolver and authoritative services), switch and router (with NAT/PAT). TLS 1.3 and QUIC are modelled structurally (no real cryptography). Not yet modelled: DHCP, VLAN trunks, STP, OSPF, ACLs and firewalls.
- **Objective titles:** the Network+ N10-009 titles were entered from memory and secondary sources, and must be checked against the official CompTIA PDF in Phase 6. The CCNA v2.0 titles were taken from Cisco's page on 23 Nov 2026.

## Where to start next

Milestone **3.6** is next: module assessments, sandbox v1, labs L00–L03, an accessibility audit (axe in Playwright), and mobile diagram zoom.

Question banks now hold 72 questions for Module 01 and 50 for Module 02. Assessments need about 20 per module, so there is enough to draw from.

## Milestone 3.5 — notes

- **Layers view:** it needs no engine changes. It derives everything from the step's `layer`, `ingress`, `transmissions` and frame.
  - If a future device type works at a different layer (for example a firewall at Layer 4), extend `stepDepth` in `LayersView.tsx`.
- **Spec coverage:** all three Module 01 explainers in the spec (packet vs circuit race, cast-type explorer, bandwidth/latency pipe) and the Module 02 elevator are built.
- **Not yet checked by a reviewer:** the Module 01 and 02 content was written against the cited RFCs and standards, but objective coverage still needs the Phase 6 check against the official CompTIA PDF.
