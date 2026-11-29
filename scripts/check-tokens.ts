import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

// Design-ready UI: raw colors and px values live only in tokens.css.
const bad = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\b\d+(\.\d+)?px\b/;
const skip = new Set(['node_modules', '.next']);
const root = join(import.meta.dirname, '..', 'apps', 'web');
const tokens = join(root, 'styles', 'tokens.css');

function* files(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (/\.(ts|tsx|css)$/.test(e.name) && p !== tokens) yield p;
  }
}

const hits = [...files(root)].flatMap((f) =>
  readFileSync(f, 'utf8')
    .split('\n')
    .flatMap((line, i) =>
      bad.test(line) ? [`${relative(process.cwd(), f)}:${i + 1}: ${line.trim()}`] : [],
    ),
);
if (hits.length) {
  console.error(`Raw color or px literals outside tokens.css:\n${hits.join('\n')}`);
  process.exit(1);
}
