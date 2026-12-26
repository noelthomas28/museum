// Walks through the whole museum in headless Chrome. Nothing to install.
//
//   node tools/test.mjs          this folder, with 1, 3 and 100 quotes, plus the curator's form
//   node tools/test.mjs live     the published site (reads only, never saves)
//   node tools/test.mjs quick    this folder, real quotes only
//
// Pictures of every room are left in the folder it names at the end. Look at them too:
// a stray word on a card or a hidden button can pass every test here.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv[2] || 'all';
const LIVE = 'https://noelthomas28.github.io/museum/';
const answer = JSON.parse(await readFile(path.join(root, 'private/answers.json'), 'utf8'))[0];
const work = mkdtempSync(path.join(tmpdir(), 'museum-')), shots = path.join(work, 'pictures');
mkdirSync(shots);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const running = [];
const tidy = () => { for (const p of running) p.kill(); };
const cap = setTimeout(() => { console.log('Stopped: took longer than 100 seconds'); tidy(); process.exit(2); }, 100000);

/* ---------- Chrome ---------- */

const browser = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + path.join(work, 'chrome'), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
running.push(browser);
const address = await new Promise((r) => { let b = ''; browser.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) r(m[0]); }); });
const ws = new WebSocket(address);
await new Promise((r) => { ws.onopen = r; });
let count = 0;
const asked = new Map(), listeners = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (!m.id) return listeners.forEach((f) => f(m));
  const [yes, no] = asked.get(m.id);
  asked.delete(m.id);
  if (m.error) no(new Error(m.error.message)); else yes(m.result);
};
const send = (method, params = {}, sessionId) => new Promise((yes, no) => { asked.set(++count, [yes, no]); ws.send(JSON.stringify({ id: count, method, params, sessionId })); });

async function open({ w = 375, h = 812, calm = false, touch = false, block } = {}) {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (method, params) => send(method, params, sessionId), errors = [];
  listeners.push((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url || ''}`);
  });
  await Promise.all([s('Page.enable'), s('Runtime.enable'), s('Log.enable'), s('Network.enable'),
    s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch }), s('Emulation.setFocusEmulationEnabled', { enabled: true })]);
  if (calm) await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (block) await s('Network.setBlockedURLs', { urls: [block] });
  const js = async (code) => {
    const r = await s('Runtime.evaluate', { expression: `(async () => { const $ = (id) => document.getElementById(id), all = (q) => [...document.querySelectorAll(q)]; ${code} })()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result.value;
  };
  const until = async (test, ms = 12000) => {
    const from = Date.now();
    while (Date.now() - from < ms) { if (await js(`return !!(${test})`).catch(() => false)) return Date.now() - from; await wait(40); }
    throw new Error('never happened: ' + test);
  };
  const CODES = { Enter: 13, Tab: 9, ArrowRight: 39, ArrowLeft: 37, Escape: 27 };
  const press = async (key) => {
    const k = { key, code: key, windowsVirtualKeyCode: CODES[key] };
    await s('Input.dispatchKeyEvent', { type: 'keyDown', ...k, text: key === 'Enter' ? '\r' : undefined });
    await s('Input.dispatchKeyEvent', { type: 'keyUp', ...k });
    await wait(40);
  };
  return {
    js, until, press, errors,
    type: (text) => s('Input.insertText', { text }),
    go: async (url) => { await s('Page.navigate', { url }); await wait(250); await until("document.readyState === 'complete'"); },
    shot: async (name) => writeFileSync(path.join(shots, name + '.png'), Buffer.from((await s('Page.captureScreenshot', {})).data, 'base64')),
    close: () => send('Target.closeTarget', { targetId }).catch(() => {}),
  };
}

/* ---------- things done more than once ---------- */

const enter = async (p, base) => { await p.go(base); await p.js("$('answer').focus()"); await p.type(answer); await p.press('Enter'); return p.until("!$('rooms').hidden"); };
const PORTRAITS = "all('img[data-portrait]').length === 3 && all('img[data-portrait]').every((i) => i.naturalWidth > 0 && i.alt.length > 10)";
const ABOVE_NAV = (q) => `const r = document.querySelector('${q}').getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= document.querySelector('nav').getBoundingClientRect().top + 1`;
const AT = "const mid = innerWidth / 2; return all('.bay').findIndex((b) => { const r = b.getBoundingClientRect(); return r.left <= mid && r.right >= mid; })";
async function tour(p, ok, name) {
  await p.until(PORTRAITS);
  for (const room of ['gallery', 'advice', 'game']) {
    await p.js(`document.querySelector('nav a[href="#${room}"]').click()`);
    await wait(350);
    ok(`${room} opens and nothing spills over the page`, await p.js(`const d = document.documentElement; return !$('${room}').hidden && d.scrollWidth <= innerWidth && d.scrollHeight <= innerHeight + 1`));
    await p.shot(`${name}-${room}`);
  }
}

