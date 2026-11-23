import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parse } from 'yaml';
import type { Plugin } from 'vite';

const SUFFIX = '?frontmatter';
const PREFIX = '\0lesson-frontmatter:';

/**
 * Lets the app import ONLY a lesson's frontmatter: `import fm from './lesson.mdx?frontmatter'`.
 * The dashboard and navigation need every lesson's metadata up front, but lesson bodies (and the
 * simulations they embed) should be code-split and loaded on demand.
 *
 * The import is resolved to a virtual module id (not ending in .mdx) so the MDX compiler never
 * touches it.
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
      const data = m ? parse(m[1]!) : {};
      return `export default ${JSON.stringify(data)};`;
    },
  };
}
