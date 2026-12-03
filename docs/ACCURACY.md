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

## Troubleshooting tickets (`scenarios/troubleshooting-tickets.ts`, `devices/host-apps.ts`)

| Simplification                                                                            | Real behaviour                                                                                            | Disclosed in         |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | -------------------- |
| A client gives up on its first ICMP unreachable for a SYN                                 | RFC 1122 treats some codes as soft errors; Linux aborts on most, Windows keeps retrying until its timeout | ACCURACY only        |
| SYN retransmissions and the client's final timeout aren't shown (tickets 1, 4 and 5)      | The client retransmits the SYN (or the DNS query) a few times, then reports a timeout                     | Scenario assumptions |
| A DNS query that can't leave the subnet (wrong gateway or mask) leaves the lookup pending | The stub resolver times out and the browser reports a DNS error                                           | Ticket narration     |
| One fault per ticket                                                                      | Real incidents often combine causes                                                                       | Lesson               |

## Tickets 7–10 and the Terminal view (`scenarios/troubleshooting-tickets-2.ts`, `core/simulator.ts`, `components/simulation/terminal.ts`)

| Simplification                                                                                                                                                                                                                                                           | Real behaviour                                                                                                                                                               | Disclosed in                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Duplex mismatch: which TCP segments are lost is scripted (`dropTcpData`); each loss on a mismatched link adds one late collision at the half-duplex end and one CRC error at the full-duplex end                                                                         | Losses happen when both ends transmit at once, so they depend on timing and load; counters also show runts, and the full-duplex side's counts usually exceed the half side's | Scenario assumptions                   |
| Duplex is a per-interface setting; auto-negotiation isn't modelled (the ticket sets the result: forced full on the PC, half on the switch)                                                                                                                               | A port on auto facing a forced port detects the speed but falls back to half duplex                                                                                          | Ticket narration                       |
| No CDP, so no `%CDP-4-NATIVE_VLAN_MISMATCH` messages; per-VLAN spanning tree doesn't block the inconsistent VLANs                                                                                                                                                        | Cisco switches log the mismatch, and PVST+ may block the port for the affected VLANs                                                                                         | Scenario assumptions, ticket narration |
| Windows DHCP gives up after three Discovers (0, 4 and 12 s) and takes an APIPA address at 28 s                                                                                                                                                                           | Timings vary by Windows version; the client keeps retrying in the background                                                                                                 | Scenario assumptions                   |
| Terminal view output is abbreviated: `show ip route`'s legend, `show ip interface` (first lines only), `ipconfig /all` (adapter section, no lease times), `show interfaces counters errors` (modelled columns only); OSPF route ages and ARP ages are rounded or omitted | Real commands print more fields                                                                                                                                              | A note under each command              |
| `show vlan brief` names VLANs `VLAN0010` and lists only VLANs the switch's ports use                                                                                                                                                                                     | Names come from the VLAN database; VLANs exist once created                                                                                                                  | ACCURACY only                          |

## Switches (`devices/switch.ts`)

| Simplification                          | Real behaviour                     | Disclosed in                 |
| --------------------------------------- | ---------------------------------- | ---------------------------- |
| No MAC aging timer within a scenario    | Default 300 s on Cisco             | MAC table lesson (Module 07) |
| Multicast flooded (no IGMP snooping)    | Often constrained by IGMP snooping | Engine decision text         |
| Unconnected ports shown as `notconnect` | Matches IOS                        | —                            |

## VLANs and port security (`devices/switch.ts`, `core/simulator.ts`)

| Simplification                                                             | Real behaviour                                                                | Disclosed in                |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------- |
| Port modes are static; no DTP negotiation                                  | Cisco ports may negotiate trunking with DTP (dynamic auto/desirable)          | Access and trunk lesson     |
| No VTP; VLANs exist wherever a port uses them                              | VLANs must be created on each switch (or propagated by VTP)                   | Scenario assumptions        |
| An access port accepts a frame tagged with its own VLAN and strips the tag | Behaviour varies by platform; this is what makes double tagging possible      | Double-tagging what-if text |
| No CDP, so native VLAN mismatches aren't logged                            | CDP logs `%CDP-4-NATIVE_VLAN_MISMATCH`                                        | 802.1Q lesson               |
| No voice VLAN on ports; no PCP/CoS values set                              | Phones tag voice with CoS 5 on an auxiliary VLAN                              | Voice VLAN lesson (prose)   |
| Port security: no aging of secure MACs and no errdisable recovery timer    | Secure MACs can age; `errdisable recovery` re-enables ports after an interval | Port security lesson        |
| Subinterfaces share the parent's MAC; no SVIs or Layer 3 switches yet      | Common on routers; SVIs on multilayer switches                                | Access and trunk lesson     |

