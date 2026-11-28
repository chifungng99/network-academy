/**
 * Wi-Fi channel planning: which neighbouring access points interfere, for the channel planner.
 *
 * 2.4 GHz channels are 5 MHz apart but about 20 MHz wide (22 MHz for 802.11b), so channels fewer
 * than 5 apart overlap: only 1, 6 and 11 (in most regions) are clear of each other. Two APs on the
 * same channel share it — co-channel contention: they take turns, halving the airtime. Two APs on
 * overlapping channels interfere — adjacent-channel interference: each is noise to the other, which
 * is worse.
 *
 * 5 GHz channels are 20 MHz apart (36, 40, 44…) and don't overlap at 20 MHz. Bonding them into
 * 40 or 80 MHz channels uses blocks of 2 or 4; two APs whose blocks share any 20 MHz channel interfere.
 */

export type Band = '2.4' | '5';
export type Width = 20 | 40 | 80;

export const CHANNELS_24 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
/** 20 MHz channels in UNII-1 and UNII-3 (UNII-2 needs DFS radar detection, left out to keep it simple). */
export const CHANNELS_5 = [36, 40, 44, 48, 149, 153, 157, 161];

/** The 20 MHz channels a 5 GHz channel occupies at a given width (its bonded block). */
export function block(channel: number, width: Width): number[] {
  if (width === 20) return [channel];
  const groups = channel < 100 ? [36, 40, 44, 48] : [149, 153, 157, 161];
  const size = width / 20;
  const i = groups.indexOf(channel);
  const start = Math.floor(i / size) * size;
  return groups.slice(start, start + size);
}

export type Relation = 'clear' | 'co-channel' | 'adjacent';

/** How two neighbouring APs' channels relate. */
export function relation(band: Band, a: number, b: number, width: Width = 20): Relation {
  if (band === '2.4') {
    if (a === b) return 'co-channel';
    return Math.abs(a - b) < 5 ? 'adjacent' : 'clear';
  }
  const ba = block(a, width);
  const bb = block(b, width);
  if (ba.join() === bb.join()) return 'co-channel';
  return ba.some((c) => bb.includes(c)) ? 'adjacent' : 'clear';
}

/** Six APs in a 3 × 2 grid; neighbours are horizontally or vertically adjacent (their cells overlap). */
export const NEIGHBOURS: [number, number][] = [
  [0, 1],
  [1, 2],
  [3, 4],
  [4, 5],
  [0, 3],
  [1, 4],
  [2, 5],
];

export interface PlanResult {
  pairs: { a: number; b: number; relation: Relation }[];
  coChannel: number;
  adjacent: number;
  /** Per AP: the worst relation it has with any neighbour. */
  worst: Relation[];
}

export function assess(band: Band, channels: number[], width: Width = 20): PlanResult {
  const pairs = NEIGHBOURS.map(([a, b]) => ({
    a,
    b,
    relation: relation(band, channels[a]!, channels[b]!, width),
  }));
  const rank: Record<Relation, number> = { clear: 0, 'co-channel': 1, adjacent: 2 };
  const worst = channels.map((_, i) =>
    pairs
      .filter((p) => p.a === i || p.b === i)
      .reduce<Relation>((w, p) => (rank[p.relation] > rank[w] ? p.relation : w), 'clear'),
  );
  return {
    pairs,
    coChannel: pairs.filter((p) => p.relation === 'co-channel').length,
    adjacent: pairs.filter((p) => p.relation === 'adjacent').length,
    worst,
  };
}

export const PRESETS: { id: string; label: string; band: Band; width: Width; channels: number[] }[] = [
  { id: 'all6', label: 'Every AP on channel 6', band: '2.4', width: 20, channels: [6, 6, 6, 6, 6, 6] },
  { id: '123', label: 'Channels 1, 2, 3 …', band: '2.4', width: 20, channels: [1, 2, 3, 4, 5, 6] },
  { id: '1611', label: 'The 1 / 6 / 11 pattern', band: '2.4', width: 20, channels: [1, 6, 11, 11, 1, 6] },
  {
    id: '5g20',
    label: '5 GHz, 20 MHz, all different',
    band: '5',
    width: 20,
    channels: [36, 44, 149, 157, 40, 48],
  },
  {
    id: '5g80',
    label: 'The same plan at 80 MHz',
    band: '5',
    width: 80,
    channels: [36, 44, 149, 157, 40, 48],
  },
];
