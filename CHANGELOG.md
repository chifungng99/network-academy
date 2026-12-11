# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed: a calmer 1×, a steady page, and more room to read

- **1× is now the calm pace** (what 0.5× was), and the speed menu offers 0.5×, 0.75×, 1× and 1.5×. 2× and 4× are gone: too fast to follow. A saved speed keeps the same pace under its new label.
- **The page no longer jumps** when a new frame appears in the packet list or the sequence diagram: only the list itself scrolls.
- **Glossary terms**: hover (or tap once on a touch screen) for the definition; click (or tap again) for the full glossary entry, where a **Back** button returns you to the same spot in the lesson.
- **Hide the menu and the module guide** on wide screens, with the arrow at the top of each. A tab at the left edge brings each back, and your choice is remembered.

### Changed: slower simulations, and a highlight when the page changes

- **Simulations play at 0.5× by default**, so the first steps don't go by before you know where to look. If your saved speed was 1× (the old default), it moves to 0.5×; any other speed you chose is kept. The speed menu still offers 0.25× to 4×.
- **A soft glow around the content area** when you move to another page inside the app: one fade in and out, so your eye goes to the new content. It doesn't flash on first load, never blocks a click, and is hidden from screen readers (they already hear the new page's heading). With reduced motion it's a still outline for the same moment.

### Changed: no em dashes in the writing

- **Every em dash is gone** from lessons, questions, examples, labs, the glossary, simulation narration and the interface (about 2,600 lines in 400 files). Each became a colon, a comma, parentheses or a full stop, whichever reads best; table cells that held only a dash now say "n/a" or "none".
- **The content guide has the rule**, and a unit test fails if an em dash comes back.

## [1.0.0] — 2026-12-06 — Phase 7: Publication

