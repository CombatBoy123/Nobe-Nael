// Production build: compiled + minified Tailwind CSS inlined into dist/index.html,
// self-hosted fonts in dist/fonts. Fails if any third-party asset URL is left.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { copyFonts, root, tailwindCli } from './lib.mjs';

const srcDir = join(root, 'src');
const distDir = join(root, 'dist');
const tmpCss = join(distDir, '.site.tmp.css');
const STYLESHEET_LINK = '<link rel="stylesheet" href="site.css">';
const FORBIDDEN = /cdn\.tailwindcss\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|href="site\.css"/;

function fail(message) {
  console.error(`\n✖ build failed: ${message}`);
  process.exit(1);
}

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

// 1. Clean output
rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

// 2. Fonts, images, tab/home-screen icons and the Apache cache/compression rules
const fonts = copyFonts(join(distDir, 'fonts'));
cpSync(join(srcDir, 'img'), join(distDir, 'img'), { recursive: true });
cpSync(join(srcDir, '.htaccess'), join(distDir, '.htaccess'));
// The icons sit at the site root: browsers and iOS also request /favicon.ico and /apple-touch-icon.png unasked.
const ICONS = ['favicon.ico', 'apple-touch-icon.png'];
for (const name of ICONS) cpSync(join(srcDir, name), join(distDir, name));

// 3. Tailwind (content globs resolve from the project root)
const tw = spawnSync(
  process.execPath,
  [tailwindCli, '-c', 'tailwind.config.js', '-i', 'src/styles.css', '-o', tmpCss, '--minify'],
  { cwd: root, stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, BROWSERSLIST_IGNORE_OLD_DATA: '1' } }
);
if (tw.status !== 0) fail(`tailwind exited with code ${tw.status}`);
const css = readFileSync(tmpCss, 'utf8').trim();
rmSync(tmpCss);
if (css.includes('</style')) fail('compiled CSS contains "</style"');

// 4. HTML: inline the CSS, drop HTML comments outside <script>/<style> blocks
const source = readFileSync(join(srcDir, 'index.html'), 'utf8');
const linkCount = source.split(STYLESHEET_LINK).length - 1;
if (linkCount !== 1) fail(`expected exactly one ${STYLESHEET_LINK} in src/index.html, found ${linkCount}`);

// One left-to-right pass: whichever starts first wins, so a comment that merely
// mentions "<script>" is removed, while script/style contents are kept untouched.
let html = source
  .replace(STYLESHEET_LINK, () => `<style>${css}</style>`)
  .replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, (m) => (m.startsWith('<!--') ? '' : m))
  .replace(/\n[ \t]*(?:\n[ \t]*)+\n/g, '\n\n');

// SITE_NOINDEX=1 (set by the GitHub Pages demo workflow) keeps the demo copy out of search engines.
const noindex = process.env.SITE_NOINDEX === '1';
if (noindex) {
  const charset = '<meta charset="UTF-8">';
  if (!html.includes(charset)) fail(`SITE_NOINDEX needs ${charset} in the page head`);
  html = html.replace(charset, `${charset}\n  <meta name="robots" content="noindex, nofollow">`);
}

// 5. Guards: no third-party asset hosts, every local font/file reference resolves
const forbidden = html.match(FORBIDDEN);
if (forbidden) fail(`third-party or dev-only reference left in output: ${forbidden[0]}`);
// Local references live in src/href/data-src attributes, srcset lists and CSS url().
const refs = new Set();
for (const m of html.matchAll(/(?:href|src|data-src)="((?:fonts|img)\/[^"]+)"|url\(((?:fonts|img)\/[^)]+)\)/g)) refs.add(m[1] ?? m[2]);
for (const m of html.matchAll(/srcset="([^"]+)"/g)) {
  for (const candidate of m[1].split(',')) refs.add(candidate.trim().split(/\s+/)[0]);
}
for (const ref of refs) {
  if (!existsSync(join(distDir, ref))) fail(`missing file referenced by the page: ${ref}`);
}
const imgFiles = readdirSync(join(distDir, 'img'), { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => join(d.parentPath, d.name).slice(distDir.length + 1).replaceAll('\\', '/'));
// og-image is referenced by absolute URL in <head>, so match by file name for it.
const unused = imgFiles.filter((f) => !refs.has(f) && !html.includes('/' + f));
if (unused.length) console.warn(`  ⚠ images in src/img not used by the page: ${unused.join(', ')}`);
const imgBytes = imgFiles.reduce((sum, f) => sum + statSync(join(distDir, f)).size, 0);

writeFileSync(join(distDir, 'index.html'), html);

// 6. Report
console.log(`\n✔ dist/ built${noindex ? ' (noindex demo build)' : ''}`);
console.log(`  index.html  ${kb(Buffer.byteLength(html))} (gzip ${kb(gzipSync(html).length)}), inline CSS ${kb(Buffer.byteLength(css))}`);
for (const name of fonts) {
  console.log(`  fonts/${name}  ${kb(statSync(join(distDir, 'fonts', name)).size)}`);
}
console.log(`  img/  ${imgFiles.length} files, ${kb(imgBytes)} (browsers load only the sizes they need)`);
console.log(`  ${ICONS.map((name) => `${name} ${kb(statSync(join(distDir, name)).size)}`).join(', ')}`);
const missing = (source.match(/\[MISSING_ASSET/g) ?? []).length;
const slots = (source.match(/\[INTEGRATION_SLOT/g) ?? []).length;
console.log(`\n  Before go-live (see src/index.html): ${missing} [MISSING_ASSET] markers, ${slots} [INTEGRATION_SLOT] markers.`);
console.log('  The quote form still uses the mock submitQuote(): connect a real backend first.');
