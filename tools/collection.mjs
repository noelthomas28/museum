// Works on the encrypted collection from this folder. data/collection.json is the
// one true copy; private/ only holds a readable working copy and is never published.
//
//   node tools/collection.mjs open     unlock into private/collection.json
//   node tools/collection.mjs seal     lock private/collection.json (and portraits) again
//   node tools/collection.mjs add '{"quote":"...","when":"...","note":"...","reality":"..."}'
//
// Always `git pull` first: quotes may have been added from the phone.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createVault, reseal, openWithKey, keyFor } from '../js/vault.js';

const at = (p) => new URL('../' + p, import.meta.url);
const read = async (p) => JSON.parse(await readFile(at(p), 'utf8'));
const write = (p, v, gap) => writeFile(at(p), JSON.stringify(v, null, gap) + '\n');
const [command, arg] = process.argv.slice(2);

async function key(vault) {
  if (existsSync(at('private/key.txt'))) return (await readFile(at('private/key.txt'), 'utf8')).trim();
  const k = await keyFor(vault, process.env.ANSWER || '');
  if (!k) throw new Error('No private/key.txt. Set ANSWER to the end of the sentence on the door.');
  await writeFile(at('private/key.txt'), k + '\n');
  return k;
}
async function open() {
  const vault = await read('data/collection.json');
  const contents = await openWithKey(vault, await key(vault));
  await write('private/collection.json', contents, 2);
  return contents;
}
async function seal(contents) {
  contents.portraits ||= {};
  if (existsSync(at('private/portraits'))) {
    for (const f of await readdir(at('private/portraits'))) {
      if (f.endsWith('.svg')) contents.portraits[f.slice(0, -4)] = await readFile(at('private/portraits/' + f), 'utf8');
    }
  }
  if (existsSync(at('data/collection.json'))) {
    const vault = await read('data/collection.json');
    await write('data/collection.json', await reseal(vault, await key(vault), contents));
  } else {
    const made = await createVault(contents, await read('private/answers.json'));
    await writeFile(at('private/key.txt'), made.key + '\n');
    await write('data/collection.json', made.vault);
  }
  await write('private/collection.json', contents, 2);
  console.log(`Sealed ${contents.works.length} quote(s), ${Object.keys(contents.portraits).length} portrait(s).`);
}

if (command === 'open') console.log(`Opened ${(await open()).works.length} quote(s) into private/collection.json`);
else if (command === 'seal') await seal(await read('private/collection.json'));
else if (command === 'add') {
  const contents = await open();
  const w = JSON.parse(arg);
  if (!w.quote?.trim()) throw new Error('A quote is required.');
  const d = new Date();
  const added = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  contents.works.push({ id: crypto.randomUUID().slice(0, 8), when: '', where: '', note: '', reality: '', style: '', added, ...w });
  await seal(contents);
} else console.log('Use: open | seal | add');
