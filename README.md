# Network Academy

**▶ Use it now: [chifungng99.github.io/network-academy](https://chifungng99.github.io/network-academy/)** — free, no account, works on phones. On an iPhone, open it in Safari and choose Share → Add to Home Screen.

**See how networks really work.** An open, simulation-driven networking course that takes you from first principles to the depth needed for the Cisco CCNA (200-301 v2.0) and CompTIA Network+, with a cybersecurity-consulting lens throughout.

Most networking material shows diagrams. Network Academy runs a small network simulator in your browser, and every animation you see is something a simulated device actually did. You can:

- watch an ARP broadcast flood a switch;
- open the frame and read every byte;
- step backwards;
- break something ("what if PC-B is switched off?") and watch what changes.

> **Status: v0.11.0 (Phase 6 complete).** All 24 modules (157 lessons), 32 simulations, 18 hands-on labs, ten troubleshooting tickets, an eight-case consulting casebook, and certification tracking with timed mock exams and readiness scoring are built. The site is live; the rest of Phase 7 (name, licence, v1.0.0) is under way. See the [roadmap](docs/ROADMAP.md).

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

## Deployment

`.github/workflows/deploy.yml` builds the site and publishes it to **GitHub Pages** on every push to `main`. It uses `BASE_PATH=/<repo-name>/`, and a `404.html` fallback so deep links work. Enable it under _Settings → Pages → Source: GitHub Actions_.

## Accuracy

Technical accuracy comes before visual polish. Every lesson cites its sources (RFCs, vendor documentation, official exam objectives). Every simulation lists its assumptions. Every deliberate simplification is recorded in [docs/ACCURACY.md](docs/ACCURACY.md). If you spot an error, please open an issue.

## Disclaimer

Cisco, CCNA, CompTIA and Network+ are trademarks of their respective owners. This project is not affiliated with or endorsed by them. All practice questions are original and are not derived from any real exam content.

## Licence

To be confirmed before public release. The proposal is MIT for code and CC BY-SA 4.0 for learning content; see the specification, §13.
