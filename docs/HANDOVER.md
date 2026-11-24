# Handover notes

_Last updated: 24 Nov 2026, Phase 4a milestone 4.1 (Module 04 and the rest of Module 05)._

## Where things stand

- **Phase 2 (Foundation) is complete.** v0.1.0 is a working vertical slice: the dashboard, the ARP lesson with its simulation, the knowledge check, mastery tracking and progress.
- **Tests:** 91 unit tests (96% line coverage; engine at least 93% per folder) and 16 end-to-end runs (8 scenarios × desktop and mobile) pass. The production build is clean (main bundle about 94 kB gzipped).
- **Phase 3, milestone 3.1 (routing)** is merged into `main` (PR #1).
- **Milestone 3.2 (subnetting)** is merged (PR #2).
- **Milestone 3.3 (transport and services)** is merged (PR #3): TCP, UDP, DNS, HTTP and NAT/PAT, plus the `tcp-handshake`, `dns-resolution` and `nat-pat` simulations.
- **Milestone 3.4 (web request journey)** is merged (PR #4): TLS 1.3, HTTP/3 over QUIC, key-moments playback, the journey simulation, and the Module 00 lessons.
- **Milestone 3.5 (Modules 01–02)** is merged (PR #5).
- **Milestone 3.6** is merged (PR #6). **Phase 3 is complete (v0.2.0).** The project lead chose to start Phase 4 directly; the review agenda below is still open.
- **Phase 4a, milestone 4.1** is built on branch `phase-4/physical-ethernet`, not yet committed:
  - Module 04 (6 lessons, 3 explainers);
  - the 4 remaining Module 05 lessons.

  Modules 00–05 are now fully published, every one with an assessment.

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
- **Accessibility:** the axe audit (WCAG 2.1 A/AA) is automated and clean on every main page. It can't judge everything, so a manual screen-reader pass (VoiceOver) is still to do. Keyboard controls, reduced motion and focus rings were checked by hand earlier.
- **Diagram zoom** (1×–3×) makes labels readable on phones. Pinch-to-zoom isn't implemented; the buttons are the way in.
- **Behaviours:** host (ICMP, TCP, UDP, DNS stub, HTTP client/server, DNS resolver and authoritative services), switch and router (with NAT/PAT). TLS 1.3 and QUIC are modelled structurally (no real cryptography). Not yet modelled: DHCP, VLAN trunks, STP, OSPF, ACLs and firewalls.
- **Objective titles:** the Network+ N10-009 titles were entered from memory and secondary sources, and must be checked against the official CompTIA PDF in Phase 6. The CCNA v2.0 titles were taken from Cisco's page on 23 Nov 2026.

## Where to start next

Milestone **4.2: Module 06 (IPv6)**. It needs engine work: IPv6 packets, ICMPv6 (NDP: NS/NA, RS/RA) and SLAAC on hosts and routers. It also needs the `slaac-ndp` flagship simulation, an address-anatomy explainer and a compression drill.

**Phase 3 review (still open).** The spec asks for a review point between Phases 3 and 4. Suggested agenda:

1. Try the app end to end:
   - Module 00 → 03;
   - an assessment;
   - a lab;
   - the sandbox.
2. Decide the open questions above: licence, certification priority, final name.
3. Confirm the Phase 4 order. The natural next set finishes the foundations and starts switching: Modules 04 (physical layer), 05 (Ethernet, MAC and ARP; two of its lessons exist), 06 (IPv6), 07 (switching and VLANs) and 08 (STP and link aggregation).
4. Decide whether sandbox v2 (routers, VLANs, `show` commands) comes with Module 07 or separately.

## Milestone 4.1 — notes

- **Physical layer:** it isn't part of the simulation engine. Module 04's interactives are explainers backed by `explainers/physical.ts` (pure and tested), with their simplifications stated on screen and in ACCURACY.md.
- **Cross-references:** lessons reference other modules by number in prose ("Module 16"). Check them against `content/curriculum.ts` when the curriculum changes; there is no automated check.
- **Version:** `package.json` is now 0.2.0 and the CHANGELOG has a 0.2.0 section. No git tag or GitHub release has been created yet.

## Milestone 3.6 — notes

- **Assessments:** they only use published topics. When a module gains lessons, its assessment grows automatically, and modules already marked "passed so far" can then become "ready".
- **Sandbox state:** stored under `network-academy:sandbox`. It isn't part of the progress export (it's a scratch space).
- **React Flow:** pinned to 12.12.1. Re-evaluate v13 once it has a few patch releases.

## Milestone 3.5 — notes

- **Layers view:** it needs no engine changes. It derives everything from the step's `layer`, `ingress`, `transmissions` and frame.
  - If a future device type works at a different layer (for example a firewall at Layer 4), extend `stepDepth` in `LayersView.tsx`.
- **Spec coverage:** all three Module 01 explainers in the spec (packet vs circuit race, cast-type explorer, bandwidth/latency pipe) and the Module 02 elevator are built.
- **Not yet checked by a reviewer:** the Module 01 and 02 content was written against the cited RFCs and standards, but objective coverage still needs the Phase 6 check against the official CompTIA PDF.