## Spanning tree (`devices/stp.ts`)

| Simplification                                                                          | Real behaviour                                                                             | Disclosed in                   |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------ |
| One spanning-tree instance, shown as VLAN 1                                             | PVST+ and Rapid PVST+ run one instance per VLAN                                            | Scenario assumptions           |
| BPDUs only at start-up and when information changes; no hello timer or max-age aging    | The root (802.1D) or every switch (RSTP) sends BPDUs every 2 s; stale information ages out | Scenario assumptions           |
| RSTP proposal/agreement shown as a ~50 ms delay, without its own BPDUs or the sync step | Proposal and agreement BPDUs; the downstream switch syncs (blocks non-edge ports) first    | Engine step text; RSTP lesson  |
| No topology change notifications; MAC tables are not flushed                            | TCNs shorten MAC aging (802.1D) or flush entries (RSTP)                                    | ACCURACY only                  |
| Bridge MAC is the first port's MAC                                                      | Switches have a base MAC separate from port MACs                                           | ACCURACY only                  |
| Short (802.1D-1998) port costs                                                          | Many switches now default to long costs (802.1D-2004)                                      | STP lesson (both tables shown) |
| Hosts discard BPDUs without a trace step                                                | The NIC ignores the bridge group address                                                   | ACCURACY only                  |
| No loop guard, UDLD or link failures in the engine                                      | —                                                                                          | Lesson prose                   |

## EtherChannel explainer (`components/explainers/etherchannel.ts`)

| Simplification                                              | Real behaviour                                                                         | Disclosed in      |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------- |
| Hash = low 3 bits of the chosen fields (XOR) into 8 buckets | Platform-specific hashes, often over more fields (ports, VLAN)                         | Explainer caption |
| "on" facing an LACP/PAgP end is shown as "no bundle"        | The "on" side bundles anyway, risking loops; misconfiguration guard may err-disable it | Explainer text    |

## Routers (`devices/router.ts`)

| Simplification                                                                     | Real behaviour                                                           | Disclosed in                            |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------- |
| No ICMP rate limiting; unreachables are always sent                                | IOS rate-limits ICMP errors and may have `no ip unreachables` configured | Local-vs-remote lesson `ProductionNote` |
| An ICMP error is sourced from the interface it leaves by (RFC 1812 §4.3.2.4)       | Matches IOS; some platforms use the ingress interface or a loopback      | Traceroute step text and lesson         |
| ARP failure on the exit interface drops silently                                   | Matches IOS (incomplete ARP entry; packets dropped)                      | Router ARP-failed step explanation      |
| Equal-cost routes are all installed, but the first is always used                  | Equal-cost routes are load-shared (CEF per destination by default)       | Engine step text; LPM lesson            |
| Links fail only via a scripted `link-down` action; they never come back up         | Links flap and recover                                                   | Scenario assumptions                    |
| "Learned" OSPF/EIGRP/RIP/BGP routes are configured, not learned                    | Learned and aged by the protocol; shown with an age (e.g. 00:04:12)      | Scenario assumptions                    |
| Next-hop-only statics resolve recursively through any route, including the default | IOS (IPv4) behaves this way; NX-OS and IPv6 differ                       | Static-routes lesson; HANDOVER          |
| No proxy ARP on routers                                                            | IOS enables proxy ARP by default on many platforms; often disabled       | Exit-interface what-if text             |
| No Null0 routes, summary discard routes or object tracking                         | Common in production                                                     | —                                       |
| IPv6: no ICMPv6 Destination Unreachable or Time Exceeded                           | Routers send them                                                        | Engine step text                        |
| No SVIs / Layer 3 switches in the engine                                           | Multilayer switches route between SVIs in hardware                       | Inter-VLAN lesson (prose)               |

## OSPF (`devices/ospf.ts`)

| Simplification                                                         | Real behaviour                                                           | Disclosed in                    |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------- |
| Hellos only at start-up and when something changes                     | Every hello interval (10 s on Ethernet)                                  | Scenario assumptions            |
| No dead-interval expiry; failures are seen only as link-down           | A silent neighbour is declared down after the dead interval (40 s)       | Lesson text; HANDOVER           |
| ExStart and Exchange compressed into one Database Description each way | Empty DBDs negotiate master/slave first, then the master polls the slave | Scenario assumptions; step text |
| OSPF unicasts use the MAC learned from the neighbour's Hellos          | The router ARPs for the neighbour                                        | ACCURACY only                   |
| Every LS Update is acknowledged directly (unicast)                     | Delayed and multicast acknowledgements are common                        | ACCURACY only                   |
| LSAs never age, refresh or get flushed (MaxAge)                        | Refreshed every 30 min, flushed at 1 h or when withdrawn                 | Scenario assumptions            |
| Single area 0; no Type 3/4/5 LSAs; no authentication; OSPFv2 only      | Multi-area designs, external routes, authentication, OSPFv3              | Lessons (prose)                 |
| SPF runs 50 ms after a change                                          | SPF throttling (initial delay, hold and maximum wait)                    | Step text                       |
| Equal-cost routes installed; the first is used for forwarding          | Load-shared (CEF), up to 4 paths by default                              | Lesson text                     |

