import { beforeAll, describe, expect, it } from 'vitest';
import type { Question } from '@/content/schema';
import { loadAllQuestionBanks } from '@/content/checks';
import { lessonIndex } from '@/content/lessons';
import { blueprints, getObjective } from '@/content/objectives';
import { blueprintCoverage, coverageReport, MIN_QUESTIONS, type BlueprintCoverage } from '@/lib/coverage';

let banks: Record<string, Question[]> = {};
let all: BlueprintCoverage[] = [];
beforeAll(async () => {
  banks = await loadAllQuestionBanks();
  all = blueprints.map((b) => blueprintCoverage(b, lessonIndex, banks));
});

describe('objective coverage', () => {
  it('every objective of both exams has at least one lesson and three questions', () => {
    for (const c of all)
      for (const o of c.objectives) {
        expect(o.lessons.length, `${o.id}: lessons`).toBeGreaterThanOrEqual(1);
        expect(o.questions, `${o.id}: questions`).toBeGreaterThanOrEqual(MIN_QUESTIONS);
      }
  });

  it('every sub-item is mapped to lessons that exist and teach its parent objective', () => {
    for (const b of blueprints)
      for (const d of b.domains)
        for (const o of d.objectives)
          for (const s of o.subs ?? []) {
            expect(s.id.startsWith(`${o.id}.`), s.id).toBe(true);
            expect(s.lessons.length, s.id).toBeGreaterThan(0);
            for (const k of s.lessons) {
              expect(lessonIndex[k], `${s.id}: ${k}`).toBeDefined();
            }
          }
  });

  it('CCNA v2.0 has the 29 official objectives, 30 sub-items and weights adding to 100', () => {
    const ccna = blueprints.find((b) => b.id === 'ccna2')!;
    expect(ccna.domains.flatMap((d) => d.objectives)).toHaveLength(29);
    expect(ccna.domains.flatMap((d) => d.objectives.flatMap((o) => o.subs ?? []))).toHaveLength(30);
    for (const b of blueprints)
      expect(
        b.domains.reduce((n, d) => n + d.weight, 0),
        b.id,
      ).toBe(100);
  });

  it('sub-item ids resolve to their objective', () => {
    expect(getObjective('ccna2:4.7.d')?.id).toBe('ccna2:4.7');
  });

  it('every objective a lesson or question cites exists in a blueprint', () => {
    const cited = new Set<string>();
    for (const l of Object.values(lessonIndex)) l.objectives.forEach((o) => cited.add(o));
    for (const qs of Object.values(banks)) for (const q of qs) q.objectives.forEach((o) => cited.add(o));
    for (const id of cited) expect(getObjective(id), id).toBeDefined();
  });

  it('docs/COVERAGE.md is up to date (run with -u to regenerate)', async () => {
    await expect(coverageReport(all, lessonIndex)).toMatchFileSnapshot('../../docs/COVERAGE.md');
  });
});
