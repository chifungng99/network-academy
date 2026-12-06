# Network Academy

**▶ Use it now: [chifungng99.github.io/network-academy](https://chifungng99.github.io/network-academy/)** — free, no account, works on phones. On an iPhone, open it in Safari and choose Share → Add to Home Screen.

**See how networks really work.** An open, simulation-driven networking course that takes you from first principles to the depth needed for the Cisco CCNA (200-301 v2.0) and CompTIA Network+, with a cybersecurity-consulting lens throughout.

Most networking material shows diagrams. Network Academy runs a small network simulator in your browser, and every animation you see is something a simulated device actually did. You can:

- watch an ARP broadcast flood a switch;
- open the frame and read every byte;
- step backwards;
- break something ("what if PC-B is switched off?") and watch what changes.

> **Status: v0.11.0 (Phase 6 complete).** All 24 modules (157 lessons), 32 simulations, 18 hands-on labs, ten troubleshooting tickets, an eight-case consulting casebook, and certification tracking with timed mock exams and readiness scoring are built. The site is live; it is open source (MIT and CC BY-SA 4.0), and the rest of Phase 7 (the final name, then v1.0.0) is under way. See the [roadmap](docs/ROADMAP.md).

<p align="center">
  <img src="docs/screenshots/simulation.png" alt="An ARP simulation: PC-A's request has reached switch SW1, which is highlighted, with the step list above the topology" width="49%">
  <img src="docs/screenshots/dashboard.png" alt="The dashboard: a Start here card, the mastery ring and the course modules" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/certification.png" alt="The Certification page: CCNA 200-301 v2.0 exam facts and an objective tracker" width="49%">
  <img src="docs/screenshots/lesson-phone.png" alt="A lesson on a phone: ARP on a local network, with its CCNA and Network+ objective tags" width="24%">
</p>

## What makes it different

|                               |                                                                                                                                                                                                                                                                              |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Engine-driven simulations** | A deterministic TypeScript network engine decides what each device does: MAC learning, flooding, ARP, the local-vs-remote decision, ICMP. Animations, packet lists, device tables and explanations are all views of the engine's trace, so they can't contradict each other. |
| **Real bytes**                | The packet inspector shows a Wireshark-style dissection with real checksums, Ethernet padding and FCS, a hex dump, and a plain-English meaning for every field. Values that differ in real captures are marked _e.g._                                                        |
| **Predict, then see**         | Simulations pause at key moments and ask what will happen next. The answer is checked against the engine, not a hard-coded key.                                                                                                                                              |
| **What-if variants**          | Re-run a scenario with warm caches, a powered-off host or a wrong subnet mask, and compare.                                                                                                                                                                                  |
| **Honest mastery**            | Opening a lesson never counts. A topic is _practised_ once you finish its simulation and pass its check (≥ 80%), and _mastered_ only after you pass a re-check at least 3 days later. Mastery decays if re-checks lapse.                                                     |
| **Consultant lens**           | Each topic explains what a security consultant should ask, request as evidence, look for, map to frameworks (ISO 27001, NIST CSF 2.0, CIS, ACSC ISM) and write up as a finding.                                                                                              |
| **Private by design**         | No accounts, no analytics, no server. Progress lives in your browser and can be exported and imported.                                                                                                                                                                       |

## Features (v0.11)

- **The curriculum:** 24 modules and 157 lessons, from first principles to CCNA v2.0 and Network+ N10-009 depth, each with a knowledge check (1,284 original questions in all). Module assessments, spaced re-checks and mastery tracking.
- **32 simulations** on one deterministic network engine: Ethernet and ARP, switching and VLANs, STP, routing and OSPF, TCP, DNS, DHCP, NAT, ACLs and firewalls, IPsec, wireless, monitoring, automation and more, with prediction checkpoints and what-if variants.
- **Simulation workspace:** topology and sequence views; a packet list with a Wireshark-style inspector and **pcapng export**; device tables with a **Terminal view** that prints `show`, `ipconfig` and `ip` output; guided mode and read-aloud.
- **Troubleshooting:** ten help-desk tickets diagnosed from the evidence, including a native VLAN mismatch, a DHCP relay fault, a missing static route and a duplex mismatch.
- **18 labs** with free tools (Packet Tracer, Wireshark, the terminal, Docker and Ansible), each with predictions, expected results and solutions.
- **Certification:** objective trackers for CCNA 200-301 v2.0 and Network+ N10-009, timed mock exams weighted by exam domain, and readiness scoring that shows what to work on first.
- **Consulting casebook:** eight fictional engagements to review, scored against model findings, and an index of every Consultant lens.
- **Practice and progress:** subnetting drills, weak-area analytics by lesson and exam objective, a study streak, and progress export and import.
- **Everywhere:** a glossary with hover definitions, dark and light themes, keyboard support, reduced motion, and layouts down to phone width.

## Privacy

There's nothing to sign up for. The site has no server of its own, no accounts, no cookies, no analytics and no tracking. Your progress is kept only in your browser's storage on that device; it never leaves it unless you export it to a file yourself. That also means progress doesn't sync between devices: use Export and Import on the Progress page to move it. Clearing the browser's data for the site erases it, and Safari may do that after a few weeks without a visit, so the app reminds you to export a backup.

The site's fonts are bundled with it, so opening it contacts only GitHub Pages, which hosts it (see GitHub's privacy statement). Links to official exam pages and sources open other sites.

