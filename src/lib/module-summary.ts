import type { ModuleDef } from '@/content/curriculum';
import { lessonIndex } from '@/content/lessons';
import { hasAssessment } from './module-status';
import type { TopicRow } from './topic-status';

export interface ModuleSummary {
  lessons: number;
  published: number;
  /** Estimated minutes across the published lessons. */
  minutes: number;
  /** Distinct simulations embedded in the module's lessons. */
  simulations: number;
  /** Topics practised or mastered. */
  done: number;
  /** Topics in progress or needing review. */
  started: number;
  assessment: boolean;
  /** Distinct exam objectives the module's lessons cover, in first-seen order. */
  objectives: string[];
}

/** Everything a module card or overview shows, from the curriculum, lesson metadata and progress rows. */
export function summariseModule(mod: ModuleDef, rows: TopicRow[]): ModuleSummary {
  const mine = rows.filter((r) => r.moduleId === mod.id);
  const lessons = mod.topics.map((t) => lessonIndex[`${mod.id}/${t.id}`]).filter((l) => l !== undefined);
  const sims = new Set(lessons.flatMap((l) => l.simulations));
  const objectives = [...new Set(lessons.flatMap((l) => l.objectives))].sort(compareObjectives);
  return {
    lessons: mod.topics.length,
    published: lessons.length,
    minutes: lessons.reduce((n, l) => n + l.estMinutes, 0),
    simulations: sims.size,
    done: mine.filter((r) => r.status === 'practised' || r.status === 'mastered').length,
    started: mine.filter((r) => r.status === 'in-progress' || r.status === 'needs-review').length,
    assessment: hasAssessment(mod.id),
    objectives,
  };
}

/** CCNA before Network+, then numerically: ccna2:1.2 < ccna2:1.10 < np009:1.1. */
export function compareObjectives(a: string, b: string): number {
  const [ba, na = ''] = a.split(':');
  const [bb, nb = ''] = b.split(':');
  if (ba !== bb) return (ba ?? '').localeCompare(bb ?? '');
  const pa = na.split('.').map(Number);
  const pb = nb.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** "45 min", "1 h", "2 h 30 min". */
export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** "CCNA 1.2" or "N+ 3.5", for an objective id like "ccna2:1.2". */
export function objectiveShort(id: string): string {
  return id.replace('ccna2:', 'CCNA ').replace('np009:', 'N+ ');
}
