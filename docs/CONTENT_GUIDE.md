# Content guide

How to write lessons, questions, glossary entries and simulation scenarios.

## Principles

1. **Accuracy beats polish.** Cite a primary source (RFC, IEEE, vendor documentation, official exam objectives) for every lesson. When the simulation simplifies something, say so in a `<ProductionNote>` and in [ACCURACY.md](ACCURACY.md).
2. **Explain from first principles.** Spell out every acronym the first time it appears, and wrap terms in `<Term id="…">`.
3. **Problem before solution.** Start with why the technology exists and what broke before it.
4. **The simulation is the centrepiece.** Prose sets it up and points out what to notice; it does not replace it.
5. **Predict before you see.** Add checkpoints at the moments where beginners usually guess wrong.
6. **Write original questions.** Never use or paraphrase real exam questions.
7. **Use documentation addresses.** For public IPs use 192.0.2.0/24, 198.51.100.0/24 or 203.0.113.0/24 (RFC 5737), 2001:db8::/32 (RFC 3849), and AS numbers 64496–64511 (RFC 5398). Use RFC 1918 ranges for private networks, and fictional MAC addresses.
8. **No em dashes.** Use a colon, a comma, parentheses or a full stop instead. En dashes are fine in number ranges (0–8, 224–239). A unit test fails if an em dash appears anywhere in `src/`.

## Lesson anatomy

`src/content/modules/<module-id>/<topic-id>.mdx`. The topic must exist in `src/content/curriculum.ts`.

```mdx
---
title: ARP on a local network
summary: One sentence.
estMinutes: 30
objectives: [ccna2:2.4, np009:1.1] # must exist in src/content/objectives
simulations: [arp-local] # required to reach "practised"
glossary: [arp, mac-address]
sources:
  - title: 'RFC 826 — An Ethernet Address Resolution Protocol'
    url: 'https://www.rfc-editor.org/rfc/rfc826'
lastReviewed: '2026-11-23'
---

# Title

## Why X exists

## How X works

## See it: the simulation

<Simulation id="arp-local" topic="05-ethernet-arp/arp" />
## Do it: what-if experiments ## On your own machine ## Security
<ConsultantLens> … </ConsultantLens>
## Check your understanding
<KnowledgeCheck topic="05-ethernet-arp/arp" />
## Key takeaways
```

Components you can use without importing them:

| Component                                       | Use                                                                                                                                       |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `<Term id="…">text</Term>`                      | Glossary hover card. The id must exist in `glossary/terms.ts`                                                                             |
| `<Callout type="info\|key\|warning" title="…">` | Key point or caution                                                                                                                      |
| `<Deeper title="…">`                            | Collapsed optional depth, or answers to experiments                                                                                       |
| `<ProductionNote>`                              | Where real-world behaviour differs from the simulation                                                                                    |
| `<ConsultantLens>`                              | Seven `###` sections: what to understand, evidence to request, questions to ask, risks, frameworks, what good looks like, typical finding |
| `<Simulation id="…" topic="…">`                 | Embeds a scenario; `topic` records completion                                                                                             |
| `<KnowledgeCheck topic="…">`                    | The topic's question bank                                                                                                                 |

## Question banks

`<topic-id>.checks.ts` exports `questions: QuestionInput[]`. The types are `single`, `multi`, `input` (with an `accept` list) and `order`.

Each question has:

- `tags`, used for weak-area analysis;
- `objectives`, optional;
- an `explanation` that covers why the answer is right and the common misconception;
- for options, an optional `why` explaining that option.

Each lesson needs at least 8 questions; aim for 10–12. Mix recall, application ("which IP does it ARP for?"), troubleshooting and consulting scenarios.

## Scenarios

`src/scenarios/<id>.ts`, registered in `src/scenarios/index.ts`. See `arp-local.ts` for the reference example.

1. **Topology:** reuse a preset in `scenarios/topologies/` where possible. Learners build familiarity with recurring networks.
2. **Actions:** what the user does, e.g. `{ at: 0, device: 'PC-A', action: { type: 'ping', to: '…' } }`.
3. **Assumptions:** everything a sceptical network engineer would ask about: operating system, cache state, timers, what is simplified.
4. **Narration:** bind to steps with matchers (`{ kind, device, pdu, rule, nth }`), never by step number. Write the title as the event, and the body as why it matters.
5. **Checkpoints:** `answer: (step) => optionId` derives the correct answer from the engine step itself.
6. **Variants:** what-ifs that change one thing.
7. **Tests:** add `<id>.test.ts` asserting the exact step sequence, the final tables, each variant's key behaviour, and the integrity of narration and checkpoints. Use `arp-local.test.ts` as the template.

## Review checklist

- [ ] Sources cited; `lastReviewed` updated.
- [ ] Every acronym expanded on first use; terms linked.
- [ ] No em dashes (colons, commas, parentheses or full stops instead).
- [ ] Simulation assumptions listed; simplifications in `ACCURACY.md`.
- [ ] Narration and checkpoint integrity tests pass.
- [ ] At least 8 original questions with explanations.
- [ ] Consultant lens where relevant, with framework references checked against the current framework versions.
- [ ] `npm test` and `npm run test:e2e` pass; checked at phone width.
