import { defineScenario, type HsrpConfig, type Topology, type TraceStep } from '@/engine';
import { virtualMac } from '@/engine/devices/hsrp';
import { hsrpLan } from './topologies/hsrp-lan';

const ping = (at: number) => ({
  at,
  device: 'PC-A',
  action: { type: 'ping' as const, to: '192.168.30.10', count: 1 },
});
const FAIL = { at: 15_000, device: 'R1', action: { type: 'link-down' as const, link: 'L2' } };

function patchHsrp(t: Topology, id: string, patch: Partial<HsrpConfig>): Topology {
  return {
    ...t,
    devices: t.devices.map((d) =>
      d.id === id
        ? {
            ...d,
            interfaces: d.interfaces.map((i) => (i.hsrp ? { ...i, hsrp: { ...i.hsrp, ...patch } } : i)),
          }
        : d,
    ),
  };
}

function withoutFhrp(t: Topology): Topology {
  return {
    ...t,
    devices: t.devices.map((d) => ({
      ...d,
      ...(d.id === 'PC-A' ? { gateway: '192.168.10.2' } : {}),
      interfaces: d.interfaces.map(({ hsrp: _h, ...i }) => (void _h, i)),
    })),
  };
}

/** Module 10 flagship: a gateway fails and HSRP hands its address to the other router. */
export const hsrpFailover = defineScenario({
  id: 'hsrp-failover',
  title: 'HSRP: a default gateway that survives a failure',
  summary:
    'PC-A’s default gateway is 192.168.10.1 — an address shared by R1 and R2 with HSRP. R1 is Active. At 15 s its LAN link fails: watch R2 notice and take over, without PC-A changing anything.',
  defaultLabel: 'Default: R1 Active, its LAN link fails at 15 s',
  topology: hsrpLan,
  actions: [ping(12_000), FAIL, ping(17_000), ping(25_000)],
  untilMs: 30_000,
  maxSteps: 1500,
  assumptions: [
    'HSRP version 1, group 1, virtual IP 192.168.10.1 (virtual MAC 0000.0c07.ac01). R1: priority 110 with preempt; R2: default priority 100. Default timers: Hello 3 s, hold 10 s.',
    'R1, R2 and R3 run OSPF, so R3 always knows a way back to the LAN. PC-A pings SRV1 at 12 s, 17 s and 25 s.',
    'The simulation runs for 30 seconds; HSRP Hellos would carry on for ever.',
  ],
  narration: [
    {
      match: { kind: 'fhrp', rule: 'hsrp-start', nth: 1 },
      exceptVariants: ['no-fhrp'],
      title: 'Speak',
      body: 'Both routers start HSRP group 1 for 192.168.10.1 and send Hellos to 224.0.0.2 (UDP 1985) every 3 seconds. For one hold time (10 s) they listen and announce their priority before deciding who is Active.',
    },
    {
      match: { kind: 'fhrp', rule: 'hsrp-active', nth: 1 },
      exceptVariants: ['late-no-preempt', 'late-preempt', 'no-fhrp'],
      title: 'R1 becomes Active',
      body: 'R1 has the higher priority (110 vs 100), so it becomes **Active**: it owns the virtual IP and the virtual MAC. R2 becomes **Standby**, watching R1’s Hellos.',
    },
    {
      match: { kind: 'fhrp', rule: 'hsrp-arp' },
      exceptVariants: ['no-fhrp'],
      title: 'The virtual MAC',
      body: 'PC-A ARPs for its gateway, 192.168.10.1. R1 answers — not with its own MAC, but with the virtual MAC **0000.0c07.ac01** (0000.0c07.ac + the group number in hex). PC-A caches that. Whichever router is Active accepts frames sent to it.',
    },
    {
      match: { kind: 'complete', device: 'PC-A', nth: 1 },
      exceptVariants: ['late-no-preempt', 'late-preempt'],
      title: 'Business as usual',
      body: 'Traffic from PC-A goes to the virtual MAC, which SW1 has learned on R1’s port (R1 sends its Hellos from it).',
    },
    {
      match: { kind: 'link-down', device: 'R1', rule: 'link-down' },
      exceptVariants: ['late-no-preempt', 'late-preempt'],
      title: 'R1’s LAN link fails',
      body: 'R1 loses its connection to the LAN. R2 is on the same LAN through a different cable, so it can’t see the failure directly — it only notices that R1’s Hellos have stopped.',
    },
    {
      match: { kind: 'ping-timeout', device: 'PC-A' },
      variants: ['default'],
      title: 'The gap',
      body: 'PC-A’s ping at 17 s is sent to the virtual MAC, which SW1 still associates with R1’s (dead) port. It is lost. Until the Standby takes over, the gateway is unreachable.',
    },
    {
      match: { kind: 'fhrp', rule: 'hsrp-failover' },
      variants: ['default'],
      title: 'R2 takes over',
      body: 'Ten seconds (the hold time) after R1’s last Hello, R2 becomes Active. It sends a **gratuitous ARP** from the virtual MAC, so SW1 moves that MAC to R2’s port. PC-A’s ARP cache still says 192.168.10.1 = 0000.0c07.ac01 — still correct.',
    },
    {
      match: { kind: 'complete', device: 'PC-A', nth: 2 },
      variants: ['default'],
      title: 'Same gateway, different router',
      body: 'The ping at 25 s works through R2. PC-A changed nothing. The outage lasted from the failure to the end of the hold time; shorter timers (`standby 1 timers msec 200 msec 750`) or BFD make it sub-second.',
    },
    {
      variants: ['no-fhrp'],
      match: { kind: 'ping-timeout', device: 'PC-A', nth: 2 },
      title: 'Without a first-hop redundancy protocol',
      body: 'PC-A’s default gateway is R1’s own address, 192.168.10.2. When R1’s link fails, PC-A has a working router (R2) on its LAN and no way to use it: hosts don’t run routing protocols, and their default gateway is a single static address. Someone would have to change every host’s gateway. That is the problem FHRPs solve.',
    },
    {
      variants: ['late-no-preempt', 'late-preempt'],
      match: { kind: 'fhrp', rule: 'hsrp-active', nth: 1 },
      title: 'R2 is alone, so R2 is Active',
      body: 'This time R1 boots later (at 20 s). R2 hears nobody during its Speak phase and becomes Active.',
    },
    {
      variants: ['late-no-preempt'],
      match: { kind: 'fhrp', rule: 'hsrp-standby', device: 'R1' },
      title: 'No preemption',
      body: 'R1 has the higher priority, but `preempt` isn’t configured, so it becomes Standby. HSRP doesn’t disturb a working Active router by default — the ping at 27 s still goes through R2.',
    },
    {
      variants: ['late-preempt'],
      match: { kind: 'fhrp', rule: 'hsrp-coup' },
      title: 'Preempt: a Coup',
      body: 'With `standby 1 preempt`, R1 (priority 110) takes over from R2 (100) as soon as it hears R2’s Hello: it sends a **Coup** message and a gratuitous ARP. Preemption lets you make the better router Active again after it recovers.',
    },
  ],
  checkpoints: [
    {
      id: 'active',
      match: { kind: 'fhrp', rule: 'hsrp-active', nth: 1 },
      prompt: 'The Speak phase is over. Which router becomes HSRP Active?',
      options: [
        { id: 'R1', label: 'R1 (priority 110)' },
        { id: 'R2', label: 'R2 (priority 100)' },
        { id: 'both', label: 'Both, sharing the load' },
      ],
      answer: (s: TraceStep) => s.device,
      explanation:
        'The highest priority becomes Active (a tie goes to the highest IP address). Only one router per group forwards; the other is Standby. (GLBP is the Cisco protocol that load-balances between gateways.)',
    },
    {
      id: 'mac',
      match: { kind: 'fhrp', rule: 'hsrp-arp' },
      prompt: 'PC-A ARPs for 192.168.10.1. Which MAC address comes back?',
      options: [
        { id: 'virtual', label: 'The virtual MAC 0000.0c07.ac01' },
        { id: 'r1', label: 'R1’s own MAC' },
        { id: 'r2', label: 'R2’s own MAC' },
      ],
      answer: (s) => {
        const p = s.transmissions?.[0]?.frame.payload;
        return p?.kind === 'arp' && p.senderMac === virtualMac(1) ? 'virtual' : 'r1';
      },
      explanation:
        'A virtual MAC that moves with the Active role means the hosts never need to re-ARP after a failover.',
    },
    {
      id: 'failover',
      match: { kind: 'fhrp', rule: 'hsrp-failover' },
      variants: ['default'],
      prompt: 'R1’s LAN link failed at 15 s. When does R2 take over?',
      options: [
        { id: 'now', label: 'Immediately' },
        { id: 'hold', label: 'When its hold timer expires — 10 s after R1’s last Hello' },
        { id: 'ospf', label: 'When OSPF reconverges' },
        { id: 'never', label: 'Never — R1 has the higher priority' },
      ],
      answer: (s) => (s.time - 15_000 >= 1000 ? 'hold' : 'now'),
      explanation:
        'R2 can’t see R1’s cable fail; it only notices the missing Hellos. R1’s last Hello was at 12 s, so R2 waits until 22 s. That gap is the outage.',
    },
  ],
  variants: [
    {
      id: 'no-fhrp',
      label: 'No HSRP: gateway = R1’s address',
      description: 'No first-hop redundancy; PC-A’s default gateway is 192.168.10.2 (R1).',
      patchTopology: withoutFhrp,
    },
    {
      id: 'late-no-preempt',
      label: 'R1 boots late, no preempt',
      description: 'R1 starts HSRP at 20 s without preempt; R2 is already Active. No link failure.',
      patchTopology: (t) => patchHsrp(t, 'R1', { startAtMs: 20_000, preempt: false }),
      actions: [ping(12_000), ping(27_000)],
    },
    {
      id: 'late-preempt',
      label: 'R1 boots late, with preempt',
      description: 'R1 starts HSRP at 20 s with preempt (priority 110 vs 100). No link failure.',
      patchTopology: (t) => patchHsrp(t, 'R1', { startAtMs: 20_000 }),
      actions: [ping(12_000), ping(27_000)],
    },
  ],
});
