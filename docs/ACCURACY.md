# Accuracy log

Every deliberate simplification in the simulations, why it was made, and how it is disclosed to learners. Review this file when changing the engine or content.

## Engine-wide

| Simplification                                                   | Real behaviour                          | Why acceptable                                                      | Disclosed in                   |
| ---------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------- | ------------------------------ |
| Timing is illustrative (link delay 0.05 ms, no processing delay) | Microseconds on a LAN, varies with load | Animation speed is for comprehension; real latency is never implied | Scenario assumptions           |
| One NIC per host                                                 | Hosts can be multi-homed                | Not needed until routing modules                                    | —                              |
| Values that would be random (IP ID, etc.) are seeded             | Random or OS-specific                   | Makes traces deterministic and testable                             | _e.g._ badges in the inspector |
| The preamble and SFD are not shown in bytes                      | Sent on the wire, consumed by the PHY   | Never visible in captures                                           | Inspector footnote             |
| The FCS is shown                                                 | Usually stripped before capture         | Teaching completeness                                               | FCS field meaning text         |

## Hosts (`devices/host.ts`)

| Simplification                                                                       | Real behaviour                                                                             | Disclosed in                                               |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| Windows 11 model (TTL 128, 32-byte ping data, identifier 1)                          | Linux and macOS: TTL 64, 56 bytes plus a timestamp                                         | Scenario assumptions; ICMP data field meaning; lesson text |
| ARP: 3 attempts, 1 s apart, then "Destination host unreachable" from the host itself | Timings vary by OS and version                                                             | Scenario assumptions; lesson experiment answer 3           |
| ARP cache entries never expire within a scenario                                     | Windows and Linux: reachable for 15–45 s randomised, then re-confirmed; Cisco IOS: 4 hours | `ProductionNote` in the ARP lesson                         |
| Strict RFC 826 receive logic (a non-target only updates an existing entry)           | Some OSes also learn from other ARP traffic or from gratuitous ARP                         | `ProductionNote`; PC-C checkpoint explanation              |

## Switches (`devices/switch.ts`)

| Simplification                          | Real behaviour                                                                | Disclosed in                                    |
| --------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------- |
| No MAC aging timer within a scenario    | Default 300 s on Cisco                                                        | To be added to the switching lesson (Module 07) |
| No STP                                  | STP or RSTP normally runs and briefly delays new ports unless PortFast is set | Module 08 will model it                         |
| Multicast flooded (no IGMP snooping)    | Often constrained by IGMP snooping                                            | Engine decision text                            |
| Access ports only                       | Trunks, 802.1Q                                                                | Module 07                                       |
| Unconnected ports shown as `notconnect` | Matches IOS                                                                   | —                                               |

## Routers (`devices/router.ts`)

| Simplification                                                                 | Real behaviour                                                              | Disclosed in                            |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------- | --------------------------------------- |
| No ICMP rate limiting; unreachables are always sent                            | IOS rate-limits ICMP errors and may have `no ip unreachables` configured    | Local-vs-remote lesson `ProductionNote` |
| An ICMP error's source is the ingress interface address                        | Implementations vary (IOS typically uses the interface the error leaves by) | — (not observable in current scenarios) |
| ARP failure on the exit interface drops silently                               | Matches IOS (incomplete ARP entry; packets dropped)                         | Router ARP-failed step explanation      |
| One route per prefix and AD is used; no ECMP load-balancing                    | Equal-cost routes are load-shared                                           | To be covered in Module 09              |
| Routes never change during a scenario (no interface flaps, no dynamic routing) | Routes appear and disappear with link state and routing protocols           | Module 10                               |

## Host ping (`devices/host.ts`)

| Simplification                                       | Real behaviour                              | Disclosed in         |
| ---------------------------------------------------- | ------------------------------------------- | -------------------- |
| A 4 s timeout per echo; output strings match Windows | Linux and macOS formats and timeouts differ | Scenario assumptions |
| Replies are matched by sequence number only          | The identifier is matched too               | —                    |

## Subnetting tools (`engine/addressing/plan.ts`, `drill.ts`)

| Simplification                                                                     | Real behaviour                                                      | Disclosed in                                |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------- |
| "Prefix for N hosts" and VLSM sizing use the classic 2ʰ − 2 rule, so 2 hosts → /30 | /31 is also valid on point-to-point links (RFC 3021)                | VLSM lesson; addresses lesson               |
| Drill addresses are drawn from private-looking ranges                              | Real subnetting applies equally to public space                     | —                                           |
| VLSM allocates strictly largest-first from the start of the block                  | Real plans often leave deliberate gaps for growth and summarisation | VLSM lesson, "Planning like a professional" |
