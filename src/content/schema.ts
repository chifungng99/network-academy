/**
 * Content schemas. Lesson frontmatter and question banks are validated with Zod — at runtime in
 * development and in the content integrity tests — so a typo in an objective ID or simulation ID
 * fails the build instead of silently breaking a lesson.
 */
import { z } from 'zod';

/** Objective IDs: "ccna2:2.5.d" (CCNA 200-301 v2.0) or "np009:1.4" (Network+ N10-009). */
export const objectiveId = z
  .string()
  .regex(/^(ccna2|np009):\d+\.\d+(\.[a-z])?$/, 'Objective id must look like ccna2:2.5.d or np009:1.4');

export const lessonFrontmatter = z.object({
  title: z.string().min(3),
  summary: z.string().min(10),
  estMinutes: z.number().int().positive(),
  objectives: z.array(objectiveId).default([]),
  simulations: z.array(z.string()).default([]),
  glossary: z.array(z.string()).default([]),
  sources: z
    .array(z.object({ title: z.string(), url: z.string().url() }))
    .min(1, 'Every lesson must cite at least one source'),
  lastReviewed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type LessonFrontmatter = z.infer<typeof lessonFrontmatter>;

/** Practical labs (docs/PROJECT_SPECIFICATION.md §10): real tools, step by step. */
export const labFrontmatter = z.object({
  number: z.number().int().nonnegative(),
  title: z.string().min(3),
  summary: z.string().min(10),
  tools: z.array(z.string()).min(1),
  level: z.enum(['Setup', 'Beginner', 'Intermediate', 'Advanced']),
  estMinutes: z.number().int().positive(),
  /** Lessons this lab practises (module/topic keys). */
  topics: z.array(z.string()).default([]),
  objectives: z.array(objectiveId).default([]),
  sources: z.array(z.object({ title: z.string(), url: z.string().url() })).min(1),
  lastReviewed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type LabFrontmatter = z.infer<typeof labFrontmatter>;

const base = {
  id: z.string(),
  prompt: z.string(),
  explanation: z.string(),
  tags: z.array(z.string()).min(1),
  objectives: z.array(objectiveId).default([]),
  difficulty: z.enum(['foundation', 'core', 'stretch']).default('core'),
};

const option = z.object({ id: z.string(), label: z.string(), why: z.string().optional() });

export const question = z.discriminatedUnion('type', [
  z.object({ ...base, type: z.literal('single'), options: z.array(option).min(2), answer: z.string() }),
  z.object({
    ...base,
    type: z.literal('multi'),
    options: z.array(option).min(2),
    answer: z.array(z.string()).min(1),
  }),
  z.object({
    ...base,
    type: z.literal('input'),
    placeholder: z.string().optional(),
    /** Accepted answers after normalisation (trimmed, lowercased, whitespace collapsed). */
    accept: z.array(z.string()).min(1),
    format: z.enum(['text', 'ipv4', 'mac', 'number']).default('text'),
  }),
  z.object({
    ...base,
    type: z.literal('order'),
    items: z.array(z.object({ id: z.string(), label: z.string() })).min(2),
    answer: z.array(z.string()),
  }),
]);
export type Question = z.infer<typeof question>;
export type QuestionInput = z.input<typeof question>;

export const glossaryTerm = z.object({
  id: z.string(),
  term: z.string(),
  expansion: z.string().optional(),
  definition: z.string(),
  seeAlso: z.array(z.string()).default([]),
});
export type GlossaryTerm = z.infer<typeof glossaryTerm>;
