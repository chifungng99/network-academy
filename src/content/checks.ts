/**
 * Question bank loader: every modules/<module>/<topic>.checks.ts exports `questions`.
 * Questions are validated (and defaults applied) by the Zod schema on load.
 */
import { question, type Question, type QuestionInput } from './schema';

const files = import.meta.glob<QuestionInput[]>('./modules/*/*.checks.ts', {
  eager: true,
  import: 'questions',
});

const bank: Record<string, Question[]> = {};
for (const [path, qs] of Object.entries(files)) {
  const m = /\.\/modules\/([^/]+)\/([^/]+)\.checks\.ts$/.exec(path);
  if (!m) continue;
  bank[`${m[1]}/${m[2]}`] = qs.map((q) => {
    const parsed = question.safeParse(q);
    if (!parsed.success)
      throw new Error(
        `Invalid question ${q.id} in ${path}: ${parsed.error.issues.map((i) => i.message).join('; ')}`,
      );
    return parsed.data;
  });
}

export function getQuestions(topicKey: string): Question[] {
  return bank[topicKey] ?? [];
}

export function allQuestionBanks(): Record<string, Question[]> {
  return bank;
}

export function normaliseAnswer(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Grades one answer. `value` is an option id, option ids, typed text, or ordered item ids. */
export function isCorrect(q: Question, value: unknown): boolean {
  switch (q.type) {
    case 'single':
      return value === q.answer;
    case 'multi': {
      const v = Array.isArray(value) ? [...value].sort() : [];
      return JSON.stringify(v) === JSON.stringify([...q.answer].sort());
    }
    case 'input':
      return typeof value === 'string' && q.accept.map(normaliseAnswer).includes(normaliseAnswer(value));
    case 'order':
      return JSON.stringify(value) === JSON.stringify(q.answer);
  }
}
