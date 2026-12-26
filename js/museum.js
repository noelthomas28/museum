import { keyFor, openWithKey, normalise } from './vault.js';
import { loadVault, savedKey, remember, forget, calm, el } from './visit.js';
import { look, paint } from './paintings.js';
import { offer } from './postcard.js';
import { openAdvice } from './advice.js';
import { openGame } from './game.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let vault;

/* ---------- the door ---------- */

const REPLIES = [
  [/\b(rest|break|breaks|nap|sleep|relax|pause|recharge|stop|quit|nothing|bed)\b/, "That's what most people would do. It isn't what he said."],
  [/\b(outside|walk|play|game|games|tv|phone|movie|eat|snack|tea|coffee|run|exercise)\b/, 'Pleasant, and quite possibly correct. But not what he said.'],
  [/^(study|study it|study more|study harder|keep studying|continue|keep going)$/, 'Warm. He was more specific than that.'],
];
const REFUSALS = [
  "Not quite. Think less about what's sensible.",
  'The doorman has checked, and that is not it.',
  'Still no. Try saying it in his voice.',
  'Stuck? Ask whoever sent you the link.',
];
let misses = 0;

$('entry').addEventListener('submit', async (e) => {
  e.preventDefault();
  const answer = $('answer').value, button = e.target.querySelector('button'), said = normalise(answer);
  if (button.getAttribute('aria-busy') === 'true') return;
  if (!said) { $('reply').textContent = 'The door is waiting for the rest of the sentence.'; $('answer').focus(); return; }
  button.setAttribute('aria-busy', 'true');
  $('reply').textContent = 'One moment. Checking the guest list.';
  try {
    vault ||= await loadVault();
    const key = await keyFor(vault, answer);
    if (key) {
      const collection = await openWithKey(vault, key);
      remember(key);
      portraits(key);
      await reveal(collection);
      return;
    }
    const known = REPLIES.find(([re]) => re.test(said));
    $('reply').textContent = known && misses < 3 ? known[1] : REFUSALS[Math.min(misses, REFUSALS.length - 1)];
    misses++;
    $('entry').classList.remove('no');
    void $('entry').offsetWidth;
    $('entry').classList.add('no');
  } catch {
    $('reply').textContent = 'The museum is out of reach. Check your connection and try again.';
  } finally {
    button.removeAttribute('aria-busy');
  }
});

async function reveal(collection) {
  const carved = $('carved');
  carved.textContent = collection.artist.name.toUpperCase();
  const wide = carved.getComputedTextLength();
  if (wide > 500) carved.setAttribute('font-size', 46 * 500 / wide);
  $('reply').textContent = 'Correct. Welcome in.';
  document.activeElement?.blur();
  if (!calm()) {
    $('door').classList.add('opening');
    await wait(3350);
  }
  enter(collection);
  if (!calm()) $('rooms').classList.add('arriving');
}

/* ---------- the rooms ---------- */

// Portraits come in their own locked file and are hung when they arrive, so the quotes
// never wait for them. They are shown as pictures, never as live markup.
const hung = {};
async function portraits(key) {
  try {
    const res = await fetch('data/portraits.json', { cache: 'no-cache' });
    for (const [name, { type, data }] of Object.entries(await openWithKey(await res.json(), key))) {
      hung[name] = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type }));
    }
    hangPortraits();
  } catch { /* the museum opens without them */ }
}
function hangPortraits() {
  for (const img of document.querySelectorAll('img[data-portrait]')) {
    const src = hung[img.dataset.portrait];
    if (!src) continue;
    if (img.src !== src) img.src = src;
    img.alt = img.dataset.alt || ''; // his name may arrive after the picture does
  }
}

