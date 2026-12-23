// The curator's form. Every save fetches the newest collection, applies one change to
// it, locks it again and sends it back, so two devices can't overwrite each other.
import { openWithKey, reseal, toBase64Text, fromBase64Text } from './vault.js';
import { loadVault, savedKey, el } from './visit.js';
import { look, paint, kinds } from './paintings.js';

const $ = (id) => document.getElementById(id);
const LOCAL = location.hostname === 'localhost';
const REPO = (LOCAL ? '/api' : 'https://api.github.com') + '/repos/noelthomas28/museum';
// Without this, GitHub would put the account's real email address on every public save.
const committer = { name: 'noelthomas28', email: '36309082+noelthomas28@users.noreply.github.com' };
const FILE = REPO + '/contents/data/collection.json';
const store = {
  get: (k) => { try { return localStorage.getItem('museum.' + k); } catch { return null; } },
  set: (k, v) => { try { v === null ? localStorage.removeItem('museum.' + k) : localStorage.setItem('museum.' + k, v); } catch { /* private browsing */ } },
};
const key = savedKey();
let collection, editing = null, style;

const says = (node, text, bad) => { node.textContent = text; node.classList.toggle('bad', !!bad); };
class Trouble extends Error {}

async function github(url, options = {}) {
  let res;
  try {
    res = await fetch(url, { cache: 'no-store', ...options, headers: { Authorization: 'Bearer ' + (options.token || store.get('token')), Accept: 'application/vnd.github+json' } });
  } catch { throw new Trouble("There's no connection. Your draft is safe on this device, so try again when you have signal."); }
  if (res.status === 401) throw new Trouble("GitHub doesn't recognise this pass. It may have expired, or been cut short when it was copied.");
  if (res.status === 403 || res.status === 404) throw new Trouble("This pass can't change the museum. Check that it covers the museum repository, with Contents set to Read and write.");
  return res;
}

async function change(message, edit) {
  if (!store.get('token')) { showPass(true); throw new Trouble('You need a staff pass first. It takes a few minutes, once.'); }
  for (let attempt = 0; attempt < 4; attempt++) {
    const got = await github(FILE);
    if (!got.ok) throw new Trouble('GitHub is having trouble. Your draft is safe, so try again in a minute.');
    const { sha, content } = await got.json();
    const vault = JSON.parse(fromBase64Text(content));
    const latest = await openWithKey(vault, key);
    edit(latest);
    const body = JSON.stringify({ message, sha, committer, content: toBase64Text(JSON.stringify(await reseal(vault, key, latest)) + '\n') });
    const put = await github(FILE, { method: 'PUT', body });
    if (put.ok) { collection = latest; list(); return; }
    if (put.status !== 409 && put.status !== 422) break;
  }
  throw new Trouble("That didn't save. Your draft is safe, so try again in a minute.");
}

async function run(node, button, busy, work) {
  if (button.getAttribute('aria-busy') === 'true') return;
  const label = button.textContent;
  button.setAttribute('aria-busy', 'true');
  button.textContent = busy;
  says(node, '');
  try { says(node, await work()); } catch (err) {
    if (!(err instanceof Trouble)) console.error(err);
    says(node, err instanceof Trouble ? err.message : 'Something went wrong. Your draft is safe, so try again.', true);
    if (/pass/.test(err.message)) showPass(true);
  }
  if (button.textContent === busy) button.textContent = label;
  button.removeAttribute('aria-busy');
}

/* ---------- the staff pass ---------- */

function showPass(open) {
  $('pass').hidden = !open;
  $('drop').hidden = !store.get('token');
}
$('pass-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const token = $('token').value.trim(), node = e.target.querySelector('.says');
  if (!token) { says(node, 'Paste the token first.', true); $('token').focus(); return; }
  run(node, e.target.querySelector('button'), 'Checking\u2026', async () => {
    const res = await github(REPO, { token });
    if (!(await res.json()).permissions?.push) throw new Trouble("This pass can look but not touch. Set Contents to Read and write, then make it again.");
    store.set('token', token);
    $('token').value = '';
    showPass(false);
    says($('work-says'), 'Pass accepted. Welcome to the staff.');
    $('quote').focus();
    return '';
  });
});
$('drop').onclick = () => { store.set('token', null); showPass(true); };

/* ---------- the quote being written ---------- */

const FIELDS = ['quote', 'reality', 'when', 'where', 'note'];
const roll = () => `${kinds[Math.floor(Math.random() * kinds.length)]}-${Math.floor(Math.random() * 90)}`;
let pending;
function easel() {
  cancelAnimationFrame(pending);
  pending = requestAnimationFrame(() => {
    const quote = $('quote').value, l = paint($('canvas'), quote, style, 480);
    $('easel').style.setProperty('--wall', l.wall);
    $('canvas').parentNode.className = 'frame ' + l.frame;
    $('canvas').setAttribute('aria-label', l.words.length ? l.alt : 'An empty canvas');
    $('piece').textContent = l.words.length ? l.title : 'Each word becomes one shape.';
  });
}
function keepDraft() {
  if (!editing) store.set('draft', JSON.stringify({ style, ...Object.fromEntries(FIELDS.map((f) => [f, $(f).value])) }));
}
function fill(w = {}) {
  for (const f of FIELDS) $(f).value = w[f] || '';
  style = w.style || roll();
  easel();
}
function edit(w) {
  editing = w?.id || null;
  $('work-title').textContent = w ? 'Change this quote' : 'Hang a new quote';
  $('hang').textContent = w ? 'Save the changes' : 'Hang it';
  $('cancel').hidden = !w;
  if (w) fill({ ...w, style: look(w.quote, w.style).code });
  else { let d; try { d = JSON.parse(store.get('draft')); } catch { /* no draft */ } fill(d || {}); }
}
$('work').addEventListener('input', () => { easel(); keepDraft(); });
$('again').onclick = () => { const was = style; while (style.split('-')[0] === was.split('-')[0]) style = roll(); easel(); keepDraft(); };
$('cancel').onclick = () => { edit(null); says($('work-says'), ''); };

