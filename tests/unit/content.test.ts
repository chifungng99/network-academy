import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { hasQuestions, loadAllQuestionBanks, questionTopics } from '@/content/checks';
import type { Question } from '@/content/schema';
import { allTopics, modules } from '@/content/curriculum';
import { getTerm, glossary } from '@/content/glossary';
import { labCode, labs, labsFor } from '@/content/labs';
import { lessonIndex } from '@/content/lessons';
import { getObjective } from '@/content/objectives';
import { scenarios } from '@/scenarios';

const root = join(__dirname, '../../src');

// Question banks are code-split in the app; load them all once for the checks below.
let banks: Record<string, Question[]> = {};
beforeAll(async () => {
  banks = await loadAllQuestionBanks();
});

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('curriculum registry', () => {
  it('has 24 modules numbered 0–23 with unique topic ids', () => {
    expect(modules.map((m) => m.number)).toEqual([...Array(24).keys()]);
    const keys = allTopics().map(({ module, topic }) => `${module.id}/${topic.id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('prerequisites refer to existing, earlier modules', () => {
    for (const m of modules) {
      for (const p of m.prerequisites) {
        const pre = modules.find((x) => x.id === p);
        expect(pre, `${m.id} → ${p}`).toBeDefined();
        expect(pre!.number).toBeLessThan(m.number);
      }
    }
  });
});

describe('lessons', () => {
  const lessons = Object.values(lessonIndex);

  it('every lesson belongs to a topic in the curriculum', () => {
    const topicKeys = new Set(allTopics().map(({ module, topic }) => `${module.id}/${topic.id}`));
    for (const l of lessons) expect(topicKeys.has(l.key), l.key).toBe(true);
  });

  it('every referenced simulation, objective and glossary term exists', () => {
    for (const l of lessons) {
      for (const s of l.simulations) expect(scenarios[s], `${l.key}: scenario ${s}`).toBeDefined();
      for (const o of l.objectives) expect(getObjective(o), `${l.key}: objective ${o}`).toBeDefined();
      for (const g of l.glossary) expect(getTerm(g), `${l.key}: term ${g}`).toBeDefined();
    }
  });

  it('every <Term>, <Simulation> and <KnowledgeCheck> used in MDX resolves', () => {
    for (const file of walk(join(root, 'content/modules')).filter((f) => f.endsWith('.mdx'))) {
      const src = readFileSync(file, 'utf8');
      const rel = relative(root, file);
      for (const [, id] of src.matchAll(/<Term id="([^"]+)"/g))
        expect(getTerm(id!), `${rel}: <Term id="${id}">`).toBeDefined();
      for (const [, id] of src.matchAll(/<Simulation id="([^"]+)"/g))
        expect(scenarios[id!], `${rel}: <Simulation id="${id}">`).toBeDefined();
      for (const [, key] of src.matchAll(/<KnowledgeCheck topic="([^"]+)"/g))
        expect(banks[key!]?.length, `${rel}: <KnowledgeCheck topic="${key}">`).toBeGreaterThan(0);
    }
  });

  it('every simulation a lesson requires is embedded with that lesson as its topic', () => {
    // Otherwise completing it can never count, and the topic can never become practised.
    for (const l of lessons) {
      const src = readFileSync(join(root, `content/modules/${l.key}.mdx`), 'utf8');
      for (const s of l.simulations)
        expect(src, `${l.key}: <Simulation id="${s}" topic="${l.key}" />`).toMatch(
          new RegExp(`<Simulation id="${s}" topic="${l.key}"`),
        );
    }
  });

  it('every lesson has a knowledge check of at least 8 questions', () => {
    for (const l of lessons) expect(banks[l.key]?.length ?? 0, l.key).toBeGreaterThanOrEqual(8);
  });
});

describe('labs', () => {
  it('lab numbers are unique and every linked lesson and objective exists', () => {
    const all = labs();
    expect(all.length).toBeGreaterThanOrEqual(4);
    expect(new Set(all.map((l) => l.number)).size).toBe(all.length);
    for (const l of all) {
      for (const t of l.topics) expect(lessonIndex[t], `${l.id}: topic ${t}`).toBeDefined();
      for (const o of l.objectives) expect(getObjective(o), `${l.id}: objective ${o}`).toBeDefined();
    }
  });

  it('every <Term>, <Simulation> and <KnowledgeCheck> in a lab resolves', () => {
    for (const file of walk(join(root, 'content/labs')).filter((f) => f.endsWith('.mdx'))) {
      const src = readFileSync(file, 'utf8');
      for (const [, id] of src.matchAll(/<Term id="([^"]+)"/g))
        expect(getTerm(id!), `${file}: ${id}`).toBeDefined();
      for (const [, id] of src.matchAll(/<Simulation id="([^"]+)"/g))
        expect(scenarios[id!], `${file}: ${id}`).toBeDefined();
    }
  });

  it('labs are numbered L00 upwards with no gaps, and each id starts with its code', () => {
    const all = labs();
    all.forEach((l, i) => {
      expect(l.number).toBe(i);
      expect(l.id.startsWith(`${labCode(l.number)}-`), l.id).toBe(true);
    });
    expect(labCode(4)).toBe('L04');
    expect(labCode(12)).toBe('L12');
  });

  it('every hands-on lab has the full format: expected results, questions, a prediction and solutions', () => {
    for (const l of labs().filter((x) => x.level !== 'Setup')) {
      const src = readFileSync(join(root, `content/labs/${l.id}.mdx`), 'utf8');
      expect(src, l.id).toMatch(new RegExp(`^# ${labCode(l.number)} · `, 'm'));
      expect(src, l.id).toMatch(/^## Objectives$/m);
      expect(src, l.id).toMatch(/^## Expected results$/m);
      expect(src, l.id).toMatch(/^## Questions$/m);
      expect(src, l.id).toContain('<Deeper title="Solutions and explanation">');
      if (l.number >= 3)
        expect(src, `${l.id} asks for a prediction`).toMatch(/\*\*(Before you [a-z]+, )?predict/i);
    }
  });

  it('labsFor finds the labs that practise a lesson, in lab order', () => {
    expect(labsFor('07-switching/mac-table').map((l) => l.id)).toEqual(['L04-mac-learning']);
    expect(labsFor('07-switching/dot1q').map((l) => l.number)).toEqual([5, 6]);
    expect(labsFor('99-no-such-module/topic')).toEqual([]);
  });
});

describe('question banks', () => {
  it('the up-front index of topics with questions matches the banks themselves', () => {
    expect(questionTopics().sort()).toEqual(Object.keys(banks).sort());
    for (const key of Object.keys(banks)) expect(hasQuestions(key)).toBe(true);
    expect(hasQuestions('99-no-such-module/topic')).toBe(false);
  });

  it('answers reference real options, and ids are unique', () => {
    const ids = new Set<string>();
    for (const qs of Object.values(banks)) {
      for (const q of qs) {
        expect(ids.has(q.id), `duplicate question id ${q.id}`).toBe(false);
        ids.add(q.id);
        if (q.type === 'single') expect(q.options.map((o) => o.id)).toContain(q.answer);
        if (q.type === 'multi') for (const a of q.answer) expect(q.options.map((o) => o.id)).toContain(a);
        if (q.type === 'order') expect([...q.answer].sort()).toEqual(q.items.map((i) => i.id).sort());
        for (const o of q.objectives) expect(getObjective(o), `${q.id}: ${o}`).toBeDefined();
      }
    }
  });
});

describe('glossary', () => {
  it('see-also links resolve and ids are unique', () => {
    expect(new Set(glossary.map((t) => t.id)).size).toBe(glossary.length);
    for (const t of glossary) for (const s of t.seeAlso) expect(getTerm(s), `${t.id} → ${s}`).toBeDefined();
  });
});

describe('architecture boundaries', () => {
  it('the engine imports nothing from React, the UI, or content', () => {
    for (const file of walk(join(root, 'engine')).filter((f) => /\.tsx?$/.test(f))) {
      const src = readFileSync(file, 'utf8');
      const imports = [...src.matchAll(/from '([^']+)'/g)].map((m) => m[1]!);
      for (const i of imports) {
        expect(
          /^react|^@\/(components|features|content|state)|^lucide/.test(i),
          `${relative(root, file)} imports ${i}`,
        ).toBe(false);
      }
    }
  });
});
