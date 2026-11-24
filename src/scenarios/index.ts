import type { ScenarioDef } from '@/engine';
import { arpLocal } from './arp-local';
import { dnsResolution } from './dns-resolution';
import { natPat } from './nat-pat';
import { remoteDelivery } from './remote-delivery';
import { tcpWeb } from './tcp-web';

/** Registry of every simulation scenario, keyed by id. Lessons embed scenarios by id. */
export const scenarios: Record<string, ScenarioDef> = {
  [arpLocal.id]: arpLocal,
  [remoteDelivery.id]: remoteDelivery,
  [tcpWeb.id]: tcpWeb,
  [dnsResolution.id]: dnsResolution,
  [natPat.id]: natPat,
};

export function getScenario(id: string): ScenarioDef {
  const s = scenarios[id];
  if (!s) throw new Error(`Unknown scenario "${id}"`);
  return s;
}
