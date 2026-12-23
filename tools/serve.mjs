// Local preview: `node tools/serve.mjs`, then open http://localhost:4173
//
// It also stands in for GitHub: on localhost the curator's form saves here, in memory
// only, so trying things out never touches the real museum. The dummy token is
// "test-token". Restart, or open /__samples?n=0, to go back to the real collection;
// /__samples?n=100 fills the walls with made-up quotes.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openWithKey, reseal } from '../js/vault.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
};
const file = 'data/collection.json';
const api = '/api/repos/noelthomas28/museum';
let kept = null;
const current = async () => kept ?? readFile(path.join(root, file), 'utf8');
const sha = (s) => createHash('sha1').update(s).digest('hex');

const LINES = ['Eat first, then decide if you are hungry.', 'Sleep.', 'Money is not everything, but bring your wallet.', 'A phone is for calling.',
  'If the road is long you must start driving earlier, because otherwise you will certainly be late, and then everybody will come and ask me why we are late, and what will I say?'];
async function samples(n) {
  kept = null;
  if (n < 1) return;
  const vault = JSON.parse(await current()), key = (await readFile(path.join(root, 'private/key.txt'), 'utf8')).trim();
  const c = await openWithKey(vault, key);
  for (let i = 0; c.works.length < n; i++) {
    c.works.push({ id: 'sample' + i, quote: (i > 4 ? `Sample ${i}. ` : '') + LINES[i % 5], when: '2019', where: '', note: i % 2 ? 'A sample note.' : '', reality: i % 3 ? 'A sample.' : '', style: '', added: '2020-01-01' });
  }
  kept = JSON.stringify(await reseal(vault, key, c));
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const send = (code, body, type = 'application/json') => {
    res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
  };
  let p = path.posix.normalize(decodeURIComponent(url.pathname));
  try {
    if (p === '/__samples') { await samples(Number(url.searchParams.get('n'))); return send(200, 'ok', 'text/plain'); }
    if (p.startsWith('/api/')) {
      if (req.headers.authorization !== 'Bearer test-token') return send(401, { message: 'Bad credentials' });
      if (p === api) return send(200, { permissions: { push: true } });
      if (p !== `${api}/contents/${file}`) return send(404, { message: 'Not Found' });
      const now = await current();
      if (req.method === 'GET') return send(200, { sha: sha(now), content: Buffer.from(now).toString('base64') });
      let raw = '';
      for await (const chunk of req) raw += chunk;
      const body = JSON.parse(raw);
      if (body.sha !== sha(now)) return send(409, { message: 'does not match' });
      kept = Buffer.from(body.content, 'base64').toString('utf8');
      return send(200, { content: { sha: sha(kept) } });
    }
    if (p.endsWith('/')) p += 'index.html';
    if (/^\/(private|\.)/.test(p)) throw new Error('not served');
    send(200, p === '/' + file ? await current() : await readFile(path.join(root, p)), types[path.extname(p)] || 'application/octet-stream');
  } catch (err) {
    send(404, 'Not found', 'text/plain');
  }
}).listen(port, () => console.log(`Museum preview on http://localhost:${port}`));
