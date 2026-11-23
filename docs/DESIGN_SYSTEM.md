# Design system

Tokens live in `src/styles/index.css` (CSS variables, exposed to Tailwind via `@theme inline`). The default theme is dark, with a light alternative; the theme is set on `<html data-theme>`.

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

- **Inter Variable** for the UI.
- **JetBrains Mono Variable** for addresses, hex and command output.

Both are self-hosted through Fontsource.

## Components

| Group                                          | Components                                                                                                                  |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| UI primitives (`components/ui/primitives.tsx`) | `Button`, `Panel`, `Tabs`, `LayerBadge`, `StatusPill`, `Tag`                                                                |
| Diagram                                        | `TopologyCanvas`, `DeviceIcon` (original schematic icons: host, switch, router, server)                                     |
| Simulation                                     | `SimulationWorkspace`, `AnimationControls`, `StepPanel`, `PacketList`, `PacketInspector`, `DeviceInspector`, `SequenceView` |
| Lesson blocks                                  | `Callout`, `Deeper`, `ProductionNote`, `ConsultantLens`, `Term`                                                             |
