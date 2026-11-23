# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] — 2026-11-23 — Phase 2: Foundation

### Added

- **Project scaffold:**
  - Vite 8, React 19, TypeScript 7 (strict), Tailwind CSS 4 and MDX 3;
  - Zustand, React Router 8 and Zod;
  - Vitest and Playwright;
  - Prettier;
  - GitHub Actions CI workflow and GitHub Pages deploy workflow (SPA 404 fallback).
- **Simulation engine (`src/engine`)**, pure TypeScript:
  - IPv4 and MAC address utilities: subnet maths including /31 and /32, and special-range classification.
  - PDU model (Ethernet II, 802.1Q, ARP, IPv4, ICMP, UDP) with byte serialisation:
    - real IPv4, ICMP and UDP checksums;
    - Ethernet minimum-size padding and CRC-32 FCS;
    - a field-level dissection with plain-English meanings.
  - Deterministic discrete-event simulator with an immutable state snapshot per step and a seeded random number generator.
  - Host behaviour (Windows 11 model):
    - local-vs-remote decision;
    - ARP with RFC 826 merge logic, queueing, three retries and failure;
    - ICMP echo request and reply.
  - Layer 2 switch behaviour: MAC learning, refresh and move; broadcast, multicast and unknown-unicast flooding; known-unicast forwarding; same-port filtering; VLAN-aware flooding on access ports.
  - Scenario layer: narration and prediction checkpoints bound to engine steps by matchers; what-if variants; assumptions.
- **Scenario `arp-local`:** PC-A pings PC-B on a three-PC LAN. It has 22 steps, 17 narrated steps, 4 prediction checkpoints and 4 what-if variants (ARP cached, all warm, PC-B off, wrong subnet mask).
- **Simulation workspace:**
  - topology view (SVG, original schematic icons) and sequence view;
  - playback controller (play, pause, step, scrub, speed, reset, keyboard shortcuts, checkpoint gating, reduced motion);
  - step panel;
  - Wireshark-style packet list;
  - packet inspector (field tree, header-size bar, hex dump with field highlighting, _e.g._ badges);
  - device tables (`ipconfig`, `arp -a`, `show mac address-table`, `show interfaces status`);
  - assumptions drawer.
- **Learning content framework:**
  - curriculum registry (24 modules, 7 parts, 158 topics);
  - MDX lessons with schema-validated frontmatter, loaded without bodies via a custom Vite plugin so lessons stay code-split;
  - question banks (single, multiple, typed input and ordering questions);
  - glossary;
  - CCNA v2.0 and Network+ N10-009 objective lists.
- **Lesson components:** `Callout`, `Deeper`, `ProductionNote`, `ConsultantLens`, `Term` (glossary hover), `Simulation` and `KnowledgeCheck`.
- **Lesson _ARP on a local network_ (Module 05):** full lesson with sources, simulation, experiments, OS commands, production notes, security section, consultant lens and an 11-question check.
- **Progress and mastery:**
  - versioned localStorage persistence;
  - mastery state machine (practised → mastered after a re-check at least 3 days later, then decay with review intervals of 3, 7, 21 and 60 days);
  - weak-area analysis by tag;
  - export, import and reset.
- **Pages:** dashboard, learn, module, lesson, simulations index, standalone simulation, practice, glossary, progress, plus "planned" pages for sandbox, labs, casebook and certification.
- **Tests:**
  - 91 unit tests (addressing, checksums and dissection including 802.1Q and UDP, the ARP scenario and all its variants, a two-switch topology covering filter and move cases, narration and checkpoint integrity, mastery rules, the progress store, content integrity, engine import boundaries), with 96% line coverage;
  - 8 end-to-end scenarios × 2 viewports (desktop and Pixel 7).
- **Documentation:** project specification, README, roadmap, architecture, content guide, design system, accuracy log and handover.
