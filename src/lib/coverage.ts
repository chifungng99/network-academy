/**
 * Objective coverage: for every exam objective, the lessons that teach it and the questions that test
 * it, against the specification's target (at least 1 lesson and 3 questions per objective). Pure, so
 * the test suite can check the targets and keep docs/COVERAGE.md up to date.
 */
import type { Question } from '@/content/schema';
import type { Blueprint } from '@/content/objectives';

export const MIN_LESSONS = 1;
export const MIN_QUESTIONS = 3;

export interface LessonInfo {
  title: string;
  objectives: string[];
}

export interface ObjectiveCoverage {
  id: string;
  title: string;
  lessons: string[];
  questions: number;
  met: boolean;
  subs: { id: string; title: string; lessons: string[] }[];
}

export interface BlueprintCoverage {
  blueprint: Blueprint;
  objectives: ObjectiveCoverage[];
  /** Objectives meeting both targets. */
  met: number;
}

/** True when `id` is the objective or one of its sub-items. */
const within = (objective: string) => (id: string) => id === objective || id.startsWith(`${objective}.`);

export function blueprintCoverage(
  blueprint: Blueprint,
  lessons: Record<string, LessonInfo>,
  banks: Record<string, Question[]>,
): BlueprintCoverage {
  const objectives = blueprint.domains.flatMap((d) =>
    d.objectives.map((o): ObjectiveCoverage => {
      const match = within(o.id);
      const taught = Object.entries(lessons)
        .filter(([, l]) => l.objectives.some(match))
        .map(([k]) => k)
        .sort();
      let questions = 0;
      for (const [key, qs] of Object.entries(banks)) {
        for (const q of qs) {
          const objs = q.objectives.length ? q.objectives : (lessons[key]?.objectives ?? []);
          if (objs.some(match)) questions++;
        }
      }
      return {
        id: o.id,
        title: o.title,
        lessons: taught,
        questions,
        met: taught.length >= MIN_LESSONS && questions >= MIN_QUESTIONS,
        subs: (o.subs ?? []).map((s) => ({ id: s.id, title: s.title, lessons: s.lessons })),
      };
    }),
  );
  return { blueprint, objectives, met: objectives.filter((o) => o.met).length };
}

/** The coverage report as Markdown (docs/COVERAGE.md). */
export function coverageReport(all: BlueprintCoverage[], lessons: Record<string, LessonInfo>): string {
  const out: string[] = [
    '# Objective coverage',
    '',
    '_Generated from the objective lists and the course content by `tests/unit/coverage.test.ts`. Do not edit by hand: run `npx vitest run tests/unit/coverage.test.ts -u` after changing lessons, questions or objectives._',
    '',
    `Target (specification §14): every objective has at least ${MIN_LESSONS} lesson and ${MIN_QUESTIONS} questions. A question counts towards its own objectives, or its lesson's if it lists none; sub-items count towards their parent.`,
    '',
  ];
  for (const c of all) {
    const b = c.blueprint;
    out.push(`## ${b.name}`, '');
    out.push(
      `**${c.met} of ${c.objectives.length} objectives meet the target.** Verified ${b.verified.on} against ${b.verified.against}.`,
    );
    if (b.verified.notes) out.push('', b.verified.notes);
    out.push('');
    for (const d of b.domains) {
      out.push(`### ${d.id}.0 ${d.title} (${d.weight}%)`, '');
      out.push('| Objective | Lessons | Questions | Target |', '| --- | ---: | ---: | :---: |');
      for (const o of c.objectives.filter((x) => d.objectives.some((y) => y.id === x.id))) {
        out.push(
          `| ${o.id.split(':')[1]} ${o.title} | ${o.lessons.length} | ${o.questions} | ${o.met ? 'met' : '**not met**'} |`,
        );
      }
      const subs = c.objectives.filter((x) => d.objectives.some((y) => y.id === x.id)).flatMap((o) => o.subs);
      if (subs.length) {
        out.push('', 'Sub-items and the lessons that teach them:', '');
        for (const s of subs)
          out.push(
            `- ${s.id.split(':')[1]} ${s.title}: ${s.lessons.map((k) => lessons[k]?.title ?? k).join('; ')}`,
          );
      }
      out.push('');
    }
  }
  return `${out.join('\n').trimEnd()}\n`;
}
