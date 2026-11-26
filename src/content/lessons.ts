/**
 * Lesson loader. Every MDX file under modules/<module-id>/<topic-id>.mdx is a lesson; its
 * frontmatter is validated against the schema. Lesson bodies are code-split (loaded on demand);
 * frontmatter is loaded eagerly so the dashboard knows each lesson's requirements.
 */
import { modules } from './curriculum';
import type { ComponentType } from 'react';
import { lessonFrontmatter, type LessonFrontmatter } from './schema';

type MdxModule = { default: ComponentType; frontmatter: unknown };

const bodies = import.meta.glob<MdxModule>('./modules/*/*.mdx');
// `?frontmatter` (tooling/mdx-frontmatter-plugin.ts) loads only the YAML header, so bodies stay code-split.
const matter = import.meta.glob<unknown>('./modules/*/*.mdx', {
  eager: true,
  import: 'default',
  query: '?frontmatter',
});

const keyOf = (path: string) => {
  const m = /\.\/modules\/([^/]+)\/([^/]+)\.mdx(\?frontmatter)?$/.exec(path);
  return m ? `${m[1]}/${m[2]}` : null;
};

export interface LessonMeta extends LessonFrontmatter {
  key: string;
  moduleId: string;
  topicId: string;
}

export const lessonIndex: Record<string, LessonMeta> = {};
const loaders: Record<string, () => Promise<MdxModule>> = {};

for (const [path, fm] of Object.entries(matter)) {
  const key = keyOf(path);
  if (!key) continue;
  const parsed = lessonFrontmatter.safeParse(fm);
  if (!parsed.success) {
    throw new Error(
      `Invalid frontmatter in ${path}: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
    );
  }
  const [moduleId, topicId] = key.split('/') as [string, string];
  lessonIndex[key] = { ...parsed.data, key, moduleId, topicId };
  loaders[key] = bodies[path.replace('?frontmatter', '')]!;
}

/** The first lesson, in curriculum order, that embeds a simulation (its "home" lesson). */
export function homeLessonFor(scenarioId: string): LessonMeta | undefined {
  for (const m of modules)
    for (const t of m.topics) {
      const l = lessonIndex[`${m.id}/${t.id}`];
      if (l?.simulations.includes(scenarioId)) return l;
    }
  return undefined;
}

export function hasLesson(moduleId: string, topicId: string): boolean {
  return `${moduleId}/${topicId}` in lessonIndex;
}

export function loadLesson(key: string): Promise<MdxModule> {
  const l = loaders[key];
  if (!l) return Promise.reject(new Error(`No lesson ${key}`));
  return l();
}