Phase 7, milestones 7.1, 7.2, 7.4 and 7.5 (PRs #53–#57). Network Academy is public, live and open source. It's the first stable release: the whole course, from first principles to CCNA v2.0 and Network+ N10-009, free in any browser, with no account. The final name (milestone 7.3) is deferred; it will arrive in a later release without affecting anyone's progress.

**Highlights**

- **Live** at <https://chifungng99.github.io/network-academy/>. Every merge to `main` deploys the site and then smoke-tests the live copy.
- **Open source:** MIT for the code, CC BY-SA 4.0 for the learning content, with a code of conduct, a security policy with private reporting, issue forms and a pull request template.
- **Works everywhere:** every pull request runs the end-to-end suite in Chromium (desktop and phone), WebKit (an iPhone and desktop Safari) and Firefox.
- **Keeps your progress:** a reminder to export a backup, and a button that asks the browser to keep stored progress.
- **Screen readers:** page titles follow each page's heading; focus moves to the new heading after navigation; the simulation is a labelled region; prediction feedback is read with "Show me".
- **Quality gates:** oxlint in CI, a deploy rehearsal under the Pages sub-path, and a clean gitleaks scan of the whole history.
- **Tests:** 843 unit tests and 406 end-to-end runs (desktop and mobile, with the axe audit), plus 8 deploy tests; the same suite in WebKit and Firefox in CI. First load is about 159 kB of JavaScript gzipped (158 kB at v0.11.0).

### Milestone 7.4 — Added: licences and repository hygiene

- **Network Academy is open source.** The code is under the MIT licence (`LICENSE`) and the learning content (lessons, questions, labs, casebook, glossary, simulation narration and docs) under CC BY-SA 4.0 (`LICENSE-CONTENT`; the README defines what counts as content and how to credit it). Both files are the standard texts, so GitHub recognises them. `package.json` says `(MIT AND CC-BY-SA-4.0)`. The sidebar links to the licences.
- **For contributors:** a code of conduct, a security policy (`SECURITY.md`, with private reporting), issue forms for technical inaccuracies, bugs and ideas, and a pull request template with the accuracy and licensing checklist.
- **README for newcomers:** screenshots (taken by `npm run screenshots`), a privacy section, contributing links and the licences.

### Milestone 7.5 — Added: the site is live

- **Network Academy is online** at <https://chifungng99.github.io/network-academy/>, free, with no account; progress stays in your browser. The repository is public.
- **Every merge to `main` deploys the site** with GitHub Pages and then runs the deploy smoke tests against the live site.
- **Every pull request now tests in five browser setups:** Chromium on desktop and phone, an iPhone and desktop Safari (WebKit), and Firefox. While the repository was private, the last three ran only on release pull requests, to save Actions minutes.
- `npm run test:deploy` can target the live site with `DEPLOY_URL`.

### Milestone 7.2 — Pre-launch quality

- **Screen readers** (audited from the accessibility tree; see `docs/ACCESSIBILITY.md`, which also has a 20-minute VoiceOver checklist):
  - Each page now has its own title, from its heading ("ARP on a local network · Network Academy"). Every page used to be called "Network Academy".
  - Moving to another page inside the app now moves focus to that page's heading, so screen readers announce it. Before, nothing was said.
  - The simulation is a labelled region, so its name and keys ("Space to play, arrow keys to step") are read out.
  - After answering a prediction, "Show me" is read together with the feedback ("Correct." or "Not quite." and the explanation).
  - Headings that ran words together are fixed, and the Progress page's headings go H1 → H2.
  - Exporting on the Progress page now confirms it.
- **Linting:** `npm run lint` runs oxlint (correctness, React hooks, JSX accessibility and Vitest rules), in CI on every pull request. ESLint's TypeScript support (typescript-eslint 8.74) doesn't work with TypeScript 7, which has no JavaScript compiler API yet; oxlint doesn't need it.
- **Secret and personal-data scan:** gitleaks over the whole git history found no secrets. The only email addresses anywhere in it are GitHub noreply addresses and `example.com`/`example.net`, and every IPv4 address in the course is a documentation, private or special-purpose one.
- **Deploy rehearsal:** `npm run test:deploy` builds the app as the GitHub Pages workflow does (under `/network-academy/`, with the 404 fallback) and tests it against a server that behaves like Pages: assets, deep links and reloads, in-app links, on-demand code and the not-found page. It runs in CI too.

### Milestone 7.1 — Added: works everywhere, keeps your progress

- **Back up your progress:** once you've studied on three days or more and haven't exported in 14 days (or ever), the dashboard asks you to export. One click saves the file; "Not now" hides it for a week. The Progress page shows when you last exported.
- **Ask the browser to keep it:** the Progress page shows whether the browser has agreed to keep your stored progress, with a button to ask (`navigator.storage.persist()`). It's never asked silently, because Firefox shows a prompt, and the page is clear that an export is the sure backup: browsers can clear a site's data, Safari especially after a week or so without a visit.
- **Tested in Safari and Firefox:** the end-to-end suite now also runs in WebKit (an iPhone and desktop Safari) and Firefox. Chromium still runs on every pull request; the other browsers run on release pull requests and on demand (the "Other browsers" workflow), to stay within the free Actions allowance. Locally: `npm run test:e2e:firefox`, and `npm run test:e2e:webkit`, which uses Playwright's Docker image because WebKit won't launch on macOS 14.2.

### Milestone 6.4 — Added: readiness scoring

- **Readiness** on the Certification page, for each exam: a score out of 100, a band (not yet, getting there, likely ready), each domain's score with its confidence and the evidence behind it, and the one or two domains to work on first (the biggest exam weight × gap).
- **Evidence and rules,** all shown on the page under "How this is worked out":
  - **With a mock exam:** each domain blends your last 3 mock exams (60%), recent knowledge-check accuracy (25%) and lessons practised (15%).
  - **Without one:** checks (60%) and lessons (40%), capped at 70, because knowledge checks are easier than exam conditions. With neither, lessons practised count for up to 50.
  - **"Likely ready"** needs 80 or more overall, high confidence in every domain, and two recent half- or full-length mocks at 80% or more. Quick mocks don't count towards it.
- **Honest framing:** the page says it's an estimate from your own practice, not a prediction of a scaled exam score.

### Milestone 6.3 — Added: timed mock exams

- **Mock exams** for CCNA v2.0 and Network+ N10-009 (Practice → Mock exams, or "Take a mock exam" on the Certification page):
  - **Lengths:** quick (20 questions, 24 min), half (50, 60 min) and full (CCNA 100 questions in 120 min; Network+ 90 in 90). CCNA's 120 minutes are official; Cisco doesn't publish a question count, and the page says so.
  - **Weighting:** questions are drawn in proportion to each exam domain's weight, taken in turn across each domain's objectives, so a full mock touches most of the exam's objectives.
- **Exam simulation:** one question at a time with a countdown, a question navigator, flagging, and free movement. There's no feedback until you submit, unanswered questions count as wrong, and the exam submits itself when time runs out. Leaving mid-exam asks first, both in the app and when closing the tab.
- **Results:** the overall score, each domain against its weight, the time used, and a review (wrong, flagged or all) with explanations and links to each question's lesson. The page explains why it aims for 80% rather than claiming a pass mark: both exams use scaled scores.
- **Saved attempts:** mock results are saved by domain and objective, ready for readiness scoring (6.4). Progress data schema 5 adds them; older progress upgrades automatically. The Practice page shows each exam's best score.

### Milestone 6.3 — Fixed

- Store selectors that returned a new empty value on each render (`?? []`, `?? {}`) could re-render forever when the data was missing. The new mock page hit this; the same pattern in the casebook and Certification pages is fixed too.

### Milestone 6.2 — Added: the Certification page

- **Objective trackers** for CCNA v2.0 and Network+ N10-009, by exam domain with its weight:
  - **Each objective** shows how many of its lessons you've practised, your recent accuracy on it, the labs that practise it, and a status: not started, learning, practised, strong or needs work. Expanding an objective lists its lessons, with your status in each, its labs, and Cisco's full wording.
  - **Exam facts** come from the verified blueprint data: dates, length, question types and passing score.
  - **The status rules** are documented on the page.
- **Security consultant pathway:** your casebook and Consultant lens progress, with links. It runs alongside either exam.
- **Your exam:** choose which exam you're preparing for (CCNA by default). The dashboard gains a card showing its objectives practised, loaded after the dashboard so first load stays at about 158 kB.
- **No more placeholders:** the Certification page replaces the last "planned" page, and the sidebar has no "soon" items left.

### Milestone 6.1 — Changed: exam blueprints re-verified; coverage report

- **CCNA 200-301 v2.0:** checked against Cisco's official exam topics page on 4 December 2026. The 29 objectives, the domain weights (25/25/20/20/10) and the first test date (3 February 2027) all match. Each objective now carries Cisco's full wording, and all 30 official sub-items (1.5.a–d, 2.1.a–d, 2.2.a–e, 2.5.a–d, 3.2.a–d, 3.3.a–d and 4.7.a–e) are listed, each mapped to the lessons that teach it. Tooltips on objective tags show the full wording.
- **Network+ N10-009:** the exam code, launch date (20 June 2024) and domain weights (23/20/19/14/24) are checked against CompTIA's page. The 25 objective titles are cross-checked against a published transcription, because the official objectives PDF needs registration. No N10-010 has been announced; CompTIA expects retirement around mid-2027.
- **Coverage report:** `docs/COVERAGE.md` lists every objective of both exams with its lesson and question counts, plus the CCNA sub-items and their lessons. It is generated by a test that also enforces the specification's target (at least 1 lesson and 3 questions per objective). All 54 objectives meet it.
- **Network+ 3.5 questions:** three new questions (console recovery, in-band management, clientless VPN), the one objective that was below the target.

## [0.10.0] — 2026-12-04 — Phase 5: Labs and assessment depth

Phase 5, milestones 5.1–5.5 (PRs #42–#46): everything the specification planned for hands-on practice and assessment depth. Every lab can be completed with free tools.

**Highlights**

- **All 18 labs:** L04–L17 join L00–L03. They cover switching, VLANs, routing and OSPF in Packet Tracer; TCP and TLS 1.3, DNS and DHCP in Wireshark; DHCP relay, PAT and ACLs; Layer 2 security; a design brief with acceptance tests; five break/fix faults; and a cloud VPC that needs no account. The container labs (nftables tiers, and Ansible with FRRouting) were run command for command on an Apple-silicon Mac.
- **Ten troubleshooting tickets:** tickets 7–10 add a native VLAN mismatch, a missing DHCP relay, a missing static route and a duplex mismatch, each diagnosed from the evidence.
- **A Terminal view of every device:** IOS `show` commands, Windows `ipconfig`/`arp`/`netstat` and Linux `ip`/`ss` output, printed from the simulator's live state.
- **Capture export:** save any simulation's frames as a pcapng file for Wireshark, one interface per link. Checked against tcpdump across all 133 scenario runs.
- **Weak-area analytics:** your weakest lessons and exam objectives, by CCNA and Network+ domain, with links to review them.
- **The consulting casebook:** eight fictional engagements to review, flagging lines in real-looking artefacts, scored against report-style model findings, with decoys that explain false positives. Plus an index of all 89 Consultant lens panels.
- **Progress data schema 4:** casebook reviews are saved. Older progress and exports upgrade automatically.
- **Tests:** 807 unit tests and 374 end-to-end runs (desktop and mobile, with the axe audit). First load is about 157 kB of JavaScript gzipped (156 kB at v0.9.0); everything new loads on demand.

### Release review fixes

- The README described v0.1. Its status and features now describe v0.10.0.
- The ROADMAP showed merged milestones as "Built"; it now records each one's PR, and Phase 5 as done.

### Milestone 5.5 — Added: the consulting casebook

- **Eight cases** from the specification's §11.3. Each is a fictional client engagement with its artefacts to review, flagged line by line or row by row (configurations, rulebases, cloud exports, scan results, a draft report):
  1. **"We're segmented":** VLANs routed together by an any-any ACL.
  2. **Firewall rule review:** stale temporary access, a shadowed rule, admin any-any, a legacy service group, an unlogged default deny, no review process.
  3. **Exposed management plane:** Telnet, default SNMP communities (one read-write), HTTP admin, a shared password, no AAA.
  4. **Cloud security assessment:** RDP and SSH open to the internet, a public bucket of customer exports, flow logs off.
  5. **Remote access:** no MFA, a shared IKEv1 group key, deprecated crypto, an unpatched gateway, unmanaged contractor devices.
  6. **Wireless:** a shared WPA2 passphrase on the whiteboards, and a guest network that reaches the file server.
  7. **PCI DSS segmentation test:** reading scan results against the rules, and what really is in scope.
  8. **The weak-knowledge trap:** peer-review a draft report with a missed RDP port forward, a false positive about `established`, a misread ACL direction and an understated Telnet risk.
- **Scoring:** submitting a review compares your flags with the model findings. Each finding is written in report style (observation, risk, recommendation, control references). The artefacts are then marked up: found, missed, and false positive. **Decoys**, lines that only look alarming, explain why they aren't findings.
- **Consultant lens index:** the 89 lessons with a Consultant lens panel, grouped by module.
- **Progress data schema 4:** casebook reviews are saved, exported and imported. Older progress upgrades automatically. The casebook is no longer "planned" in the sidebar.

### Milestone 5.4 — Added: weak-area analytics, capture export, Module 00 questions

- **Weak-area analytics** on the Progress page:
  - **Data:** accuracy from your recent knowledge-check answers (the last 3 attempts per lesson) and module assessments (the last 2 per module).
  - **Lessons to revisit:** the weakest lessons, with "Review" and "Retake the check" links.
  - **By exam objective:** for CCNA and Network+, each exam domain shows how many of its objectives you've practised, your accuracy and the domain's exam weight. The weakest objectives list the lessons that cover them, the ones you answered first.
  - **Dashboard:** its weak-areas panel now shows lessons, not raw tags, and links to the full view.
- **Capture export:** the packet list's **.pcapng** button saves the frames so far as a pcapng file, for Wireshark or tcpdump. Each link is its own named interface, and each frame carries its step as a packet comment. It was checked against macOS tcpdump across all 133 scenario runs: every frame read, every checksum correct.
- **Module 00:** four more questions (on the Terminal view, capture export, weak areas and "illustrative" fields), bringing the module to 23. The how-to-use lesson describes the new features.

### Milestone 5.3 — Added: labs L10–L17

Eight more hands-on labs; the course now has all 18 labs from the specification (L00–L17). Every lab can be completed with free tools.

- **L10 DNS and DHCP on the wire** (Terminal and Wireshark): `dig +trace` from the root down, records and TTLs, then a DHCP renewal captured and read with `ipconfig getpacket`. Tested on macOS 14: it starts the trace at a root server, because many home routers break plain `dig +trace`, and it explains why a renewal shows only a Request and an Ack.
- **L11 DHCP server and relay, NAT/PAT, standard and extended ACLs** (Packet Tracer), with three predict-and-break exercises: a missing `ip nat inside`, rule order, and an implicit deny that silently stops DHCP.
- **L12 Linux firewall segmentation with nftables** (Docker): a three-tier application with a Linux router between the tiers. It starts flat; a stateful nftables policy then allows only web → app → db. Experiments cover drop vs reject, removing connection tracking, and egress filtering. Every command was run as written.
- **L13 Layer 2 security** (Packet Tracer): port security against an unknown laptop, DHCP snooping against a rogue server (including the option 82 pitfall), DAI and BPDU guard.
- **L14 Build a segmented network to a brief** (Packet Tracer): a fictional client's requirements, a VLSM plan, 12 acceptance tests, and a model solution.
- **L15 Break/fix: five faulty networks** (Packet Tracer and the in-app tickets): one baseline and five fault scripts (VLAN, addressing, OSPF passive interface, an ACL that kills OSPF, a NAT typo), each worked from the user's complaint.
- **L16 Hybrid cloud** (the in-app VPC packet walk, embedded in the lab): design on paper, walk six connections, break six settings, plan the VPN and peering, and map everything to Azure. No cloud account is needed; an optional appendix describes a cost-guarded build in a real AWS account.
- **L17 Automation with Ansible and FRRouting** (Docker): gather facts, push OSPF from a template with `--check --diff` first, prove idempotence, then catch a hand-made change that a file-only playbook misses, using `frr-reload.py --test`. Every command was run as written.

### Milestone 5.3 — Changed

- The labs list mentions containers and Ansible; the lab format test accepts "Expected results: the acceptance tests" (L14).

### Milestone 5.2 — Added: tickets 7–10 and the Terminal view

- **Four more help-desk tickets** (`troubleshooting-tickets-2`, in the Module 22 fault-catalogue lesson), on a new branch-to-head-office network: PCs get their address by DHCP from HQ through an 802.1Q trunk and a relay, and reach the expenses app over a WAN on static routes. Each ticket injects one fault, and the diagnosis is read from the trace:
  - **Ticket 7:** a native VLAN mismatch on the floor switch's uplink. The Discover lands in VLAN 99 and the laptop takes an APIPA address.
  - **Ticket 8:** a replacement router without `ip helper-address`. Only users who restart notice.
  - **Ticket 9:** a missing static route. DHCP and DNS work, but the app gets “Destination net unreachable” from R1.
  - **Ticket 10:** a duplex mismatch. Pages load, but an upload stalls on a retransmission timeout; late collisions are counted on the switch and CRC errors on the PC.
  - A healthy upload variant gives Ticket 10 its baseline.
- **Terminal view for the device tables:** a Tables / Terminal switch on every device. Terminal prints the same live state as the real command prints it:
  - **IOS:** `show ip route` (with classful “is subnetted” headings), `show ip interface brief`, `show ip arp`, `show ip interface`, `show mac address-table`, `show interfaces status`, `show vlan brief`, `show interfaces trunk` and `show interfaces counters errors`.
  - **Windows:** `ipconfig /all`, `arp -a`, `netstat -an` and `Get-NetAdapter`.
  - **Linux:** `ip addr`, `ip route` and `ss -tln`.
  - The choice of view is remembered.
- **Engine:** interfaces have a duplex setting, and devices keep interface error counters. A frame lost on a link whose ends disagree about duplex is counted as a late collision at the half-duplex end and a CRC error at the full-duplex end. The Tables view shows duplex, speed and the counters.
- Three new fault-catalogue questions, on reading `show interfaces trunk`, the “only restarted users” DHCP pattern, and `show ip route` after a “net unreachable”.

### Milestone 5.2 — Fixed

- A TCP bulk transfer started on a host with no IPv4 address (DHCP still running) crashed the simulation. It now fails as Windows does (“the network is unreachable”).

### Milestone 5.1 — Added: labs L04–L09

Six new hands-on labs, the first of Phase 5. Each one follows the build → verify → break → predict → explain pattern, with expected results, questions and full solutions.

- **L04 Switch MAC learning** (Packet Tracer, Beginner): two switches learn every host; catch an unknown unicast being flooded; move a host and watch the table follow.
- **L05 VLANs and trunks** (Intermediate): two VLANs across an 802.1Q trunk with a non-default native VLAN; break it with a VLAN missing from one end's allowed list, then with a native VLAN mismatch that joins two VLANs together.
- **L06 Inter-VLAN routing** (Intermediate): router-on-a-stick, then SVIs on a Layer 3 switch; a wrong dot1Q tag that leaves the interface up/up, a missing `ip routing`, and SVI autostate.
- **L07 Static, default and floating static routes** (Intermediate): a primary link and a backup path; the floating route takes over when both ends see the failure, and fails silently when the fault is beyond its next hop.
- **L08 Single-area OSPF** (Intermediate, with an optional FRRouting stretch): four routers on one segment; the neighbour table, /32 loopback routes, steering the DR/BDR election and proving it doesn't pre-empt, and the 40-second dead interval when a router fails.
- **L09 TCP and TLS 1.3** (Wireshark and curl, Intermediate): one HTTPS connection to example.com, read field by field: the three-way handshake and its options, a ClientHello that claims TLS 1.2, the encrypted certificate, the teardown, and the round trips each handshake costs. Checked against the curl that ships with macOS (which negotiates TLS 1.3 but rejects `--tlsv1.3`, and doesn't write key logs).

### Milestone 5.1 — Changed

- **The labs list** is redesigned to match the rest of the app: a progress ring and "next lab" button, labs grouped by level, and cards showing tools, time and whether a lab is done.
- **Lessons link to their labs:** a "Practise it in a lab" card beside each lesson that a lab practises (in the lesson rail on wide screens, under the lesson on narrow ones).
- Lab pages show the exam objectives they practise.
- Tests: lab structure (numbering, the full format, a prediction in every hands-on lab), `labsFor`, and end-to-end tests for the labs list, a new lab and the lesson-to-lab link; three more pages in the accessibility audit.

## [0.9.0] — 2026-12-02 — The redesign

Redesign steps R1–R6 (PRs #36–#40), between Phases 4 and 5. A UI audit of v0.8.0 found a flat hierarchy, very small interface text, one-line lists, long lessons with no landmarks and no feedback moments; this release answers it. No lesson content changed.

**Highlights**

- **A new visual identity, "Patch Panel":** chosen from three directions on a design canvas. Graphite surfaces, an amber "link light" for primary actions and "you are here", green for done, cable-tag labels, Space Grotesk headings, and a blueprint-paper light theme. Every text colour passes WCAG AA on every surface in both themes.
- **Readable everywhere:** interface text is 15 px (was 14) and never below 12 px (was as small as 9.5); elevation and radius rules give screens a clear hierarchy.
- **A "what next" dashboard:** a large Continue card, a **study streak**, a progress ring, reviews and weak areas only when they matter, and the course as module cards.
- **Scannable cards:** modules and lessons show what's inside, how long they take and how far you are, with progress rings; Learn filters by part; Practice groups assessments by part with best scores.
- **Lessons with landmarks:** a module rail, "On this page" with reading progress, a "Finish this lesson" card, labelled callouts (Key idea, Watch out, Exam tip) and full-width tables.
- **Simulations that tell a story:** a chapter track of the key moments, "What changed" at each step, guided mode, and read-aloud with the browser's own voices.
- **Feedback you can feel:** answer animations, completion toasts for lessons and modules, and optional sound effects — sound and read-aloud are off by default.
- **Better on a phone:** diagrams start zoomed in, tables scroll instead of crushing, and the glossary has an A–Z index.
- **Progress data schema 3:** your study days are recorded for the streak; older progress and exports upgrade automatically.
- **Tests:** 720 unit tests and 334 end-to-end runs (desktop and mobile, with the axe audit). First load is about 156 kB of JavaScript gzipped (153 kB at v0.8.0).

### Redesign R6 (PR #40) — Changed: mobile and polish

- **Simulations on a phone:** a diagram narrower than 560 px starts at 2× zoom and follows the active device, so labels are readable; your own zoom choice always wins. The zoom buttons moved to a translucent group at the bottom-right, so they no longer hide devices.
- **Tables on a phone:** cells keep a minimum width and the table scrolls sideways, with shadows at the edges when there is more to see.
- **Simulation pages:** the header no longer repeats the scenario summary (the scenario panel shows it).
- **Glossary:** a sticky search box with an A–Z jump bar, terms grouped by letter, two columns on wide screens.
- **Assessment start page:** key figures (questions, pass mark, per-topic floor), the topics covered with your readiness in each, and a prominent Start button.

### Redesign R5 (PR #39) — Added: feedback, motion and sound

- **Sound effects** (off by default, sidebar toggle): short tones synthesised in the browser — rising for a right answer, falling and softer for a wrong one, a blip when a prediction appears, and an arpeggio for completions. No audio files.
- **Read aloud** (off by default, sidebar toggle): the browser's own on-device voices. Every narrated simulation step has a "Read this step aloud" button.
- **Guided mode** in simulations: plays the key moments and holds on each one for its reading time — or while it is read aloud — then carries on by itself. Predictions still stop it; pressing play or Space takes over.
- **Answer animations:** a small pop for right, a gentle shake for wrong, on predictions and knowledge-check results. The reduced-motion setting collapses them to an instant change.
- **Completion moments:** a toast (and the completion sound) when a lesson becomes practised, when it becomes mastered, and when a module assessment is passed.

### Redesign R4 (PR #38) — Changed: lessons and simulations

- **Lesson layout:** a sticky left rail with the module's lessons (status dots, minutes, the current one highlighted), an **On this page** list that follows your reading with segmented progress, and a **Finish this lesson** card — read, run the simulation, pass the check (80%) — with the next lesson. On smaller screens the module list folds away and the finish card sits at the end of the lesson.
- **Tables** in lessons use the full column width instead of the 72-character prose width.
- **Callouts** restyled: tinted panels with an icon and a labelled tag (Note, Key idea, Watch out, and a new Exam tip type).
- **Simulations:**
  - a **chapter track** of the narrated moments: done chapters ticked, the current one amber, and one click to jump (forward jumps still stop at any unanswered prediction);
  - **What changed** in each step, with + / → / ↻ / − markers;
  - the workspace now lays out by its own width (container queries), so inside a lesson the diagram uses the full column with the step panel below it.
- Lesson status now accounts for lessons without a knowledge check.

### Redesign R3 (PR #37) — Changed: cards and dashboard

- **Dashboard built around "what next":** a large Continue card with the lesson's summary, time and a module-overview link; a **study streak** (days in a row, kept alive until the end of the next day, with your best run); a progress ring; reviews and weak areas only when there is something in them; and the whole course as module cards grouped by part.
- **Module cards** everywhere (dashboard and Learn): a network icon per part, the module number, a one-line summary, total time, lessons, simulations, assessment, and a progress ring (green done, amber in progress).
- **Learn page:** filter chips by part, with counts.
- **Module pages:** an overview header (part, time, lessons, simulations, exam objectives covered, a large progress ring and a Start/Continue button), lesson cards with summaries, time, "Simulation" and "Knowledge check" markers and a done/current marker. The misleading "Flagship simulations planned" line is gone.
- **Practice:** assessments as cards grouped by part, showing status and best score, with "Ready for assessment" highlighted; knowledge checks grouped by module.
- **Progress data, schema 3:** records the days you study (`activeDays`), for the streak. Older saved progress and exports are upgraded, rebuilding past active days from their timestamps.

### Redesign R2 (PR #36) — Changed: design tokens (Direction A, "Patch Panel")

- **New visual identity**, chosen from three directions in R1: graphite surfaces, an amber "link light" for primary actions and the current position, green for done, and monospace cable-tag labels. The light theme takes Direction B's blueprint paper and ink.
- **Larger type scale:** running interface text is 15 px (was 14) and the smallest is 12 px (was as small as 9.5 px); 63 custom tiny sizes replaced. Headings use Space Grotesk.
- **Elevation and radius rules:** three shadow levels and three corner radii, applied through the shared primitives (buttons, panels, tabs, tags, status pills).
- **Status pills** show a link-light dot, glowing when in progress or mastered.
- **Links** have their own colour, separate from actions.
- All text colours pass WCAG AA on every surface in both themes.

## [0.8.0] — 2026-11-30 — Phase 4f: Troubleshooting and capstone — the curriculum is complete

Milestones 4.26–4.27 (PRs #33–#34). With Modules 22 and 23, **all 24 modules (00–23) are published**: from what a network is, to troubleshooting real faults and designing, verifying and assessing a whole network.

**Highlights**

- **Two new modules:**
  - 22 Troubleshooting methodology and tools;
  - 23 Capstone.

  That is 10 lessons and 80 original questions, with an assessment for each module.

- **Two new simulations (31 in all):**
  - `troubleshooting-tickets`: a working baseline and six help-desk tickets, one injected fault each. You diagnose each from the trace before the simulation names the cause.
  - `enterprise-reference`: a segmented enterprise (staff, guest and server VLANs, a guest ACL, PAT) verified against its policy, plus four classic design mistakes.
- **Engine:**
  - TCP clients give up and report it when an ICMP unreachable quotes their SYN ("administratively prohibited", "net unreachable").
  - Checkpoint answers can read the whole trace, which lets a diagnosis question be marked from what actually happened.
- **The tools of the trade, on three operating systems:** `ipconfig`/`ip`/`arp`/`route`, `ping`/`traceroute`/`pathping`/`mtr`, `nslookup`/`dig`, `netstat`/`ss`/`curl`, and `tcpdump`/Wireshark, plus a fault catalogue linking each common fault to the module that taught it.
- **The capstone:**
  - the web request journey at full depth;
  - a complete small-enterprise build with its configuration and acceptance tests;
  - a consulting case study, from scope and authorisation to findings and an executive summary.
- **Totals:** 157 lessons, 1,274 questions, 31 simulations, 222 glossary terms. All 54 tracked CCNA v2.0 and Network+ N10-009 objectives have lessons.
- **Start-up size:** first load is about 153 kB of JavaScript gzipped (150 kB at v0.7.0).

### Release review fixes

- None needed: the module references in Modules 22–23 were checked and are correct (duplicate IP addresses are covered in Module 05's ARP lesson, router-on-a-stick in Module 07). No earlier module refers to 22 or 23.
- Flagships still listed as planned on the Simulations page:
  - explainers or lesson content: `packet-vs-circuit`, `cast-types`, `duplex-mismatch`, `local-vs-remote`, `channel-planner`, `wpa-handshake`, `vpc-packet-walk`, `onprem-cloud-map`;
  - not built: `switch-lab`, `segmentation-designer`, `dot1x` and `failover` (the HA lesson uses `hsrp-failover`).

### Phase 4f, milestone 4.27 — Added: Module 23 (capstone)

- **`enterprise-reference` simulation** (Module 23 flagship, new `enterprise-reference` topology): staff, guest and server VLANs on one access switch, routed by R1 (router-on-a-stick), which enforces the guest policy with an extended ACL and translates everything to one public address (PAT). Four tests verify the design against its policy — staff reach the intranet and the internet, a guest is denied an internal server, a guest reaches the internet — with three checkpoints. What-ifs: the ACL never applied (the policy fails while connectivity is perfect), an ACL that denies too much, a VLAN left off the trunk, and a subinterface without `ip nat inside` (a private source on the internet, dropped at the ISP).
- **Module 23 lessons (3):** the web request journey at full depth (every stage, the module that taught it, how it fails and the first check; what the security controls see), building a segmented enterprise network (requirements, VLAN and addressing plan, switch, router, ACL and NAT configuration, a verification table), and a consulting case study (scope and authorisation, evidence, likelihood × impact ratings, writing findings, prioritising, an executive summary). 24 questions.
- **3 glossary terms:** risk, defence in depth, least privilege.
- `enterprise-reference` moves from Module 19's flagship list to Module 23's. Every module now has lessons, so the tests for "no assessment / no questions" use a made-up module id.

## Phase 4f, milestone 4.26 (merged, PR #33)

### Added — Phase 4f, milestone 4.26: Module 22 (troubleshooting methodology and tools)

- **`troubleshooting-tickets` simulation** (Module 22 flagship, new `helpdesk-branch` topology): PC-A opens the intranet — DNS, TCP, HTTP — across one router to a server LAN with a DNS server and a web server. The baseline shows normal; six help-desk tickets each inject one fault — a wrong default gateway, a missing DNS record, an ACL on the router, a wrong subnet mask, a server with no default gateway, a stopped web service. The ticket text gives only the user's complaint and the context; a diagnosis question comes just before the step that settles it, with the answer read from the trace itself.
- **Engine:** a TCP client now gives up when an ICMP Destination Unreachable quotes one of its own SYNs (an ACL's "administratively prohibited", or a router with no route), and reports it, instead of the trace simply stopping. Checkpoint answers can now read the whole trace as well as the step (`answer(step, trace)`).
- **Module 22 lessons (7):** the troubleshooting method (in practice), `ipconfig`/`ip`/`arp`/`route` on Windows, Linux and macOS, `ping` and `traceroute` (reading the results, MTU tests, `pathping`/`mtr`), `nslookup` and `dig`, `netstat`/`ss`/`curl` (listening sockets, port tests, HTTP by hand), `tcpdump` and Wireshark (filters, fingerprints, handling captures responsibly), and a fault catalogue layer by layer. 56 questions.
- **3 glossary terms:** root cause, socket, packet capture.
- Tests that used Module 22 as an example of an unpublished module now use Module 23.

## [0.7.0] — 2026-11-29 — Phase 4e: Operations, wireless, enterprise and cloud

Milestones 4.21–4.24 (PRs #28–#31). The course now covers Modules 00–21 in full — everything except troubleshooting (22) and the capstone (23) — and every tracked CCNA v2.0 and Network+ N10-009 objective has lessons.

**Highlights**

- **Four new modules:**
  - 18 Wireless;
  - 19 Enterprise and data-centre architecture;
  - 20 Network operations and automation;
  - 21 Cloud networking (AWS and Azure).

  That is 30 lessons and 242 original questions, with an assessment for each module.

- **The engine now models configuration management:** a router's running configuration as managed facts, configuration drift from hand-made changes, and Ansible-style playbook runs with check mode and idempotent re-runs. New simulation: `config-drift` (29 in all).
- **Five new interactive explainers:**
  - a Wi-Fi channel planner (co-channel and adjacent-channel interference);
  - the WPA2/WPA3 handshake, with a wrong passphrase, an attacker nearby and PMF;
  - a spine-leaf explorer (oversubscription, ECMP paths, losing a spine);
  - a QoS lab (FIFO versus LLQ under congestion);
  - a VPC packet walk (route tables, NACLs, security groups, internet and NAT gateways, peering and VPN — request and reply).
- **AI in network operations** (CCNA 5.1, 5.2): prompts for network tasks and agentic AI, with the checks a human must keep.
- **Glossary:** 62 new terms (216 in all).
- **Coverage:** all 54 tracked objectives now have lessons (45 at v0.6.0), adding CCNA 1.2 (virtualisation), 1.5 (wireless), 5.1, 5.2 and 5.5 (AI and automation), and Network+ 2.3 (wireless), 3.1 (organisational processes), 3.3 (disaster recovery) and 3.5 (access and management methods).
- **Start-up size:** first load is about 150 kB of JavaScript gzipped (143 kB at v0.6.0), with four more modules of lesson metadata.

### Release review fixes

- **Network+ 3.5** (access and management methods) was the one objective still without a lesson. The management-approaches lesson (Module 20) gains a section on console, SSH, GUI and API access, in-band versus out-of-band management, console servers and jump boxes, with two new questions; it and the VPN-types lesson (Module 16, site-to-site, client-to-site and clientless VPNs) now list the objective.
- Module 01's topologies lesson now points to Module 19 for spine-leaf.
- The CHANGELOG's milestone 4.21 notes have their own heading again.
- Otherwise none needed: the "Module N" cross-references in Modules 18–21, and the references to them from earlier modules (QoS, three-tier, Wi-Fi, configuration management, BGP for cloud), were checked and are correct. Six flagships stay listed as planned on the Simulations page because they are built as explainers or lesson content rather than engine simulations: `channel-planner`, `wpa-handshake`, `vpc-packet-walk` (explainers), `onprem-cloud-map` (a table in the VPCs and VNets lesson), `failover` (the HA lesson uses `hsrp-failover`) and `enterprise-reference` (not built; a candidate for the capstone).

### Phase 4e, milestone 4.24 — Added: Module 21 (cloud networking)

- **VPC packet walk** explainer (`VpcPacketWalk`, `vpc-walk.ts`): a VPC with public and private subnets, a NAT gateway, a peered VPC and a site-to-site VPN to on premises. Pick a connection and follow the request and its reply through route tables (longest prefix match), stateless network ACLs, stateful security groups, and the internet and NAT gateways' translations. Untick one piece of configuration (the public or private default route, the peering return route, a security-group rule, the NACL's ephemeral-port rule, the VPN tunnel) and see whether the request or the reply dies, and where.
- **Module 21 lessons (8):** VPCs and VNets (service and deployment models, and an on-premises-to-AWS-and-Azure map), subnets and route tables, security groups/NACLs/NSGs, internet and NAT gateways, peering and transit gateways, private endpoints and their DNS, VPN gateways versus Direct Connect/ExpressRoute, and cloud load balancing and DNS. 64 questions.
- **13 glossary terms:** VPC, multitenancy, elasticity, IaaS/PaaS/SaaS, security group, network ACL, internet gateway, NAT gateway, VPC peering, transit gateway, private endpoint, dedicated cloud connection, health check.
- Tests that used Module 21 as an example of an unpublished module now use Module 22.

## Phase 4e, milestone 4.23 (merged, PR #30)

### Added — Phase 4e, milestone 4.23: Module 19 (enterprise and data-centre architecture)

- **Spine-leaf explorer** (`SpineLeafExplorer`, `fabric.ts`): size a fabric — spines, leaves, uplink and server port speeds — and see the oversubscription ratio, the equal-cost paths between leaves, the three-switch path, the cabling and spine ports needed; fail spines to see capacity drop while connectivity stays.
- **QoS lab** (`QosLab`, `qos.ts`): five DSCP-marked classes (voice EF, video AF41, business AF21, best effort, scavenger CS1) compete for a 100 Mb/s link under FIFO or LLQ; per-class delivered, dropped and delay, with sliders and presets (a normal hour, the noon backup, too many calls for the priority queue).
- **Module 19 lessons (8):** core/distribution/access, spine-leaf, WAN and SD-WAN, load balancers, forward and reverse proxies, high availability and failover (with the HSRP failover simulation), virtualisation (hypervisors, VMs, containers, virtual switches, VRFs — CCNA 1.2), and QoS. 64 questions.
- **21 glossary terms:** three-tier, collapsed core, spine-leaf, ECMP, oversubscription, east-west traffic, MPLS, SD-WAN, load balancer, VIP, forward proxy, reverse proxy, high availability, single point of failure, hypervisor, virtual machine, container, VRF, QoS, DSCP, LLQ.

## Phase 4e, milestone 4.22 (merged, PR #29)

### Added — Phase 4e, milestone 4.22: Module 18 (wireless)

- **Channel planner** explainer (`ChannelPlanner`, `wifi-channels.ts`): six access points with overlapping coverage; choose each one's channel in 2.4 or 5 GHz (20, 40 or 80 MHz) and see co-channel contention and adjacent-channel interference between neighbours. Presets: every AP on channel 6, channels 1-2-3, the 1/6/11 pattern, and a 5 GHz plan at 20 and 80 MHz.
- **WPA handshake** explainer (`WpaHandshake`, `wpa.ts`): a client joining a WPA2- or WPA3-Personal network message by message — probe, open authentication or SAE, association, the 4-way handshake. What-ifs: a wrong passphrase (fails at message 2 in WPA2, at SAE Confirm in WPA3), an attacker nearby (forged deauthentication, a captured handshake usable offline — or not, with WPA3), and Protected Management Frames.
- **Module 18 lessons (7):** RF fundamentals, bands/channels/interference, Wi-Fi standards, WLAN architectures (autonomous, WLC and CAPWAP, cloud), WPA2 and WPA3, enterprise Wi-Fi and roaming, wireless attacks. 56 questions.
- **16 glossary terms:** dBm, SNR, SSID, channel interference, DFS, MIMO, OFDMA, WLC, CAPWAP, WPA2/WPA3, SAE, PMF, roaming, site survey, evil twin, rogue AP.

## Phase 4e, milestone 4.21 (merged, PR #28)

### Added — Phase 4e, milestone 4.21: Module 20 (network operations and automation)

- **Configuration management in the engine** (`devices/automation.ts`):
  - a router's running configuration summarised as managed facts (logging host and level, NTP server, VTY `transport input`); the logging settings are the real ones the syslog engine uses, so drift has consequences;
  - an `ansible-run` action on an automation control node: compares each target with the playbook's desired state and reports `ok` or `changed` with a diff; `check` mode only reports; re-running on compliant devices changes nothing (idempotence); Ansible-style output (TASK, ok/changed, PLAY RECAP);
  - a `set-config` action on routers: a hand-made change, which is how drift starts.
- **Device tables:** the managed lines of a router's running configuration, highlighted when they change.
- **`config-drift` simulation** (Module 20 flagship, new `automation-lab` topology): a check run finds R1's drift, a link failure goes unreported, the playbook fixes R1 and the next failure reaches the SIEM, then a re-run reverts a hand edit on R2 and leaves R1 alone; 3 checkpoints. What-ifs: check mode only, and no automation.
- **Module 20 lessons (7):** network documentation, configuration management, monitoring (polling, push and telemetry), availability and DR metrics, management approaches and IaC (planes, controllers, NETCONF/RESTCONF/YANG), APIs/JSON/Ansible, and AI in network operations (prompts and agentic AI). 56 questions.
- **12 glossary terms:** baseline, configuration drift, idempotence, streaming telemetry, RPO/RTO, SDN, infrastructure as code, YANG, REST API, JSON, LLM, agentic AI.
- Module 20's prerequisite is now Module 17 (it no longer waits for Module 19, which is built later).

## [0.6.0] — 2026-11-28 — Phase 4d: Security

Milestones 4.15–4.19 (PRs #22–#26), plus a performance change (PR #21). The course now covers Modules 00–17 in full: everything from first principles to filtering, secure access, and detecting attacks.

**Highlights**

- **Three new modules:**
  - 15 Firewalls, ACLs and segmentation;
  - 16 Secure access: VPN, ZTNA, NAC and Layer 2 security;
  - 17 Threats, attacks and monitoring.

  That is 19 lessons and 152 original questions, with an assessment for each module.

- **The engine now models:**
  - IOS standard and extended ACLs: wildcards, first match, the implicit deny, placement and hit counts;
  - a stateful zone-based firewall with a session table;
  - ARP spoofing and man-in-the-middle forwarding, DHCP snooping bindings and Dynamic ARP Inspection;
  - site-to-site IPsec: IKEv2 and ESP tunnel mode, with proposal and authentication failures;
  - port scanning, SPAN, an IDS sensor, and NetFlow export to a SIEM.
- **Five new simulations:** `acl-filtering`, `stateful-vs-stateless`, `arp-spoofing`, `ipsec-tunnel`, `attack-and-defend` (28 in all).
- **New device views:** `show access-lists`, the zone-based firewall's zones and sessions, `show ip dhcp snooping binding`, `show crypto ikev2 sa` / `show crypto ipsec sa`, and the NetFlow cache.
- **On the wire:** ESP, IKEv2 and NetFlow dissected field by field.
- **Faster first load:** question banks load on demand and lesson metadata is validated at build time, so the first load fell from 246 kB to 138 kB of JavaScript (143 kB now, with three more modules of lessons).
- **Coverage:** 45 of the 54 tracked CCNA v2.0 and Network+ N10-009 objectives now have lessons (41 at v0.5.0), adding CCNA 4.5 (IPsec VPNs), 4.6 (ACLs) and 5.3 (network management), and Network+ 1.3.

### Release review fixes

- None needed: the "Module N" cross-references in Modules 15–17, and the references to them from earlier modules (802.1X, DAI, stateful firewalls, ACLs), were checked and are correct. Two flagships stay planned rather than built: `segmentation-designer` and `dot1x` (802.1X is taught in a lesson).

### Phase 4d, milestone 4.19 — Added: Module 17 (threats, attacks and monitoring)

- **Attack and detection in the engine** (`devices/monitoring.ts`):
  - a `port-scan` action: a TCP SYN (half-open) scan, with an nmap-style report of open, closed and filtered ports;
  - **SPAN** on switches (`span`): frames received on source ports are copied to an analysis port;
  - an **IDS sensor** (`ids` service): inspects mirrored frames, alerts on port scans (a threshold rule) and on ARP replies that contradict its baseline, and forwards alerts to a SIEM as syslog;
  - **NetFlow v9** on routers (`netflow`): every routed packet updates a flow record (5-tuple and ingress, packets, bytes, times, TCP flags), exported to a collector over UDP 2055;
  - the management station (`nms`) now also collects NetFlow, so it serves as a simple SIEM.
- **On the wire:** NetFlow exports dissected record by record (CFLOW in the packet list).
- **Device tables:** the router's NetFlow cache (`show flow monitor cache`).
- **`attack-and-defend` simulation** (Module 17 flagship, new `soc-lab` topology): a compromised laptop scans the server network and tries ARP spoofing; 3 checkpoints. What-ifs: no SPAN session (the IDS misses the unicast scan; NetFlow still shows it) and no SIEM (alerts stay on the sensor).
- **Module 17 lessons (5):** attacks by layer, common misconfigurations, IDS and IPS, NetFlow and IPFIX, syslog and SIEM. 40 questions.
- **7 glossary terms:** port scan, DoS/DDoS, IDS, IPS, SPAN, NetFlow/IPFIX, SIEM.

## Phase 4d, milestone 4.18 (merged, PR #25)

### Added — Phase 4d, milestone 4.18: Module 16 part 2 (IPsec, VPNs, ZTNA and SASE)

- **Site-to-site IPsec in the engine** (`devices/ipsec.ts`), modelled structurally like TLS — real messages, states, SPIs and headers; stand-in ciphertext:
  - "interesting traffic" (local protected network → remote, out of the tunnel interface) triggers IKEv2; the triggering packet is dropped while the tunnel comes up;
  - IKEv2 in four messages: IKE_SA_INIT (proposals, Diffie-Hellman, nonces) and the encrypted IKE_AUTH (identities, pre-shared-key authentication, the IPsec SA and traffic selectors), with NO_PROPOSAL_CHOSEN and AUTHENTICATION_FAILED;
  - ESP tunnel mode: the original packet encrypted inside a new header between the gateways (IP protocol 50), decrypted and routed on at the far end.
- **On the wire:** ESP (SPI, sequence number, IV, encrypted payload, integrity tag) and IKEv2 (SPIs, exchange, payloads) dissected field by field; ISAKMP and ESP in the packet list.
- **Device tables:** `show crypto ikev2 sa` / `show crypto ipsec sa` — peer, protected networks, SA state, algorithms, SPIs and packet counters.
- **`ipsec-tunnel` simulation** (Module 16 flagship, new `vpn-sites` topology): a branch reaches the head-office server across the internet; 5 checkpoints. What-ifs: mismatched proposals, different pre-shared keys, and no VPN (the ISP can't route private addresses).
- **Module 16 completed (3 more lessons):** IPsec, site-to-site and remote-access VPNs, ZTNA and SASE. 24 questions.
- **7 glossary terms:** VPN, IPsec, IKE, ESP, Zero Trust, ZTNA, SASE.

## Phase 4d, milestone 4.17 (merged, PR #24)

### Added — Phase 4d, milestone 4.17: Module 16 part 1 (Layer 2 security, 802.1X, AAA)

- **Layer 2 attacks and defences in the engine** (`devices/l2-security.ts`):
  - an `arp-spoof` action: a host broadcasts forged ARP replies claiming the gateway's IP; victims that already know the gateway overwrite their entry (RFC 826 merge);
  - hosts with `ipForward` read and pass on traffic that isn't theirs — a man in the middle; without it, poisoned traffic is black-holed;
  - DHCP snooping now builds a **binding table** (MAC, IP, VLAN, port, lease) from the Acks it lets through on trusted ports;
  - **Dynamic ARP Inspection** (`dai`): ARP on untrusted ports must match a binding for that port and VLAN, or it is dropped.
- **Device tables:** `show ip dhcp snooping binding` and DAI status on switches.
- **`arp-spoofing` simulation** (Module 16 flagship, new `l2-attack` topology): MALLORY poisons PC-V and intercepts its intranet traffic; 3 checkpoints. What-ifs: Dynamic ARP Inspection, and an attacker without IP forwarding (denial of service).
- **Module 16 lessons (3 of 6):** Layer 2 security (DHCP snooping, DAI, storm control, RA Guard and the rest), 802.1X and NAC, AAA with RADIUS and TACACS+. 24 questions.
- **5 glossary terms:** 802.1X, EAP, AAA, RADIUS, TACACS+.

## Phase 4d, milestone 4.16 (merged, PR #23)

### Added — Phase 4d, milestone 4.16: Module 15 part 2 (stateful firewalls, DMZs, segmentation)

- **A stateful zone-based firewall in the engine** (`behaviours/firewall.ts`), modelled on the IOS zone-based policy firewall:
  - interfaces in security zones; traffic within a zone flows freely, traffic between zones needs a zone-pair rule (`inspect`, `pass` or `drop`), and no rule means drop;
  - `inspect` records a session (protocol, initiator, responder), and replies matching it are let back in whatever the reverse policy says;
  - drops are silent; checked after routing and before NAT, so sessions use inside-local addresses.
- **Device tables:** zones, zone-pair rules and the session table.
- **`stateful-vs-stateless` simulation** (Module 15 flagship, new `edge-zones` topology with inside, DMZ and outside): inside users go out, the internet reaches only the DMZ web server, and the DMZ can't reach inside; 4 checkpoints. What-ifs: a stateless inbound ACL instead (browsing breaks), the ACL with `established` (TCP works, ping doesn't), and no filtering at all.
- **Module 15 completed (4 more lessons):** stateful inspection, next-generation firewalls, DMZ architecture, segmentation and microsegmentation. 32 questions.
- **4 glossary terms:** stateful firewall, NGFW, DMZ, network segmentation.

## Phase 4d, milestone 4.15 (merged, PR #22)

### Added — Phase 4d, milestone 4.15: Module 15 part 1 (IOS access lists)

- **IPv4 access lists in the engine** (`behaviours/acl.ts`), following IOS:
  - standard and extended ACLs, numbered or named; addresses written as on the command line (`any`, `host x`, address and wildcard mask);
  - extended matching on protocol, source and destination, ports (`eq`, `neq`, `gt`, `lt`, `range`), ICMP type and TCP `established`;
  - first match wins, then the implicit deny; per-line match counts;
  - applied per interface and direction (`ip access-group … in|out`): inbound before NAT and routing, outbound after; outbound ACLs don't filter the router's own traffic;
  - a denied packet is dropped and answered with ICMP unreachable, code 13 (administratively prohibited).
- **Device tables:** `show access-lists` with match counts, and which ACL is applied where.
- **`acl-filtering` simulation** (Module 15 flagship): guests must not reach the servers; 5 checkpoints. What-ifs: allow the intranet web site only, lines in the wrong order (a shadowed deny), no permit line (the implicit deny), a standard ACL near the source and near the destination, and the right ACL in the wrong direction.
- **Module 15 lessons (4 of 8):** packet filtering and ACLs (with wildcard masks), configuring and verifying IOS ACLs (a new topic for CCNA 4.6), rule order/shadowing/implicit deny, and allow/deny/drop. 32 questions.
- **2 glossary terms:** ACL, implicit deny.

## Code-splitting (merged, PR #21)

### Changed — faster first load (code-splitting)

- **Question banks load on demand.** Each lesson's questions are now their own small chunk, loaded when a knowledge check, assessment or the Practice page needs them. Before, all 98 banks (every question in the course) loaded with the dashboard. Which topics have questions is still known up front, so progress badges are unchanged.
- **Lesson metadata is validated at build time.** The frontmatter plugin checks each lesson (and lab) against the schema while building — invalid frontmatter now fails the build with a clear message — so the validation library (Zod) no longer loads at start-up.
- **Result:** JavaScript on first load drops from 246 kB to 138 kB gzipped (−44%), and adding lessons and questions no longer grows it.

## [0.5.0] — 2026-11-28 — Phase 4c: Services

Milestones 4.10–4.13 (PRs #16–#19). The course now covers Modules 00–14 in full: everything from first principles to the services a network runs — transport, DNS and DHCP, application and management protocols, and NAT.

**Highlights**

- **Four new modules:**
  - 11 The transport layer;
  - 12 DNS, DHCP and NTP;
  - 13 Application and management protocols;
  - 14 NAT and PAT.

  That is 30 lessons and 240 original questions, with an assessment for each module.

- **The engine now models:**
  - bulk TCP with flow control, slow start and congestion avoidance, fast retransmit and timeouts, with loss injection on links;
  - DHCP clients, servers, relay agents and snooping, and devices that configure themselves during a run;
  - traceroute, ICMP errors sourced as RFC 1812 requires, and routers that log events to a buffer, a syslog server and SNMP traps;
  - static NAT and dynamic NAT pools alongside PAT.
- **Six new simulations:** `tcp-window`, `dhcp-dora`, `rogue-dhcp`, `traceroute`, `syslog-snmp`, `nat-types`.
- **New device views:** TCP transfer state, `ipconfig /all` with the DHCP lease, a DHCP server's lease table, `show logging`, and a management station's received messages; `show ip nat translations` now shows address-only entries.
- **On the wire:** DHCP, syslog and SNMP traps are dissected field by field.
- **Coverage:** 41 of the 54 tracked CCNA v2.0 and Network+ N10-009 objectives now have lessons (35 at v0.4.0), adding CCNA 1.7 (DHCP), 4.1 (SSH and AAA), 4.2 (SFTP/SCP), 4.3 (NAT), 5.4 (SNMP) and 5.6 (syslog).
- **Decisions:** CCNA v2.0 is the priority certification; the releases v0.1.0–v0.4.0 are now tagged in git.

### Release review fixes

- None needed: the "Module N" cross-references in Modules 11–14, and forward references to them from earlier modules, were all checked and are correct; every Module 11–14 flagship simulation exists.

### Phase 4c, milestone 4.13 — Added: Module 14 (NAT and PAT)

- **Static and dynamic NAT in the engine** (`behaviours/nat.ts`), alongside the existing PAT:
  - static one-to-one NAT (`staticNat`): address-only translation in both directions, so a published server is reachable from outside on every port;
  - dynamic NAT from a pool (`pool`): one public address per inside host until the pool runs out, then packets are dropped silently;
  - PAT on a pool (`pool.overload`) as well as on the outside interface.
- **Device tables:** NAT translations show address-only entries with `---`, as `show ip nat translations` does, and a summary of the NAT configuration.
- **`nat-types` simulation** (flagship, new `office-nat-pool` topology): three PCs share a two-address pool and a customer reaches the company web server by static NAT; 3 checkpoints. What-ifs: overload on the pool, PAT on the outside interface, the server connecting out.
- **Module 14 lessons (6):** why NAT exists, static/dynamic/PAT with IOS configuration, inside/outside and local/global, port forwarding, CGNAT, and NAT is not a firewall. 48 questions. The existing `nat-pat` simulation is now embedded in the lessons.
- **3 glossary terms:** PAT, port forwarding, inside local/global.

## Phase 4c, milestone 4.12 (merged, PR #18)

### Added — Phase 4c, milestone 4.12: Module 13 (application and management protocols)

- **Traceroute in the engine** (`devices/traceroute.ts`): Windows-style tracert with TTL 1, 2, 3… probes, Time Exceeded, `*` timeouts, "reports: Destination net unreachable" and the hop limit.
- **Router logging, syslog and SNMP traps** (`devices/logging.ts`): link-down events produce `%LINK-3-UPDOWN`, `%LINEPROTO-5-UPDOWN` and `%OSPF-5-ADJCHG` messages in the log buffer (`show logging`), sent to a syslog server by trap level (UDP 514), plus SNMPv2c linkDown traps (UDP 162). A management-station service (`nms`) records what arrives.
- **On the wire:** syslog messages with their priority field, and SNMPv2c trap PDUs in BER, dissected field by field. ICMP errors are labelled in the packet list.
- **ICMP errors** are now sourced from the interface they leave by (RFC 1812); routers can be set not to send Time Exceeded.
- **Device tables:** a Logging section (`show logging`) on routers.
- **`traceroute` simulation** (flagship): 3 checkpoints. What-ifs: a hop that doesn't answer, a missing route, a routing loop.
- **`syslog-snmp` simulation** (flagship): a link failure that only one router can report; 3 checkpoints. What-ifs: logging trap warnings, no logging host.
- **Module 13 lessons (8):** HTTP/1.1–3, TLS 1.3, SSH (with IOS configuration and AAA), FTP/SFTP/SCP/TFTP, email, SNMP and syslog, ICMP/ping/traceroute, and a well-known ports reference. 64 questions.
- **12 glossary terms:** HTTP, SSH, Telnet, FTP, SFTP, TFTP, SMTP, IMAP, SNMP, MIB, syslog, traceroute.

## Phase 4c, milestone 4.11 (merged, PR #17)

### Added — Phase 4c, milestone 4.11: Module 12 (DNS, DHCP and NTP)

- **DHCP in the engine** (`devices/dhcp.ts`):
  - clients: Discover/Offer/Request/Ack from 0.0.0.0, retries with back-off, then APIPA (169.254.0.0/16); the first offer wins; the lease configures address, mask, gateway and DNS;
  - servers (`dhcp-server` service): scopes chosen by giaddr or the server's own subnet, reservations, offered/bound leases, offers withdrawn when the client picks another server;
  - relay agents on routers (`helperAddress`, i.e. ip helper-address): giaddr, hops, unicast to the server and back; other limited broadcasts are explicitly not forwarded;
  - DHCP snooping on switches (`dhcpSnooping.trusted`): server messages on untrusted ports are dropped.
- **Configuration during a run:** each run works on a private copy of the topology, and behaviours can change it (`ctx.configure`) — how a DHCP client gets its address. The scenario's own topology is never modified.
- **DHCP on the wire:** full BOOTP/DHCP messages (300 bytes, options 53, 54, 50, 51, 1, 3, 6, 12, 55), dissected field by field.
- **Ping with no address** reports "PING: transmit failed. General failure." instead of failing.
- **Device tables:** DHCP-aware `ipconfig /all` (lease, server, APIPA) and a server lease table.
- **`dhcp-dora` simulation** (flagship): DORA through a relay; 2 checkpoints. What-ifs: no ip helper-address (APIPA), a reservation.
- **`rogue-dhcp` simulation** (flagship): a rogue server wins the race and becomes the gateway; 2 checkpoints. What-if: DHCP snooping.
- **Module 12 lessons (9):** the DNS hierarchy, recursive and iterative resolution, record types, caching and TTLs, encrypted DNS and DNS security, DHCP DORA, leases/scopes/reservations, DHCP relay (with rogue DHCP and snooping), NTP. 72 questions.
- **2 glossary terms:** DHCP, DHCP snooping.

## Phase 4c, milestone 4.10 (merged, PR #16)

### Added — Phase 4c, milestone 4.10: Module 11 (transport layer)

- **Bulk TCP transfers in the engine** (`devices/tcp-transfer.ts`), alongside the existing request/response TCP:
  - a `tcp-transfer` action (send N bytes) and a `tcp-sink` service (receive buffer, optionally a slow-reading application);
  - flow control: the advertised receive window shrinks as the buffer fills; zero window and window updates;
  - congestion control: slow start from 1 (or 10) segments, ssthresh, congestion avoidance;
  - loss recovery: out-of-order buffering, duplicate ACKs, fast retransmit (Reno-style halving), the retransmission timeout (1 s, doubling) with cwnd back to 1 segment;
  - FIN close and TIME-WAIT.
- **Loss injection:** a link can drop chosen TCP data segments (`dropTcpData`); the loss appears as its own step.
- **TCP payloads on the wire:** data segments carry real payload bytes (Len=1460 in the packet list, a Data layer in the inspector).
- **Device tables:** a TCP transfer view — acknowledged bytes, bytes in flight, cwnd, ssthresh, the receiver's window, retransmissions; and the receiver's buffer and out-of-order segments.
- **`tcp-window` simulation** (Module 11 flagship): a 16-segment upload. 4 checkpoints. What-ifs: an initial window of 10, a lost middle segment (fast retransmit), a lost last segment (timeout), and a slow receiving application (zero window).
- **Module 11 lessons (7):** ports and sockets, UDP, the TCP handshake, sequence and acknowledgement numbers, windowing/flow control/retransmission, connection termination, and QUIC. 56 questions. (They also use the existing `tcp-handshake`, `dns-resolution` and `web-request-journey` simulations.)

## [0.4.0] — 2026-11-26 — Phase 4b: Routing

Milestones 4.6–4.8 (PRs #12–#14). The course now covers Modules 00–10 in full: from first principles through switching to static and dynamic routing and gateway redundancy.

**Highlights**

- **Two new modules:**
  - 09 IP routing fundamentals;
  - 10 Dynamic routing and gateway redundancy.

  That is 13 lessons and 104 original questions, with an assessment for each module.

- **The engine now models:**
  - an IOS-accurate routing table: best-AD installation, floating, recursive and exit-interface static routes;
  - IPv6 static routes;
  - OSPFv2 with neighbours, DR/BDR election, LSAs, reliable flooding and SPF;
  - links failing mid-scenario;
  - HSRP failover.
- **Five new simulations:** `router-decision`, `multi-subnet-journey`, `inter-vlan`, `ospf-spf`, `hsrp-failover`.
- **New device views:** `show ip route` with every IOS code, `show ipv6 route` with static routes, `show ip ospf neighbor` / `interface brief` / `database`, `show standby brief`.
- **Coverage:** 35 of the 54 tracked CCNA v2.0 and Network+ N10-009 objectives now have lessons, including all of CCNA domain 3 (IP routing).

### Release review fixes

- HANDOVER's list of what the engine models is brought up to date (OSPF and HSRP are now modelled).

### Phase 4b, milestone 4.8 — Added: Module 10 part 2 (FHRP, OSPFv3, BGP)

- **HSRP version 1 in the engine** (`devices/hsrp.ts`):
  - a virtual IP and virtual MAC (0000.0c07.acXX) shared by routers on a LAN;
  - Hellos every 3 s to 224.0.0.2 (UDP 1985), the Active router sending from the virtual MAC;
  - Speak → Active/Standby election by priority then IP, not pre-emptive unless `preempt` is set (Coup);
  - the Standby takes over when its 10 s hold timer expires, with a gratuitous ARP so switches move the virtual MAC;
  - the Active router answers ARP for the virtual IP with the virtual MAC, accepts frames to it, and answers pings to the virtual IP.
- **HSRP on the wire:** fully dissected (opcode, state, timers, priority, group, plain-text authentication, virtual IP).
- **Scenario end time:** `untilMs` ends a run with periodic protocol messages.
- **Hosts** ignore multicast traffic for groups they haven't joined (e.g. HSRP Hellos).
- **`show standby brief`** in the router device tables.
- **`hsrp-failover` simulation** (Module 10 flagship): R1 Active, its LAN link fails, R2 takes over after the hold time with no change on the PC; OSPF carries the return path. 3 checkpoints. What-ifs: no FHRP (gateway = R1's own address), and a late-booting higher-priority router with and without preempt.
- **Module 10 completed (3 more lessons):** HSRP and VRRP (with GLBP), OSPFv3 for IPv6, and BGP fundamentals (with RPKI and route hijacks). 24 questions.
- **4 glossary terms:** FHRP, HSRP, BGP, autonomous system.

## Phase 4b, milestone 4.7 (merged, PR #13)

### Added — Phase 4b, milestone 4.7: OSPF (Module 10, part 1)

- **OSPFv2 in the engine** (`devices/ospf.ts`), single area 0:
  - router ID selection, Hellos to 224.0.0.5 with TTL 1, neighbour states Init → 2-Way → ExStart → Exchange → Loading → Full, and checks that hello/dead intervals and masks match;
  - DR/BDR election on broadcast segments after the wait timer (priority, then router ID; not pre-emptive), with DROthers adjacent only to the DR and BDR; point-to-point network type with no election;
  - Database Description, LS Request, LS Update and LS Acknowledgment; reliable flooding via 224.0.0.6 and the DR re-flooding to 224.0.0.5;
  - Router-LSAs (point-to-point, transit and stub links) and Network-LSAs from the DR;
  - SPF (Dijkstra) 50 ms after a change, with equal-cost multipath; OSPF routes compete in the routing table with AD 110;
  - passive interfaces, interface costs (reference bandwidth), loopbacks advertised as /32.
- **OSPF on the wire:** IP protocol 89, DSCP CS6, fully dissected (all five packet types, Router and Network LSAs), with real packet checksums and LSA Fletcher checksums.
- **Link failures mid-scenario:** a `link-down` action cuts a link; both routers drop the connected routes and OSPF neighbours at once and flood new LSAs.
- **Device tables:** `show ip ospf neighbor`, `show ip ospf interface brief` and `show ip ospf database`.
- **`ospf-spf` simulation** (Module 10 flagship): four routers from first Hello to a working routing table; 3 checkpoints. What-ifs: a link failure and reconvergence, mismatched hello timers, DR priority, and interface cost.
- **Module 10 lessons (4 of 7):** why dynamic routing, OSPF neighbours and adjacencies, LSAs and SPF, DR/BDR election. 32 questions.
- **6 glossary terms:** OSPF, LSA, SPF, designated router, router ID, convergence.

## Phase 4b, milestone 4.6 (merged, PR #12)

### Added — Phase 4b, milestone 4.6: Module 09 (IP routing fundamentals)

- **Routing table, closer to IOS** (`behaviours/routing.ts`):
  - only the lowest-AD routes per prefix are installed, so a floating static route stays out of the table until the primary route disappears;
  - static next hops resolve recursively through other routes, and the on-link gateway is kept separately from the configured next hop;
  - static routes can name an exit interface (with or without a next hop);
  - routes can be shown as already learned from OSPF, EIGRP, RIP or BGP (with their AD and metric), to teach route selection before those protocols are simulated;
  - `show ip route` uses IOS codes (O, D, R, B) and line formats.
- **IPv6 static and default routes** (`behaviours/routing6.ts`, `routes6` on routers), including link-local next hops with an exit interface; `show ipv6 route` lists them.
- **`router-decision` simulation** (flagship): four lookups on one router with overlapping static, OSPF and default routes; 3 checkpoints. What-ifs: a link down (fully specified statics vanish, an OSPF route and a floating static take over), and a routing loop between two default routes ending in TTL expiry.
- **`multi-subnet-journey` simulation** (flagship): a ping across three routers with MAC rewrite and TTL at each hop; 2 checkpoints. What-ifs: a missing return route, a recursive static route, an exit-interface-only route on Ethernet, and the same journey over IPv6.
- **`inter-vlan` simulation** (flagship): router-on-a-stick from the routing side; 3 checkpoints. What-ifs: wrong default gateway, wrong `encapsulation dot1q`, VLAN pruned from the router trunk.
- **Module 09 lessons (6):** what a router does, reading a routing table, longest prefix match/AD/metric, static/default/floating static routes (IPv4 and IPv6), hop by hop, inter-VLAN routing. 48 questions.
- **4 glossary terms:** static route, floating static route, metric, routing loop.

## [0.3.0] — 2026-11-26 — Phase 4a: The local network

Milestones 4.1–4.4 (PRs #7–#10). The course now covers Modules 00–08 in full: from first principles through IPv4 and IPv6 addressing to switching, VLANs and spanning tree.

**Highlights**

- **Five new modules:**
  - 04 Physical layer;
  - 05 Ethernet, MAC and ARP (completed);
  - 06 IPv6;
  - 07 Switching and VLANs;
  - 08 Spanning Tree and EtherChannel.

  That is 30 lessons and 240 original questions, and every module has an assessment.

- **The engine now models:**
  - IPv6 with Neighbor Discovery and SLAAC;
  - VLANs, 802.1Q trunks and router-on-a-stick;
  - port security;
  - spanning tree (PVST+ and Rapid PVST+, with PortFast, BPDU guard and root guard).
- **Six new simulations:** `slaac-ndp`, `trunk-tagging`, `port-security`, `broadcast-storm`, `root-election`, and the Switch Lab in the sandbox.
- **Six new explainers:** duplex mismatch, cable picker, interface counter reader, IPv6 address anatomy, IPv6 compression drill, EtherChannel lab.
- **Coverage:** 32 of the 54 tracked CCNA v2.0 and Network+ N10-009 objectives now have lessons. That includes all of CCNA domain 2 (switching and network access) and Layer 2 security (4.7).

### Release review fixes

- Module 04's interface-status table now points to the right modules: port security is Module 07, BPDU guard is Module 08.
- Lab L03 now gives the real spanning-tree wait (up to 30 s without PortFast) and mentions Packet Tracer's Fast Forward Time.

### Phase 4a, milestone 4.4 — Added: Module 08 (Spanning Tree and EtherChannel)

- **Spanning tree in the engine** (`devices/stp.ts`):
  - 802.1D (PVST+) and a simplified 802.1w (Rapid PVST+): BPDUs, root election by bridge ID, root/designated/alternate/backup roles from priority vectors, and port costs by speed;
  - port states with forward-delay timers (blocking → listening → learning → forwarding), and RSTP's fast transition only towards RSTP neighbours (ports to hosts without PortFast fall back to the timers);
  - PortFast, BPDU guard (err-disable), root guard (root-inconsistent), switches that start later (`startAtMs`);
  - switches only learn and forward on ports spanning tree allows.
- **BPDUs on the wire:** 802.3 frames with an LLC header to 01:80:c2:00:00:00, fully dissected (Length field, LLC, every BPDU field) and shown Wireshark-style in the packet list.
- **Graceful step limit:** a scenario can stop at its step limit with a final step instead of failing, so a Layer 2 loop can be shown. The sandbox uses it: a cabled loop now storms instead of erroring.
- **`broadcast-storm` simulation** (Module 08 flagship): a triangle without spanning tree; MAC flapping, repeated broadcasts, and a run that never ends. What-if: spanning tree on.
- **`root-election` simulation** (Module 08 flagship), with 3 checkpoints. What-ifs:
  - root primary;
  - a ping before ports forward;
  - Rapid PVST+ with and without PortFast;
  - a rogue priority-0 switch (with a 30-second outage);
  - the same switch against BPDU guard and root guard.
- **`show spanning-tree`** in the switch device tables.
- **EtherChannel lab explainer:** LACP/PAgP/on mode negotiation, and per-flow load balancing by hash method and member count (`explainers/etherchannel.ts`, tested).
- **Module 08 lessons (5):** Layer 2 loops and broadcast storms, STP root election and port roles, RSTP and Rapid PVST+, PortFast/BPDU guard/root guard/loop guard, EtherChannel and LACP. 40 questions.
- **11 glossary terms:** STP, BPDU, root bridge, bridge ID, RSTP, PortFast, BPDU guard, root guard, broadcast storm, EtherChannel, LACP.

### Changed

- A simulation page links to its home lesson in curriculum order (previously the alphabetically first lesson that embedded it).

## Phase 4a, milestone 4.3 (merged, PR #9)

### Added — Phase 4a, milestone 4.3: Module 07 (switching and VLANs)

- **VLANs in the engine** (`devices/switch.ts`, rewritten):
  - access and trunk ports, allowed VLAN lists and native VLANs;
  - 802.1Q tags pushed and popped at trunk edges (frames grow by 4 bytes), MAC learning per VLAN, flooding limited to ports that carry the VLAN;
  - port security: maximum, sticky learning, and the shutdown, restrict and protect violation modes, with err-disabled ports and violation counters;
  - double-tagged frames (an inner `dot1qInner` tag), dissected and shown in the inspector.
- **Router-on-a-stick:** interfaces with a `parent` are subinterfaces; the simulator core tags their frames on the physical port and delivers arriving frames to the subinterface for their VLAN.
- **`trunk-tagging` simulation** (Module 07 flagship): two switches, a trunk and a router-on-a-stick. 3 checkpoints. What-ifs: a VLAN missing from the trunk, a native VLAN mismatch, and VLAN hopping by double tagging.
- **`port-security` simulation:** a desk switch on a secured port and a second laptop; what-ifs for restrict and protect.
- **Switch tables:** VLAN and status columns (including err-disabled), `show interfaces trunk` and `show port-security` views.
- **Sandbox v2, the Switch Lab:** per-port access/trunk mode, access VLAN, allowed VLANs and native VLAN; links labelled with their VLAN or "trunk"; validation for trunk/access mismatches, native VLAN mismatches and access-port VLAN merges.
- **Module 07 lessons (8):** switch forwarding logic, the MAC address table, VLANs, access and trunk ports (with DTP and inter-VLAN routing), 802.1Q and the native VLAN, voice VLANs, CDP and LLDP, and port security. 64 questions.
- **9 glossary terms:** access port, trunk, native VLAN, router-on-a-stick, SVI, port security, err-disabled, CDP/LLDP, voice VLAN.

## Phase 4a, milestone 4.2 (merged, PR #8)

### Added — Phase 4a, milestone 4.2: Module 06 (IPv6)

- **IPv6 in the engine:**
  - `addressing/ipv6.ts`: parsing, RFC 5952 standard form, expansion, prefixes, modified EUI-64 and random interface IDs, solicited-node groups, multicast MAC mapping, classification;
  - IPv6 and ICMPv6 PDUs with real ICMPv6 checksums over the pseudo-header, and full dissection, including Neighbor Discovery options;
  - `behaviours/ipv6-node.ts`: address states (tentative, preferred, duplicate), multicast group membership, the neighbor cache, Neighbor Solicitation/Advertisement resolution, and Duplicate Address Detection;
  - hosts (`devices/host-ipv6.ts`): link-local addresses at interface start-up, Router Solicitation, Router Advertisement processing, SLAAC, `ping -6`, and a rogue-RA action;
  - routers (`devices/router-ipv6.ts`): Router Advertisements in reply to solicitations, replies to their own pings, and forwarding between connected prefixes with hop limit and link-local scope checks.
- **NIC multicast filtering:** frames to 33:33:… are accepted only for joined groups, so Neighbor Solicitations don't disturb other hosts the way ARP broadcasts do.
- **Interface configuration:** a new `ipv6` block (static addresses, link-local, SLAAC, interface-ID method, advertise, M/O flags, static default router) and a new `ndp` step kind.
- **`slaac-ndp` simulation** (Module 06 flagship): a host joins with SLAAC, pings a neighbour and a server through the router.
  - 4 checkpoints.
  - What-ifs: privacy (random) interface IDs, a duplicate address caught by DAD, and a rogue Router Advertisement.
- **Explainers:** IPv6 address anatomy (parts, type, standard form, solicited-node group, EUI-64 decoding, MAC → link-local) and an unlimited compression/expansion drill graded against RFC 5952.
- **IPv6 device tables:** addresses with origin and state, default routers, neighbor cache, and connected/local routes on routers.
- **Diagram labels** show IPv6 addresses. The packet list and inspector show ICMPv6/NDP in Wireshark style.
- **Module 06 lessons (7):** why IPv6, notation and compression, address types, modified EUI-64, SLAAC and DHCPv6, Neighbor Discovery, and IPv6 security. 56 questions.
- **8 glossary terms:** IPv6, link-local, SLAAC, NDP, DAD, solicited-node multicast, modified EUI-64, RA Guard.

### Fixed — milestone 4.2

- **Ethernet inspector:** EtherType 0x86DD is shown as IPv6, and 33:33 destination MACs are explained as IPv6 multicast.

## Phase 4a, milestone 4.1 (merged, PR #7)

### Added — Phase 4a, milestone 4.1: Module 04 (physical layer) and the rest of Module 05

- **Module 04 — Physical layer, media and interfaces (6 lessons):** copper cabling, fibre optics, connectors and transceivers, Power over Ethernet, speed/duplex/auto-negotiation, and reading interface errors.
- **Three new explainers** (`explainers/physical.ts`, with unit tests):
  - **duplex-mismatch simulator:** auto-negotiation and parallel detection on each end, then traffic with collision, late-collision, CRC and runt counters;
  - **cable and transceiver picker:** distance, speed and environment → media options;
  - **interface counter reader:** six illustrative `show interfaces` cases to diagnose: duplex mismatch from either side, damaged fibre, congestion, MTU mismatch, and a healthy port.
- **Module 05 completed (4 lessons):** the Ethernet frame (including 802.1Q), MAC addresses (OUI, I/G and U/L bits, multicast mapping), broadcast and collision domains, and MTU and jumbo frames (PMTUD and its black holes, tunnel overhead).
- **Question banks:** 48 questions for Module 04 and 32 more for Module 05. Both modules now have complete assessments.
- **7 glossary terms:** twisted pair, fibre-optic cable, transceiver, PoE, auto-negotiation, duplex, CRC error.

### Fixed

- **Wrong module cross-references in earlier lessons**, written before the curriculum was renumbered:
  - TLS → Module 13;
  - QoS and campus design → 19;
  - monitoring baselines → 20;
  - cloud → 21;
  - 802.1X → 16;
  - wireless → 18;
  - IPv6 → 06;
  - VLANs → 07.
- **Code blocks in lessons** are keyboard-focusable when they scroll (WCAG 2.1.1).

## [0.2.0] — 2026-11-24 — Phase 3: First complete experience

Milestones 3.1–3.6 (PRs #1–#6). The sections below are this release's notes.

### Phase 3, milestone 3.6 — Added: assessments, labs, sandbox, accessibility

- **Module assessments** (`state/assessment.ts`, `/practice/assessment/:moduleId`).
  - Questions are drawn from every published topic's bank, about 20 per assessment and at least 2 per topic. The draw is seeded, so each attempt differs.
  - **Pass rule:** 80% overall **and** at least 60% in every topic.
  - Results show a per-topic breakdown with links back to the lessons.
  - Linked from the module pages and from Practice.
- **Module status:** not started → in progress → ready for assessment → complete.
  - A module whose lessons aren't all published yet can only reach "passed (more lessons coming)".
- **Labs:** a labs section with a loader, frontmatter schema, list and lab pages. Learners can mark a lab done.
  - **L00 Set up your lab environment:** Wireshark with ChmodBPF, Packet Tracer, OrbStack, and lab safety rules.
  - **L01 Know your own machine:** macOS commands for every host setting, with Windows and Linux equivalents.
  - **L02 Capture ARP and ICMP; read every header:** Wireshark capture and display filters.
  - **L03 Two PCs on one subnet; break it with a wrong mask:** Packet Tracer, with an asymmetric /24 vs /28 mask.
  - Each lab has objectives, steps, sample output (documentation addresses), expected results, questions and solutions.
- **Sandbox v1** (`/sandbox`), built on React Flow 12.12.1 (`@xyflow/react`, pinned):
  - add hosts and switches, cable them by dragging, set IP, prefix and gateway;
  - validation catches IP conflicts, uncabled hosts, bad addresses, port limits and duplicate names;
  - ping between hosts runs on the same engine, in the full simulation workspace;
  - the network is saved in the browser.
- **Diagram zoom** (1×–3×) in the topology view. While zoomed, the view follows the device acting in the current step. This makes diagrams readable on phones.
- **Automated accessibility audit:** axe-core, WCAG 2.1 A/AA, on 16 pages plus a mid-simulation and an open-assessment state, on desktop and mobile (`tests/e2e/accessibility.spec.ts`).
- **The simulation workspace accepts a scenario object** (used by the sandbox).

### Changed

- **Progress schema v2:** adds assessments and lab completion. v1 data migrates automatically, and v1 exports still import.
- **Practice page:** now lists module assessments.

### Fixed (accessibility)

- **Faint text contrast:** raised to at least 4.5:1 on every surface, in both themes (`--text-faint`).
- **Links inside text:** now underlined, not distinguished by colour alone.
- **Topology diagram:** is a `group`, not an `img` that contains buttons. Each device button's accessible name now matches its visible label (WCAG 2.5.3).
- **Scrollable regions are keyboard-focusable:** packet list, sequence view, inspectors, lesson tables and explainer tables.
- **Lab checklists:** use glyphs instead of unlabelled, disabled checkboxes.
- **Workspace text:** no longer offers an empty what-if menu, or says "0 key moments", when a scenario has neither.
- **Layers view:** gets its own height on small screens.

## Phase 3, milestone 3.5 (merged, PR #5)

### Added — Phase 3, milestone 3.5: Modules 01–02 and the Layers view

- **The Layers view**, a third diagram tab in the simulation workspace, available in every simulation. For the current step it shows:
  - the acting device's OSI stack, with the TCP/IP layer and PDU name for each layer;
  - how far up the stack that device goes: hosts to the top layer present, routers to Layer 3, switches to Layer 2;
  - the frame's headers as blocks, with their real sizes.
  - Its animation adds or strips one layer at a time. A legend explains the markings: dashed means not yet added, struck through means read and removed, hatched means carried but not read.
- **Lessons can open in a chosen view** (`<Simulation view="layers" />`).
- **`protocol-stack-elevator` simulation** (Module 02 flagship): a plain-HTTP request from PC-A to SRV1 through SW1, R1 and SW2, with caches warm.
  - 4 checkpoints on how far up each device goes.
  - A ping what-if shows that ICMP stops at Layer 3.
- **Module 01 explainers:**
  - **cast-type explorer:** unicast, broadcast, multicast and anycast on the same network;
  - **packet vs circuit switching race:** includes the classic 35-users binomial example;
  - **bandwidth / latency / throughput / jitter explainer:** the window ÷ RTT limit, the bandwidth-delay product, and a jitter strip.
  - The maths behind them is in `explainers/network-math.ts`, with unit tests.
- **Module 01 lessons (9):** what a network is, network types, topologies, client-server and peer-to-peer, devices, performance, packet vs circuit switching, cast types, and a first look at MAC and IP addresses.
- **Module 02 lessons (6):** why layers, the OSI model, the TCP/IP model, PDUs, encapsulation, and layered troubleshooting.
- Every lesson has a knowledge check of 8–9 original questions.
- **14 glossary terms:** TCP/IP model, PDU, MTU, LAN, WAN, bandwidth, throughput, latency, jitter, multicast, anycast, firewall, access point, topology.

### Fixed

- **_How to use Network Academy_ (Module 00)** required the ARP simulation but embedded it without its topic, so the lesson could never become _practised_.
  - Every lesson's required simulations are now embedded with the lesson as topic.
  - A content test enforces this.

## Phase 3, milestone 3.4 (merged, PR #4)

### Added — Phase 3, milestone 3.4: the web request journey and Module 00

- **HTTPS: TLS 1.3 over TCP**, modelled structurally (RFC 8446):
  - an `https` service on TCP 443;
  - the flow is ClientHello (SNI, ALPN h2) → ServerHello + Change Cipher Spec + encrypted EncryptedExtensions/Certificate/CertificateVerify/Finished → client Change Cipher Spec + Finished + HTTP/2 request → encrypted response;
  - records carry their real 5-byte headers and realistic sizes. Encrypted records are opaque bytes on the wire, and the inspector shows a "decrypted (endpoints only)" view;
  - the SNI is embedded in the ClientHello bytes, so it can be found in the hex dump.
- **HTTP/3 over QUIC on UDP 443** (RFC 9000, RFC 9114), also structural:
  - client Initial padded to 1200 bytes → server Initial + Handshake → client Initial ACK + Handshake + 1-RTT GET → server 1-RTT response → client ACK;
  - long and short headers with a connection ID.
- **Dissection and packet list:** TLS records and QUIC packets, labelled the way Wireshark labels them (`TLSv1.3 Client Hello (SNI=…)`, `QUIC Initial, DCID=…`).
- **"Key moments only" playback:** plays only the narrated steps, checkpoints and the last step. The packet list and device tables stay complete. Lessons can turn it on by default (`<Simulation keyMoments />`).
- **`web-request-journey` simulation** on a new topology:
  - path: home laptop → home switch → home router (NAT) → ISP (with its DNS resolver) → transit → hosting → web server, with a root/.com/example.com DNS segment;
  - documentation addresses only;
  - 20 narrated moments in the default run (33 narration entries across the what-ifs) and 6 checkpoints;
  - what-ifs for cold caches, warm caches, HTTP/3 over QUIC, and plain HTTP.
- **Module 00 lessons:**
  - _How to use Network Academy_, with 9 questions;
  - _The journey of a web request_, with 10 questions.
- **Glossary terms:** DNS, recursive resolver, port, TCP, UDP, TLS, HTTPS, SNI, certificate, QUIC.
- **Scenarios can rename the default run** in the what-if menu (`defaultLabel`).

### Changed

- **The dashboard's first recommended lesson** is now Module 00, _How to use Network Academy_.
- **Transmit step summaries** name TLS and QUIC payloads, e.g. "sends TLS ClientHello (TCP)".

### Added — Phase 3, milestone 3.3: transport and services engine

- **TCP** (`engine/devices/host-apps.ts`), RFC 9293 behaviour:
  - the three-way handshake with random ISNs and an MSS option;
  - data with exact sequence and acknowledgement arithmetic (SYN and FIN each consume one number);
  - the four-way close, with TIME-WAIT on the side that closes first;
  - RST when nothing listens on the port.
- **UDP** demultiplexing by port.
- **DNS:**
  - a stub resolver with a cache, used by `nslookup` and the browser;
  - a recursive resolver that walks root → TLD → authoritative, caches answers and referrals (NS plus glue), and uses a random transaction ID and source port per query;
  - authoritative servers (answer, referral with glue, NXDOMAIN).
- **HTTP/1.1:** the client fetches one page (by name or IP); the server returns it.
- **NAT/PAT** (`engine/behaviours/nat.ts`), IOS order:
  - inside → outside is routed, then translated; outside → inside is translated, then routed;
  - the original port is kept when free, otherwise allocated from 1024;
  - ICMP is translated by its identifier;
  - static TCP port forwards are supported;
  - unsolicited inbound connections reach only the router (RST);
  - `show ip nat translations` view.
- **PDUs and dissection:**
  - TCP (header, flags, MSS option, real checksum with the pseudo-header);
  - DNS (RFC 1035 wire format, with sections and flags explained);
  - HTTP (request and status lines, headers, body).
- **Packet list:** Wireshark-style info strings, with TCP sequence and acknowledgement numbers relative to the ISN.
- **Device tables:**
  - hosts: TCP connections (`netstat -an`), DNS cache (`ipconfig /displaydns`), services, configured DNS server;
  - routers: NAT translations.
- **New actions:** `http-get`, `dns-lookup`, `tcp-connect`.
- **Three simulations, each with checkpoints, what-ifs and variant-specific narration:**
  - `tcp-handshake`: a TCP connection from start to finish; what-ifs for ARP already done and a stopped service (RST);
  - `dns-resolution`: from the root down; what-ifs for a resolver that already has the answer, one that already knows .com, and NXDOMAIN;
  - `nat-pat`: two PCs behind one public IP with a port clash; what-ifs for normal ephemeral ports, unsolicited inbound, and a static port forward that exposes RDP.
- **Checkpoints can be scoped to variants** (`variants` / `exceptVariants`), like narration.
- **Integrity test across every scenario and variant** (`tests/unit/scenarios.test.ts`).

### Changed

- **Folded routine lookups into transmit steps.** After the first packet of a conversation, hosts no longer show a separate route-decision step and ARP-cache-hit step; they appear in the transmit step's explanation. Routers do the same for ARP hits on TCP/UDP traffic. ARP that actually has to be resolved is still shown in full.
- **Switch MAC "refresh" events** (MAC already known on the ingress port) are folded into the forward or flood step. The ARP scenario is 20 steps instead of 22.
- **Host IP output** moved to `devices/host-ip.ts`; transport and applications live in `devices/host-apps.ts`.
- **TLS** moved from milestone 3.3 to 3.4, where it belongs inside the web request journey.

### Added — Phase 3, milestone 3.2: IPv4 addressing and subnetting

- **Address planning in the engine** (`engine/addressing/plan.ts`):
  - splitting a network into equal subnets;
  - the smallest prefix that fits a host count;
  - VLSM allocation (largest first, aligned, with leftover free blocks);
  - free-space decomposition into aligned CIDR blocks;
  - route summarisation, reporting whether the summary is exact and how many extra addresses it covers.
- **Subnetting drill generator** (`engine/addressing/drill.ts`): eight question types at three difficulty levels. Every question has a worked block-size ("magic number") solution, and answers are checked by the engine.
- **Interactive tools for lessons:** subnet explorer (bit-level view with clickable address bits, derived values, address type), binary octet, subnet splitter, VLSM planner (with an address-space map), and summary route finder (shows the shared leading bits).
- **Subnetting drill page** at `/practice/subnetting`, linked from Practice.
- **Module 03, six lessons**, each with a knowledge check: _Binary for networking_; _IPv4 addresses, subnet masks and CIDR_; _Private, public and special addresses_ (with consultant lens); _Subnetting step by step_ (with consultant lens); _VLSM design_ (with consultant lens); _Route summarisation_ (with a BGP-hijack security note).
- **Glossary:** 12 new terms (APIPA, broadcast address, CGNAT, CIDR, loopback, NAT, network address, octet, private address, route summarisation, VLSM, wildcard mask).
- **Internal links in lessons** go through the router, so they work under the GitHub Pages base path.

### Changed

- **Module 03 topics** are now six lessons instead of eight. "Network and host portions" and "CIDR notation" are merged into one lesson, and "The default gateway" is covered in Module 05 (_Local vs remote delivery_).

### Added — Phase 3, milestone 3.1: routing

- **Router behaviour** (`engine/devices/router.ts`), modelled on Cisco IOS:
  - connected and local routes created from interface addresses; static routes installed only when the next hop resolves;
  - longest prefix match, then administrative distance, then metric;
  - TTL check and decrement (ICMP Time Exceeded at TTL ≤ 1);
  - no route → ICMP Destination Unreachable (net unreachable);
  - re-framing with new source and destination MACs on each hop;
  - answers pings to its own addresses (TTL 255);
  - ICMP errors carry the original IP header plus 8 bytes, and are never sent about other ICMP errors.
- **Routing module** (`engine/behaviours/routing.ts`): routing-table construction, lookup with an explanation of why a route won, and IOS-style route descriptions. Floating static routes are supported via the AD setting.
- **Host:**
  - Windows-style ping timeout (4 s, "Request timed out.");
  - ICMP errors reported as Windows does ("TTL expired in transit.", "Destination net unreachable.");
  - TTL-based hop estimate in the reply explanation.
- **ICMP error dissection** in the packet inspector (unused field, original datagram); `ipv4Bytes()` encoder.
- **Scenario `remote-delivery`:** PC-A pings SRV1 across R1, in 40 steps. It has 4 prediction checkpoints, 4 what-if variants (warm caches, server without a gateway, wrong gateway on PC-A, no route on R1) and variant-specific narration.
- **Narration can target variants** (`variants` / `exceptVariants`), so the teaching text is accurate in every what-if.
- **Router view in the device tables:** `show ip interface brief`, `show ip route` (with gateway of last resort) and `show ip arp`. The diagram shows each router interface's address.
- **Lesson _Local vs remote delivery_ (Module 05):** the local-vs-remote decision, the default gateway, MAC-versus-IP rewriting, inside the router, a table for reading ping results, OS commands, a consultant lens on routed-but-unfiltered segmentation, and an 11-question check.
- **Glossary:** router, routing table, next hop, longest prefix match, administrative distance, default route.

### Changed

- Shared ARP, NIC filter and transmit logic moved from `devices/host.ts` into `engine/behaviours/ip-node.ts`, used by both hosts and routers. ARP behaviour is unchanged, and all existing tests pass without modification.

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
