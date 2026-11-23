import type { ScenarioDef } from '@/engine';
import { arpLocal } from './arp-local';

/** Registry of every simulation scenario, keyed by id. Lessons embed scenarios by id. */
export const scenarios: Record<string, ScenarioDef> = {
  [arpLocal.id]: arpLocal,
};

export function getScenario(id: string): ScenarioDef {
  const s = scenarios[id];
  if (!s) throw new Error(`Unknown scenario "${id}"`);
  return s;
}
