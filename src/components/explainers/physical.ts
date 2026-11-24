/**
 * Physical-layer models behind the Module 04 explainers: auto-negotiation and duplex mismatch,
 * and the cable/transceiver catalogue. Pure functions; values are from the IEEE 802.3 and
 * TIA-568 families as commonly specified (docs/ACCURACY.md lists the simplifications).
 */

// ── Speed, duplex and auto-negotiation ───────────────────────────────────

export type PortSetting =
  { mode: 'auto' } | { mode: 'forced'; speed: 10 | 100 | 1000; duplex: 'full' | 'half' };

export type Duplex = 'full' | 'half';

export interface LinkSide {
  speed: number;
  duplex: Duplex;
  /** How this side arrived at its setting. */
  how: string;
}

export interface LinkResult {
  up: boolean;
  a?: LinkSide;
  b?: LinkSide;
  mismatch: boolean;
  explanation: string;
}

/**
 * What two 10/100/1000BASE-T ports settle on (IEEE 802.3 clause 28 auto-negotiation, with
 * parallel detection when the partner doesn't negotiate).
 */
export function negotiate(a: PortSetting, b: PortSetting): LinkResult {
  if (a.mode === 'auto' && b.mode === 'auto') {
    const side: LinkSide = {
      speed: 1000,
      duplex: 'full',
      how: 'negotiated (both advertise 10/100/1000, full and half)',
    };
    return {
      up: true,
      a: side,
      b: side,
      mismatch: false,
      explanation: 'Both ports auto-negotiate and pick the best common mode: 1000 Mb/s full duplex.',
    };
  }
  if (a.mode === 'forced' && b.mode === 'forced') {
    if (a.speed !== b.speed)
      return {
        up: false,
        mismatch: false,
        explanation: `Speed mismatch (${a.speed} vs ${b.speed} Mb/s): the signalling is different, so the link never comes up.`,
      };
    const mismatch = a.duplex !== b.duplex;
    return {
      up: true,
      a: { speed: a.speed, duplex: a.duplex, how: 'forced' },
      b: { speed: b.speed, duplex: b.duplex, how: 'forced' },
      mismatch,
      explanation: mismatch
        ? 'Both sides are forced, to different duplex settings — a duplex mismatch. The link is up, but traffic suffers.'
        : 'Both sides are forced to the same speed and duplex. It works — as long as nobody changes one end.',
    };
  }
  // One side forced, the other auto: the auto side can't negotiate, so it uses parallel detection.
  const forced = (a.mode === 'forced' ? a : b) as Extract<PortSetting, { mode: 'forced' }>;
  const forcedIsA = a.mode === 'forced';
  if (forced.speed === 1000) {
    return {
      up: false,
      mismatch: false,
      explanation:
        '1000BASE-T requires auto-negotiation (it is how the two ends agree which one provides the clock), so a port forced to 1000 Mb/s with negotiation disabled usually won’t link with an auto-negotiating partner. Many devices quietly keep negotiation on when you set 1000 — behaviour varies by vendor.',
    };
  }
  const forcedSide: LinkSide = { speed: forced.speed, duplex: forced.duplex, how: 'forced' };
  const autoSide: LinkSide = {
    speed: forced.speed,
    duplex: 'half',
    how: 'parallel detection: it can sense the speed from the signal, but not the duplex, so it must assume half',
  };
  const mismatch = forced.duplex === 'full';
  return {
    up: true,
    a: forcedIsA ? forcedSide : autoSide,
    b: forcedIsA ? autoSide : forcedSide,
    mismatch,
    explanation: mismatch
      ? `The auto side detects ${forced.speed} Mb/s but can’t learn the duplex, so it falls back to half duplex while the forced side runs full duplex: the classic duplex mismatch.`
      : `The auto side detects ${forced.speed} Mb/s and falls back to half duplex, which happens to match. It works, but half duplex is slow and collision-prone.`,
  };
}

export interface Counters {
  framesSent: number;
  collisions: number;
  lateCollisions: number;
  crc: number;
  runts: number;
}

export interface TrafficResult {
  a: Counters;
  b: Counters;
  /** Frames that arrived intact at the far end. */
  deliveredAtoB: number;
  deliveredBtoA: number;
}

const emptyCounters = (): Counters => ({ framesSent: 0, collisions: 0, lateCollisions: 0, crc: 0, runts: 0 });

