/**
 * Question bank loader: every modules/<module>/<topic>.checks.ts exports `questions`.
 * Banks are code-split — each loads on demand, the first time a knowledge check, assessment or
 * the Practice page needs it — and is validated (with defaults applied) by the Zod schema then.
 * Which topics *have* a bank is known up front, without loading any questions.
 */
import { useEffect, useState } from 'react';
import type { Question, QuestionInput } from './schema';

const files = import.meta.glob<QuestionInput[]>('./modules/*/*.checks.ts', { import: 'questions' });

const loaders: Record<string, () => Promise<QuestionInput[]>> = {};
for (const [path, load] of Object.entries(files)) {
  const m = /\.\/modules\/([^/]+)\/([^/]+)\.checks\.ts$/.exec(path);
  if (m) loaders[`${m[1]}/${m[2]}`] = load;
}

/** Whether a topic has a question bank (known without loading it). */
export function hasQuestions(topicKey: string): boolean {
  return topicKey in loaders;
}

/** Every topic with a question bank, in file order. */
export function questionTopics(): string[] {
  return Object.keys(loaders);
}

const cache = new Map<string, Promise<Question[]>>();

/** Loads and validates one topic's questions (an empty list if it has none). */
export function loadQuestions(topicKey: string): Promise<Question[]> {
  const load = loaders[topicKey];
  if (!load) return Promise.resolve([]);
  let p = cache.get(topicKey);
  if (!p) {
    // The schema (and Zod) load with the first question bank, not at start-up.
    p = Promise.all([load(), import('./schema')]).then(([qs, { question }]) =>
      qs.map((q) => {
        const parsed = question.safeParse(q);
        if (!parsed.success)
          throw new Error(
            `Invalid question ${q.id} in ${topicKey}: ${parsed.error.issues.map((i) => i.message).join('; ')}`,
          );
        return parsed.data;
      }),
    );
    cache.set(topicKey, p);
  }
  return p;
}

/** Loads several topics' banks at once, keyed by topic. */
export async function loadQuestionBanks(topicKeys: string[]): Promise<Record<string, Question[]>> {
  const banks = await Promise.all(topicKeys.map(loadQuestions));
  return Object.fromEntries(topicKeys.map((k, i) => [k, banks[i]!]));
}

/** Every question bank in the course. */
export function loadAllQuestionBanks(): Promise<Record<string, Question[]>> {
  return loadQuestionBanks(questionTopics());
}

/** React hook: the banks for these topics, or null while they load. Pass a stable key list. */
export function useQuestionBanks(topicKeys: string[]): Record<string, Question[]> | null {
  const id = topicKeys.join('|');
  const [state, setState] = useState<{ id: string; banks: Record<string, Question[]> } | null>(null);
  useEffect(() => {
    let live = true;
    void loadQuestionBanks(id ? id.split('|') : []).then((banks) => {
      if (live) setState({ id, banks });
    });
    return () => {
      live = false;
    };
  }, [id]);
  return state?.id === id ? state.banks : null;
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
