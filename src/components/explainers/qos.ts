/**
 * What a congested link does to each traffic class, under FIFO or LLQ — for the QoS lab.
 *
 * Simplified per-second fluid model (no packets, no buffers):
 *   - FIFO: one queue. If the offered load exceeds the link, every class loses the same share of its
 *     traffic, and everything — voice included — waits behind full buffers.
 *   - LLQ (low-latency queuing, as in IOS): voice goes in a strict-priority queue, policed to its
 *     configured maximum during congestion so it can't starve the rest (with spare capacity, the
 *     excess still goes through); the other classes get guaranteed minimum
 *     shares (CBWFQ), and any capacity left over is shared among those still wanting more.
 */

export type ClassId = 'voice' | 'video' | 'business' | 'best-effort' | 'scavenger';

export interface QosClass {
  id: ClassId;
  label: string;
  /** DSCP marking name. */
  dscp: string;
  /** LLQ: priority cap (voice) or guaranteed minimum, as a share of the link. */
  share: number;
}

export const CLASSES: QosClass[] = [
  { id: 'voice', label: 'Voice calls', dscp: 'EF (46)', share: 0.1 },
  { id: 'video', label: 'Video meetings', dscp: 'AF41 (34)', share: 0.3 },
  { id: 'business', label: 'Business apps', dscp: 'AF21 (18)', share: 0.3 },
  { id: 'best-effort', label: 'Everything else', dscp: 'Default (0)', share: 0.25 },
  { id: 'scavenger', label: 'Backups and updates', dscp: 'CS1 (8)', share: 0.05 },
];

export type Load = Record<ClassId, number>;
export type Scheduler = 'fifo' | 'llq';

export interface ClassResult {
  id: ClassId;
  offered: number;
  delivered: number;
  dropped: number;
  /** Qualitative queueing delay. */
  delay: 'low' | 'moderate' | 'high';
}

export function schedule(load: Load, capacity: number, scheduler: Scheduler): ClassResult[] {
  const total = CLASSES.reduce((n, c) => n + load[c.id], 0);
  const congested = total > capacity;

  if (scheduler === 'fifo') {
    const keep = congested ? capacity / total : 1;
    return CLASSES.map((c) => {
      const delivered = load[c.id] * keep;
      return {
        id: c.id,
        offered: load[c.id],
        delivered,
        dropped: load[c.id] - delivered,
        delay: congested ? 'high' : 'low',
      };
    });
  }

  const delivered: Record<string, number> = {};
  const voice = CLASSES[0]!;
  // The priority queue's policer only bites when the link is congested.
  delivered.voice = congested ? Math.min(load.voice, voice.share * capacity) : load.voice;
  let left = capacity - delivered.voice;
  const others = CLASSES.slice(1);
  for (const c of others) {
    delivered[c.id] = Math.min(load[c.id], c.share * capacity, left);
    left -= delivered[c.id]!;
  }
  // Share leftover capacity among classes still wanting more, in proportion to their guarantees.
  for (let guard = 0; left > 1e-9 && guard < 10; guard++) {
    const wanting = others.filter((c) => load[c.id] - delivered[c.id]! > 1e-9);
    if (!wanting.length) break;
    const weight = wanting.reduce((n, c) => n + c.share, 0);
    let used = 0;
    for (const c of wanting) {
      const extra = Math.min(load[c.id] - delivered[c.id]!, (left * c.share) / weight);
      delivered[c.id]! += extra;
      used += extra;
    }
    left -= used;
  }
  return CLASSES.map((c) => {
    const d = delivered[c.id]!;
    const dropped = load[c.id] - d;
    const delay: ClassResult['delay'] =
      c.id === 'voice' ? 'low' : !congested ? 'low' : dropped > 1e-9 ? 'high' : 'moderate';
    return { id: c.id, offered: load[c.id], delivered: d, dropped, delay };
  });
}

export const QOS_PRESETS: { id: string; label: string; capacity: number; load: Load }[] = [
  {
    id: 'normal',
    label: 'A normal hour',
    capacity: 100,
    load: { voice: 6, video: 25, business: 20, 'best-effort': 25, scavenger: 5 },
  },
  {
    id: 'backup',
    label: 'The backup runs at noon',
    capacity: 100,
    load: { voice: 6, video: 25, business: 20, 'best-effort': 25, scavenger: 60 },
  },
  {
    id: 'calls',
    label: 'Too many calls on a busy link',
    capacity: 100,
    load: { voice: 18, video: 30, business: 25, 'best-effort': 30, scavenger: 5 },
  },
];