/**
 * A simple slotted model of traffic over the link. In each slot each side sends with probability
 * `load`. Simultaneous sends interact according to each side's duplex:
 * - full ↔ full: no interaction;
 * - half ↔ half: both detect a (normal) collision and retry later;
 * - half ↔ full (mismatch): the half side senses the incoming frame part-way through its own, so it
 *   records a collision — usually a *late* collision, past the first 64 bytes — and aborts its frame
 *   with a jam signal. The full side receives that cut-off frame as a runt with a bad CRC. The full
 *   side's own frame uses the other wire pair, so it arrives intact.
 */
export function simulateTraffic(link: LinkResult, slots: number, load: number, seed = 1): TrafficResult {
  const a = emptyCounters();
  const b = emptyCounters();
  const res: TrafficResult = { a, b, deliveredAtoB: 0, deliveredBtoA: 0 };
  if (!link.up || !link.a || !link.b) return res;
  let h = seed >>> 0 || 1;
  const rand = () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h / 0x100000000;
  };
  for (let i = 0; i < slots; i++) {
    const sa = rand() < load;
    const sb = rand() < load;
    if (sa) a.framesSent++;
    if (sb) b.framesSent++;
    if (!(sa && sb)) {
      if (sa) res.deliveredAtoB++;
      if (sb) res.deliveredBtoA++;
      continue;
    }
    const da = link.a.duplex;
    const db = link.b.duplex;
    if (da === 'full' && db === 'full') {
      res.deliveredAtoB++;
      res.deliveredBtoA++;
    } else if (da === 'half' && db === 'half') {
      a.collisions++;
      b.collisions++;
    } else {
      const half = da === 'half' ? a : b;
      const full = da === 'half' ? b : a;
      half.collisions++;
      // Most frames are longer than 64 bytes, so the collision is usually detected late.
      if (rand() < 0.8) half.lateCollisions++;
      full.runts++;
      full.crc++;
      // The full side's frame travels on its own pair, so it still reaches the half side intact.
      if (half === a) res.deliveredBtoA++;
      else res.deliveredAtoB++;
    }
  }
  return res;
}

// ── Cables and transceivers ──────────────────────────────────────────────

export type MediaKind = 'copper' | 'multimode' | 'singlemode' | 'dac';

export interface MediaOption {
  standard: string;
  speedGbps: number;
  maxMetres: number;
  kind: MediaKind;
  medium: string;
  connector: string;
  /** Immune to electromagnetic interference and doesn't carry electrical potential between buildings. */
  emiImmune: boolean;
  notes?: string;
}

