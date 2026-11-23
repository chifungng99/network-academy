# Handover notes

_Last updated: 23 Nov 2026, end of Phase 2._

## Where things stand

- **Phase 2 (Foundation) is complete.** v0.1.0 is a working vertical slice: the dashboard, the ARP lesson with its simulation, the knowledge check, mastery tracking and progress.
- **Tests:** 91 unit tests (96% line coverage; engine at least 93% per folder) and 16 end-to-end runs (8 scenarios × desktop and mobile) pass. The production build is clean (main bundle about 94 kB gzipped).
- **Git:** the repository was initialised on `main`, but **nothing has been committed** and there is **no GitHub remote**.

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
- **Only `host` and `switch` behaviours exist.** Router, NAT, DNS and TCP are Phase 3.
- **Objective titles:** the Network+ N10-009 titles were entered from memory and secondary sources, and must be checked against the official CompTIA PDF in Phase 6. The CCNA v2.0 titles were taken from Cisco's page on 23 Nov 2026.

## Where to start next

Begin Phase 3 with the **router behaviour** (`src/engine/devices/router.ts`) and a two-subnet "local vs remote" scenario. Most later modules depend on it, and it completes Module 05's second flagship simulation. Then build the web request journey.
