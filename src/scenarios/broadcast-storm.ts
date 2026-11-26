import { defineScenario, type TraceStep } from '@/engine';
import { patchStp, stpTriangle, withPortfast } from './topologies/stp-triangle';

const PING = { device: 'PC-A', action: { type: 'ping' as const, to: '192.168.50.11', count: 1 } };

/**
 * Module 08 flagship: a redundant triangle of switches without spanning tree. One ARP broadcast is
 * enough to start frames circulating forever, with MAC tables flapping as they go.
 */
export const broadcastStorm = defineScenario({
  id: 'broadcast-storm',
  title: 'Broadcast storm: a loop without spanning tree',
  summary:
    'Three switches cabled in a triangle for redundancy — with spanning tree turned off. PC-A sends one ARP broadcast. Watch what the switches do with it.',
  defaultLabel: 'Default: spanning tree disabled',
  topology: stpTriangle(false),
  actions: [{ at: 0, ...PING }],
  maxSteps: 150,
  stopAtLimit: true,
  assumptions: [
    'Spanning tree is disabled on all three switches (no spanning-tree vlan 1). Every link is up.',
    'The simulation stops after 150 steps. A real loop never stops by itself: it runs at line rate until someone breaks it.',
    'All caches start empty. Link delays are illustrative and equal, so the copies stay in step.',
  ],
  narration: [
    {
      match: { kind: 'flood', device: 'SW1', nth: 1 },
      title: 'Two copies leave SW1',
      body: 'PC-A’s ARP request is a broadcast, so SW1 floods it out of every other port: one copy to SW2, one to SW3. In a loop-free network that would be the end of it.',
    },
    {
      match: { kind: 'flood', device: 'SW3', nth: 1 },
      title: '…and each one carries on round the loop',
      exceptVariants: ['stp'],
      body: 'SW3 floods its copy to SW2; SW2 floods its copy to SW3 (and to PC-B). Every switch is doing exactly what it should for a broadcast. Nothing tells them they have seen this frame before.',
    },
    {
      exceptVariants: ['stp'],
      match: { kind: 'mac-learn', device: 'SW3', rule: 'learn-move', nth: 1 },
      title: 'MAC address flapping',
      body: 'The copy that went the long way round now reaches SW3 from SW2’s side, still with PC-A’s source MAC. SW3 concludes PC-A has **moved** and updates its table — then moves it back when the next copy arrives. Real switches log this: `%SW_MATM-4-MACFLAP_NOTIF: Host 001a.a010.000a in vlan 1 is flapping between port Gi0/1 and port Gi0/2`. It is one of the clearest signs of a loop.',
    },
    {
      exceptVariants: ['stp'],
      match: { kind: 'arp-learn', device: 'PC-B', nth: 2 },
      title: 'PC-B hears the same question again',
      body: 'A second copy of the same ARP request reaches PC-B, and it answers again. Every host in the VLAN receives every copy of every looping broadcast, and must process each one — CPU load climbs on PCs, printers and phones.',
    },
    {
      match: { kind: 'flood', device: 'SW1', nth: 2 },
      title: 'Back where it started',
      exceptVariants: ['stp'],
      body: 'SW1 receives its own broadcast back and floods it again — including to PC-A, which sent it. Ethernet frames have **no TTL** (IP packets do), so nothing ever removes them.',
    },
    {
      exceptVariants: ['stp'],
      match: { kind: 'sim-limit' },
      title: 'It never ends',
      body: 'Frames are still circulating when the simulation stops. In a real network the loop forwards copies at full line rate, and with more than one loop the copies multiply — each switch with three looped ports doubles every broadcast. Links fill up, switch CPUs spike, MAC tables churn and the network becomes unusable within seconds. The fix: pull a cable, or (better) never let it happen — spanning tree. Try the _spanning tree on_ what-if.',
    },
    {
      variants: ['stp'],
      match: { kind: 'stp', rule: 'stp-block', nth: 1 },
      title: 'Spanning tree breaks the loop',
      body: 'With spanning tree on, the switches elect a root and block one port. The triangle is still cabled, but logically it has become a tree: one path between any two switches.',
    },
    {
      variants: ['stp'],
      match: { kind: 'filter', rule: 'stp-discard', nth: 1 },
      title: 'One copy stops here',
      body: 'The copy that would have gone round the loop arrives at the blocked port and is discarded. The broadcast reaches every switch exactly once.',
    },
    {
      variants: ['stp'],
      match: { kind: 'complete', device: 'PC-A' },
      title: 'Redundancy without the loop',
      body: 'The ping works. If a forwarding link fails, spanning tree unblocks the alternate port — so the extra cable is still useful, just held in reserve.',
    },
  ],
  checkpoints: [
    {
      id: 'no-ttl',
      match: { kind: 'flood', device: 'SW1', nth: 2 },
      exceptVariants: ['stp'],
      prompt: 'PC-A’s own broadcast has come back to SW1 through the loop. What does SW1 do with it?',
      options: [
        { id: 'flood', label: 'Floods it again — there is nothing to tell it the frame is old' },
        { id: 'drop-ttl', label: 'Drops it, because its TTL has run out' },
        { id: 'drop-own', label: 'Drops it, because it recognises a frame it already sent' },
        { id: 'return', label: 'Sends it back to PC-A only' },
      ],
      answer: (s: TraceStep) => (s.kind === 'flood' ? 'flood' : 'drop-own'),
      explanation:
        'Switches keep no memory of frames they have forwarded, and the Ethernet header has no TTL or hop count. A broadcast in a loop is flooded again every time it arrives.',
    },
    {
      id: 'flap',
      match: { kind: 'mac-learn', device: 'SW3', rule: 'learn-move', nth: 1 },
      exceptVariants: ['stp'],
      prompt:
        'SW3 has PC-A’s MAC on Gi0/1. Now a frame from PC-A’s MAC arrives on Gi0/2 (it went round the loop). What happens to SW3’s MAC table?',
      options: [
        { id: 'move', label: 'The entry moves to Gi0/2' },
        { id: 'ignore', label: 'Nothing — the first entry is kept' },
        { id: 'both', label: 'A second entry is added, so PC-A is on both ports' },
        { id: 'errdisable', label: 'Gi0/2 is err-disabled' },
      ],
      answer: (s: TraceStep) => (s.decision?.rule === 'learn-move' ? 'move' : 'ignore'),
      explanation:
        'A MAC address can only be on one port per VLAN, and the newest frame wins. In a loop the entry keeps jumping between ports — MAC flapping — and unicast frames for PC-A get sent the wrong way.',
    },
  ],
  variants: [
    {
      id: 'stp',
      label: 'Spanning tree on',
      description: 'The same triangle with Rapid PVST+ and PortFast on the PC ports.',
      patchTopology: () => withPortfast(patchStp(stpTriangle(true), { mode: 'rapid-pvst' })),
      actions: [{ at: 2000, ...PING }],
      assumptions: ['Rapid PVST+ on all three switches; PortFast on the ports to PC-A and PC-B.'],
    },
  ],
});