## DHCP (`devices/dhcp.ts`)

| Simplification                                                                                 | Real behaviour                                                 | Disclosed in                  |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------- |
| No ARP probe of the offered address before use                                                 | Clients probe (RFC 5227) and decline an address already in use | Scenario assumptions          |
| No renewal, rebinding or release within a scenario                                             | T1 (50 %) unicast renewal, T2 (87.5 %) broadcast rebinding     | Lesson text                   |
| Discover retries at 4 s and 12 s, then APIPA at 28 s                                           | Windows retries for about a minute before APIPA                | ACCURACY only                 |
| Replies unicast to the client's MAC (broadcast flag off)                                       | Some clients set the broadcast flag; servers then broadcast    | Scenario assumptions          |
| No option 82; snooping doesn't insert it                                                       | Cisco snooping inserts option 82 by default                    | Lesson (troubleshooting note) |
| Routers are relays only, not DHCP servers                                                      | IOS can be a DHCP server (`ip dhcp pool`)                      | Lesson (configuration shown)  |
| The DNS lessons reuse the existing DNS engine; NTP, DNSSEC and encrypted DNS are not simulated | —                                                              | Lessons                       |

## Traceroute (`devices/traceroute.ts`)

| Simplification                               | Real behaviour                                                           | Disclosed in         |
| -------------------------------------------- | ------------------------------------------------------------------------ | -------------------- |
| Windows-style ICMP probes only, one per hop  | tracert sends three per hop; Linux/IOS traceroute uses UDP to high ports | Scenario assumptions |
| Times printed as `<1 ms`                     | Real round-trip times per probe                                          | Scenario assumptions |
| No name lookups (as `tracert -d`)            | tracert resolves each hop's address by default                           | Scenario assumptions |
| `suppressTimeExceeded` models a filtered hop | Done with ACLs, firewalls or ICMP rate limiting                          | What-if text         |

## Syslog and SNMP (`devices/logging.ts`)

| Simplification                                                                          | Real behaviour                                                         | Disclosed in         |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------- |
| Only link-down events are logged (LINK-3, LINEPROTO-5, OSPF-5-ADJCHG)                   | IOS logs many events (configuration, ACL hits, restarts…)              | Lesson               |
| Classic BSD-style syslog (`<PRI>seq: timestamp: text`), facility local7, UDP            | Matches IOS defaults; RFC 5424 format and TLS transport are optional   | Lesson               |
| SNMPv2c linkDown traps only; no polling (Get/Set), no informs, no SNMPv3 on the wire    | Managers poll agents on UDP 161; v3 adds authentication and encryption | Lesson               |
| Minimal BER encoding of the trap PDU                                                    | Same structure; real agents add more varbinds (ifAlias, etc.)          | ACCURACY only        |
| Timestamps on an illustrative date; console logging and `terminal monitor` not modelled | Real clocks (NTP); logging to console and VTY sessions                 | Scenario assumptions |

## TCP bulk transfers (`devices/tcp-transfer.ts`)

| Simplification                                                        | Real behaviour                                                                       | Disclosed in                            |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------- |
| Every segment is acknowledged                                         | Delayed ACKs (typically every second segment or after up to 40–200 ms)               | Scenario assumptions                    |
| Reno-style congestion control; fast recovery without window inflation | Linux and Windows default to CUBIC (BBR is also common); NewReno/SACK-based recovery | Scenario assumptions; lesson            |
| No SACK, window scaling or timestamps                                 | Negotiated on almost every connection                                                | Scenario assumptions; lesson            |
| RTO fixed at 1 s initially, doubling; no RTT measurement              | RTO computed from smoothed RTT and variance (RFC 6298), minimum 200 ms on Linux      | Scenario assumptions; lesson            |
| No persist timer or zero-window probes                                | The sender probes a zero window periodically in case the update is lost              | Checkpoint explanation                  |
| cwnd keeps growing while the receiver's window is the limit           | RFC 7661 limits growth when the sender is not using its cwnd                         | ACCURACY only                           |
| Classic initial window of 1 segment by default                        | RFC 6928: about 10 segments                                                          | Scenario assumptions (what-if shows 10) |

## HSRP (`devices/hsrp.ts`)

