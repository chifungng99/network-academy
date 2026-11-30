# Architecture

## The core idea

```
Scenario definition ─▶ ENGINE (pure TS, deterministic) ─▶ Trace (steps + immutable state snapshots)
                                                                │
        ┌───────────────┬───────────────┬──────────────┬────────┴──────┬──────────────┐
        ▼               ▼               ▼              ▼               ▼              ▼
   Topology view   Sequence view   Packet list   Packet inspector  Device tables  Step panel
```

The engine decides what happens, and the UI only renders the trace. Nothing in the UI computes network behaviour.

That rule keeps the animations, the packet list, the device tables and the explanations consistent with each other, and it lets us test behaviour without rendering anything.

## Layers and boundaries

| Folder            | Responsibility                                                                                                                     | May import                                                           |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `src/engine/`     | Network simulation: addressing, PDUs, serialisation and dissection, simulator, device behaviours, scenario runner, trace utilities | Nothing outside `engine/` (enforced by `tests/unit/content.test.ts`) |
| `src/scenarios/`  | Scenario definitions and reusable topology presets                                                                                 | `@/engine`                                                           |
| `src/content/`    | Curriculum, MDX lessons, question banks, glossary, objectives, schemas                                                             | Data only (plus Zod schemas)                                         |
| `src/state/`      | Progress, mastery rules (pure functions) and settings                                                                              | —                                                                    |
| `src/components/` | Reusable UI: `diagram/`, `simulation/`, `learning/`, `assessment/`, `ui/`                                                          | All of the above                                                     |
| `src/features/`   | Pages                                                                                                                              | All of the above                                                     |

## Engine

### Data model

- **`Topology`**: `devices` (with interfaces, MAC and IP addresses, gateway, diagram position) and `links` (port to port). This is static configuration.
- **`WorldState`**: runtime state per device: host ARP cache, pending queue, console output; switch MAC table. **It is immutable.** Each change produces a new object, so every trace step can keep a reference to the world as it was.
- **PDUs** are nested plain objects (`EthernetFrame → ArpPacket | Ipv4Packet → IcmpMessage | UdpDatagram`). `dissectFrame()` turns them into real bytes plus a field list.

### Execution

`simulate(topology, { actions, initial, seed, behaviours })` runs a discrete-event loop:

1. The queue holds `arrive`, `action` and `timer` events, ordered by time, then by insertion order.
2. Each event is handed to the receiving device's **behaviour** (`hostBehaviour`, `switchBehaviour`).
3. Behaviours call `ctx.setState`, `ctx.send` (which schedules an arrival at the far end of the link), `ctx.schedule` (timers) and `ctx.step` (records a trace step).

Each **trace step** records:

- the device, the step kind and the OSI layer it worked at;
- an engine-generated summary;
- the frame involved;
- the transmissions it put on links;
- a **decision** (a machine-readable rule plus a human explanation);
- the **state changes** it made;
- a snapshot of the world afterwards.

### Determinism

Values that are random in real life come from a seeded generator, so the same scenario always produces the same trace. This applies to IP IDs today, and will apply to ephemeral ports and TCP initial sequence numbers. The inspector marks such values with an _e.g._ badge.

### Behaviour modules (as of 4.21)

