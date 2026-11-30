# Design system

Tokens live in `src/styles/index.css` (CSS variables, exposed to Tailwind via `@theme inline`). The default theme is dark, with a light alternative; the theme is set on `<html data-theme>`.

## Visual identity: Direction A, "Patch Panel" (chosen 30 Nov 2026)

Chosen in redesign step R1 from three directions (Patch Panel, Blueprint, Signal; design canvas linked in HANDOVER). The interface borrows from rack hardware:

- **Graphite surfaces** in dark mode (`--canvas` #0d1117 up to `--surface-3`), each step a little lighter, with soft elevation (`shadow-1` to `shadow-3`) to separate layers instead of borders alone.
- **Amber link light** (`--accent`) for primary actions and "you are here". **Green** (`--ok`) for done, like a link that's up. Status dots in `StatusPill` glow when active.
- **Cable-tag labels:** panel headings and tags in JetBrains Mono capitals with letter-spacing.
- **Links** have their own colour (`--link`, light blue in dark, blueprint blue in light), so they never read as actions or as Layer 2.
- **Light theme** from Direction B, "Blueprint": paper (`--canvas` #f4f7fb) and ink (`--text` #142640), with amber deepened for contrast.
- **Rewards** come from Direction C, "Signal" (progress rings, streak, unlock bar, guided mode): redesign steps R3 and R5.

Amber means two things by design: in a diagram it is Layer 2; in the interface around it, it is the primary action and the current position. Diagrams always show their layer key, and interface amber never appears inside the topology canvas.

## Scales

| Scale     | Values                                                                                                | Rule                                                                                                                                        |
| --------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Type      | `text-2xs` 12 px · `xs` 13 · `sm` 15 · `base` 16 · `lg` 19 · `xl` 22 · `2xl` 28 · `3xl` 36 · `4xl` 44 | 12 px is the minimum anywhere in the interface (SVG diagram labels excepted, as they scale with the diagram). Running UI text is `text-sm`. |
| Radius    | `rounded-sm` 4 px · `rounded-md` 8 · `rounded-lg` 12                                                  | sm for chips and tags, md for buttons and inputs, lg for panels and cards.                                                                  |
| Elevation | `shadow-1` · `shadow-2` · `shadow-3`                                                                  | 1 for panels at rest, 2 for hover and raised cards, 3 for overlays and menus.                                                               |

Every text colour passes WCAG AA (4.5:1) on every surface in both themes; the lowest pair is 4.89:1. Re-check with the script in HANDOVER's R2 notes when a token changes.

## Principles

1. **Diagrams first.** The simulation gets the most space.
2. **Every animation means something.** If something moves, a network event happened.
3. **One visual grammar.** A colour or shape means the same thing in every module.
4. **Accessible.** WCAG 2.2 AA contrast; colour is never the only signal; everything works by keyboard; `prefers-reduced-motion` replaces gliding with jumps.

## Network visual grammar

| Meaning                           | Encoding                                                                                                                |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Layer 1 physical                  | `--l1` slate                                                                                                            |
| Layer 2 data link (Ethernet, ARP) | `--l2` amber                                                                                                            |
| Layer 3 network (IP, ICMP)        | `--l3` blue                                                                                                             |
| Layer 4 transport (TCP, UDP)      | `--l4` green                                                                                                            |
| Layers 5–7 application            | `--l7` violet                                                                                                           |
| Security wrapper (TLS, ESP)       | `--sec` rose                                                                                                            |
| PDU on a link                     | Rounded chip coloured by the highest layer it carries, with an amber notch on the left. Everything on a link is a frame |
| Broadcast                         | Double dashed outline around the chip, plus a pulse ring at the flooding switch                                         |
| Flooded unknown unicast           | Dashed chip outline                                                                                                     |
| Unicast                           | Solid outline                                                                                                           |
| Current device                    | Ring in the colour of the layer the device is working at in this step                                                   |
| Dropped or discarded              | Hollow red ✕ badge                                                                                                      |
| Success                           | Green ✓ badge                                                                                                           |
| Link down / port down             | Red dashed link, red port label                                                                                         |
| Changed table row                 | `--changed` background, plus a _new_, _changed_ or _refreshed_ tag                                                      |

Planned additions: control-plane messages as diamonds on a toggleable overlay; logical relationships (sessions, tunnels, adjacencies) as dashed arcs.

## Typography

- **Space Grotesk Variable** for headings (`h1`–`h3`, `font-display`).
- **Inter Variable** for the UI and lesson text.
- **JetBrains Mono Variable** for addresses, hex, command output and cable-tag labels.

All three are self-hosted through Fontsource.

## Components

| Group                                          | Components                                                                                                                  |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| UI primitives (`components/ui/primitives.tsx`) | `Button`, `Panel`, `Tabs`, `LayerBadge`, `StatusPill`, `Tag`                                                                |
| Diagram                                        | `TopologyCanvas`, `DeviceIcon` (original schematic icons: host, switch, router, server)                                     |
| Simulation                                     | `SimulationWorkspace`, `AnimationControls`, `StepPanel`, `PacketList`, `PacketInspector`, `DeviceInspector`, `SequenceView` |
| Lesson blocks                                  | `Callout`, `Deeper`, `ProductionNote`, `ConsultantLens`, `Term`                                                             |