| Simplification                                                      | Real behaviour                                                             | Disclosed in              |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------- |
| HSRPv1 only; one group per interface                                | HSRPv2 (224.0.0.102, more groups, IPv6); multiple groups                   | Lesson                    |
| Listen and Learn states folded into Speak                           | Init → Learn → Listen → Speak → Standby/Active                             | ACCURACY only             |
| Routed packets leave with the router's own MAC                      | Same in IOS (only the virtual MAC is used as a destination and for Hellos) | —                         |
| No interface tracking, no MD5 authentication, no resign on shutdown | Tracking lowers priority; a router shutting down sends Resign              | Lesson                    |
| VRRP and GLBP not simulated                                         | —                                                                          | Lesson (comparison table) |

## OSPFv3 and BGP

Taught in prose with IOS configuration and output; not simulated. The lessons say so.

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

## TCP (`devices/host-apps.ts`)

| Simplification                                                                       | Real behaviour                                               | Disclosed in                    |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------ | ------------------------------- |
| No packet loss, so no retransmission timers; no congestion control or window changes | Lost segments are re-sent; cwnd/ssthresh govern sending rate | Scenario assumptions            |
| The server ACKs the request together with its response (delayed ACK)                 | It may ACK separately first                                  | Scenario assumptions, narration |
| The client's ACK of the response is carried on its FIN                               | Often a separate ACK first                                   | Narration ("both are normal")   |
| TIME-WAIT is entered but its 2×MSL timer is not run                                  | The entry lasts 30 s–4 min                                   | Narration                       |
| Every segment fits in one MSS (small pages)                                          | Large responses are segmented                                | Narration                       |
| Window is a constant 64240                                                           | Advertised windows change and use window scaling             | —                               |

## DNS (`devices/host-apps.ts`)

| Simplification                                                               | Real behaviour                                          | Disclosed in              |
| ---------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------- |
| No name compression in the wire format                                       | Responses use compression pointers                      | —                         |
| A records only; no AAAA query in parallel; no CNAME chasing; no EDNS/DNSSEC  | Modern stubs ask for A and AAAA; resolvers chase CNAMEs | Scenario assumptions      |
| No negative caching                                                          | NXDOMAIN is cached (RFC 2308)                           | Resolver step explanation |
| Root and TLD servers on one documentation subnet with illustrative addresses | Anycast, worldwide, many hops                           | Scenario assumptions      |
| Cache TTLs do not count down within a scenario                               | They expire                                             | —                         |

## NAT (`behaviours/nat.ts`)

| Simplification                                                                           | Real behaviour                                                               | Disclosed in         |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------- |
| Clashing ports are reallocated from 1024 upwards                                         | IOS allocates from the same port range class (0–511, 512–1023, 1024–65535)   | Scenario assumptions |
| Translations never time out                                                              | TCP ~24 h, UDP ~5 min (IOS defaults), and are removed after a FIN/RST        | Scenario assumptions |
| ICMP errors are not translated (embedded headers unchanged)                              | NAT rewrites the embedded packet too                                         | —                    |
| The NAT access list is implied: everything arriving on an inside interface is translated | `ip nat inside source list N` translates only what the ACL permits           | Scenario assumptions |
| A dynamic pool without overload drops packets silently once exhausted                    | Matches IOS (counted as misses in `show ip nat statistics`)                  | Step text; lesson    |
| Pool addresses are routed to the router by the ISP                                       | Also common: pool addresses in the outside subnet, which IOS answers ARP for | Scenario assumptions |
| No outside NAT, ALGs, hairpinning or NAT64                                               | IOS supports them                                                            | Lessons (prose)      |

## Access lists (`behaviours/acl.ts`)

| Simplification                                                                  | Real behaviour                                                             | Disclosed in           |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------- |
| Inbound ACLs don't filter OSPF, HSRP or DHCP control traffic                    | They do: an inbound ACL must permit routing protocols, or adjacencies drop | Rule-design lesson     |
| Every denied packet gets an ICMP unreachable                                    | IOS rate-limits unreachables (by default one per 500 ms)                   | Scenario assumptions   |
| No `log` keyword, IPv6 ACLs, reflexive or time-based ACLs, or fragment handling | IOS supports them                                                          | Lessons (prose)        |
| Hosts print "Communication administratively prohibited." for code 13            | Wording varies by OS (Linux ping: "Packet filtered")                       | Allow/deny/drop lesson |

## Zone-based firewall (`behaviours/firewall.ts`)

