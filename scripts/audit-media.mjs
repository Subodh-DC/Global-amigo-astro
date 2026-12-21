// Safe replacement for the original destructive PHP media cleaner.
// Reports potential unused files, but never deletes anything automatically.
import { readdir, readFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  }));
  return files.flat();
}

const mediaExtensions = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.mp4', '.webm', '.avi', '.mov', '.svg']);
const sourceFiles = [
  ...await walk('src'),
  ...await walk('public/assets/css'),
].filter(path => /\.(astro|html|css|js|json|mjs)$/i.test(path));
const source = (await Promise.all(sourceFiles.map(path => readFile(path, 'utf8')))).join('\n').toLowerCase();
const potentialUnused = (await walk('public/assets/img')).filter(path =>
  mediaExtensions.has(extname(path).toLowerCase()) && !source.includes(basename(path).toLowerCase())
);
console.log('Potential unused media (review manually; nothing deleted):');
for (const path of potentialUnused) console.log(path);
console.log(potentialUnused.length + ' candidates.');
