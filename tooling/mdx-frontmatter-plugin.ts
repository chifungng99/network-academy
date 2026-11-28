import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parse } from 'yaml';
import type { Plugin } from 'vite';
import { labFrontmatter, lessonFrontmatter } from '../src/content/schema.ts';

const SUFFIX = '?frontmatter';
const PREFIX = '\0lesson-frontmatter:';

/**
 * Lets the app import ONLY a lesson's frontmatter: `import fm from './lesson.mdx?frontmatter'`.
 * The dashboard and navigation need every lesson's metadata up front, but lesson bodies (and the
 * simulations they embed) should be code-split and loaded on demand.
 *
 * The import is resolved to a virtual module id (not ending in .mdx) so the MDX compiler never
 * touches it.
 *
 * The frontmatter is validated (and defaults applied) here, at build time, against the lesson or
 * lab schema — so invalid frontmatter fails the build, and the app doesn't need Zod at start-up.
 */
export function mdxFrontmatter(): Plugin {
  return {
    name: 'network-academy:mdx-frontmatter',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!source.endsWith(`.mdx${SUFFIX}`)) return null;
      const file = source.slice(0, -SUFFIX.length);
      const abs =
        file.startsWith('/') && !file.startsWith('/src/')
          ? file
          : resolve(importer ? dirname(importer) : process.cwd(), file.replace(/^\/src\//, './src/'));
      return PREFIX + abs;
    },
    async load(id) {
      if (!id.startsWith(PREFIX)) return null;
      const file = id.slice(PREFIX.length);
      this.addWatchFile(file);
      const src = await readFile(file, 'utf8');
      const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(src);
      const data: unknown = m ? parse(m[1]!) : {};
      const schema = /[\\/]labs[\\/]/.test(file) ? labFrontmatter : lessonFrontmatter;
      const parsed = schema.safeParse(data);
      if (!parsed.success)
        this.error(
          `Invalid frontmatter in ${file}: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
        );
      return `export default ${JSON.stringify(parsed.data)};`;
    },
  };
}