const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };
$('work').addEventListener('submit', (e) => {
  e.preventDefault();
  const w = Object.fromEntries(FIELDS.map((f) => [f, $(f).value.trim().replace(/[ \t]+/g, ' ')]));
  w.quote = w.quote.replace(/\s*\n\s*/g, ' ').replace(/^["\u201c\u201d']+|["\u201c\u201d']+$/g, '').trim();
  if (!w.quote) { says($('work-says'), 'He has to say something first.', true); $('quote').focus(); return; }
  w.style = style;
  const id = editing;
  run($('work-says'), $('hang'), id ? 'Saving\u2026' : 'Hanging\u2026', async () => {
    const made = { id: crypto.randomUUID().slice(0, 8), added: today() };
    await change(id ? 'Rehang a work' : 'Hang a new work', (c) => {
      const at = c.works.findIndex((x) => x.id === id);
      if (at >= 0) c.works[at] = { ...c.works[at], ...w };
      else if (!c.works.some((x) => x.id === made.id)) c.works.push({ ...made, ...w });
    });
    if (!id) store.set('draft', null);
    edit(null);
    return `${id ? 'Saved' : 'Hung'}. Visitors will see it within about ten minutes, often sooner.`;
  });
});

/* ---------- everything on the wall ---------- */

function list() {
  $('hung').replaceChildren(...[...collection.works].reverse().map((w) => {
    const canvas = el('canvas', { 'aria-hidden': 'true' });
    paint(canvas, w.quote, w.style, 112);
    return el('li', {}, canvas, el('p', {}, w.quote), el('div', { class: 'do' },
      el('button', { type: 'button', 'aria-label': 'Edit: ' + w.quote, onclick: () => { edit(w); $('work').scrollIntoView({ block: 'start' }); $('quote').focus({ preventScroll: true }); } }, 'Edit'),
      el('button', { type: 'button', 'aria-label': 'Take down: ' + w.quote, onclick: () => ask(w) }, 'Take down')));
  }));
  if (!collection.works.length) $('hung').append(el('li', {}, el('span'), el('p', {}, 'Nothing yet. He must be asleep.')));
}
function ask(w) {
  $('sure-quote').textContent = `\u201c${w.quote}\u201d`;
  $('sure-no').onclick = () => $('sure').close();
  $('sure-yes').onclick = () => {
    $('sure').close();
    run($('work-says'), $('hang'), 'Taking it down\u2026', async () => {
      await change('Take down a work', (c) => { c.works = c.works.filter((x) => x.id !== w.id); });
      if (editing === w.id) edit(null);
      return 'Taken down.';
    });
    $('work').scrollIntoView({ block: 'end' });
  };
  $('sure').showModal();
}

$('life').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('biography').value.trim();
  run(e.target.querySelector('.says'), e.target.querySelector('button'), 'Saving\u2026', async () => {
    await change('Update the wall text', (c) => { c.biography = text; });
    return 'Saved. Visitors will see it within about ten minutes, often sooner.';
  });
});
// Quotes keep a draft; the biography doesn't, so warn before losing changes to it.
addEventListener('beforeunload', (e) => { if (collection && $('biography').value.trim() !== (collection.biography || '').trim()) e.preventDefault(); });
$('copy').onclick = () => {
  const text = collection.works.map((w) => [`"${w.quote}"`, [w.when, w.where].filter(Boolean).join('. '), w.note, w.reality && 'What he actually does: ' + w.reality].filter(Boolean).join('\n')).join('\n\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([`${collection.artist.name}: collected sayings\n\n${text}\n`], { type: 'text/plain' })), download: 'collected sayings.txt' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};

/* ---------- opening the desk ---------- */

try {
  if (!key) throw 0;
  collection = await openWithKey(await loadVault(), key);
  document.querySelector('main').hidden = false;
  $('biography').value = collection.biography || '';
  showPass(!store.get('token'));
  edit(null);
  list();
  // The public copy can lag behind by a few minutes; ask GitHub for the newest.
  if (store.get('token')) {
    try {
      const res = await github(FILE);
      if (res.ok) {
        const newest = await openWithKey(JSON.parse(fromBase64Text((await res.json()).content)), key);
        if ($('biography').value === (collection.biography || '')) $('biography').value = newest.biography || '';
        collection = newest;
        list();
      }
    } catch (err) { says($('work-says'), err.message, true); if (/pass/.test(err.message)) showPass(true); }
  }
} catch { $('shut').hidden = false; }