/* ---------- the rooms ---------- */

const rooms = (base, n, tag) => ({
  'Phone, motion off': [{ calm: true }, async (p, ok) => {
    const ms = await enter(p, base);
    ok('the door opens without the show', ms < 2500, ms + 'ms');
    await p.js("$('wall').scrollTo({ left: $('wall').clientWidth, behavior: 'instant' })"); await wait(300);
    ok('a painting turns round at once', await p.js("const b = document.querySelector('.bay button.picture'); b.click(); await new Promise((r) => setTimeout(r, 60)); return !!b.querySelector('.reverse')"));
    ok('nothing is moving', await p.js('return document.getAnimations().length === 0'));
  }],
  'Laptop, keyboard': [{ w: 1280, h: 800 }, async (p, ok) => {
    await enter(p, base); await wait(900);
    ok('starts at the portrait', await p.js(AT) === 0);
    await p.press('ArrowRight'); await wait(900); ok('right arrow moves on', await p.js(AT) === 1);
    await p.press('ArrowLeft'); await wait(900); ok('left arrow goes back', await p.js(AT) === 0);
    const bare = [];
    for (let i = 0; i < 12; i++) { await p.press('Tab'); const x = await p.js("const a = document.activeElement; return a === document.body || (a.matches(':focus-visible') && getComputedStyle(a).outlineStyle !== 'none') ? '' : a.outerHTML.slice(0, 60)"); if (x) bare.push(x); }
    ok('every Tab stop shows where you are', !bare.length, bare.join(' '));
    await p.js("$('wall').scrollTo({ left: 0, behavior: 'instant' })"); await wait(300);
    await tour(p, ok, tag + 'laptop');
  }],
  'Phone': [{ touch: true }, async (p, ok) => {
    await enter(p, base); await tour(p, ok, tag + 'phone');
    await p.js("location.hash = 'advice'"); await wait(200);
    await p.js("$('ask').requestSubmit()"); ok('an empty question gets a reply', await p.js("return $('ask-says').textContent.length > 5"));
    const got = [];
    for (const q of ['Should I change jobs?', 'What about my knee', 'Should I change jobs?']) {
      await p.js(`$('question').value = ${JSON.stringify(q)}; $('ask').requestSubmit()`); await wait(700);
      got.push(await p.js("return [document.querySelector('.answer').textContent, document.querySelector('#slip .by').textContent]"));
    }
    ok('he answers every time', got.every(([a]) => a.length > 3));
    if (n === 1) ok('he stands by a repeated answer', got[0][1] !== got[1][1] && got[1][1] !== got[2][1]);
    if (n > 1) ok('no answer twice in a row', got[0][0] !== got[1][0]);
    ok('the answer is in view', await p.js(ABOVE_NAV('.answer')));
    await p.shot(tag + 'phone-answered');
    await p.js("location.hash = 'game'"); await wait(200);
    let marked = 0;
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < 6; i++) {
        await p.js("document.querySelector('.guess button').click()");
        if (await p.js("return !!document.querySelector('.mark') && document.querySelector('.who').textContent.length > 3")) marked++;
        await p.js("document.querySelector('.guess button').click()");
      }
      if (!round) { await wait(400); await p.shot(tag + 'phone-verdict'); }
      ok(`round ${round + 1} ends with a clean verdict`, await p.js("const t = $('case').textContent; return /of 6 correct/.test(t) && !/null|undefined|NaN/.test(t)"));
      await p.js("document.querySelector('.guess button').click()");
    }
    ok('all 18 guesses were marked', marked === 18, String(marked));
    await p.js("location.hash = 'advice'"); await wait(200);
    await p.js("all('#slip button').find((b) => b.textContent.startsWith('Send')).click()");
    await p.until("$('card-image').naturalWidth === 1080"); await wait(400);
    ok('the postcard can be saved', await p.js("return $('card-save').href.startsWith('blob:')"));
    await p.shot(tag + 'phone-postcard');
    await p.press('Escape'); ok('Escape closes it', await p.js("return !$('card').open"));
  }],
  'Phone on its side': [{ w: 812, h: 375, touch: true }, async (p, ok) => {
    await p.go(base); await wait(400); await p.shot(tag + 'side-door');
    ok('the door can be answered', await p.js("return document.querySelector('#entry button').getBoundingClientRect().bottom <= innerHeight"));
    await enter(p, base); await tour(p, ok, tag + 'side');
    ok('game buttons are on screen', await p.js(ABOVE_NAV('.guess button')));
    await p.js("location.hash = 'advice'"); await wait(200); ok('the question box is on screen', await p.js(ABOVE_NAV('#ask button')));
  }],
  'Small phone': [{ w: 320, h: 568, touch: true }, async (p, ok) => { await enter(p, base); await tour(p, ok, tag + 'small'); }],
  'Portraits fail to load': [{ touch: true, block: '*portraits.json*' }, async (p, ok) => {
    await enter(p, base); await wait(500);
    ok('the quotes still hang', await p.js(`return all('.bay button.picture').length >= ${n || 1}`));
    await p.js("all('.acts button').find((b) => b.textContent.startsWith('Send')).click()");
    await p.until("$('card-image').naturalWidth === 1080"); ok('postcards still work', true);
    p.errors.splice(0, p.errors.length, ...p.errors.filter((e) => !/portraits\.json/.test(e)));
  }],
  'Coming back': [{ touch: true }, async (p, ok) => {
    await enter(p, base); await p.go(base + '?again'); await p.until("!$('rooms').hidden", 5000); ok('the phone is remembered', true);
    await p.until(PORTRAITS); ok('the portraits are up', true);
    await p.js("$('wall').scrollTo({ left: $('wall').clientWidth * 2, behavior: 'instant' })"); await wait(400);
    await p.js("location.hash = 'game'"); await wait(150); await p.js("location.hash = 'gallery'"); await wait(300);
    ok('the gallery keeps your place', await p.js("return Math.round($('wall').scrollLeft / $('wall').clientWidth) === 2"));
    if (n) ok('the right number of frames', await p.js(`return all('.bay').length === ${1 + n + Math.max(1, 3 - n)}`));
    ok('only nearby paintings are painted', await p.js("return all('.bay canvas').filter((c) => c.done).length <= 7"));
    if (n > 9) {
      await p.js("location.hash = 'advice'"); await wait(150); await p.js("$('wallview').click()"); await wait(500); await p.shot(tag + 'phone-all');
      ok('search narrows the wall', await p.js("const f = $('salon-find'), c = () => all('#salon-wall li').filter((l) => !l.hidden).length, was = c(); f.value = 'wallet'; f.dispatchEvent(new Event('input')); const now = c(); f.value = ''; f.dispatchEvent(new Event('input')); return now > 0 && now < was"));
      await p.js("document.querySelectorAll('#salon-wall button')[2].click()"); await wait(400); ok('the whole wall leads to a quote from any room', await p.js(AT) === 3);
    }
    await p.go(base + 'desk.html'); await p.until("!document.querySelector('main').hidden"); ok("the curator's form opens", await p.js("return !$('pass').hidden && all('#hung li').length >= 1")); await p.shot(tag + 'phone-desk');
    await p.go(base); await p.until("!$('rooms').hidden");
    await p.js("all('button').find((b) => b.textContent === 'Leave and lock up').click()"); await wait(900);
    ok('locking up brings the door back', await p.js("return !$('door').hidden && $('rooms').hidden"));
  }],
});

