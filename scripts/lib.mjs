// Shared helpers for build.mjs, dev.mjs and serve.mjs (no dependencies beyond Node).
import http from 'node:http';
import { copyFileSync, mkdirSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const tailwindCli = join(root, 'node_modules', 'tailwindcss', 'lib', 'cli.js');

// Only the subsets the Estonian copy needs: latin (õ ä ö ü € –) and latin-ext (š ž).
const FONT_PACKAGES = [
  { pkg: '@fontsource-variable/inter', prefix: 'inter', license: 'OFL-Inter.txt' },
  { pkg: '@fontsource-variable/plus-jakarta-sans', prefix: 'plus-jakarta-sans', license: 'OFL-PlusJakartaSans.txt' }
];

/** Copy the self-hosted woff2 files and their licences into `targetDir`. */
export function copyFonts(targetDir) {
  mkdirSync(targetDir, { recursive: true });
  const copied = [];
  for (const { pkg, prefix, license } of FONT_PACKAGES) {
    const pkgDir = join(root, 'node_modules', ...pkg.split('/'));
    for (const subset of ['latin', 'latin-ext']) {
      const name = `${prefix}-${subset}-wght-normal.woff2`;
      copyFileSync(join(pkgDir, 'files', name), join(targetDir, name));
      copied.push(name);
    }
    copyFileSync(join(pkgDir, 'LICENSE'), join(targetDir, license));
  }
  return copied;
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

/** Minimal static file server for local preview only (binds to 127.0.0.1). */
export function startServer(dir, port) {
  const base = resolve(root, dir);
  const server = http.createServer(async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    } catch {
      res.writeHead(400).end('Bad request');
      return;
    }
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = resolve(base, '.' + pathname);
    if (file !== base && !file.startsWith(base + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    try {
      const info = await stat(file);
      if (info.isDirectory()) {
        res.writeHead(301, { Location: pathname + '/' }).end();
        return;
      }
      const body = await readFile(file);
      res.writeHead(200, {
        'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
        'Content-Length': body.length,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff'
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
    }
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`Serving ${base} at http://127.0.0.1:${port}/`);
  });
  return server;
}
