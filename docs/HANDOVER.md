# Handover notes

_Last updated: 6 Dec 2026, release v1.0.0._

## Where things stand

- **Phase 2 (Foundation) is complete.** v0.1.0 is a working vertical slice: the dashboard, the ARP lesson with its simulation, the knowledge check, mastery tracking and progress.
- **Tests (v1.0.0):** 843 unit tests, 406 end-to-end runs (desktop and mobile, including the axe accessibility audit) and 8 deploy tests pass; CI also runs the end-to-end suite in WebKit and Firefox. The production build is clean.
- **Start-up size:** first load is about 159 kB of JavaScript gzipped (158 kB at v0.11.0, 157 kB at v0.10.0, 156 kB at v0.9.0, 153 kB at v0.8.0, 150 kB at v0.7.0, 143 kB at v0.6.0, 138 kB just after code-splitting, 246 kB at v0.5.0). Growth comes from lesson metadata (every new lesson adds to it) and, at v0.9.0, the redesign's cards, rails and feedback components; question banks, simulations, labs, the casebook, the certification trackers, mock exams and Zod load on demand. Measure it by gzipping every script `dist/index.html` loads (the entry and its modulepreloads). See ARCHITECTURE, "Start-up budget".
- **Phase 3, milestone 3.1 (routing)** is merged into `main` (PR #1).
- **Milestone 3.2 (subnetting)** is merged (PR #2).
- **Milestone 3.3 (transport and services)** is merged (PR #3): TCP, UDP, DNS, HTTP and NAT/PAT, plus the `tcp-handshake`, `dns-resolution` and `nat-pat` simulations.
- **Milestone 3.4 (web request journey)** is merged (PR #4): TLS 1.3, HTTP/3 over QUIC, key-moments playback, the journey simulation, and the Module 00 lessons.
- **Milestone 3.5 (Modules 01–02)** is merged (PR #5).
- **Milestone 3.6** is merged (PR #6). **Phase 3 is complete (v0.2.0).** The project lead chose to start Phase 4 directly; the review agenda below is still open.
- **Milestone 4.1** is merged (PR #7). Modules 00–05 are fully published.
- **Milestone 4.2 (Module 06, IPv6)** is merged (PR #8).
- **Milestone 4.3 (Module 07, switching and VLANs)** is merged (PR #9).
- **Milestone 4.4 (Module 08, Spanning Tree and EtherChannel)** is merged (PR #10). Modules 00–08 are fully published.
- **Milestone 4.5 (release v0.3.0)** is merged (PR #11). **Phase 4a is complete.** Tags were created later (see below).
- **Milestone 4.6 (Module 09, IP routing fundamentals)** is merged (PR #12). Modules 00–09 are fully published.
- **Milestone 4.7 (Module 10 part 1, OSPF)** is merged (PR #13).
- **Milestone 4.8 (Module 10 part 2)** is merged (PR #14). Modules 00–10 are fully published.
- **Milestone 4.9 (release v0.4.0)** is merged (PR #15). **Phase 4b is complete.** Git tags v0.1.0–v0.4.0 were created and pushed on 28 Nov 2026 (annotated, on the release merge commits; v0.2.0 is on PR #6's merge, where package.json still read 0.1.0). No GitHub releases yet.
- **Milestone 4.10 (Module 11, transport)** is merged (PR #16).
- **Milestone 4.11 (Module 12, DNS, DHCP and NTP)** is merged (PR #17).
- **Milestone 4.12 (Module 13, application and management protocols)** is merged (PR #18).
- **Milestone 4.13 (Module 14, NAT and PAT)** is merged (PR #19). Modules 00–14 are fully published.
- **Milestone 4.14 (release v0.5.0)** is merged (PR #20) and tagged `v0.5.0`. **Phase 4c is complete.**
- **Code-splitting** is merged (PR #21): question banks load on demand, and lesson frontmatter is validated at build time.
- **Milestone 4.15 (Module 15 part 1, IOS access lists)** is merged (PR #22).
- **Milestone 4.16 (Module 15 part 2)** is merged (PR #23). Modules 00–15 are fully published.
- **Milestone 4.17 (Module 16 part 1)** is merged (PR #24).
- **Milestone 4.18 (Module 16 part 2)** is merged (PR #25).
- **Milestone 4.19 (Module 17)** is merged (PR #26). Modules 00–17 are fully published.
- **Milestone 4.20 (release v0.6.0)** is merged (PR #27) and tagged `v0.6.0`. **Phase 4d is complete.**
- **Milestone 4.21 (Module 20)** is merged (PR #28).
- **Milestone 4.22 (Module 18, wireless)** is merged (PR #29).
- **Milestone 4.23 (Module 19)** is merged (PR #30).
- **Milestone 4.24 (Module 21, cloud networking)** is merged (PR #31). Modules 00–21 are fully published.
- **Milestone 4.25 (release v0.7.0)** is merged (PR #32) and tagged `v0.7.0`. **Phase 4e is complete.**
- **Milestone 4.26 (Module 22, troubleshooting)** is merged (PR #33).
- **Milestone 4.27 (Module 23, capstone)** is merged (PR #34). **All 24 modules (00–23) are published.**
- **Milestone 4.28 (release v0.8.0)** is merged (PR #35) and tagged `v0.8.0`. **Phase 4 is complete.**
- **Redesign** (see ROADMAP): a UI audit and R1 (direction chosen: A, "Patch Panel", with C's rewards and B's light theme) are done; **R2 (design tokens)** is merged (PR #36); **R3 (cards and dashboard)** is merged (PR #37); **R4 (lessons and simulations)** is merged (PR #38); **R5 (feedback, motion and sound)** is merged (PR #39); **R6 (mobile and polish)** is merged (PR #40). **Release v0.9.0** is built on branch `release/v0.9.0`, not yet committed; after it merges, tag the merge commit `v0.9.0`. The audit page and the R1 design canvas are private claude.ai artifacts: UI audit https://claude.ai/artifact/T2maPajb2Xi1kFjk52JXp2 and directions https://claude.ai/artifact/CQnf3auWqeSh9Xqc64BR13.
- **GitHub:** "Automatically delete head branches" is on (28 Nov 2026), so merged PR branches are removed from now on. Branches merged before that are still on GitHub; deleting them is the project lead's call.

- **Git:** public repository at `github.com/chifungng99/network-academy` (made public on 6 Dec 2026). CI runs on every push. Every merge to `main` deploys the site to GitHub Pages, <https://chifungng99.github.io/network-academy/>, and then smoke-tests it.

## Decisions still open (owner: project lead)

1. ~~Licence~~ — **decided 6 Dec 2026: MIT for code, CC BY-SA 4.0 for learning content** (milestone 7.4). `LICENSE` and `LICENSE-CONTENT`; the README's Licence section defines "learning content" (src/content/, the narration in src/scenarios/, docs/). `package.json` says `(MIT AND CC-BY-SA-4.0)`. Keep both licence files as the unmodified standard texts: any added note makes GitHub show the licence as "Other".
2. ~~Certification priority~~ — **decided 28 Nov 2026: CCNA v2.0 first.** Network+ stays covered, but where depth or ordering has to be chosen (Phases 4d–4e, Phase 6 mock exams and trackers), CCNA wins.
3. Final project or repository name, and the GitHub account it will live under (Phase 7). Shortlist from the project lead (28 Nov 2026): "Network Academy Coach", "Network Academy Trainer", "Network Project Coach", "Coach Network Academy", "Trainer Network Academy", "The Network Academy". None is taken as an exact GitHub repository name. Note the closeness of "Network Academy" to Cisco's Networking Academy (NetAcad) programme.
   - **On hold (4 Dec 2026), no decision yet.** New idea from the project lead: "Disco the Network Coach". Advice given and kept for later: Disco works best as a **mascot**, not as a name chosen to sound like Cisco, which would be a trademark risk for a CCNA-prep product. Its own story: **DHCP Discover**, the first message a device sends when it joins a network. A possible shape is "_[Name]_, with Disco the network coach". As a mascot it could celebrate completions, voice the prediction prompts, fill empty states and play the "senior consultant" in the casebook. Avoid Cisco's blue and bridge-style logo.
4. ~~Hosting~~ — **decided 6 Dec 2026: public repository, GitHub Pages** (milestone 7.5). A custom domain is still optional (the only cost). The project lead also has a Cloudflare account, unused so far; it would be the place for a custom domain or preview links.
5. ~~Author name shown publicly~~ — **decided 6 Dec 2026: keep it.** The project lead is happy for their name to show on commits; emails stay GitHub noreply addresses.

## How to run

```bash
npm install
npm run dev               # http://localhost:5173
npm test                  # unit
npx playwright install chromium && npm run test:e2e
```

`.claude/launch.json` defines the dev server for the Claude desktop preview.

## Known gaps and limitations

- **Linting is oxlint, not ESLint** (`npm run lint`, `.oxlintrc.json`). typescript-eslint needs TypeScript's JavaScript API, which TypeScript 7 doesn't have yet. Rules switched off are noted in the 7.2 section below.
- **Accessibility:** see `docs/ACCESSIBILITY.md`. The axe audit (WCAG 2.1 A/AA) is automated and clean; 7.2 audited the screen-reader experience from the accessibility tree and fixed what it found. A hands-on VoiceOver pass by a person (the checklist in that file) is still worth doing on a Mac and an iPhone. Keyboard controls, reduced motion and focus rings were checked by hand earlier.
- **Diagram zoom** (1×–3×) makes labels readable on phones. Pinch-to-zoom isn't implemented; the buttons are the way in.
- **Behaviours:** host (ICMP, TCP, UDP, DNS stub, HTTP client/server, DNS resolver and authoritative services), switch and router (with NAT/PAT). TLS 1.3 and QUIC are modelled structurally (no real cryptography). VLANs, trunks and port security (4.3), spanning tree (4.4), static routing with IOS route selection (4.6), OSPFv2 (4.7), HSRP (4.8), TCP windowing (4.10), DHCP (4.11), traceroute, syslog and SNMP traps (4.12), static, dynamic and PAT NAT (4.13), IPv4 standard and extended ACLs (4.15), a stateful zone-based firewall (4.16), ARP spoofing with DHCP snooping bindings and Dynamic ARP Inspection (4.17), site-to-site IPsec (4.18), port scanning, SPAN, an IDS sensor and NetFlow (4.19), and configuration management with drift and idempotent automation runs (4.21) are modelled. TCP clients abort on an ICMP unreachable that quotes their SYN (4.26). Not yet modelled: EtherChannel in the engine (it is an explainer), OSPFv3, BGP, VRRP, NGFW features (application identification, IPS).
- **Objective titles:** CCNA v2.0 was re-checked against Cisco's official page in 6.1 (4 Dec 2026). The Network+ N10-009 titles were cross-checked against a published transcription, because the official CompTIA PDF needs registration; see "Milestone 6.1" below for the remaining check.

## Milestone 7.5 — go live (done before 7.3 and 7.4)

- **Hosting:** GitHub Pages from `.github/workflows/deploy.yml`, set to build from GitHub Actions (`gh api -X POST repos/<owner>/<repo>/pages -f build_type=workflow`), on every push to `main` and by hand. Base path `/<repo-name>/`; deep links work through `404.html`.
- **Smoke test after each deploy:** the workflow's `smoke-test` job runs `npm run test:deploy` with `DEPLOY_URL` set to the live site. Locally: `DEPLOY_URL=https://chifungng99.github.io/network-academy/ npm run test:deploy`. The live site was also checked in WebKit as an iPhone.
- **Renaming the repository later:** the Pages address changes with it (`<owner>.github.io/<new-name>/`), and GitHub doesn't redirect the old Pages path. Progress survives, because browser storage belongs to `<owner>.github.io`, not the path; Home Screen icons would need adding again. A custom domain would make the address independent of the name.
- **Actions** warn that `actions/checkout@v4`, `setup-node@v4`, `upload-pages-artifact@v3` and `deploy-pages@v4` target Node.js 20, which is deprecated; they currently run on Node.js 24. Bump them when convenient.

## Milestone 7.2 — pre-launch quality

- **Page announcer:** `features/layout/usePageAnnouncer.ts`, used once in `AppLayout`. A MutationObserver keeps `document.title` in step with `main h1`; after each in-app navigation (not the first load) it focuses that h1 (`tabindex="-1"`, `preventScroll`). CSS hides the ring on such headings. If a page ever lacks an h1, its title falls back to "Network Academy" and focus stays put.
- **`Panel` takes `titleAs`** (`h2`, `h3` default, or `div` for non-heading titles such as the inspector's tabs).
- **oxlint:** correctness errors fail CI; suspicious rules warn. Off, on purpose: React Compiler rules (`purity`, `refs`, `preserve-manual-memoization`; the app doesn't use the compiler), `jsx-a11y/no-noninteractive-tabindex` (scrollable panels are focusable for keyboard users), `jsx-a11y/prefer-tag-over-role` (`role="status"` is valid and more reliable than `<output>`), Jest-style Vitest rules that misread Vitest's `expect(value, message)` and assertion helpers, and a few style-only unicorn rules. About 25 warnings remain and are advisory.
- **Scans:** gitleaks v8.28.0 in Docker (`docker run --rm -v "$PWD":/repo:ro zricethezav/gitleaks:v8.28.0 git /repo --redact`): no leaks in 55 commits. Re-run it before going public.
- **Deploy rehearsal:** `playwright.deploy.config.ts`, `tests/deploy/pages.spec.ts` and `tooling/pages-preview.mjs` (a Pages-like static server; Vite's preview would serve index.html for every path and hide broken deep links).

## Milestone 7.1 — other browsers; keeping progress safe

- **Browsers:** Playwright projects `desktop` and `mobile` (Chromium), `iphone` and `safari` (WebKit) and `firefox`. `npm run test:e2e` runs only the Chromium two (the CI workflow). `.github/workflows/browsers.yml` runs the other three on every PR. (Until 7.5 it ran only on `release/*` PRs, because Actions minutes on a free private repository are limited; public repositories don't have that limit.)
- **WebKit on this Mac:** Playwright 1.65's WebKit crashes on launch on macOS 14.2 ("Bus error"). `npm run test:e2e:webkit` (`tooling/e2e-webkit.sh`) builds, serves the app locally, and runs the WebKit projects in `mcr.microsoft.com/playwright:v<version>-noble` with host networking (`PW_BASE_URL` tells the config not to start its own server; Vite's preview rejects the `host.docker.internal` host name).
- **WebKit is slow headless:** in Docker, the simulation tests take 3–5× as long as in Chromium (16–26 s against about 5 s), with nothing stuck (checked with a trace), so the WebKit projects get a 90 s time limit. Headless WebKit sometimes takes 100–400 ms to draw a frame; playback caps each frame at 100 ms, so simulations can lag real time there. Raising the cap didn't change the test times, so it was left alone.
- **Backup:** `lib/backup.ts` (pure reminder rules; `navigator.storage` helpers) and `state/backup.ts` (its own small store, `network-academy:backup`, outside the progress data, so exports and imports don't carry it; `exportProgressFile()`). `features/dashboard/BackupReminder.tsx`; the Progress page's Backup section (`/progress#backup`).
- **Persistence is only ever requested from a click:** Chromium decides silently by engagement, Firefox prompts, and Safari's 7-day storage cap may still apply. An export is the only sure backup, and the page says so.

## Milestone 6.4 — readiness scoring

- **Scoring:** `lib/readiness.ts` is pure. `domainReadiness` blends mock, check and lesson evidence; `examReadiness` pools each domain's last `RECENT_MOCKS` (3) mocks, sums check accuracy over the domain's objectives (and their sub-items), and takes coverage from the tracker's lessons. The rules are in the file's header comment and on the page; keep the two in step.
- **Caution by design:** a domain needs at least `MIN_MOCK_QUESTIONS` (5) mock questions to count as mock evidence; without it the score is capped at `CAP_WITHOUT_MOCK` (70). "Likely ready" also needs two strong half- or full-length mocks and high confidence everywhere.
- **UI:** `features/certification/ReadinessPanel.tsx`, rendered by the exam tab once the question banks have loaded (`useTracker` now also returns `accuracy`).
- **Not done:** the weights (60/25/15) are a judgement, not calibrated against real results. If learners ever report exam outcomes, they would be the data to tune them.

## Milestone 6.3 — mock exams

- **Drawing and grading:** `lib/mock-exam.ts` is pure.
  - `domainTargets`: largest remainder, in integer arithmetic, so ties are exact; a tie goes to the heavier domain.
  - `drawMock`: each question is placed by its first objective on the exam (its own objectives, or its lesson's), dealt round-robin across each domain's objectives, with any shortfall made up from the heaviest domains.
  - `gradeMock`: scores by domain and by objective.
  - **Tests** check the weights, uniqueness, spread (over 80% of objectives in a full mock) and determinism by seed.
- **UI:** `features/practice/MockExamPage.tsx` at `/practice/mock/:exam`, with three stages: setup, running and done. A one-second tick drives the clock, and time running out auto-submits. `useBlocker` confirms in-app navigation; its dialog is portalled to `<body>`, because the phone menu covered it; `beforeunload` covers closing the tab.
- **Progress schema 5:** `mocks: Record<exam, MockAttempt[]>`, storing domain and objective scores for 6.4.
- **Zustand selector rule:** select the stored value, then default it outside the selector (`useProgress((s) => s.cases) ?? {}`). A `?? []` inside the selector makes a new value every time and re-renders forever.
- **Before readiness scoring:** the thin objectives from 6.1 (CCNA 4.2 and 5.4, with 3 questions each) appear rarely in mocks, which is fine for their exam weight.

## Milestone 6.2 — the Certification page

- **Tracker logic:** `lib/tracker.ts` is pure (`trackBlueprint`, `objectiveStatus`, `trackerSummary`). Its status rules are in the file's header comment and on the page, and tested in `tests/unit/tracker.test.ts`. An objective's lessons, accuracy and labs include its sub-objectives.
- **UI:**
  - `features/certification/useTracker.ts` builds a tracker from live progress. The question banks load on demand for accuracy; until they arrive, accuracy is empty.
  - `CertificationPage.tsx` has three tabs: CCNA, Network+ and Security consultant.
  - `Blueprint.facts` holds exam facts from the official pages, checked on the same date as `verified`.
- **Your exam:** `settings.exam` ('ccna2' by default, because CCNA is the priority). The dashboard's `ExamCard` is lazily loaded, because it pulls in the full objective lists; without that, first load grew by 4 kB. It counts lesson progress only, so it doesn't load the question banks.
- **No placeholders left:** `PlannedPage` is gone; every sidebar item is built.

## Milestone 6.1 — blueprints re-verified

- **Objective data** (`content/objectives/index.ts`):
  - **Blueprints:** each records `verified` (date, what it was checked against, notes).
  - **Objectives:** each can carry `detail` (Cisco's full wording) and `subs` (official sub-items, each with the lessons that teach it).
  - **Titles:** shortened titles stay as they were, because tags and lists use them.
- **CCNA:** checked against the official page (learningnetwork.cisco.com). The official PDF is linked from it.
- **Network+:** the official objectives PDF needs a CompTIA registration, so the titles were cross-checked against the Common Standards Project transcription. Code, dates and weights come from CompTIA's own page. **To do:** if the project lead downloads the official PDF (free, with registration), re-check the titles and the sub-topic lists.
- **Coverage:** `lib/coverage.ts` is pure; `tests/unit/coverage.test.ts`:
  - enforces at least 1 lesson and 3 questions per objective;
  - checks that every sub-item's lessons exist, and that every cited objective exists;
  - keeps `docs/COVERAGE.md` current with `toMatchFileSnapshot`. Regenerate it with `npx vitest run tests/unit/coverage.test.ts -u`. The file is in `.prettierignore`.
- **Thin objectives** (enough for the target, but worth more questions before mock exams in 6.3): CCNA 4.2 (SFTP/SCP) and 5.4 (SNMP) have 3 each; 5.1 and 5.2 (AI) have 4 each.

## Milestone 5.5 — the casebook

- **Data:**
  - `content/casebook/types.ts`: `Case`, artefacts (`text` or `table`), `ModelFinding` (with evidence lines), `Decoy`, and the pure `scoreCase`.
  - **One file per case** in `content/casebook/cases/`. Evidence refers to lines by their **text**, using `ln(lines, text, nth)` and `row(rows, firstCell)`, which throw if the text isn't found. Editing an artefact can't silently shift the evidence.
  - **Tests** (`tests/unit/casebook.test.ts`) check, for every case:
    - every evidence line is in range;
    - no line is both a finding and a decoy;
    - findings are complete;
    - lesson links exist;
    - flagging one line per finding scores 100% with no false positives.
- **Consultant lens index:** `content/consultant-lens.ts` is a static list of lesson keys. A unit test compares it with the lesson files, so adding a lens panel means adding its lesson there.
- **UI:**
  - `features/casebook/CasebookPage.tsx` (the list, a ring, the lens index) and `CasePage.tsx` (brief, scope, artefact tabs with flag buttons, submit, marked-up results, findings, false positives, takeaway).
  - Routes `/casebook` and `/casebook/:caseId`. `PlannedPage` now covers only Certification.
- **Progress schema 4:** `cases: Record<caseId, CaseAttempt[]>`, exported and imported, and counted for the study streak.
- **Content rules:** every client is fictional. Framework references stay at the level the specification maps (ISO/IEC 27001:2022 Annex A, NIST CSF 2.0, CIS Controls v8.1 safeguards, PCI DSS v4.0.1 requirements, Essential Eight, ACSC ISM guideline names). Re-check them in Phase 6, with the blueprints.

## Milestone 5.4 — analytics, capture export, Module 00

- **Analytics** (`lib/analytics.ts`) are pure:
  - `accuracyByTopic` takes checks (`RECENT_CHECKS` = 3) and assessments (`RECENT_ASSESSMENTS` = 2).
  - `accuracyByObjective` joins check results to the question banks, falling back to the lesson's objectives.
  - `weakest` applies the thresholds (below 70%, at least 3 answers).
  - `domainSummaries` gives per-domain coverage and accuracy, counting sub-objectives towards their parent.
  - The old tag-based `weakAreas` in `state/mastery.ts` is no longer used by the UI; it's kept, with its tests.
- **UI:** `features/progress/WeakAreas.tsx`, shown on the Progress page (`#weak-areas`; the page scrolls to the hash). It loads all question banks for the objective view.
- **pcapng** (`engine/pdu/pcapng.ts`): SHB, one IDB per link (snaplen 262144: macOS tcpdump rejects 0), one EPB per frame with an optional comment. Captured bytes are `dissectFrame(...).bytes` up to `captureLength` (no FCS, padded to 60).
  - **Verification:** every scenario and variant (133 runs) was exported and read with `tcpdump -vv`. All frame counts matched and all checksums were correct.
  - **Expected tcpdump markers:** `[|http]` (the page body has no closing CRLF) and `[|ospf2]` (tcpdump reads LS-Ack headers until it runs out). Stand-in QUIC and IKEv2 fields are listed in ACCURACY.
- **Download:** `lib/download.ts` (`downloadFile`). The e2e test checks the download's magic numbers.

## Milestone 5.3 — labs L10–L17

- **No paid services.** The project lead doesn't want to pay for AWS or other plans for now. Every lab must be completable with free tools. L16 therefore runs on the in-app VPC packet walk (embedded with `<VpcPacketWalk />`; its expected results were computed from `walk()` for every setting), and the real-AWS build is an optional, clearly marked appendix.
- **Tested on this Mac:**
  - **L12 and L17:** run command for command with OrbStack (Docker 29.8.2), `alpine:3.20`, `quay.io/frrouting/frr:10.7.1` (aarch64, Python 3.12), ansible-core 2.15.13 (the newest for macOS's Python 3.9) and community.docker 3.13.10.
  - **Scratchpad files:** the scratch venv and the L17 files lived in the session scratchpad. Nothing was installed system-wide, and all lab containers and networks were removed.
  - **L10:** checked with `dig` 9.10.6 and `ipconfig` on macOS 14.
- **Not run:** the Packet Tracer labs (L11, L13–L15) are written to IOS behaviour, with version caveats inside the labs. The L16 AWS appendix was written from AWS documentation and pricing, checked in December 2026.
- **Gotchas found while testing:**
  - BusyBox `httpd` is in Alpine's `busybox-extras`.
  - `ip -br` isn't in BusyBox.
  - FRR's image has no `frr.conf`, so the `daemons` file must enable `ospfd`.
  - A file-only Ansible template misses running-config drift (L17 Part 5 teaches the fix).
  - Ansible check mode skips `command` tasks, so read-only verification tasks need `when: not ansible_check_mode` and the drift task needs `check_mode: false`.
- **Format test:** labs must be numbered without gaps, and the "Expected results" heading may have a suffix (L14 uses "Expected results: the acceptance tests").

## Milestone 5.2 — tickets 7–10 and the Terminal view

- **A second ticket scenario, not more variants of the first.** The four faults need a trunk, DHCP through a relay, static routes and a sustained upload, none of which the `helpdesk-branch` topology has; reshaping it would have rewritten six working tickets. `troubleshooting-tickets-2` runs on `topologies/branch-hq.ts` with the same pattern: one fault per ticket, `diagnose(trace)` reads the cause from the steps, diagnosis checkpoints just before the step that names the cause. Ticket ids continue (7–10).
- **Timing:** PC-A starts DHCP at 0 s and opens the app at 30 s, after a failed DHCP has reached APIPA (28 s). Steps play one at a time, so the gap costs nothing. Ticket 10 and the `baseline-upload` variant add a 16-segment upload at 31 s.
- **Engine:** `InterfaceSpec.duplex` and `ifErrors` (per-interface `crc` and `lateCollisions`) on switch and IP-node state; `duplexErrors()` in `simulator.ts` counts them when a scripted loss (`dropTcpData`) happens on a link whose ends disagree. Loss on a matched link leaves the counters alone (tested). State-change table `counters`.
- **Fix:** `startTransfer` (`tcp-transfer.ts`) no longer throws on a host with no IPv4 address.
- **Terminal view:** `components/simulation/terminal.ts` is pure (`terminalCommands(topology, device, state, nowMs)`), unit-tested against IOS, Windows and Linux layouts; `DeviceInspector` gains a Tables/Terminal switch (remembered in `localStorage`, key `na.deviceView`) and an "Interface errors" table. Linux output is used for hosts whose model mentions Linux; other hosts get Windows output. Abbreviations are noted under each command and in ACCURACY.
- **Lesson:** Module 22 "Fault catalogue" embeds the new scenario, with an exam callout on reading `show` output, and three more questions (11 in its bank).

## Milestone 5.1 — labs L04–L09

- **Content:** six labs in `src/content/labs/` (L04 MAC learning, L05 VLANs and trunks, L06 inter-VLAN routing, L07 static and floating static routes, L08 single-area OSPF, L09 TCP and TLS 1.3 in Wireshark). Ten labs in all (L00–L09).
- **Format rules, now tested** (`tests/unit/content.test.ts`): labs are numbered from L00 with no gaps, ids start with their code, and every non-setup lab has `# Lnn · Title`, Objectives, Expected results, Questions and a "Solutions and explanation" `<Deeper>`. From L03 on, each lab asks for a **prediction** before a test.
- **Packet Tracer outputs** in the labs are representative IOS output, written to match what a learner sees; PT versions differ slightly (for example, whether PVST+ blocks a native-VLAN mismatch). Where behaviour may vary, the lab says so.
- **Checked on this Mac:** the macOS curl (8.4, SecureTransport/LibreSSL) negotiates TLS 1.3 by default but rejects `--tlsv1.3`, and ignores `SSLKEYLOGFILE` (the file is created empty). L09 is written around that.
- **L07 design note:** the primary path is the direct R1–R3 link, so both ends see its failure and the floating routes work symmetrically; the "invisible failure" is beyond the next hop on the backup path. A design where only one end sees the failure breaks the return path, which is a later lesson, not this lab's point.
- **UI:** `LabsPage` redesigned (ring, level groups, cards); `components/cards/LabLinks.tsx` shows "Practise it in a lab" on lessons, from `labsFor(topicKey)` in `content/labs.ts` (with `labCode`); lab pages show their objectives.

## Where to start next

Phases 1–7 are done. The curriculum (Phase 4) shipped by v0.8.0, the redesign as v0.9.0, **Phase 5** (labs, tickets, analytics, capture export and the casebook) as v0.10.0, **Phase 6** (verified blueprints, the Certification page, mock exams and readiness scoring) as v0.11.0, and **Phase 7** (publication: live, open source, tested in three browser engines) as **v1.0.0**. Every release is tagged. The project lead chose to release v1.0.0 as "Network Academy" and rename later (7.3, deferred). In order:

1. **Use it.** Work through the course, then take a quick mock exam and watch readiness move. What confuses a learner is the best input before publishing. Note rough edges as you go.
2. **7.1 and 7.2 are done.** Running the VoiceOver checklist in `docs/ACCESSIBILITY.md` on your own Mac and iPhone is the one piece only a person can do.
3. **The final name** (the last open question, 7.3) can land in any later minor release. Renaming the repository moves the site to `chifungng99.github.io/<new-name>/`: GitHub redirects the repository's own links, but **not the old Pages address**, so shared links to the site would break. Learners' progress survives, because it is stored per `chifungng99.github.io`, not per path. A small redirect page left at the old path (a repository with the old name serving Pages) would keep old links working.
4. **Small checks:** if the project lead downloads the official Network+ objectives PDF (free, with registration), re-check the titles and sub-topics. Re-check the casebook's framework references. Labs L11 and L13–L15 haven't been run in Packet Tracer yet.
5. **Still open from earlier:** EtherChannel, VRRP or BGP in the engine.

**Phase 3 review (still open).** The spec asks for a review point between Phases 3 and 4. Suggested agenda:

1. Try the app end to end:
   - Module 00 → 03;
   - an assessment;
   - a lab;
   - the sandbox.
2. Decide the open questions above: licence, certification priority, final name.
3. Confirm the Phase 4 order. The natural next set finishes the foundations and starts switching: Modules 04 (physical layer), 05 (Ethernet, MAC and ARP; two of its lessons exist), 06 (IPv6), 07 (switching and VLANs) and 08 (STP and link aggregation).
4. Decide whether sandbox v2 (routers, VLANs, `show` commands) comes with Module 07 or separately.

## Redesign R6 — notes

- **ZoomFrame:** a ResizeObserver sets 2× below `NARROW_PX` (560 px) until the learner chooses a zoom (`userChose`); with nothing to follow yet it centres the diagram. The reset button's accessible name starts with its visible text (`2× zoom, reset`) to satisfy axe's label-in-name rule.
- **Tables:** scroll shadows use the `local`/`scroll` background-attachment technique on the table itself; `min-width: 7.5rem` on cells.
- **Audit defects closed across R2–R6:** small type, flat hierarchy, one-line lists, empty dashboard panels, stale "planned" flagship line, long lessons without landmarks, narrow tables, duplicated scenario text, zoom buttons over devices, unreadable phone diagrams, glossary without an index, a sparse assessment page, weak light-theme separation. Left as is: lessons show "In progress" as soon as they are opened (intended: it records that you started).

## Redesign R5 — notes

- **Settings** (`state/settings.ts`): `sound` and `readAloud`, both off by default; toggled in the sidebar (`aria-pressed`).
- **Sound** (`lib/sound.ts`): Web Audio oscillators, created on first use after a user gesture; every failure is swallowed so audio can never break a page. Cues: correct, wrong, checkpoint, complete.
- **Speech** (`lib/speech.ts`): `speechSynthesis` with markup stripped; `readingTimeMs` (≈260 ms per word, 2.5–10 s) for guided holds without speech.
- **Guided mode** (`SimulationWorkspace`): when a narrated step has finished animating, playback pauses, holds (speech or reading time), then resumes; any manual play/pause or Space cancels the hold. Built on the existing key-moments playback, so checkpoints still stop it.
- **Toasts** (`state/toasts.ts`, `components/feedback/Toaster.tsx`): bottom-right, `aria-live="polite"`, auto-dismiss after 6 s. The lesson page fires "Lesson practised" / "Mastered" on a status _change_ only, never when opening a lesson that is already done.
- **Motion** (`styles/index.css`): `anim-pop`, `anim-shake`, `anim-rise`, `anim-glow`; the global reduced-motion rule shortens them to instant.

## Redesign R4 — notes

- **`components/learning/LessonNav.tsx`:** `useLessonSections` gives lesson h2s ids at runtime (MDX doesn't) and tracks the one being read with an IntersectionObserver; `ModuleTree`, `OnThisPage` and `FinishLesson` render the rail. No new dependency.
- **One rail, not two:** a right-hand rail squeezed embedded simulations to ~200 px; everything sits in the left rail instead, and the lesson column gets the width.
- **Simulation container queries:** `SimulationWorkspace` is an `@container`; its two-column layout starts at 60rem of its own width (48rem for the packet list and inspectors). On the simulation page it looks as before; in a lesson, the step panel sits below the diagram.
- **Chapter track:** the narrated steps of the current run, using `controller.seek`, which already stops at unanswered checkpoints.
- **Tests:** four e2e locators made specific because the contents list and chapter track repeat headings and narration titles.
- **Not in R4:** C's guided mode and read-aloud (R5); phase labels per step (Setup / How it works / …) need narration metadata, so they are left for a content pass.

## Redesign R3 — notes

- **New pieces:** `lib/streak.ts` (local-day streak, alive until the end of the next day, best run), `lib/module-summary.ts` (time, lessons, simulations, progress and sorted objectives per module), `components/cards/ProgressRing.tsx` and `ModuleCard.tsx` (with `partIcon`, one Lucide icon per part).
- **Progress schema 3:** `activeDays` (local YYYY-MM-DD, capped at 400) is recorded by opening a lesson, completing a simulation, answering a checkpoint, submitting a check or assessment, and finishing a lab. `migrateProgress` rebuilds it from stored timestamps for v1/v2 data, and import now goes through the same migration.
- **Pages rebuilt:** Dashboard, Learn (part chips), Module (overview header and lesson cards), Practice (grouped cards, collapsible checks). Link names the e2e tests rely on were kept ("Start lesson", "Module assessment", lesson titles, "topics mastered", "n practised").
- **Not in R3:** C's unlock bar and guided mode (R4 and R5); module tiles have one icon per part rather than per module.

## Redesign R2 — notes

- **Tokens** in `src/styles/index.css`: Direction A's dark palette, the blueprint light palette, `--link`, three elevation levels (`--elev-*` exposed as `shadow-1..3`), a raised type scale (`text-2xs` 12 px minimum, `text-sm` 15 px) and radius rules (`rounded-sm/md/lg` = 4/8/12 px). Space Grotesk added (`@fontsource-variable/space-grotesk` 5.3.0, pinned).
- **Primitives** restyled in `components/ui/primitives.tsx`: larger buttons with a semibold amber primary, panels with elevation and monospace text titles, status pills with link-light dots, monospace tags, larger tabs.
- **Tiny text:** 63 custom sizes of 9.5–12 px replaced with `text-2xs`; SVG labels in the topology and sequence diagrams were left alone because they scale with the diagram.
- **Contrast check:** a short script computing WCAG ratios for every text token on every surface, in both themes, was run for this step (all ≥ 4.5:1, lowest 4.89:1). The axe audit in the e2e suite is the standing guard.
- **Not in R2:** layout changes. Cards, the dashboard, lesson structure, rewards, motion and sound are R3–R5.

## Milestone 4.28 — notes (release v0.8.0)

- **Objective coverage at v0.8.0:** all 54 tracked objectives have lessons (unchanged from v0.7.0; Modules 22–23 deepen CCNA 1.1, 1.3, 1.4, 1.6, 2.4, 4.3, 4.4, 4.6 and Network+ domain 5).
- **Review checks done:** module references in Modules 22–23 (all correct; no earlier module refers to them). Flagships listed as planned: eight are explainers or lesson content; `switch-lab`, `segmentation-designer`, `dot1x` and `failover` aren't built.
- **Counts:** Modules 22–23 add 10 lessons and 80 questions; 157 lessons, 1,274 questions, 31 simulations, 222 glossary terms and 4 labs (L00–L03) in all. Every module has at least 20 questions except Module 00 (19).

## Milestone 4.27 — notes

- **`enterprise-reference`** combines features already in the engine — router-on-a-stick subinterfaces, an extended ACL on a subinterface, PAT across three inside subinterfaces, DNS and HTTP — so no engine change was needed. Its unit test checks each what-if breaks exactly the requirements it should and no others (e.g. a too-broad ACL stops guest internet but not staff).
- **Flagship lists:** `enterprise-reference` moved from Module 19 to Module 23 in `curriculum.ts`; Module 19 keeps `failover` (planned; its HA lesson uses `hsrp-failover`).
- **Every module is published**, so tests that needed an unpublished module now use a made-up id (`99-no-such-module`).
- **The consulting case** uses a fictional firm (Kestrel & Vale) and fictional findings; the lesson says so.

## Milestone 4.26 — notes

- **Tickets are variants.** Each ticket is a what-if that patches one fault into the `helpdesk-branch` topology; ids (`ticket-1`…`ticket-6`) and descriptions deliberately don't name the cause, and no variant has its own assumptions (they would give it away). Narration before the diagnosis question only points at evidence; the step after it names the cause, the evidence, the confirming commands and the fix.
- **Diagnosis from the trace.** `diagnose(trace)` in `troubleshooting-tickets.ts` reads the cause from the steps (an unanswered ARP and the host's local/remote decision, NXDOMAIN, an ACL deny, a server with no route, an RST). Checkpoint answers gained a second argument, the whole trace, for this; existing checkpoints are unchanged.
- **Engine change:** `tcpIcmpError` in `host-apps.ts` — a TCP client in SYN-SENT gives up on an ICMP Destination Unreachable that quotes its SYN, and prints why. Before, the ICMP arrived and nothing happened. All existing scenarios' tests still pass.
- **Not shown:** SYN retransmissions and the browser's final timeout message (the trace ends where the packet's fate is decided; stated in the assumptions). Ideas for more tickets: a native-VLAN mismatch, a missing static route, a duplex mismatch (needs loss modelling), a DHCP failure leading to APIPA.

## Milestone 4.25 — notes (release v0.7.0)

- **Objective coverage at v0.7.0:** all 54 tracked objectives have lessons. Network+ 3.5 was the last; the review pass added an in-band/out-of-band management section to Module 20's management-approaches lesson and tagged it and Module 16's VPN-types lesson.
- **Review checks done:** "Module N" cross-references in Modules 18–21 and references to them from earlier modules (all correct; Module 01's spine-leaf line now points to Module 19). Flagships listed as planned because they are explainers or lesson content: `channel-planner`, `wpa-handshake`, `vpc-packet-walk`, `onprem-cloud-map`, `failover` (the HA lesson uses `hsrp-failover`); `enterprise-reference` is not built.
- **Counts:** Modules 18–21 add 30 lessons and 242 questions; 147 lessons, 1,194 questions, 29 simulations and 216 glossary terms in all.
- **Question-bank scripts:** `m18.py`–`m21.py` with `gen_checks.py` in the session scratchpad; the generated `.checks.ts` files in the repo are the source of truth if the scratchpad is cleared.

## Milestone 4.24 — notes

- **The VPC packet walk is an explainer, not an engine scenario.** Cloud networks have no frames, ARP or switches to show — the interesting part is policy (route tables, NACLs, security groups, gateway translation), which `vpc-walk.ts` evaluates directly for six connections, request and reply. AWS names are used; the lessons give Azure's equivalents. The flagship id `vpc-packet-walk` is an explainer, so it stays listed as planned on the Simulations page; `onprem-cloud-map` is a table in the VPCs and VNets lesson.
- **Cloud facts that change:** Azure's default outbound access is being retired, and VPN/dedicated-connection bandwidths grow; the lessons state these carefully. Re-check at the next review.

## Milestone 4.23 — notes

- **Explainers again, plus a reused simulation.** Fabric sizing and queuing are arithmetic, not packet journeys, so Module 19 uses two explainers (`fabric.ts`, `qos.ts`, unit-tested in `enterprise.test.ts`). The high-availability lesson embeds the existing `hsrp-failover` simulation. The curriculum's flagship ids `enterprise-reference` and `failover` were left unchanged, so they stay listed as planned on the Simulations page; a full enterprise reference topology in the engine is a candidate for later.
- **QoS model:** a per-second fluid model with qualitative delay — see ACCURACY.

## Milestone 4.22 — notes

- **Wireless isn't in the engine.** Modelling 802.11 frames would mean a new medium throughout the packet pipeline; Module 18 uses two explainers instead, with their logic in pure, tested modules (`wifi-channels.ts`, `wpa.ts`) like EtherChannel's. The flagship ids `channel-planner` and `wpa-handshake` are explainers, so they stay listed as planned on the Simulations page.
- **WPA values are stand-ins:** nonces and MICs are deterministic pseudo-hex; the message order and outcomes follow 802.11.
- **Tooling:** the question-bank generator (`gen_checks.py` in the session scratchpad) was cleared by a scratchpad clean-up and recreated from its earlier source; re-running the Module 20 script reproduced the committed files exactly.

## Milestone 4.21 — notes

- **Where it lives:** `devices/automation.ts`. Facts are read from the device spec (`logging`, the new `mgmt`) until something changes them; then `RouterState.runningConfig` holds them, and `ctx.configure` (now allowed to patch `logging` and `mgmt`) updates the run's copy of the spec so the syslog engine sees the change.
- **Actions:** `ansible-run` on a host (the control node) and `set-config` on a router (routers now have an `onAction`). Each run ends with an `ansible-recap` step, so the final console output appears in a snapshot.
- **Not modelled:** the SSH sessions as packets, real Ansible/YAML parsing, NETCONF/RESTCONF exchanges, configuration backups and Git. The AI lesson is conceptual; nothing in the simulator uses AI.
- **Curriculum:** Module 20's prerequisite changed from 19 to 17, because Phase 4e builds Module 20 first.

## Milestone 4.20 — notes (release v0.6.0)

- **Objective coverage at v0.6.0:** 45 of 54 tracked objectives have lessons. Not yet covered: CCNA 1.2 (virtualisation), 1.5 (wireless), 5.1, 5.2, 5.5 (AI and automation); Network+ 2.3 (wireless), 3.1 (organisational processes), 3.3 (DR), 3.5 — all planned for Phase 4e.
- **Review checks done:** "Module N" cross-references in Modules 15–17 and references to them from earlier modules (all correct); every built flagship exists. Planned but not built: `segmentation-designer` (Module 15) and `dot1x` (Module 16).
- **Counts:** Modules 15–17 add 19 lessons and 152 questions; 117 lessons and 28 simulations in all.

## Milestone 4.19 — notes

- **Where it lives:** `devices/monitoring.ts` — the scanner (`startScan`, `scanNext`, `scanInput`, `scanReport`), the IDS (`idsSee`, called first in the host's `onFrame`; it returns true for mirrored frames so they go no further), NetFlow (`flowCount` at the start of the router's `forward`, `netflowExport` on a timer) and SPAN (`spanCopy`, first thing in the switch's `onFrame`). `nmsInput` in `logging.ts` now also accepts NetFlow.
- **PDU:** `NetflowMessage` is a new UDP app (port 2055); records are 24 bytes each in this model.
- **Not modelled:** an inline IPS, network TAPs, SPAN of transmitted traffic (tx/both), NetFlow templates and timeouts (exports are periodic), sFlow, a SIEM's correlation rules (SIEM1 just stores), real IDS rule languages.

## Milestone 4.18 — notes

- **Where IPsec lives:** `devices/ipsec.ts`. `router.ts` calls `ipsecInput` in `onFrame` (IKE and ESP addressed to the router; ESP's inner packet is passed to `forward`) and `ipsecOutbound` in `forward` after the firewall check and before NAT (interesting traffic is encrypted, or triggers IKE and is dropped).
- **PDUs:** `EspPacket` is a new IPv4 payload kind (protocol 50) with the inner packet inside; `IkeMessage` is a new UDP app (port 500). `espBytes` produces SPI, sequence, IV, stand-in ciphertext and ICV; the dissector labels them. Adding a payload kind touches `pdu/types.ts`, `pdu/dissect.ts`, `trace-utils.ts`, `behaviours/ip-node.ts` (describeFrame), `pdu-visual.ts` and `PacketInspector.tsx` — the type checker lists them all.
- **Not modelled:** NAT traversal (UDP 4500), certificates, rekeying and lifetimes, dead-peer detection, IKE retransmission, TS_UNACCEPTABLE, remote-access VPN clients, GRE/DMVPN. ZTNA and SASE are lesson-only.

## Milestone 4.17 — notes

- **Where it lives:** `devices/l2-security.ts` — `arpSpoof` (action and repeat timer), `mitmForward` (hosts with `ipForward`), `snoopingLearn` (called by the switch after MAC learning) and `daiBlocks` (called after DHCP snooping's own check).
- **Module 16 split:** part 1 (this milestone) is Layer 2 security, 802.1X and AAA; part 2 (4.18) is IPsec, VPNs and ZTNA/SASE. 802.1X and AAA are lesson-only; the `dot1x` flagship stays planned.
- **Not modelled:** ARP ACLs for static hosts, DAI rate limiting and err-disable, the optional `validate` checks, IP Source Guard, storm control, poisoning the router's side (so interception is one-way), and binding expiry.

## Milestone 4.16 — notes

- **Where the firewall lives:** `behaviours/firewall.ts` (`firewallPermits`). `router.ts` calls it in `forward` after the route lookup (exit zone known) and before NAT; inbound NAT has already happened in `onFrame`, so sessions use inside-local addresses.
- **Authoring:** `DeviceSpec.firewall` = `{ zones: {iface: zone}, rules: [{from, to, action, match?}] }`. `match` reuses extended-ACL matching (`entryMatches`).
- **Not modelled:** the self zone (traffic to/from the router is never filtered), session timeouts and TCP state validation (sequence checks), application inspection, pass-through of ICMP errors related to a session, multiple class-maps per zone pair with different actions beyond first match.
- **`segmentation-designer`** (planned flagship) isn't built; the segmentation lesson uses `acl-filtering`. It is a candidate for Phase 5 as an interactive planner.

## Milestone 4.15 — notes

- **Where ACLs live:** `behaviours/acl.ts` (matching, `show access-lists` text, the check-and-step function `aclPermits`). `router.ts` checks the inbound ACL in `onFrame` just before NAT and routing, and the outbound ACL in `forward` after NAT. A deny calls `sendIcmpError(…, 3, 13)`.
- **Authoring:** `DeviceSpec.acls` (name, standard/extended, entries) and `InterfaceSpec.accessGroup` ({in, out}). Addresses are IOS strings: `any`, `host x`, `x wildcard`.
- **Not modelled:** IPv6 ACLs, time-based and reflexive ACLs, `log` (it would tie neatly into the syslog engine), ACLs on VTY lines (lesson only), fragments, and inbound ACLs filtering OSPF/HSRP/DHCP control traffic (those are handled before the ACL check; the lesson explains the real behaviour).
- **New topic:** Module 15 gained `acl-config` (Configuring and verifying IOS ACLs) for CCNA 4.6, so it now has 8 topics.

## Milestone 4.14 — notes (release v0.5.0)

- **Objective coverage at v0.5.0:** 41 of 54 tracked objectives have lessons. Not yet covered: CCNA 1.2, 1.5, 4.5, 4.6, 5.1, 5.2, 5.3, 5.5; Network+ 1.3, 2.3, 3.1, 3.3, 3.5 — planned for Phases 4d–4f (CCNA 4.5 and 4.6 in Phase 4d).
- **Review checks done:** "Module N" cross-references in Modules 11–14 and forward references to them from earlier modules (all correct); every Module 11–14 flagship simulation exists. Flagships listed for other modules that are interactive explainers rather than engine scenarios (e.g. `subnet-explorer`) still show as "planned" on the Simulations page, as at v0.4.0.
- **Tags:** v0.1.0–v0.4.0 were tagged retrospectively on 28 Nov 2026; from now on each release milestone ends with its tag.

## Milestone 4.13 — notes

- **NAT modes** live in `behaviours/nat.ts`: `natOutbound` tries static one-to-one NAT, then a pool without overload (address-only entries, proto `ip`), then PAT on the pool's first address or the outside interface. It returns `null` when a pool is exhausted; the router drops the packet.
- **Inbound:** address-only entries (static or dynamic) match before PAT entries.
- **Not modelled:** NAT translation timeouts, the NAT access list as a real ACL (inside interfaces stand in for it), outside NAT (`ip nat outside source`), NAT ALGs, hairpinning, NAT64. The ISP routes the office's public block to R1; IOS's ARP for pool addresses on the outside subnet isn't needed and isn't modelled.

## Milestone 4.12 — notes

- **Traceroute** lives in `devices/traceroute.ts`; `host.ts` offers ICMP to `traceInput` before ping handling. Probes use echo identifier 0x7472 so they don't collide with ping. A router with `suppressTimeExceeded` drops expired packets silently.
- **ICMP error source** changed to the interface the error leaves by (RFC 1812), not the ingress interface. No existing scenario changed; the traceroute loop variant shows the difference.
- **Logging** lives in `devices/logging.ts`. Only routers with `logging` or `snmp` configured log anything, so existing link-down scenarios are unchanged. A host with the `nms` service records syslog and traps in `HostState.nmsLog` (and its console).
- **Module 13 flagships** are now `traceroute` and `syslog-snmp`; TLS and HTTP lessons reuse `web-request-journey` (the planned `tls-handshake` flagship was dropped as redundant).
- **Not modelled:** UDP-based (Linux/IOS) traceroute, SNMP polling and SNMPv3, management sessions (SSH/Telnet), file transfer and email protocols (lessons only).

## Milestone 4.11 — notes

- **Run-time configuration:** `simulate()` now clones the topology; `ctx.configure(device, {gateway, dns}, {id, ip})` changes the clone. `trace.topology` is still the original, so the diagram shows "IPv4: DHCP" and the inspector reads the lease from `HostState.dhcp`. Anything else that learns configuration at run time (SLAAC could, later) can use the same mechanism.
- **Where DHCP lives:** `devices/dhcp.ts`. Hosts offer every packet to `dhcpHostInput` first (DHCP works without an address); routers call `dhcpRouterInput` for limited broadcasts and relayed replies; switches call `dhcpSnoopingBlocks` after admission.
- **Not modelled:** ARP probe/gratuitous ARP for conflict detection, renewal and release, option 82, DHCPv6, DHCP on IOS routers as server (lesson shows the commands), Dynamic ARP Inspection (Module 16).

## Milestone 4.10 — notes

- **Two TCP models side by side:** `host-apps.ts` handles short request/response connections (HTTP, TLS) without loss or windows; `tcp-transfer.ts` handles bulk transfers with the full window machinery. `host.ts` offers each TCP segment to `flowInput` first. Merging the two would let the web journey show slow start, but would make those traces much longer.
- **Loss injection** (`LinkSpec.dropTcpData`) counts TCP segments carrying data per link; extend it to other traffic if a future scenario needs loss of, say, DNS queries.
- **Not modelled:** delayed ACKs, SACK, window scaling, timestamps, RTT measurement (RTO stays 1 s, doubling), the persist timer and zero-window probes, CUBIC/BBR (the model is Reno-like).

## Milestone 4.9 — notes (release v0.4.0)

- **Objective coverage at v0.4.0:** 35 of 54 tracked objectives have lessons, including all of CCNA domain 3 (3.1–3.4). Not yet covered: CCNA 1.2, 1.5, 1.7, 4.1, 4.2, 4.5, 4.6, 5.x; Network+ 1.3, 2.3, 3.1–3.3, 3.5 — all planned for Phases 4c–4f.
- **Review checks done:** "Module N" cross-references in Modules 09–10 and forward references to them from earlier modules (all correct), outdated "coming later" wording (none), and HANDOVER's engine summary (fixed).

## Milestone 4.8 — notes

- **Where HSRP lives:** `devices/hsrp.ts`. `router.ts` hands UDP-1985 messages to `hsrpInput`, answers ARP for an Active virtual IP via `hsrpArpReply`, lets the NIC accept the virtual MAC (`hsrpOwnsMac`) and treats an Active virtual IP as its own address (`hsrpOwnsIp`).
- **Periodic Hellos:** HSRP needs them (the Standby detects failure by their absence), so scenarios using it set `untilMs`. Each Hello is a step; keep HSRP scenarios short.
- **Not modelled:** VRRP and GLBP (lesson only), HSRPv2, interface tracking, MD5 authentication, multiple groups per interface, Listen/Learn states. OSPFv3 and BGP are lesson-only (IOS output in prose).

## Milestone 4.7 — notes

- **Where OSPF lives:** `devices/ospf.ts` (protocol), `pdu/dissect-ospf.ts` (bytes, Fletcher checksums). `router.ts` hands protocol-89 packets to `ospfInput` and routes OSPF timers (`ospf-start`, `ospf-wait`, `ospf-spf`) and `link-down` to it.
- **Routing table:** SPF results are kept as `ospf.spfRoutes` (route specs) and merged with the configured routes by `rebuildRoutes()`, so AD and longest match work exactly as for static routes.
- **Hellos:** sent at start and when something changes, not every 10 s; dead-interval expiry isn't simulated (failures are seen as link-down). Periodic Hellos would make the traces far longer; if a scenario ever needs a silent-neighbour failure, add a `hello` timer with a quiet step.
- **Database exchange** is compressed to one DBD each way; the master/slave negotiation is described in the step text.
- **Not modelled:** multi-area (Type 3/5 LSAs), LSA ageing and MaxAge flushing, authentication, OSPFv3.
- **Bundle size:** the main bundle passed 160 kB gzipped. (Resolved after v0.5.0: the engine was already split out; the growth was the question banks — see "Start-up size" above.)

## Milestone 4.6 — notes

- **Routing table:** `candidateRoutes()` returns both the installed routes and those rejected by AD (e.g. a floating static), in case a future view wants to show them. Recursive resolution repeats until the table stops changing, so statics can depend on other statics.
- **Recursion through the default route:** like IOS (IPv4), a next-hop-only static route may resolve through the default route, so it can survive the failure of its direct link. The `routing-lab` topology uses fully specified routes for that reason; the static-routes lesson explains it.
- **Pre-learned routes** (`StaticRouteSpec.learned`) are a teaching device until Module 10 simulates the protocols; scenario assumptions say so.
- **IPv6:** `routes6` on routers; `buildRoutes6()` is pure (used by the inspector). ICMPv6 errors (unreachable, time exceeded) are still not modelled.
- **No SVIs/Layer 3 switch in the engine:** inter-VLAN routing is shown with router-on-a-stick; SVIs are taught in prose.

## Milestone 4.5 — notes (release v0.3.0)

- **Objective coverage at v0.3.0:** 32 of 54 tracked objectives have lessons, including all of CCNA domain 2 and 4.7. Not yet covered: CCNA 1.2, 1.5, 1.7, 3.2–3.4, 4.1, 4.2, 4.5, 4.6, 5.x; Network+ 1.3, 2.3, 3.1–3.3, 3.5. All are planned for later groups.
- **Review checks done:** "Module N" cross-references in Modules 04–08 against `curriculum.ts` (one fixed), outdated "coming later" wording, and older scenario and lab text about spanning tree (lab L03 fixed).

## Milestone 4.4 — notes

- **Where spanning tree lives:** `devices/stp.ts`. `switch.ts` hands BPDUs to it and asks `portLearns`/`portForwards` before learning and flooding. The simulator starts spanning tree with an `stp-start` timer per switch (at `stp.startAtMs`); forward-delay timers carry the time the port's state began, so stale timers are ignored.
- **BPDU sending:** at start-up and whenever a switch's root information or port roles change (triggered updates). There is no periodic hello and no max-age expiry, so link failures can't be shown yet. Adding a `link-down` action plus aging would allow failover scenarios.
- **Loops:** set `maxSteps` and `stopAtLimit` on a scenario to end with a `sim-limit` step instead of an error.
- **EtherChannel** is an explainer only (`explainers/etherchannel.ts`). Modelling it in the engine would mean a logical port-channel in `switch.ts` that spanning tree treats as one port.

## Milestone 4.3 — notes

- **Where VLAN logic lives:** port modes, tagging and port security are in `devices/switch.ts`. Subinterfaces are handled in the simulator core (`core/simulator.ts`): `send()` maps a subinterface to its parent port and adds the tag, and arrivals on a parent port are delivered to the subinterface matching the tag. Router and host code see ordinary interfaces.
- **State:** switches carry `errDisabled`, `secureMacs` and `violations`; err-disabled ports drop everything on ingress.

## Milestone 4.2 — notes

- **IPv6 is separate from IPv4 in the engine.** Every IP node has an `ipv6` state, empty unless an interface has an `ipv6` block. The IPv4 code paths are unchanged, and all earlier scenario tests still pass byte for byte.
- **Interface start-up:** hosts with SLAAC start with no IPv6 address and need an `ipv6-up` action. Statically configured interfaces are up from the start; DAD is skipped for them.
- **Extending:** to add IPv6 TCP/UDP, widen `Ipv6Packet.payload` and reuse the transport code with an IPv6 pseudo-header. To add static IPv6 routes, extend `onLinkFor`/`routeV6` in `ipv6-node.ts` and `host-ipv6.ts`.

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
- **Not yet checked by a reviewer:** the Module 01 and 02 content was written against the cited RFCs and standards, but objective coverage was checked in 6.1 (see `docs/COVERAGE.md`); the official CompTIA PDF check is still to do.
