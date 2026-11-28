/**
 * Spine-leaf fabric arithmetic, for the spine-leaf explorer.
 *
 * Every leaf connects to every spine; servers connect only to leaves. So traffic between servers
 * on different leaves always crosses exactly three switches (leaf → spine → leaf), and there are as
 * many equal-cost paths as there are spines (ECMP). A leaf's oversubscription ratio compares the
 * bandwidth its servers can offer with the bandwidth of its uplinks.
 */

export interface FabricInput {
  spines: number;
  leaves: number;
  /** Uplink speed per leaf-to-spine link, Gb/s. */
  uplinkGbps: number;
  serversPerLeaf: number;
  serverGbps: number;
  /** Spines that have failed. */
  failedSpines: number;
}

export interface FabricResult {
  /** Server-facing bandwidth per leaf, Gb/s. */
  downlinkGbps: number;
  /** Working uplink bandwidth per leaf, Gb/s. */
  uplinkGbps: number;
  /** Oversubscription as "x:1" (Infinity if no uplinks work). */
  ratio: number;
  /** Equal-cost paths between two servers on different leaves. */
  paths: number;
  /** Switches crossed leaf-to-leaf (always 3 while any spine works). */
  hops: number;
  /** Share of leaf-to-leaf capacity left after failures. */
  capacityLeft: number;
  /** Cables between leaves and spines. */
  fabricLinks: number;
  /** Ports each spine needs (one per leaf). */
  spinePorts: number;
}

export function fabric(f: FabricInput): FabricResult {
  const working = Math.max(0, f.spines - f.failedSpines);
  const downlinkGbps = f.serversPerLeaf * f.serverGbps;
  const uplinkGbps = working * f.uplinkGbps;
  return {
    downlinkGbps,
    uplinkGbps,
    ratio: uplinkGbps ? downlinkGbps / uplinkGbps : Infinity,
    paths: working,
    hops: working ? 3 : 0,
    capacityLeft: f.spines ? working / f.spines : 0,
    fabricLinks: f.spines * f.leaves,
    spinePorts: f.leaves,
  };
}

/** A plain-language verdict on an oversubscription ratio. */
export function ratioVerdict(r: number): string {
  if (!Number.isFinite(r)) return 'No working uplinks: the leaf is cut off from the rest of the fabric.';
  if (r <= 1) return 'Non-blocking: the uplinks can carry everything the servers can send.';
  if (r <= 3) return 'A typical data-centre design: servers rarely all send at full speed at once.';
  return 'Heavily oversubscribed: busy periods will congest the uplinks.';
}
