// Development: Tailwind in watch mode writes src/site.css, src/ is served on port 4421.
// Edit src/index.html or src/styles.css and reload the browser.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { copyFonts, root, startServer, tailwindCli } from './lib.mjs';

const port = Number(process.argv[2] ?? 4421);

copyFonts(join(root, 'src', 'fonts'));

const tw = spawn(
  process.execPath,
  [tailwindCli, '-c', 'tailwind.config.js', '-i', 'src/styles.css', '-o', 'src/site.css', '--watch=always'],
  { cwd: root, stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, BROWSERSLIST_IGNORE_OLD_DATA: '1' } }
);
tw.on('exit', (code) => {
  console.error(`tailwind watcher exited (${code})`);
  process.exit(code ?? 1);
});

const server = startServer('src', port);

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    tw.kill();
    server.close();
    process.exit(0);
  });
}