## Quick start

Requires Node.js 22 or later.

```bash
npm install
npm run dev
```

Open http://localhost:5173.

## Development

| Command             | What it does                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------- |
| `npm run dev`       | Dev server with hot reload                                                                         |
| `npm test`          | Unit tests (engine, scenarios, mastery rules, content integrity)                                   |
| `npm run test:e2e`  | Playwright end-to-end tests, desktop and mobile (run `npx playwright install chromium` once first) |
| `npm run typecheck` | TypeScript strict type check                                                                       |
| `npm run build`     | Typecheck and production build to `dist/`                                                          |
| `npm run format`    | Prettier                                                                                           |
| `npm run lint`      | oxlint                                                                                             |

## Architecture

```
src/engine/      Pure TypeScript network simulator — no React. Addressing, PDUs + byte
                 serialisation, discrete-event core, device behaviours (host, switch).
src/scenarios/   Scenario definitions: topology + actions + narration + checkpoints + what-ifs.
src/content/     Learning content: curriculum registry, MDX lessons, question banks, glossary,
                 certification objectives. No logic.
src/components/  UI: diagram (SVG topology), simulation workspace, lesson blocks, assessments.
src/features/    Pages / routes.
src/state/       Progress, mastery rules and settings (Zustand + localStorage).
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the design, and [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md) to write lessons and scenarios.

**Stack:** React 19, TypeScript, Vite, Tailwind CSS 4, MDX, Zustand, React Router, Zod, Vitest and Playwright. Diagrams are custom SVG.

## Documentation

- [Project specification](docs/PROJECT_SPECIFICATION.md): curriculum, architecture, design and roadmap rationale.
- [Roadmap](docs/ROADMAP.md) and [changelog](CHANGELOG.md).
- [Architecture](docs/ARCHITECTURE.md), [content guide](docs/CONTENT_GUIDE.md), [design system](docs/DESIGN_SYSTEM.md) and [accuracy log](docs/ACCURACY.md).
- [Handover notes](docs/HANDOVER.md): the current state of the project, for whoever picks it up next.

## Contributing

Corrections, questions, lessons and code are all welcome: see [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Found something technically wrong? [Report an inaccuracy](https://github.com/chifungng99/network-academy/issues/new?template=accuracy.yml). Security problems go privately, as [SECURITY.md](SECURITY.md) explains.

## Deployment

`.github/workflows/deploy.yml` builds the site and publishes it to **GitHub Pages** on every push to `main`. It uses `BASE_PATH=/<repo-name>/`, and a `404.html` fallback so deep links work. Enable it under _Settings → Pages → Source: GitHub Actions_.

## Accuracy

Technical accuracy comes before visual polish. Every lesson cites its sources (RFCs, vendor documentation, official exam objectives). Every simulation lists its assumptions. Every deliberate simplification is recorded in [docs/ACCURACY.md](docs/ACCURACY.md). If you spot an error, please open an issue.

## Disclaimer

Cisco, CCNA, CompTIA and Network+ are trademarks of their respective owners. This project is not affiliated with or endorsed by them. All practice questions are original and are not derived from any real exam content.

## Licence

Network Academy is free and open, under two licences:

- **Code** — the engine, the app, the tests and tooling — is under the [MIT licence](LICENSE).
- **Learning content** — lessons, questions, labs, the casebook, the glossary, the simulations' narration and the docs — is under [CC BY-SA 4.0](LICENSE-CONTENT). You can share and adapt it, including commercially, if you credit Network Academy, link the licence and share your changes under the same licence.

What counts as learning content, exactly:

- everything in `src/content/` (lessons, knowledge-check and assessment questions, labs, the casebook, the glossary, consultant lenses and certification objective mappings);
- the narration, prediction questions, explanations and what-if text written into the scenario files in `src/scenarios/` (the scenarios' logic is code);
- the documentation in `docs/`.

Everything else is code. To credit the content, a line like this is enough: _"Based on Network Academy (https://github.com/chifungng99/network-academy), CC BY-SA 4.0."_ Copyright © 2026 Chi Fung Ng.

Exam objective titles are quoted from Cisco's and CompTIA's published objectives and aren't covered by either licence. Third-party packages, including the bundled fonts (SIL Open Font License), keep their own licences.