function enter(collection) {
  const { artist, works } = collection;
  const send = (work) => offer(work, artist, hung.stamp);
  $('adviser').dataset.alt = `${artist.name}, one finger raised, about to help.`;
  $('thinker').dataset.alt = `Marble bust of ${artist.name}.`;
  $('game-title').textContent = `${artist.name} or a famous philosopher?`;
  openAdvice(works, send);
  openGame(works, artist);
  document.title = `The ${artist.name} Museum`;
  $('name').textContent = document.title;
  $('door').hidden = true;
  $('rooms').hidden = false;
  hang(collection, send);
  hangPortraits();
  addEventListener('hashchange', show);
  show();
}
function show() {
  const rooms = [...document.querySelectorAll('#rooms > section')];
  const here = rooms.find((r) => '#' + r.id === location.hash) || rooms[0];
  for (const r of rooms) r.hidden = r !== here;
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === '#' + here.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

/* ---------- the gallery ---------- */

const RESERVED = [
  ['Reserved for the next thing he says.', 'It will not be long.'],
  ['Also reserved.', 'The museum has met him, and is confident.'],
];
const isNew = (w) => w.added && Date.now() - new Date(w.added + 'T00:00') < 14 * 864e5;
const sizeOf = (quote) => (quote.length > 110 ? 'long' : quote.length < 32 ? 'short' : '');

function hang({ artist, works, biography }, send) {
  const wall = $('wall');
  const bays = works.map((w) => {
    const l = look(w.quote, w.style);
    const canvas = el('canvas', { role: 'img', 'aria-label': l.alt });
    canvas.paintNow = () => paint(canvas, w.quote, w.style, 720);
    const frame = el('span', { class: 'frame ' + l.frame }, canvas);
    const back = el('span', { class: 'reverse' }, el('span', { class: 'sticker' },
      el('b', {}, 'What he actually does'), el('span', {}, w.reality || 'The artist declined to elaborate.')));
    const turn = el('button', { type: 'button' }, 'See the back');
    const picture = el('button', { class: 'picture', type: 'button', 'aria-label': 'Turn the painting round' }, frame);
    let front = true, busy = false;
    const flip = async () => {
      if (busy) return;
      busy = true;
      const spin = (from, to, easing) => (calm() ? null : picture.animate(
        [{ transform: `perspective(1200px) rotateY(${from}deg)` }, { transform: `perspective(1200px) rotateY(${to}deg)` }], { duration: 240, easing }).finished);
      await spin(0, 90, 'ease-in');
      front = !front;
      frame.replaceChildren(front ? canvas : back);
      turn.textContent = front ? 'See the back' : 'See the front';
      await spin(-90, 0, 'cubic-bezier(.22,1,.36,1)');
      busy = false;
    };
    picture.addEventListener('click', flip);
    turn.addEventListener('click', flip);
    const facts = [artist.name, w.when, w.where].filter(Boolean).join('. ');
    const li = el('li', { class: 'bay', id: 'work-' + w.id }, el('span', { class: 'lamp' }),
      el('div', { class: 'hang' }, picture),
      el('div', { class: 'plaque ' + sizeOf(w.quote) },
        isNew(w) && el('p', { class: 'new' }, 'New acquisition'),
        el('h2', {}, `\u201c${w.quote}\u201d`),
        el('p', { class: 'by' }, `${facts}. ${l.title}.`),
        w.note && el('p', {}, w.note),
        el('div', { class: 'acts' }, turn, el('button', { type: 'button', onclick: () => send(w) }, 'Send as postcard'))));
    li.wall = l.wall;
    li.canvas = canvas;
    return li;
  });
  const entrance = el('li', { class: 'bay entrance' }, el('span', { class: 'lamp' }),
    el('div', { class: 'hang' }, el('div', { class: 'picture' }, el('span', { class: 'frame gilt' },
      el('img', { alt: '', 'data-portrait': 'resting', 'data-alt': `Portrait of ${artist.name} in an armchair, hands folded and eyes closed, beside a stack of books he is not studying.` })))),
    el('div', { class: 'plaque' },
      el('h2', {}, 'The artist, resting'),
      ...(biography || '').split(/\n\s*\n/).filter((t) => t.trim()).map((t) => el('p', {}, t.trim())),
      el('p', { class: 'by on' }, 'The collection continues to the right.')));
  entrance.wall = '#5a2230';
  bays.unshift(entrance);
  for (let i = 0; i < Math.max(1, 3 - works.length); i++) {
    const [title, line] = RESERVED[i];
    const li = el('li', { class: 'bay empty' }, el('span', { class: 'lamp' }),
      el('div', { class: 'hang' }, el('div', { class: 'picture' }, el('span', { class: 'frame' }))),
      el('div', { class: 'plaque' }, el('h2', {}, title), el('p', {}, line)));
    li.wall = ['#34495a', '#5b3a33'][i];
    bays.push(li);
  }
  bays.at(-1).querySelector('.plaque').append(el('div', { class: 'acts' },
    el('a', { href: 'desk.html' }, 'Staff only'),
    el('button', { type: 'button', onclick: () => { forget(); location.hash = ''; location.reload(); } }, 'Leave and lock up')));
  wall.replaceChildren(...bays);

  // Paint a picture shortly before it comes into view, and let it go when it is far away,
  // so that a very long wall never fills a phone's memory.
  const near = new IntersectionObserver((es) => es.forEach(({ target: { canvas }, isIntersecting }) => {
    if (!canvas) return;
    if (isIntersecting && !canvas.done) { canvas.paintNow(); canvas.done = true; }
    else if (!isIntersecting && canvas.done) { canvas.width = canvas.height = 0; canvas.done = false; }
  }), { root: wall, rootMargin: '0px 250%' });
  let at = 0;
  $('gallery').style.setProperty('--wall', bays[0].wall);
  const [back, on] = document.querySelectorAll('.step');
  const facing = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    at = bays.indexOf(e.target);
    $('gallery').style.setProperty('--wall', e.target.wall);
    back.disabled = at === 0;
    on.disabled = at === bays.length - 1;
  }), { root: wall, rootMargin: '0px -49%' });
  bays.forEach((b) => { near.observe(b); facing.observe(b); });

  const go = (i, how) => bays[Math.max(0, Math.min(bays.length - 1, i))].scrollIntoView({ behavior: how || (calm() ? 'auto' : 'smooth'), inline: 'center', block: 'nearest' });
  back.onclick = () => go(at - 1);
  on.onclick = () => go(at + 1);
  addEventListener('keydown', (e) => {
    if ($('gallery').hidden || $('salon').open || e.altKey || e.metaKey || e.ctrlKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1, e.repeat && 'auto'); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1, e.repeat && 'auto'); }
  });
  salon(works, (w) => { location.hash = 'gallery'; show(); go(bays.findIndex((b) => b.id === 'work-' + w.id), 'auto'); });
}