| Simplification                                                          | Real behaviour                                                | Disclosed in    |
| ----------------------------------------------------------------------- | ------------------------------------------------------------- | --------------- |
| Traffic to and from the router itself (the self zone) is never filtered | The self zone can have its own zone-pair policies             | HANDOVER        |
| Sessions never time out; TCP sequence numbers aren't validated          | Idle timeouts per protocol; TCP state and sequence checks     | Stateful lesson |
| One action per matching rule, first match wins                          | Class-maps and policy-maps with inspect/pass/drop per class   | Stateful lesson |
| ICMP errors related to a session aren't matched to it                   | Firewalls let related ICMP errors (e.g. unreachables) through | ACCURACY only   |

## Layer 2 security (`devices/l2-security.ts`)

| Simplification                                                                                | Real behaviour                                                                | Disclosed in         |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------- |
| The attacker poisons only the victim, so interception is one-way                              | Tools usually poison both the victim and the gateway (full man in the middle) | Scenario assumptions |
| Forged replies are broadcast                                                                  | Often unicast to each victim                                                  | Scenario assumptions |
| DAI checks only against DHCP snooping bindings; no ARP ACLs, rate limits or `validate` checks | IOS supports all three                                                        | Lesson               |
| Bindings never expire                                                                         | They last as long as the lease, and are removed on release                    | ACCURACY only        |

## IPsec (`devices/ipsec.ts`)

| Simplification                                                                         | Real behaviour                                                        | Disclosed in                         |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------ |
| Structural cryptography: ciphertext, nonces and DH values are stand-in bytes           | Real AES-GCM, ECDH and PRF output                                     | Scenario assumptions; ESP field text |
| One IKE_SA_INIT and one IKE_AUTH each way; no retransmission, cookies or fragmentation | IKEv2 retransmits, may use cookies (DoS protection) and fragmentation | Scenario assumptions                 |
| Pre-shared keys only, compared by label                                                | Pre-shared keys or certificates; AUTH is a PRF over the exchange      | Scenario assumptions                 |
| No NAT traversal, rekeying, lifetimes or dead-peer detection                           | All standard                                                          | IPsec lesson                         |
| A failed negotiation is retried on every new interesting packet                        | IOS retries on its own schedule and may back off                      | ACCURACY only                        |

## Monitoring (`devices/monitoring.ts`)

| Simplification                                                                 | Real behaviour                                                                     | Disclosed in         |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- | -------------------- |
| The IDS has two built-in rules (scan threshold, ARP baseline)                  | Thousands of signatures and protocol analysers (Snort, Suricata, Zeek)             | Scenario assumptions |
| SPAN copies received frames only (rx), and the IDS also sends on its SPAN port | SPAN can mirror tx/both and VLANs; sensors usually have a separate management port | Scenario assumptions |
| NetFlow exports on a fixed timer, without templates; 24-byte records           | Exports on flow end and active/inactive timeouts; v9/IPFIX send templates first    | Scenario assumptions |
| The scanner doesn't send RSTs to close half-open connections                   | The attacker's OS replies RST to unexpected SYN-ACKs                               | ACCURACY only        |
| The SIEM stores messages; no correlation rules                                 | Correlation, enrichment and alerting are the point of a SIEM                       | Lesson               |

## Configuration management (`devices/automation.ts`)

| Simplification                                            | Real behaviour                                                           | Disclosed in         |
| --------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------- |
| A router's configuration is reduced to four managed facts | Full running configurations, compared line by line or as structured data | Scenario assumptions |
| The control node's SSH sessions aren't shown as packets   | Each task opens an SSH (or NETCONF/HTTPS) session to the device          | Scenario assumptions |
| One task per run; Ansible output is abbreviated           | Playbooks have many tasks, handlers, facts gathering and richer output   | Lesson               |
| NTP server and VTY transport change only what's displayed | They change time sync and which protocols can log in                     | Scenario assumptions |

## VPC packet walk (`components/explainers/vpc-walk.ts`)

| Simplification                                                                                    | Real behaviour                                                                             | Disclosed in   |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------- |
| One fixed topology and six connections; settings switch single pieces of configuration on or off  | Real VPCs have many subnets, route tables and rules                                        | Explainer text |
| The client's source port is always 49152                                                          | Operating systems choose ephemeral ports from their own ranges                             | ACCURACY only  |
| Only the private subnet has a custom NACL; the public subnet keeps the default allow-all NACL     | Any subnet can have a custom NACL                                                          | Explainer text |
| The VPN gateway, peering and on-premises router are single steps; IPsec and BGP aren't shown      | Tunnels negotiate IKE and exchange routes with BGP (Modules 10 and 16)                     | ACCURACY only  |
| The internet gateway delivers inbound traffic to a public IP without consulting the route table   | Matches AWS: the subnet's route table governs outbound traffic, so the reply is what fails | Lesson         |
| AWS model only; Azure differs (system routes, stateful NSGs, no separate internet gateway object) | See the lessons for Azure's behaviour                                                      | Lesson         |

## Enterprise explainers (`components/explainers/fabric.ts`, `qos.ts`)

