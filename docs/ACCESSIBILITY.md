# Accessibility

Network Academy aims for WCAG 2.1 AA. This file records what's checked automatically, what was audited by hand, and a short VoiceOver checklist anyone can run.

## Checked automatically

- **axe (WCAG 2.1 A/AA)** on the main pages and a sample of about 90 pages across the course: lessons from most modules, most simulations, labs, casebook cases, the Certification page, an open assessment and a mock exam (`tests/e2e/accessibility.spec.ts`). It runs in Chromium on every pull request and in WebKit and Firefox on release pull requests.
- **What a screen reader hears when moving around** (`tests/e2e/screen-reader.spec.ts`): each page's title, focus moving to the new page's heading after in-app navigation, and the prediction feedback read with "Show me".
- **Lint rules** for JSX accessibility (`npm run lint`, oxlint's jsx-a11y plugin).

## Screen-reader audit (milestone 7.2, December 2026)

The accessibility tree (what VoiceOver walks) was reviewed for the dashboard, a lesson with its simulation, the Practice, Certification and Progress pages, and a prediction checkpoint. Fixed:

- **Every page was titled "Network Academy".** Titles now follow the page's heading ("ARP on a local network · Network Academy"), so VoiceOver, tabs and history name each page (WCAG 2.4.2).
- **Moving between pages was silent.** After an in-app navigation, focus now moves to the new page's heading, so it's announced. It doesn't happen on first load, and `#section` links still land on their section.
- **The simulation's label was ignored.** Its keyboard area was a plain element with a label ("Space to play, arrow keys to step"); it's now a labelled region, which VoiceOver announces and can jump to.
- **Prediction feedback wasn't read.** After answering, focus moves to "Show me"; it is now described by the feedback, so VoiceOver reads "Correct." or "Not quite." and the explanation.
- **Headings that ran together:** "1.0Network Infrastructure…" on the Certification page, and the inspector's tabs inside a heading ("Packet inspectorDevice tables"). The Progress page's headings now go H1 → H2.

Not changed, on purpose: scrollable panels are focusable (so keyboard users can scroll them, WCAG 2.1.1), and status messages use `role="status"`.

## VoiceOver checklist (about 20 minutes)

An automated audit can't tell whether the experience makes sense by ear. Run this on a Mac and on an iPhone, ideally after any big change to the simulation workspace or the assessments.

**Turn VoiceOver on.** Mac: Command–F5 (or Touch ID three times). iPhone: Settings → Accessibility → VoiceOver, or set the Accessibility Shortcut to a triple-click of the side button.

1. **Dashboard.** Open the rotor (Mac: VO–U; iPhone: rotate two fingers) and check that Headings and Landmarks list sensible items. The backup reminder, if shown, reads as "Back up your progress".
2. **Navigate.** Choose Learn in the sidebar. VoiceOver should announce the new page's heading.
3. **A lesson.** Open _ARP on a local network_. Move through headings; reach the simulation region; check its name includes "Space to play, arrow keys to step".
4. **A prediction.** Play the simulation to the first prediction, answer it, and check VoiceOver reads "Show me" together with "Correct."/"Not quite." and the explanation. Press it and carry on.
5. **Knowledge check.** Answer two questions and submit; the score and per-question feedback should be readable in order.
6. **Mock exam.** Start a quick mock exam. Check the timer is reachable but doesn't interrupt every second, the question navigator says which questions are answered or flagged, and leaving mid-exam reads the "Leave the mock exam?" dialog.
7. **Progress.** On the Progress page, export your progress and check the confirmation is read.

Note anything confusing (unlabelled buttons, things read twice, focus jumping somewhere unexpected) with the page and what happened.
