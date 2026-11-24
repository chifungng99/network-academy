# Handover notes

_Last updated: 24 Nov 2026, Phase 3 milestone 3.3 (transport and services)._

## Where things stand

- **Phase 2 (Foundation) is complete.** v0.1.0 is a working vertical slice: the dashboard, the ARP lesson with its simulation, the knowledge check, mastery tracking and progress.
- **Tests:** 91 unit tests (96% line coverage; engine at least 93% per folder) and 16 end-to-end runs (8 scenarios × desktop and mobile) pass. The production build is clean (main bundle about 94 kB gzipped).
- **Phase 3, milestone 3.1 (routing)** is merged into `main` (PR #1).
- **Milestone 3.2 (subnetting)** is merged (PR #2).
- **Milestone 3.3 (transport and services)** is built on branch `phase-3/transport-services`: TCP, UDP, DNS, HTTP and NAT/PAT in the engine, plus three simulations (`tcp-handshake`, `dns-resolution`, `nat-pat`). 204 unit tests and 44 end-to-end runs pass. The lessons for Modules 11–14 come in Phase 4; these simulations will be their flagships.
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
- **No Layers (encapsulation) view** in the simulation workspace yet. It arrives with Module 02 in Phase 3.
- **Diagram text is small on phones.** The topology scales to fit at 375 px, and its labels become hard to read. Phase 3 should add pinch-to-zoom or a larger-label mobile layout.
- **Behaviours:** host (ICMP, TCP, UDP, DNS stub, HTTP client/server, DNS resolver and authoritative services), switch and router (with NAT/PAT). Not yet modelled: TLS, DHCP, VLAN trunks, STP, OSPF, ACLs and firewalls.
- **Objective titles:** the Network+ N10-009 titles were entered from memory and secondary sources, and must be checked against the official CompTIA PDF in Phase 6. The CCNA v2.0 titles were taken from Cisco's page on 23 Nov 2026.

## Where to start next

Milestone **3.4** is next: the web request journey (browser → DNS → ARP → switch → NAT → internet routers → server → TCP + TLS 1.3 → HTTP → back), in summary and full modes with toggles (HTTP/2 over TLS/TCP vs HTTP/3 over QUIC; OS DNS vs DNS-over-HTTPS; cold vs warm caches), plus Module 00. TLS needs structural modelling only: ClientHello/ServerHello, encrypted records shown as opaque.