| Simplification                                                               | Real behaviour                                                                           | Disclosed in   |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------- |
| Spine-leaf: ECMP spreads load perfectly evenly across spines                 | Flow hashing is uneven; a few large flows can congest one path                           | ACCURACY only  |
| Oversubscription counts one uplink per spine, all the same speed             | Leaves may have several links per spine, or mixed speeds                                 | ACCURACY only  |
| QoS: a fluid model in Mb/s per second — no packets, buffers or bursts        | Queues fill and drain packet by packet; bursts cause loss even below average capacity    | ACCURACY only  |
| FIFO loses the same share from every class                                   | Tail drop hits whichever packets arrive when the buffer is full; TCP flows then back off | ACCURACY only  |
| Delay is qualitative (low, some, high)                                       | Delay depends on queue depth and link speed, in milliseconds                             | Explainer text |
| LLQ's priority queue is policed to 10% only when the link is congested       | Matches IOS behaviour; the percentage is a typical design value, not a default           | Lesson         |
| Unused guarantees are shared in proportion to the classes' configured shares | CBWFQ shares spare bandwidth by weight; exact behaviour varies by platform               | ACCURACY only  |

## Wireless explainers (`components/explainers/wifi-channels.ts`, `wpa.ts`)

| Simplification                                                                       | Real behaviour                                                       | Disclosed in   |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------- | -------------- |
| Six APs in a grid; neighbours are only the horizontally and vertically adjacent ones | Interference depends on signal strength, walls and every AP in range | Explainer text |
| 5 GHz offers UNII-1 and UNII-3 channels only (no DFS channels)                       | UNII-2 and UNII-2 Extended add many channels, with radar detection   | Bands lesson   |
| Bonded 5 GHz channels in the same block count as co-channel, whatever the primary    | Overlapping wide channels contend in more complex ways               | ACCURACY only  |
| Nonces and MICs in the WPA explainer are illustrative values                         | Real PBKDF2, PRF and HMAC/AES-CMAC outputs                           | Explainer text |
| Open authentication and association each shown as one step                           | Separate request and response frames                                 | ACCURACY only  |

## TLS 1.3 (`devices/host-apps.ts`)

| Simplification                                                                                | Real behaviour                                                     | Disclosed in                       |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------- |
| No real cryptography: encrypted records are deterministic filler bytes of a realistic size    | AEAD ciphertext                                                    | Assumptions; "illustrative" fields |
| The certificate is always valid; there are no failure paths (expired, wrong name, unknown CA) | Validation can fail and the browser stops with a warning           | Narration                          |
| Record and handshake sizes are typical values (ClientHello 512 bytes, server flight ~1200)    | They vary with extensions, key shares and certificate chain length | —                                  |
| The server flight fits in one segment                                                         | Certificate chains often span two or three segments                | —                                  |
| No close_notify alert before the TCP FIN                                                      | Implementations usually send close_notify                          | Response step explanation          |
| The client sends ACK and ClientHello as two segments; the server ACKs with its flight         | Typical; some stacks combine differently                           | —                                  |
| HTTP/2 is shown as its request/response headers, not binary HEADERS/DATA frames with HPACK    | HTTP/2 is binary-framed and header-compressed                      | —                                  |

## QUIC / HTTP/3 (`devices/host-apps.ts`)

| Simplification                                                                    | Real behaviour                                                                | Disclosed in        |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------- |
| One connection ID for both directions; the server does not choose its own         | Each endpoint chooses the connection IDs its peer uses                        | —                   |
| Packet numbers, header protection, version negotiation and retry are not modelled | All are part of QUIC v1                                                       | Assumptions         |
| No loss recovery or congestion control                                            | QUIC has its own (RFC 9002)                                                   | Assumptions         |
| The browser already knows the site supports HTTP/3                                | Learned from Alt-Svc or an HTTPS DNS record; the first visit usually uses TCP | Variant assumptions |
| The connection is left open (idle timeout) and not closed explicitly              | Same in practice; CONNECTION_CLOSE when done                                  | Narration           |

## Web request journey (`scenarios/web-journey.ts`)

| Simplification                                               | Real behaviour                                            | Disclosed in           |
| ------------------------------------------------------------ | --------------------------------------------------------- | ---------------------- |
| Three provider routers with static routes                    | BGP between many autonomous systems; 10–20 hops is common | Assumptions            |
| The laptop uses the ISP resolver directly                    | Many home routers act as DNS forwarders                   | Lesson production note |
| One page, then the connection is closed                      | Dozens of resources over long-lived connections           | Assumptions            |
| No IPv6, Happy Eyeballs, CDN CNAMEs, HTTP caching or proxies | All common                                                | Assumptions; lesson    |