/* ---------- the form, against the stand-in for GitHub ---------- */

const form = (base) => ({
  "Curator's form": [{ touch: true }, async (p, ok) => {
    const says = "$('work-says').textContent", hungCount = "return all('#hung li').length";
    const put = (id, v) => p.js(`$('${id}').value = ${JSON.stringify(v)}; $('${id}').dispatchEvent(new Event('input', { bubbles: true }))`);
    const submit = (id) => p.js(`$('${id}').requestSubmit()`);
    await enter(p, base); await p.go(base + 'desk.html'); await p.until("!document.querySelector('main').hidden");
    await submit('work'); ok('an empty quote is refused', /say something/.test(await p.js('return ' + says)));
    await put('token', 'wrong'); await submit('pass-form'); await p.until("/recognise/.test(document.querySelector('#pass .says').textContent)"); ok('a wrong pass is explained', true);
    await put('token', 'test-token'); await submit('pass-form'); await p.until(`/accepted/.test(${says})`); ok('a good pass is accepted', true);
    await put('quote', '\u201cA test line about the garden hose.\u201d'); await p.go(base + 'desk.html'); await p.until("$('quote').value.includes('hose')"); ok('a draft survives closing the page', true);
    const before = await p.js(hungCount);
    await submit('work'); await p.until(`/^Hung/.test(${says})`); ok('a quote is hung and the form is clear', await p.js(hungCount) === before + 1 && await p.js("return $('quote').value === ''"));
    const size = (await (await fetch(base + 'data/collection.json')).text()).length;
    ok('the save does not carry the portraits', size < 60000, `${Math.round(size / 1000)} KB`);
    await p.js("document.querySelector('#hung li button').click()"); await put('when', 'Yesterday'); await submit('work'); await p.until(`/^Saved/.test(${says})`); await wait(80);
    ok('after an edit the button is back to normal', await p.js("return $('hang').textContent") === 'Hang it');
    await put('biography', 'A new life.\n\nIn two parts.'); await submit('life'); await p.until("/^Saved/.test(document.querySelector('#life .says').textContent)"); ok('the biography is saved', true);
    await p.go(base); await p.until("!$('rooms').hidden"); await p.until(PORTRAITS); ok('visitors see the changes and the portraits', await p.js("return /garden hose/.test($('wall').textContent) && /In two parts/.test($('wall').textContent)"));
    await p.go(base + 'desk.html'); await p.until("all('#hung li button').length > 1");
    await p.js("all('#hung li button')[1].click(); $('sure-yes').click()"); await p.until(`/Taken down/.test(${says})`); ok('a quote is taken down', await p.js(hungCount) === before);
    p.errors.splice(0, p.errors.length, ...p.errors.filter((e) => !/401/.test(e)));
  }],
});

