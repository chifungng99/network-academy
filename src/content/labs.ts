/**
 * Lab loader: every labs/<id>.mdx is a practical lab. Frontmatter is validated and loaded eagerly
 * (for the labs list); bodies are code-split like lessons.
 */
import type { ComponentType } from 'react';
import { labFrontmatter, type LabFrontmatter } from './schema';

type MdxModule = { default: ComponentType; frontmatter: unknown };

const bodies = import.meta.glob<MdxModule>('./labs/*.mdx');
const matter = import.meta.glob<unknown>('./labs/*.mdx', {
  eager: true,
  import: 'default',
  query: '?frontmatter',
});

export interface LabMeta extends LabFrontmatter {
  id: string;
}

export const labIndex: Record<string, LabMeta> = {};
const loaders: Record<string, () => Promise<MdxModule>> = {};

for (const [path, fm] of Object.entries(matter)) {
  const m = /\.\/labs\/([^/]+)\.mdx(\?frontmatter)?$/.exec(path);
  if (!m) continue;
  const id = m[1]!;
  const parsed = labFrontmatter.safeParse(fm);
  if (!parsed.success) {
    throw new Error(
      `Invalid frontmatter in ${path}: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
    );
  }
  labIndex[id] = { ...parsed.data, id };
  loaders[id] = bodies[path.replace('?frontmatter', '')]!;
}

export const labs = (): LabMeta[] => Object.values(labIndex).sort((a, b) => a.number - b.number);

export function loadLab(id: string): Promise<MdxModule> {
  const l = loaders[id];
  return l ? l() : Promise.reject(new Error(`No lab ${id}`));
}

/** "L04" for lab number 4. */
export const labCode = (n: number) => `L${String(n).padStart(2, '0')}`;

/** The labs that practise a lesson (by "module/topic" key), in lab order. */
export function labsFor(topicKey: string): LabMeta[] {
  return labs().filter((l) => l.topics.includes(topicKey));
}