function salon(works, goTo) {
  const box = $('salon'), list = $('salon-wall'), find = $('salon-find');
  $('wallview').hidden = works.length < 4;
  find.hidden = works.length < 10;
  const lazy = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.paintNow(); lazy.unobserve(e.target); }
  }), { rootMargin: '400px' });
  const fill = () => {
    list.replaceChildren(...works.map((w) => {
      const l = look(w.quote, w.style), canvas = el('canvas', { 'aria-hidden': 'true' });
      canvas.paintNow = () => paint(canvas, w.quote, w.style, 300);
      lazy.observe(canvas);
      const li = el('li', {}, el('button', { type: 'button', onclick: () => { box.close(); goTo(w); } },
        el('span', { class: 'frame ' + l.frame }, canvas), el('span', { class: 'said' }, w.quote)));
      li.words = normalise([w.quote, w.when, w.where, w.note, w.reality].join(' '));
      return li;
    }));
  };
  $('wallview').onclick = () => { if (!list.children.length) fill(); box.showModal(); };
  $('salon-close').onclick = () => box.close();
  find.oninput = () => {
    const want = normalise(find.value).split(' ');
    let any = false;
    for (const li of list.children) { li.hidden = !want.every((x) => li.words.includes(x)); any ||= !li.hidden; }
    $('salon-none').hidden = any;
  };
}

/* ---------- opening up ---------- */

const key = savedKey();
if (key) {
  $('door').style.visibility = 'hidden';
  portraits(key);
  try {
    vault = await loadVault();
    enter(await openWithKey(vault, key));
  } catch (err) {
    // A key that no longer fits is dropped; a lost connection is not the key's fault.
    if (vault) forget(); else $('reply').textContent = 'The museum is out of reach. Check your connection and try again.';
    $('door').style.visibility = '';
  }
} else {
  loadVault().then((v) => { vault = v; }, () => {});
}
