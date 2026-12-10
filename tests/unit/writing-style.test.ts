import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '../../src');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

describe('writing style', () => {
  it('uses no em dashes anywhere in the app (see docs/CONTENT_GUIDE.md)', () => {
    const hits: string[] = [];
    for (const file of files(root).filter((f) => /\.(tsx?|mdx|css)$/.test(f))) {
      readFileSync(file, 'utf-8')
        .split('\n')
        .forEach((line, i) => {
          if (line.includes('—')) hits.push(`${relative(root, file)}:${i + 1}`);
        });
    }
    expect(hits).toEqual([]);
  });
});
