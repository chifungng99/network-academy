import type { ScenarioDef } from '@/engine';
import { arpLocal } from './arp-local';
import { remoteDelivery } from './remote-delivery';

/** Registry of every simulation scenario, keyed by id. Lessons embed scenarios by id. */
export const scenarios: Record<string, ScenarioDef> = {
  [arpLocal.id]: arpLocal,
  [remoteDelivery.id]: remoteDelivery,
};

export function getScenario(id: string): ScenarioDef {
  const s = scenarios[id];
  if (!s) throw new Error(`Unknown scenario "${id}"`);
  return s;
}