| File                      | Role                                                                                                                                               |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `behaviours/ip-node.ts`   | Shared by hosts and routers: the NIC filter, ARP (RFC 826), queueing and retries, framing and transmit                                             |
| `behaviours/routing.ts`   | IPv4 routing table: connected/local, static (recursive, exit-interface, floating), pre-learned routes; best-AD installation; longest-prefix lookup |
| `behaviours/routing6.ts`  | IPv6 routing table: connected prefixes and static routes (link-local next hops); lookup                                                            |
| `behaviours/acl.ts`       | IPv4 access lists: standard/extended matching with wildcards, first match and implicit deny, hit counts, the check step                            |
| `behaviours/firewall.ts`  | Stateful zone-based firewall: zones, zone-pair inspect/pass/drop rules, the session table, replies matched to sessions                             |
| `behaviours/nat.ts`       | NAT: static one-to-one, dynamic pools, PAT on a pool or the outside interface, port forwards (inbound before routing, outbound after)              |
| `devices/host-ip.ts`      | Host IP output: the local-vs-remote decision                                                                                                       |
| `behaviours/ipv6-node.ts` | IPv6 shared by hosts and routers: addresses and states, multicast groups, neighbor cache, NS/NA resolution, DAD                                    |
| `devices/host-ipv6.ts`    | IPv6 on hosts: link-local start-up, RS/RA, SLAAC, ping -6, rogue RA                                                                                |
| `devices/router-ipv6.ts`  | IPv6 on routers: RA replies, own pings, forwarding with connected and static routes                                                                |
| `devices/host-apps.ts`    | TCP state machine, UDP, DNS (stub, recursive, authoritative), HTTP, TLS 1.3 and QUIC (structural)                                                  |
| `devices/host.ts`         | Host entry point: actions, ping, ICMP, dispatch to TCP/UDP                                                                                         |
| `devices/router.ts`       | Forwarding, TTL, ICMP errors, NAT hooks, the router's own traffic                                                                                  |
| `devices/switch.ts`       | Learning per VLAN, flooding, forwarding, filtering; access/trunk ports, 802.1Q push/pop, port security                                             |
| `devices/stp.ts`          | Spanning tree: BPDUs, root election, port roles and states, PortFast, BPDU guard, root guard                                                       |
| `devices/ospf.ts`         | OSPFv2: Hellos and neighbour states, DR/BDR election, database exchange, flooding, Router/Network LSAs, SPF                                        |
| `devices/hsrp.ts`         | HSRPv1: virtual IP/MAC, Hellos, Active/Standby election, preempt, failover on hold-timer expiry                                                    |
| `devices/tcp-transfer.ts` | Bulk TCP: flow control (receive window), congestion control (slow start, congestion avoidance), duplicate ACKs, fast retransmit, RTO               |
| `devices/l2-security.ts`  | ARP spoofing and man-in-the-middle forwarding; DHCP snooping bindings; Dynamic ARP Inspection                                                      |
| `devices/ipsec.ts`        | Site-to-site IPsec: interesting traffic, IKEv2 (IKE_SA_INIT, IKE_AUTH, failures), ESP tunnel-mode encapsulation and decapsulation                  |
| `devices/monitoring.ts`   | Port scanning; SPAN copies; the IDS sensor (scan and ARP-baseline rules, alerts as syslog); NetFlow v9 caches and export                           |
| `devices/automation.ts`   | Configuration management: running-config facts, Ansible-style runs (check mode, diff, idempotence) and manual changes                              |
| `devices/dhcp.ts`         | DHCP client (DORA, retries, APIPA), server (scopes, reservations, leases), relay (giaddr), snooping                                                |
| `devices/traceroute.ts`   | Windows-style tracert: probes with increasing TTL, Time Exceeded, unreachables, timeouts and the hop limit                                         |
| `devices/logging.ts`      | Router logging (buffer, syslog to a host by trap level), SNMPv2c linkDown traps, and the `nms` service that receives them                          |

**Subinterfaces** (router-on-a-stick) are handled in the simulator core, not in a behaviour: an interface with a `parent` sends on the parent's link with an 802.1Q tag for its `vlan` (unless it is the native VLAN), and a frame arriving on a parent port is delivered to the subinterface matching its tag, with the tag removed. Behaviours never see the parent port.

**Run-time configuration:** `simulate()` works on a deep copy of the topology, and `ctx.configure()` lets a behaviour change a device's addresses, gateway or DNS server during the run (a DHCP client receiving its lease). The trace keeps the original topology; learned values live in device state.

**Loss injection:** a link's `dropTcpData` lists which TCP data segments crossing it are lost; the simulator records a `link-loss` step where the frame would have arrived.

