import { defineScenario, type SwitchState, type TraceStep } from '@/engine';
import { patchStp, stpTriangle, withPortfast, withRogueSwitch } from './topologies/stp-triangle';

const ping = (at: number) => ({
  at,
  device: 'PC-A',
  action: { type: 'ping' as const, to: '192.168.50.11', count: 1 },
});

const ROGUE_AT = 33_000;

/** The switch label with the lowest bridge ID among switches that have started spanning tree. */
function bestBridge(step: TraceStep): string {
  let best: { label: string; prio: number; mac: string } | null = null;
  for (const [id, s] of Object.entries(step.state)) {
    const stp = (s as SwitchState).kind === 'switch' ? (s as SwitchState).stp : undefined;
    if (!stp) continue;
    const b = stp.bridgeId;
    if (!best || b.priority < best.prio || (b.priority === best.prio && b.mac < best.mac))
      best = { label: id, prio: b.priority, mac: b.mac };
  }
  return best?.label ?? 'SW1';
}

function blockedPort(step: TraceStep): string {
  const roles = (step.decision?.data?.roles ?? {}) as Record<string, string>;
  const port = Object.keys(roles).find((p) => roles[p] === 'alternate' || roles[p] === 'backup');
  return `${step.device} ${port}`;
}

export const rootElection = defineScenario({
  id: 'root-election',
  title: 'Spanning tree: root election and port roles',
  summary:
    'The same triangle, now with spanning tree (PVST+). Watch the switches elect a root, choose root and designated ports, and block one port — then see what timers, PortFast, Rapid PVST+ and a rogue switch change.',
  defaultLabel: 'Default: PVST+, all priorities 32768',
  topology: stpTriangle(true),
  actions: [ping(32_000)],
  assumptions: [
    'All three switches run PVST+ (802.1D) with default priority 32768 and the default 15-second forward delay. Only VLAN 1 is used, so one spanning tree is shown.',
    'All links are 1 Gb/s (port cost 4). PortFast is off unless a what-if turns it on.',
    'BPDUs are shown when a switch starts and when its information changes. The 2-second hello BPDUs from the root, max-age expiry and topology change notifications are not shown.',
    'PC-A waits until 32 s to ping, after the ports have had time to reach forwarding.',
  ],
  narration: [
    {
      match: { kind: 'stp', rule: 'stp-start', nth: 1 },
      title: 'Everyone claims to be root',
      body: 'A switch that has just started knows nothing about the network, so it assumes **it** is the root bridge and says so in a BPDU on every port. The bridge ID is the priority (32768 + VLAN 1 = 32769) followed by the switch’s MAC address. **Lowest bridge ID wins.**',
    },
    {
      match: { kind: 'stp', rule: 'stp-new-root', nth: 1 },
      title: 'A better offer',
      body: 'A BPDU advertising a lower bridge ID arrives. The switch stops claiming to be root, adopts the better one, and its **root port** becomes the port that heard it. Then it passes the news on — with its own cost to the root added.',
    },
    {
      match: { kind: 'stp', rule: 'stp-block', nth: 1 },
      title: 'One port blocks — the loop is broken',
      body: 'On the link that isn’t needed, both switches compare what they could offer: the lower root cost wins, then the lower sender bridge ID. The winner’s port is **designated**; the loser’s port becomes an **alternate** port and blocks. Every switch now has exactly one path to the root.',
    },
    {
      match: { kind: 'stp', rule: 'stp-learning', nth: 1 },
      exceptVariants: ['rapid-portfast'],
      title: 'Listening, then learning',
      body: '802.1D makes ports wait: **15 s listening** (BPDUs only, to be sure the role won’t change) and **15 s learning** (filling the MAC table, still no data). That caution is what made classic spanning tree slow.',
    },
    {
      match: { kind: 'stp', rule: 'stp-forwarding', nth: 1 },
      exceptVariants: ['rapid-portfast'],
      title: '30 seconds later: forwarding',
      body: 'Root and designated ports finally forward, 30 seconds after the switches started. The alternate port stays blocking for as long as the topology stays the same.',
    },
    {
      match: { kind: 'filter', device: 'SW2', rule: 'stp-discard', nth: 1 },
      exceptVariants: ['rogue-root', 'early-ping', 'rapid'],
      title: 'The alternate port at work',
      body: 'PC-A’s ARP broadcast reaches SW2 over the direct link — and is discarded, because that port is the alternate. The copy that went via the other path is the only one that counts.',
    },
    {
      match: { kind: 'complete', device: 'PC-A' },
      variants: ['default'],
      title: 'The long way round',
      body: 'The ping works, but look at the path: PC-A → SW1 → **SW3** → SW2 → PC-B, although SW1 and SW2 are cabled together. SW3 became root only because it is the oldest switch with the lowest MAC address. Traffic follows the tree towards the root, so the root should be a well-placed, powerful switch — chosen deliberately. Try the _root primary_ what-if.',
    },
    {
      variants: ['root-primary'],
      match: { kind: 'stp', rule: 'stp-new-root', device: 'SW3' },
      title: 'spanning-tree vlan 1 root primary',
      body: 'SW3 hears SW1’s BPDU and gives up its claim: SW1 has priority 24576 (+1 = 24577), lower than the others’ 32769, so it wins whatever the MAC addresses. `root primary` is a macro that picks a priority low enough to win; setting `spanning-tree vlan 1 priority 24576` directly is clearer and more predictable.',
    },
    {
      variants: ['root-primary'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'The direct path',
      body: 'With SW1 as root, the SW1–SW2 link forwards and the blocked port moves to the SW2–SW3 link. PC-A’s traffic to PC-B takes the direct path.',
    },
    {
      variants: ['early-ping'],
      match: { kind: 'filter', device: 'SW1', rule: 'stp-discard', nth: 1 },
      title: 'Not yet',
      body: 'PC-A pings 5 seconds after the switches start, but SW1’s port to PC-A is still **listening**: it drops everything except BPDUs. A PC that boots faster than spanning tree converges gets no DHCP address and no connectivity for 30 seconds. **PortFast** on ports to end devices fixes this.',
    },
    {
      variants: ['rapid'],
      match: { kind: 'filter', device: 'SW1', rule: 'stp-discard', nth: 1 },
      title: 'Rapid — but not towards hosts',
      body: 'The switch-to-switch links converged in milliseconds (RSTP’s proposal/agreement handshake), but the port to PC-A is still **discarding**. A PC can’t take part in the handshake, so without PortFast the port falls back to the old timers. Rapid PVST+ still needs `spanning-tree portfast` on edge ports.',
    },
    {
      variants: ['rapid-portfast'],
      match: { kind: 'stp', rule: 'stp-forwarding', nth: 1 },
      title: 'Forwarding in milliseconds',
      body: 'With RSTP, a designated port proposes, the neighbour agrees (after briefly blocking its own non-edge ports), and both forward — no listening or learning timers. Edge ports with PortFast forward from the start.',
    },
    {
      variants: ['rapid-portfast'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'Up in two seconds',
      body: 'The same ping that failed at 5 s with classic STP works at 2 s. This is why Rapid PVST+ (with PortFast on edge ports) is the normal choice today.',
    },
    {
      variants: ['rogue-root', 'bpdu-guard', 'root-guard'],
      match: { kind: 'stp', rule: 'stp-start', device: 'ROGUE' },
      title: 'Someone plugs in a lab switch',
      body: 'At 33 s a switch with **priority 0** is connected to SW2 Gi1/0/2, a port meant for a desk phone or PC. Priority 0 beats everything on the network.',
    },
    {
      variants: ['rogue-root'],
      match: { kind: 'stp', device: 'SW2', rule: 'stp-new-root', nth: 3 },
      title: 'A new root',
      body: 'SW2 accepts the lab switch as root — the rules say it should — and tells SW1 and SW3. The whole tree is rebuilt around a switch under someone’s desk.',
    },
    {
      variants: ['rogue-root'],
      match: { kind: 'arp-failed', device: 'PC-A' },
      title: 'An outage nobody asked for',
      body: 'While the tree is rebuilt, SW1 blocks its port towards SW3, and SW2’s port towards SW1 — previously the alternate — must go through listening and learning before it forwards: 30 seconds with no path from SW1 to SW2. PC-A’s ARP requests die at SW2’s listening port. A careless — or malicious — switch has caused an outage and now sits at the centre of the topology, where it could see traffic. **BPDU guard** and **root guard** prevent this.',
    },
    {
      variants: ['bpdu-guard'],
      match: { kind: 'stp', rule: 'bpdu-guard' },
      title: 'BPDU guard',
      body: 'SW2 Gi1/0/2 has `spanning-tree bpduguard enable`. An edge port should never hear a BPDU, so the first one err-disables it. The rest of the network never knows. Apply it (with PortFast) on every access port — `spanning-tree portfast bpduguard default` does that globally.',
    },
    {
      variants: ['root-guard'],
      match: { kind: 'stp', rule: 'root-guard' },
      title: 'Root guard',
      body: 'SW2 Gi1/0/2 has `spanning-tree guard root`: that port may never lead to the root. The superior BPDU is refused and the port goes **root-inconsistent** (blocked) instead of err-disabled — it recovers by itself when the BPDUs stop. Root guard suits ports towards switches you don’t control but must connect, such as a customer’s; BPDU guard suits ports where no switch belongs at all.',
    },
    {
      variants: ['bpdu-guard', 'root-guard'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'No outage',
      body: 'The tree never changed, so PC-A’s ping works straight away.',
    },
  ],
  checkpoints: [
    {
      id: 'who-wins',
      match: { kind: 'stp', rule: 'stp-new-root', nth: 1 },
      prompt: 'Every switch claims to be root. Which one will win the election?',
      options: [
        { id: 'SW1', label: 'SW1' },
        { id: 'SW2', label: 'SW2' },
        { id: 'SW3', label: 'SW3' },
        { id: 'busiest', label: 'Whichever has the most ports connected' },
      ],
      answer: bestBridge,
      explanation:
        'Lowest bridge ID wins: priority first, then MAC address. With equal priorities (32769) the lowest MAC — SW3’s 00:0a:41:33:00:01, typically the oldest switch — wins. Configure the priority so the root is a switch you chose.',
    },
    {
      id: 'blocked',
      match: { kind: 'stp', rule: 'stp-block', nth: 1 },
      prompt: 'One port must block to break the loop. Which one?',
      options: [
        { id: 'SW1 Gi1/0/23', label: 'SW1 Gi1/0/23 (towards SW2)' },
        { id: 'SW2 Gi1/0/23', label: 'SW2 Gi1/0/23 (towards SW1)' },
        { id: 'SW2 Gi1/0/24', label: 'SW2 Gi1/0/24 (towards SW3)' },
        { id: 'SW3 Gi0/2', label: 'SW3 Gi0/2 (towards SW2)' },
      ],
      answer: blockedPort,
      explanation:
        'Ports on the root are always designated, and each other switch’s best path to the root is its root port. On the remaining link, both ends offer the same cost to the root, so the lower sender bridge ID wins the designated role: the port on the switch with the higher bridge ID blocks.',
    },
    {
      id: 'at-alternate',
      match: { kind: 'filter', device: 'SW2', rule: 'stp-discard', nth: 1 },
      exceptVariants: ['rogue-root'],
      prompt: 'PC-A’s ARP broadcast reaches SW2 on its alternate (blocking) port. What happens to it?',
      options: [
        { id: 'discard', label: 'SW2 discards it' },
        { id: 'flood', label: 'SW2 floods it to PC-B' },
        { id: 'back', label: 'SW2 sends it back to SW1' },
        { id: 'learn', label: 'SW2 learns PC-A’s MAC from it, then drops it' },
      ],
      answer: (s: TraceStep) => (s.decision?.rule === 'stp-discard' ? 'discard' : 'flood'),
      explanation:
        'A blocking port drops data frames without learning from them; only BPDUs are processed. PC-B gets the copy that arrived over the forwarding path.',
    },
  ],
  variants: [
    {
      id: 'root-primary',
      label: 'SW1 as root primary',
      description: 'spanning-tree vlan 1 root primary on SW1 (priority 24576).',
      patchTopology: (t) => patchStp(t, { priority: 24576 }, 'SW1'),
    },
    {
      id: 'early-ping',
      label: 'Ping after 5 seconds',
      description: 'PC-A pings before the ports reach forwarding.',
      actions: [ping(5000)],
    },
    {
      id: 'rapid',
      label: 'Rapid PVST+, no PortFast',
      description: 'spanning-tree mode rapid-pvst on all switches; ping at 5 s.',
      patchTopology: (t) => patchStp(t, { mode: 'rapid-pvst' }),
      actions: [ping(5000)],
    },
    {
      id: 'rapid-portfast',
      label: 'Rapid PVST+ with PortFast',
      description: 'Rapid PVST+ and PortFast on the PC ports; ping at 2 s.',
      patchTopology: (t) => withPortfast(patchStp(t, { mode: 'rapid-pvst' })),
      actions: [ping(2000)],
    },
    {
      id: 'rogue-root',
      label: 'A rogue switch (priority 0)',
      description: 'A lab switch with priority 0 is plugged into SW2 at 33 s; PC-A pings at 40 s.',
      patchTopology: (t) => withRogueSwitch(t, ROGUE_AT),
      actions: [ping(40_000)],
    },
    {
      id: 'bpdu-guard',
      label: 'Rogue switch vs BPDU guard',
      description: 'The same lab switch, but SW2 Gi1/0/2 has PortFast and BPDU guard.',
      patchTopology: (t) => withRogueSwitch(t, ROGUE_AT, { portfast: true, bpduGuard: true }),
      actions: [ping(40_000)],
    },
    {
      id: 'root-guard',
      label: 'Rogue switch vs root guard',
      description: 'The same lab switch, but SW2 Gi1/0/2 has root guard.',
      patchTopology: (t) => withRogueSwitch(t, ROGUE_AT, { rootGuard: true }),
      actions: [ping(40_000)],
    },
  ],
});
