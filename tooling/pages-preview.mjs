// Serves dist/ the way GitHub Pages does, under a sub-path: real files with their types, and 404.html
// (with status 404) for anything else. Vite's own preview falls back to index.html for every path,
// which would hide a broken deep link. Used by the deploy rehearsal (npm run test:deploy).
// Usage: node tooling/pages-preview.mjs <port> <base path, e.g. /network-academy/>
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const [port = '4175', base = '/network-academy/'] = process.argv.slice(2);
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain',
};

async function file(path) {
  try {
    const s = await stat(path);
    return s.isFile() ? path : s.isDirectory() ? file(join(path, 'index.html')) : null;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let found = null;
  if (url.pathname.startsWith(base)) {
    const rel = normalize(decodeURIComponent(url.pathname.slice(base.length)));
    if (!rel.startsWith('..')) found = await file(join(root, rel));
  }
  const path = found ?? join(root, '404.html');
  res.writeHead(found ? 200 : 404, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
  res.end(await readFile(path));
}).listen(Number(port), () => console.log(`Pages preview on http://localhost:${port}${base}`));