**Periodic protocols** (HSRP Hellos) would keep the event queue busy for ever, so a scenario sets `untilMs` and the simulator ignores later events.

**Link failures:** a `link-down` action (any device) cuts a link in the simulator — nothing crosses it afterwards — and delivers a `link-down` timer to both ends, so behaviours can react (routers drop connected routes and OSPF neighbours).

**Spanning tree** runs inside the switch behaviour: an `stp-start` timer (scheduled by the simulator for every switch with `stp` set) starts it, BPDUs are handed to `receiveBpdu`, and `portLearns`/`portForwards` gate data frames. **Step limit:** `simulate` normally throws at `maxSteps` (an authoring error), but with `onStepLimit: 'stop'` (scenario `stopAtLimit`) it records a final `sim-limit` step — how a deliberate loop is shown.

**Readability rule for traces.** The first packet of a conversation shows every step: route decision, ARP lookup, transmit. Later packets fold routine cache hits into the transmit step's explanation (`quiet` mode in `sendIp`/`resolveAndSend`). Switch MAC refreshes are folded into the forward step. ARP that actually has to be resolved is always shown.

### Adding a device type

1. Add its runtime state to `core/types.ts`.
2. Initialise it in `buildInitialState`.
3. Write a `DeviceBehaviour` in `devices/`.
4. Register it in `defaultBehaviours` (`scenario.ts`).
5. Add unit tests that assert the exact step sequence.

## Scenarios

Each `defineScenario({...})` declares:

- the topology, user actions and starting state;
- **assumptions**, shown in the UI;
- **narration** bound by `StepMatcher` (`{ kind, device, pdu, rule, nth }`);
- **checkpoints**, whose correct answer is a function of the actual step (and, for diagnosis questions, of the whole trace) (they can be scoped with `variants`/`exceptVariants` when a question's premise only holds in some runs);
- **variants**, which patch the starting state or the topology.

The integrity tests require every narration entry and every checkpoint to match a step, so a change in engine behaviour cannot silently leave the teaching text describing something that no longer happens.

## Playback

`PlaybackController` (`components/simulation/playback.ts`) is a framework-agnostic store driven by one `requestAnimationFrame` clock. Components read it through `useSyncExternalStore` selectors.

- **State:** `index` (−1 is the intro), `progress` (0 → 1, the animation of the current step), `playing`, `speed`, `checkpoint`, `answered` and `completed`.
- **Checkpoint gating:** stepping or seeking into a step that has an unanswered checkpoint pauses on the question instead.
- **Key moments:** with `keyMoments` on, stepping and playing move between the "stops" (narrated steps, checkpoint steps and the last step) instead of every step. Skipped steps still happened: the snapshot at a stop already contains their effects, and the packet list shows their frames.
- **Layers view** (`LayersView.tsx`) is derived from the current step only:
  - `stepDirection`: down for a transmit, up for a receive, up-down for a switch forwarding;
  - `stepDepth`: switch 2, router 3, host up to the highest header present, capped by the frame's own headers, so an ARP frame never goes above Layer 2;
  - the step's animation progress walks through `layerSequence`.
  - It needs no engine support beyond the step's `layer`, `ingress`, `transmissions` and frame.
- **Stepping backwards** just moves the index. The snapshot is already stored, so nothing needs reversing.

## Content pipeline

- **Lessons** live at `src/content/modules/<module-id>/<topic-id>.mdx`.
  - Frontmatter is loaded eagerly through a custom `?frontmatter` import (`tooling/mdx-frontmatter-plugin.ts`). The plugin validates it with Zod **at build time** (invalid frontmatter fails the build) and emits it with defaults applied, so the app doesn't need Zod at start-up.
  - Lesson bodies are lazy-loaded.
- **Question banks** live at `<topic-id>.checks.ts`. Each is its own chunk, loaded on demand (`loadQuestions`, `useQuestionBanks` in `content/checks.ts`) and validated with Zod when it loads. Which topics have a bank (`hasQuestions`) is known up front without loading any questions, so the dashboard and status badges stay light.
- **The curriculum registry** (`curriculum.ts`) lists every module and topic. A topic becomes available when its MDX file exists.
- **Content integrity tests** check that every referenced simulation, objective and glossary term exists, that every `<Term>`, `<Simulation>` and `<KnowledgeCheck>` used in MDX resolves, that question answers are valid, and that each lesson has at least 8 questions.

## State and persistence

Zustand stores are persisted to `localStorage`:

- `network-academy:progress` (schema version 1, with a `migrate` hook for later versions);
- `network-academy:settings`.

Export and import go through JSON files. Mastery rules are pure functions in `state/mastery.ts`.

## Routing and deployment

React Router uses a browser router with the base path taken from `BASE_URL`. Routes are code-split; only the shell and the dashboard load up front.

**Start-up budget.** First load is the shell, the dashboard, the curriculum and lesson metadata: about 138 kB of JavaScript gzipped (after v0.5.0). The engine, scenarios, simulation workspace, MDX lesson bodies, question banks and Zod all load on demand. Before adding anything to a module the shell imports statically, check it doesn't pull one of those back in (`npx vite build` lists the chunks; `dist/index.html` shows what loads first).

GitHub Pages serves `404.html` (a copy of `index.html`) for deep links.

## Key decisions and trade-offs

| Decision                                                                    | Why                                                            | Trade-off                                                                                                                                                        |
| --------------------------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Custom SVG for guided simulations (no React Flow yet)                       | Full control over the visual grammar and packet paths; light   | React Flow arrives with the sandbox in Phase 3, so there will be two diagram layers sharing one set of device components                                         |
| Own `requestAnimationFrame` playback clock rather than an animation library | One time source makes scrubbing and stepping backwards trivial | Easing and other animation polish are hand-written                                                                                                               |
| TypeScript 7                                                                | Current release; very fast type checking                       | Some tools that use the TS compiler API (e.g. typescript-eslint) may lag, so ESLint is deferred and Prettier, strict TypeScript and boundary tests cover for now |
| Windows 11 host model                                                       | The most common client in enterprise environments              | Linux and macOS differences (TTL 64, 56-byte ping, cache timers) are noted in the content; per-OS variants can come later                                        |

## Assessments and module status

- `state/assessment.ts` (pure):
  - `drawAssessment(banks, seed)`: equal questions per topic, about 20 in total and at least 2 per topic, shuffled with a seeded generator;
  - `gradeAssessment`: overall score and per-topic scores; passes at 80% overall with no topic below 60%;
  - `moduleStatus`: derives module status from topic statuses and attempts.
- `lib/module-status.ts` connects this to the curriculum. A module with unpublished lessons is capped at "passed so far".
- Attempts are stored in progress schema v2. `migrateProgress` upgrades v1.

## Labs

- `content/labs/*.mdx` with `labFrontmatter` (schema.ts), loaded like lessons: frontmatter eagerly, bodies code-split.
- Lab pages reuse the lesson MDX components.
- Completion is self-reported (`progress.labs`), because labs happen in external tools.

## Sandbox

- `features/sandbox/sandbox-model.ts` (pure):
  - the learner's model (hosts, switches, links);
  - validation and cabling rules;
  - `toTopology`: assigns ports in cabling order, generates fictional MACs, and scales positions into the 800×460 diagram;
  - `pingScenario`;
  - v2 (4.3): per-port `PortSetting` (access VLAN or trunk with allowed and native VLANs), applied in `toTopology` and checked by `validate`.
- `SandboxPage.tsx` uses React Flow only as the editing frame. React Flow's node objects are the source of truth (they carry its measured sizes), and the model is derived from them.
- Runs go through the normal `SimulationWorkspace`, via its `scenario` prop.
- React Flow is pinned to 12.12.1. v13 was a week old at the time of writing.