## Layers view (`components/simulation/LayersView.tsx`)

| Simplification                                                                           | Real behaviour                                                                  | Disclosed in                  |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------- |
| Protocols are placed in conventional OSI positions (TLS at 6, QUIC at 4, ARP at 2)       | Placement of TLS, QUIC and ARP is debated; real stacks don't map cleanly to OSI | Lesson _The seven OSI layers_ |
| A router is shown going up to Layer 3 and a switch to Layer 2                            | Firewalls, NAT and Layer 3 switches read further; NAT is shown in its own steps | Layers view text; lessons     |
| Layer 1 is shown as "signal on the wire"; the preamble and inter-frame gap are not drawn | Ethernet adds an 8-byte preamble/SFD and a 12-byte gap                          | Lesson _PDUs_                 |

## Module 01 explainers (`components/explainers/network-math.ts`)

| Simplification                                                                                          | Real behaviour                                                         | Disclosed in       |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------ |
| Packet switching shares capacity equally among active senders; no loss                                  | Shares vary with TCP dynamics, queue management and QoS                | Explainer footnote |
| Circuit setup is a fixed 250 ms; a 10 Mb/s link is ten 1 Mb/s circuits                                  | Illustrative numbers                                                   | Explainer footnote |
| Page load = 2 × RTT + size ÷ min(95% of bandwidth, window ÷ RTT); no slow start or loss                 | TCP slow start makes short transfers slower; loss reduces throughput   | Explainer footnote |
| Jitter is a uniform pseudo-random variation of up to ±N ms; "measured jitter" is the mean gap deviation | RFC 3550 defines a smoothed interarrival jitter; RFC 3393 defines IPDV | —                  |

## Sandbox v1 (`features/sandbox/sandbox-model.ts`)

| Simplification                                                              | Real behaviour                                                      | Disclosed in         |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------- |
| Hosts and Layer 2 switches only (VLANs and trunks since v2), no routers yet | Routers arrive in a later sandbox version                           | Sandbox page text    |
| No spanning tree: a cabled loop storms until the 400-step limit             | Switches normally run spanning tree by default                      | Scenario assumptions |
| Prefixes /1–/30 only; /31 point-to-point (RFC 3021) is not offered          | /31 is valid on point-to-point links                                | Validation message   |
| Switches have 8 ports; MACs are generated                                   | Real switches have 8–52+ ports; MACs are burned in                  | Scenario assumptions |
| Duplicate IPs are refused before running                                    | Real hosts detect conflicts with gratuitous ARP; traffic misbehaves | Validation message   |

## Casebook (`content/casebook/`)

| Simplification                                                                                                          | Real behaviour                                                             | Disclosed in                                 |
| ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------- |
| Clients, people, addresses and findings are fictional; artefacts are short extracts                                     | Real engagements involve full configurations, interviews and judgement     | Casebook page                                |
| A finding counts as found when any one of its evidence lines is flagged                                                 | A real reviewer must also explain the risk and evidence it                 | Case results (model write-ups shown in full) |
| Severities are the model answer's judgement; real ratings depend on the client's context and risk method                | Ratings are agreed with the client (e.g. likelihood × impact, Module 23)   | ACCURACY only                                |
| Framework references are at control level (ISO/IEC 27001:2022 Annex A, NIST CSF 2.0, CIS Controls v8.1, PCI DSS v4.0.1) | Standards are revised; check the current version before citing in a report | HANDOVER (re-verify in Phase 6)              |

## Capture export (`engine/pdu/pcapng.ts`)

| Simplification                                                                                                                                                                                  | Real behaviour                      | Disclosed in                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------- |
| Frames are exported exactly as the packet inspector builds them; checksums are real and verified with `tcpdump`                                                                                 | —                                   | —                                                     |
| Encrypted payloads, keys and some QUIC and IKEv2 fields are stand-in bytes, so decoders may report odd lengths or truncated payloads for those protocols (tcpdump shows `[\|quic]`, `[\|v2sa]`) | Real captures decode fully          | This table; "illustrative" fields in the inspector    |
| Timestamps start at the Unix epoch (simulation time 0), so absolute times read 1 January 1970                                                                                                   | Real captures carry wall-clock time | Module 00 lesson (relative time is the useful column) |
| Every link is one interface; a frame forwarded across three links appears three times, as if captured on every link at once                                                                     | A real capture sees one link        | Packet list title                                     |

## Weak-area analytics (`lib/analytics.ts`)

| Simplification                                                                                                | Real behaviour                               | Disclosed in                                        |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------- |
| Assessments record scores per lesson, not per question, so they count towards lessons but not exam objectives | —                                            | Progress page text                                  |
| A question without its own objectives counts towards its lesson's objectives                                  | —                                            | ACCURACY only                                       |
| Accuracy is a plain proportion of recent answers; it isn't weighted by difficulty or time                     | Exam readiness models (Phase 6) weight these | Progress page ("not a prediction of an exam score") |