/* ---------- running it all ---------- */

async function serve(port, n) {
  running.push(spawn(process.execPath, [path.join(root, 'tools/serve.mjs')], { env: { ...process.env, PORT: port }, stdio: 'ignore' }));
  const base = `http://localhost:${port}/`;
  for (let i = 0; i < 60; i++) { try { await fetch(`${base}__samples?n=${n}`); return base; } catch { await wait(50); } }
  throw new Error('The preview did not start on port ' + port);
}
const jobs = [];
const plan = (heading, tests) => { for (const [name, [opts, run]] of Object.entries(tests)) jobs.push({ name: `${heading}: ${name}`, opts, run }); };
if (mode === 'live') plan('Live', rooms(LIVE, 0, 'live-'));
else {
  plan('Real quotes', rooms(await serve(4181, 0), 0, ''));
  plan('Form', form(await serve(4184, 0)));
  if (mode === 'all') {
    plan('3 quotes', rooms(await serve(4182, 3), 3, 'three-'));
    plan('100 quotes', rooms(await serve(4183, 100), 100, 'hundred-'));
  }
}
const from = Date.now(), total = jobs.length;
let passed = 0, failed = 0;
// A few at a time, so the timings stay honest and the computer stays usable.
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let job; (job = jobs.shift());) {
    const p = await open(job.opts), bad = [];
    const ok = (what, good, more = '') => { if (good) passed++; else { failed++; bad.push(`  FAIL  ${what} ${more}`); } };
    try { await job.run(p, ok); } catch (e) { ok('got to the end', false, e.message.split('\n')[0]); }
    ok('no errors in the console', !p.errors.length, p.errors.join(' | ').slice(0, 300));
    console.log((bad.length ? 'FAIL  ' : 'pass  ') + job.name + (bad.length ? '\n' + bad.join('\n') : ''));
    await p.close();
  }
}));
clearTimeout(cap);
console.log(`\n${passed} checks passed, ${failed} failed, in ${total} visits and ${Math.round((Date.now() - from) / 1000)}s.\nPictures: ${shots}`);
tidy();
await wait(300);
rmSync(path.join(work, 'chrome'), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
process.exit(failed ? 1 : 0);
