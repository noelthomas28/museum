// The advice desk: any question, one of his real lines.
import { normalise } from './vault.js';
import { calm, el } from './visit.js';

const $ = (id) => document.getElementById(id);
const DULL = new Set('a an and are be can could do does for from get go have how i if in is it me my not of on or should so that the then they this to was we what when where which who why will with would you your one'.split(' '));
const keen = (s) => new Set(normalise(s).split(' ').filter((w) => w.length > 2 && !DULL.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, '')));
const FIRST = [
  'This advice was not written with your question in mind.',
  'He is sure this covers it.',
  'He has not asked what happened next.',
  'No follow-up questions were taken.',
];
const AGAIN = [
  'He stands by his earlier answer.',
  'He feels he has been very clear.',
  'Same answer. He suspects the problem is the question.',
  "He is beginning to wonder if you're listening.",
];

export function openAdvice(works, sendCard) {
  const told = new Map();
  let last, n = 0;
  function choose(question) {
    const want = keen(question);
    const scored = works.map((w) => {
      const has = keen([w.quote, w.quote, w.note, w.when].join(' '));
      return { w, score: [...want].filter((x) => has.has(x)).length };
    });
    const best = Math.max(...scored.map((s) => s.score));
    let pool = scored.filter((s) => s.score === best).map((s) => s.w);
    if (pool.length > 1) pool = pool.filter((w) => w !== last);
    const fresh = Math.min(...pool.map((w) => told.get(w) || 0));
    pool = pool.filter((w) => (told.get(w) || 0) === fresh);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  $('ask').addEventListener('submit', async (e) => {
    e.preventDefault();
    const question = $('question').value.trim(), slip = $('slip');
    if (!question) { $('ask-says').textContent = 'He needs a problem to solve.'; $('question').focus(); return; }
    $('ask-says').textContent = '';
    if (!works.length) { $('ask-says').textContent = "He hasn't said anything yet. Give him a minute."; return; }
    const w = last = choose(question), times = told.get(w) || 0;
    told.set(w, times + 1);
    const remark = times ? AGAIN[Math.min(times - 1, AGAIN.length - 1)] : FIRST[n++ % FIRST.length];
    slip.replaceChildren(
      el('p', { class: 'asked' }, 'You asked: ', el('q', {}, question)),
      el('p', { class: 'answer' }, `\u201c${w.quote}\u201d`),
      el('p', { class: 'by' }, remark),
      el('div', { class: 'acts' },
        el('button', { type: 'button', onclick: () => { $('question').value = ''; $('question').focus(); } }, 'Ask something else'),
        el('button', { type: 'button', onclick: () => sendCard(w) }, 'Send as postcard')));
    slip.hidden = false;
    document.activeElement?.blur();
    if (!calm()) {
      $('adviser').animate([{ transform: 'translateY(16%)' }, { transform: 'translateY(-3%)', offset: 0.6 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
      slip.animate([{ opacity: 0, transform: 'translateY(-26px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 200, fill: 'backwards', easing: 'cubic-bezier(.22,1,.36,1)' });
    }
    slip.scrollIntoView({ block: 'end', behavior: calm() ? 'auto' : 'smooth' });
  });
}
