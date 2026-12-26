// Run before publishing. Fails if anything personal is readable in a file git would publish.
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { normalise } from '../js/vault.js';

const at = (p) => new URL('../' + p, import.meta.url);
const c = JSON.parse(await readFile(at('private/collection.json'), 'utf8'));
const answers = JSON.parse(await readFile(at('private/answers.json'), 'utf8'));
const squash = (s) => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const secrets = [c.artist.name, c.artist.name.split(' ').at(-1), ...c.works.flatMap((w) => [w.quote, w.note, w.reality]),
  ...(c.biography || '').split(/(?<=\.)\s+/), ...answers.filter((a) => normalise(a).split(' ').length > 1)]
  .map((s) => squash(s || '')).filter((s) => s.length > 4);

// Pieces of each portrait (past the opening bytes, which many files share), both as drawn or painted and as they look when written as text.
const pieces = [];
const PICTURE = /\.(svg|webp|png|jpe?g|gif|avif|heic)$/i;
if (existsSync(at('private/portraits'))) {
  for (const f of (await readdir(at('private/portraits'))).filter((f) => PICTURE.test(f))) {
    const bytes = await readFile(at('private/portraits/' + f)), step = Math.max(48, Math.floor(bytes.length / 40 / 3) * 3);
    for (let i = 300; i + 48 <= bytes.length; i += step) pieces.push(bytes.subarray(i, i + 48), Buffer.from(bytes.subarray(i, i + 48).toString('base64')));
    if (f.endsWith('.svg')) pieces.push(...(bytes.toString().match(/ d="[^"]{40,}"/g) || []).map((d) => Buffer.from(d)));
  }
}
const ALLOWED = ['assets/icon.svg', 'assets/icon.png', 'assets/preview.png'];

const files = execSync('git ls-files -co --exclude-standard', { cwd: at('.'), encoding: 'utf8' }).trim().split('\n');
const leaks = [];
for (const f of files) {
  const bytes = await readFile(at(f)).catch(() => Buffer.alloc(0)), raw = bytes.toString();
  const flat = ' ' + squash(raw) + ' ';
  for (const s of secrets) if (flat.includes(` ${s} `)) leaks.push(`${f}: "${s}"`);
  if (pieces.some((p) => bytes.includes(p))) leaks.push(`${f}: part of a portrait`);
  if (PICTURE.test(f) && !ALLOWED.includes(f)) leaks.push(`${f}: a picture nobody has approved`);
  // GitHub stops handing the curator's form this file above 1 MB.
  if (f === 'data/collection.json' && bytes.length > 700_000) leaks.push(`${f}: too big for the form (${bytes.length} bytes)`);
}
if (files.some((f) => f.startsWith('private/'))) leaks.push('private/ is being published');
if (leaks.length) { console.error('NOT SAFE TO PUBLISH\n' + leaks.join('\n')); process.exit(1); }
console.log(`Safe: ${files.length} files checked against ${secrets.length} private phrases and ${pieces.length} pieces of portrait.`);
