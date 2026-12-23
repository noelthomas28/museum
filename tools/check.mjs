// Run before publishing. Fails if anything personal is readable in a file git would publish.
import { readFile } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { normalise } from '../js/vault.js';

const at = (p) => new URL('../' + p, import.meta.url);
const c = JSON.parse(await readFile(at('private/collection.json'), 'utf8'));
const answers = JSON.parse(await readFile(at('private/answers.json'), 'utf8'));
const squash = (s) => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const secrets = [c.artist.name, c.artist.name.split(' ').at(-1), ...c.works.flatMap((w) => [w.quote, w.note, w.reality]),
  ...(c.biography || '').split(/(?<=\.)\s+/), ...answers.filter((a) => normalise(a).split(' ').length > 1)]
  .map((s) => squash(s || '')).filter((s) => s.length > 4);
const drawings = Object.values(c.portraits || {}).flatMap((s) => s.match(/ d="[^"]{40,}"/g) || []);

const files = execSync('git ls-files -co --exclude-standard', { cwd: at('.'), encoding: 'utf8' }).trim().split('\n');
const leaks = [];
for (const f of files) {
  const raw = await readFile(at(f), 'utf8').catch(() => '');
  const flat = ' ' + squash(raw) + ' ';
  for (const s of secrets) if (flat.includes(` ${s} `)) leaks.push(`${f}: "${s}"`);
  if (drawings.some((d) => raw.includes(d))) leaks.push(`${f}: part of a portrait`);
}
if (files.some((f) => f.startsWith('private/'))) leaks.push('private/ is being published');
if (leaks.length) { console.error('NOT SAFE TO PUBLISH\n' + leaks.join('\n')); process.exit(1); }
console.log(`Safe: ${files.length} files checked against ${secrets.length} private phrases and ${drawings.length} drawn shapes.`);
