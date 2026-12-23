// Who said it: him, or a famous philosopher? (His name arrives with the collection.)
import { philosophers } from './philosophers.js';
import { calm, el } from './visit.js';

const $ = (id) => document.getElementById(id);
const ROUND = 6;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const RANKS = [
  [6, 'Head of authentication', 'You cannot be fooled. You have clearly eaten many dinners with him.'],
  [4, 'Trusted expert', 'You may be left alone with the collection.'],
  [2, 'Junior assistant', 'You may dust the frames, under supervision.'],
  [0, 'Visitor', 'In your defence, the philosophers started it.'],
];

export function openGame(works, artist) {
  let deck = [], mine = [], round, at, score;
  const draw = (pile, all, n) => { while (pile.length < n) pile.push(...shuffle(all.filter((x) => !pile.includes(x)))); return pile.splice(0, n); };
  function start() {
    const most = Math.min(3, works.length);
    const his = most ? draw(mine, works, most === 1 ? +(Math.random() < 0.8) : 1 + Math.floor(Math.random() * most)) : [];
    round = shuffle([...his.map((w) => ({ line: w.quote, his: true, w })), ...draw(deck, philosophers, ROUND - his.length)]);
    at = score = 0;
    ask();
  }
  function show(...nodes) {
    $('case').replaceChildren(...nodes.filter(Boolean));
    if (!calm()) $('case').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
  function ask() {
    const q = round[at];
    show(
      el('p', { class: 'by' }, `Line ${at + 1} of ${ROUND}`),
      el('p', { class: 'line' }, `\u201c${q.line}\u201d`),
      el('div', { class: 'guess' },
        el('button', { type: 'button', class: 'primary', onclick: () => answer(true) }, artist.name),
        el('button', { type: 'button', class: 'primary', onclick: () => answer(false) }, 'A philosopher')));
  }
  function answer(his) {
    const q = round[at], right = his === !!q.his;
    if (right) score++;
    at++;
    const next = el('button', { type: 'button', class: 'primary', onclick: at < ROUND ? ask : finish }, at < ROUND ? 'Next line' : 'See the verdict');
    show(
      el('p', { class: 'mark ' + (right ? 'right' : 'wrong') }, right ? 'Correct' : 'Fooled'),
      el('p', { class: 'line' }, `\u201c${q.line}\u201d`),
      el('p', { class: 'who' }, q.his ? artist.name : q.who),
      el('p', { class: 'by' }, q.his ? ([q.w.when, 'Certified genuine'].filter(Boolean).join('. ') + '.') : q.source + '.'),
      el('div', { class: 'guess' }, next));
    next.focus({ preventScroll: true });
  }
  function finish() {
    const [, rank, line] = RANKS.find(([n]) => score >= n);
    const again = el('button', { type: 'button', class: 'primary', onclick: start }, 'Play again');
    const his = round.filter((q) => q.his).length;
    show(
      el('p', { class: 'by' }, `${score} of ${ROUND} correct`),
      el('p', { class: 'line rank' }, rank),
      el('p', {}, line),
      his ? null : el('p', {}, 'None of those were his. He would like you to know he agrees with most of them.'),
      el('div', { class: 'guess' }, again));
    again.focus({ preventScroll: true });
  }
  start();
}