/** A representative catalogue (not exhaustive). Distances are the standard maximums. */
export const MEDIA: MediaOption[] = [
  {
    standard: '1000BASE-T',
    speedGbps: 1,
    maxMetres: 100,
    kind: 'copper',
    medium: 'Cat5e or better UTP',
    connector: 'RJ45',
    emiImmune: false,
  },
  {
    standard: '2.5GBASE-T',
    speedGbps: 2.5,
    maxMetres: 100,
    kind: 'copper',
    medium: 'Cat5e or better',
    connector: 'RJ45',
    emiImmune: false,
    notes: 'Common for Wi-Fi 6/7 access points',
  },
  {
    standard: '10GBASE-T',
    speedGbps: 10,
    maxMetres: 55,
    kind: 'copper',
    medium: 'Cat6',
    connector: 'RJ45',
    emiImmune: false,
    notes: '55 m on Cat6; 100 m needs Cat6a',
  },
  {
    standard: '10GBASE-T',
    speedGbps: 10,
    maxMetres: 100,
    kind: 'copper',
    medium: 'Cat6a',
    connector: 'RJ45',
    emiImmune: false,
  },
  {
    standard: '25GBASE-T / 40GBASE-T',
    speedGbps: 40,
    maxMetres: 30,
    kind: 'copper',
    medium: 'Cat8',
    connector: 'RJ45',
    emiImmune: false,
    notes: 'Data-centre rows only',
  },
  {
    standard: '1000BASE-SX',
    speedGbps: 1,
    maxMetres: 550,
    kind: 'multimode',
    medium: 'OM2 multimode, 850 nm',
    connector: 'LC (SFP)',
    emiImmune: true,
  },
  {
    standard: '1000BASE-LX',
    speedGbps: 1,
    maxMetres: 10_000,
    kind: 'singlemode',
    medium: 'OS2 single-mode, 1310 nm',
    connector: 'LC (SFP)',
    emiImmune: true,
  },
  {
    standard: '10GBASE-SR',
    speedGbps: 10,
    maxMetres: 400,
    kind: 'multimode',
    medium: 'OM4 multimode, 850 nm (300 m on OM3)',
    connector: 'LC (SFP+)',
    emiImmune: true,
  },
  {
    standard: '10GBASE-LR',
    speedGbps: 10,
    maxMetres: 10_000,
    kind: 'singlemode',
    medium: 'OS2 single-mode, 1310 nm',
    connector: 'LC (SFP+)',
    emiImmune: true,
  },
  {
    standard: '10GBASE-ER',
    speedGbps: 10,
    maxMetres: 40_000,
    kind: 'singlemode',
    medium: 'OS2 single-mode, 1550 nm',
    connector: 'LC (SFP+)',
    emiImmune: true,
  },
  {
    standard: '10G SFP+ DAC',
    speedGbps: 10,
    maxMetres: 7,
    kind: 'dac',
    medium: 'Twinax direct-attach copper',
    connector: 'SFP+ (fixed)',
    emiImmune: false,
    notes: 'Cheapest for switch-to-server in the same rack',
  },
  {
    standard: '25GBASE-SR',
    speedGbps: 25,
    maxMetres: 100,
    kind: 'multimode',
    medium: 'OM4 multimode, 850 nm',
    connector: 'LC (SFP28)',
    emiImmune: true,
  },
  {
    standard: '100GBASE-SR4',
    speedGbps: 100,
    maxMetres: 100,
    kind: 'multimode',
    medium: 'OM4 multimode, 8 fibres',
    connector: 'MPO (QSFP28)',
    emiImmune: true,
  },
  {
    standard: '100GBASE-LR4',
    speedGbps: 100,
    maxMetres: 10_000,
    kind: 'singlemode',
    medium: 'OS2 single-mode, 4 wavelengths',
    connector: 'LC (QSFP28)',
    emiImmune: true,
  },
];

export interface MediaRequest {
  metres: number;
  speedGbps: number;
  /** Near heavy machinery, lifts, fluorescent ballasts — or between buildings. */
  harshEnvironment: boolean;
}

/** Options that meet the distance and speed, ordered cheapest-first by media kind (DAC, copper, multimode, single-mode). */
export function pickMedia(req: MediaRequest): MediaOption[] {
  const rank: Record<MediaKind, number> = { dac: 0, copper: 1, multimode: 2, singlemode: 3 };
  return MEDIA.filter(
    (m) =>
      m.maxMetres >= req.metres &&
      m.speedGbps >= req.speedGbps &&
      m.speedGbps <= req.speedGbps * 4 &&
      (!req.harshEnvironment || m.emiImmune),
  ).sort((x, y) => rank[x.kind] - rank[y.kind] || x.speedGbps - y.speedGbps || x.maxMetres - y.maxMetres);
}

// ── Power over Ethernet ──────────────────────────────────────────────────

export interface PoeType {
  standard: string;
  name: string;
  /** Maximum power the switch port (PSE) sources. */
  pseWatts: number;
  /** Power guaranteed at the device (PD) after cable loss. */
  pdWatts: number;
  pairs: 2 | 4;
}

export const POE_TYPES: PoeType[] = [
  { standard: '802.3af (Type 1)', name: 'PoE', pseWatts: 15.4, pdWatts: 12.95, pairs: 2 },
  { standard: '802.3at (Type 2)', name: 'PoE+', pseWatts: 30, pdWatts: 25.5, pairs: 2 },
  { standard: '802.3bt (Type 3)', name: 'PoE++ / 4PPoE', pseWatts: 60, pdWatts: 51, pairs: 4 },
  { standard: '802.3bt (Type 4)', name: 'PoE++ / 4PPoE', pseWatts: 90, pdWatts: 71.3, pairs: 4 },
];

/** Total power a switch reserves when it allocates the full PSE power of each device's PoE type. */
export function poeBudget(devices: { type: number; count: number }[]): number {
  return devices.reduce((w, d) => w + POE_TYPES[d.type]!.pseWatts * d.count, 0);
}