## Labs (`content/labs/`)

| Simplification                                                                                                                                                                         | Real behaviour                                                                                                                       | Disclosed in                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| Commands and sample output were written for macOS 14 (Sonoma) on Apple silicon                                                                                                         | Flags and output vary slightly between macOS versions                                                                                | L00, L01                         |
| Packet Tracer menus are described as of the 8.x releases                                                                                                                               | Menu names may change between versions                                                                                               | L03                              |
| Sample outputs use documentation and private addresses and fictional MACs                                                                                                              | Learners see their own values                                                                                                        | Each lab                         |
| Packet Tracer labs (L03–L08, L11, L13–L15) give representative IOS output; they weren't run in Packet Tracer when written                                                              | PT versions differ in which commands they accept (for example DAI) and in some behaviours (PVST+ blocking on a native VLAN mismatch) | The labs, where behaviour varies |
| Container labs (L12, L17) were run as written on macOS 14, OrbStack with Docker 29.8, `alpine:3.20`, `quay.io/frrouting/frr:10.7.1`, ansible-core 2.15.13 and community.docker 3.13.10 | Newer images or versions may print slightly different output                                                                         | HANDOVER                         |
| L10's `dig` and `ipconfig` steps were run on macOS 14 with `dig` 9.10.6; plain `dig +trace` fails behind many home routers, so the lab starts at a root server                         | Some networks block direct queries to root servers                                                                                   | L10                              |
| L16 runs on the in-app VPC packet walk; its optional AWS appendix was written from AWS documentation and pricing pages (December 2026) and not run                                     | Cloud consoles, free-tier terms and prices change often                                                                              | L16                              |

## Module 04 explainers (`components/explainers/physical.ts`)

| Simplification                                                                                                               | Real behaviour                                                             | Disclosed in       |
| ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------ |
| Duplex-mismatch traffic uses fixed time slots; collisions only when both send in the same slot; no retransmission or backoff | Real CSMA/CD timing, backoff and retransmission; error rates vary widely   | Explainer footnote |
| 80% of mismatch collisions are counted as late collisions                                                                    | Depends on frame sizes and timing                                          | Code comment       |
| A port forced to 1000 Mb/s against an auto partner is shown as "won't link"                                                  | Vendor behaviour varies; many keep negotiation on when 1000 is configured  | Explainer text     |
| Media catalogue lists representative standards and maximum reaches                                                           | Real reach depends on optical budget, fibre grade and installation quality | Lesson text        |
| PoE budget uses full class allocation                                                                                        | Switches can allocate by LLDP-negotiated or measured power                 | Lesson text        |
| `show interfaces` outputs are illustrative composites                                                                        | Exact fields vary by platform and IOS version                              | Counter reader     |

## IPv6 (`addressing/ipv6.ts`, `behaviours/ipv6-node.ts`, `devices/*-ipv6.ts`)

| Simplification                                                                                                   | Real behaviour                                                                          | Disclosed in         |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------- |
| No MLD (Multicast Listener Discovery) reports when joining groups                                                | Hosts send MLDv2 reports; switches with MLD snooping use them                           | Scenario assumptions |
| DAD sends one probe and waits 1 s; no random start-up delays; RS sent once                                       | Defaults are similar (DupAddrDetectTransmits = 1, RetransTimer 1 s), plus random delays | Scenario assumptions |
| Routers send RAs only when solicited (or on a `send-ra` action)                                                  | Routers also send unsolicited RAs periodically (every ~200 s on Cisco IOS by default)   | Scenario assumptions |
| Neighbor cache uses INCOMPLETE, REACHABLE and STALE only; no DELAY/PROBE or timers                               | Full state machine of RFC 4861 §7.3                                                     | Lesson NDP           |
| With several default routers, hosts use the most recently learned                                                | Router preference (RFC 4191), reachability and round-robin                              | Variant assumptions  |
| ICMPv6 is the only upper layer for IPv6; no extension headers, fragmentation or Time Exceeded/Unreachable errors | Full IPv6 with TCP/UDP and ICMPv6 errors                                                | Router step text     |
| Routers forward between connected prefixes only                                                                  | Static and dynamic IPv6 routing (OSPFv3 etc.)                                           | Scenario assumptions |
| Random interface IDs are deterministic pseudo-random per device                                                  | RFC 7217 hashes a secret key; RFC 8981 temporary IDs rotate                             | Lesson EUI-64        |
| RA options: SLLA, MTU, prefix information only (no RDNSS, route information, preference bits)                    | Many more options                                                                       | —                    |
