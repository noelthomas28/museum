// Turns the words of a quote into a painting: one shape per word, sized by its letters.
// The same words and the same style code always give the same painting.
//
// A style code looks like "still-3": the kind of painting, then a variation that
// picks the palette and the hand. Leave it empty and the words choose for themselves.

const W = 800, H = 1000;

const KINDS = {
  still: {
    title: 'Still life', shape: 'vessel', frame: 'gilt', draw: stillLife,
    palettes: [
      { wall: '#23443a', bg: ['#c9b79a', '#8d6f52'], c: ['#efe6d2', '#b5523b', '#d9a441', '#4f6d7a', '#7a8c5c', '#e3c9a8', '#8c3b3f'] },
      { wall: '#5a2230', bg: ['#a9b8b4', '#5f6f73'], c: ['#f2ead8', '#d98e73', '#2f4858', '#e2b657', '#86a59c', '#a34a3e', '#dfd3c3'] },
      { wall: '#24405e', bg: ['#e0c9a6', '#a5694f'], c: ['#f6efe0', '#33658a', '#c44536', '#e9c46a', '#5b7553', '#d8a48f', '#772f1a'] },
    ],
  },
  cutouts: {
    title: 'Cut-outs', shape: 'leaf', frame: 'white', draw: cutOuts,
    palettes: [
      { wall: '#1d4e6b', bg: ['#f3ead7', '#eebc4e', '#e2664f', '#2d6fae', '#f6c9bd', '#3c9478'], c: ['#17324d', '#e2664f', '#f3ead7', '#2d6fae', '#eebc4e', '#247a5e'] },
      { wall: '#7a2f3a', bg: ['#f7efe0', '#8fc1b5', '#f2a65a', '#d1495b', '#30638e', '#edd9a3'], c: ['#d1495b', '#f7efe0', '#003d5b', '#edae49', '#00798c', '#f2a65a'] },
      { wall: '#4a3560', bg: ['#fbf3e4', '#b8d8ba', '#ef798a', '#f7c548', '#5b8e7d', '#8f6bb3'], c: ['#4a2c6d', '#ef5d60', '#fbf3e4', '#2f6f62', '#f7b538', '#3a5ba0'] },
    ],
  },
  grid: {
    title: 'Grid', shape: 'panel', frame: 'black', draw: grid,
    palettes: [
      { wall: '#8a3a2c', bg: ['#f5f1e6'], c: ['#c8321f', '#1f4e9c', '#f0bd2d', '#f5f1e6', '#dcd8cc', '#15181c'] },
      { wall: '#1f4a52', bg: ['#f6f0e2'], c: ['#e4572e', '#2a7f8e', '#f3c44c', '#f6f0e2', '#d9d2c0', '#2b2230'] },
    ],
  },
  field: {
    title: 'Colour field', shape: 'band', frame: 'oak', draw: field,
    palettes: [
      { wall: '#3d4a52', bg: ['#7d2218'], c: ['#d9531e', '#f0a02b', '#a92b1d', '#f4c95d', '#5c1413', '#e87a3e'] },
      { wall: '#6a4a2a', bg: ['#1c3a4a'], c: ['#2f7f86', '#a9d1b8', '#e8dfb0', '#174b63', '#e6a15c', '#5aa9a3'] },
      { wall: '#2b4b3e', bg: ['#4b1d3f'], c: ['#b0305c', '#f2a7a0', '#eb7b59', '#6f2459', '#f6d1a7', '#8f2d56'] },
    ],
  },
  orbits: {
    title: 'Orbits', shape: 'disc', frame: 'black', draw: orbits,
    palettes: [
      { wall: '#523047', bg: ['#f1e7d3', '#e2cfae'], c: ['#d7422f', '#f2a93b', '#22577a', '#38a3a5', '#f7f0df', '#1f2a44', '#ec7f86'] },
      { wall: '#1f3d5c', bg: ['#24303f', '#182130'], c: ['#f25f5c', '#ffe066', '#247ba0', '#70c1b3', '#f7ede2', '#f5a65b', '#8e6fb5'] },
    ],
  },
  hills: {
    title: 'Landscape', shape: 'hill', frame: 'gilt', draw: hills,
    palettes: [
      { wall: '#6b2a26', bg: ['#f6d9a0', '#f0a57c', '#f9efcf'], c: ['#a9c2b9', '#6f9f86', '#d9a441', '#3f7a5f', '#c9743c', '#24523f'] },
      { wall: '#2a4a5a', bg: ['#cfe3e8', '#f7dcc4', '#fff3d6'], c: ['#b7a9c9', '#8896bb', '#e0a899', '#4f7a8c', '#7fa650', '#2e4f45'] },
      { wall: '#47502c', bg: ['#3e3a63', '#e0736a', '#ffd9a0'], c: ['#b9637a', '#7d4a78', '#e29a5c', '#54386b', '#2f4a66', '#1e2444'] },
    ],
  },
  sea: {
    title: 'Seascape', shape: 'wave', frame: 'oak', draw: sea,
    palettes: [
      { wall: '#7b4a26', bg: ['#f3e6c8', '#e9c9a0', '#cf4a32'], c: ['#9cc3cf', '#5c97b3', '#2c6690', '#c8dcd6', '#1d4470'] },
      { wall: '#234a4c', bg: ['#f7d6c0', '#f2a48c', '#fff1cf'], c: ['#8fb9b0', '#3f8a8c', '#d8e4d2', '#1f5f6b', '#153f52'] },
    ],
  },
  tilt: {
    title: 'Composition', shape: 'bar', frame: 'white', draw: tilt,
    palettes: [
      { wall: '#7d2b22', bg: ['#f2ecdd'], c: ['#1b1b1f', '#cf3a24', '#1f4e8c', '#e9b32e', '#3c7a57', '#8f8a80'] },
      { wall: '#2c4668', bg: ['#efe3cf'], c: ['#2a2036', '#e0562b', '#157a7a', '#f1b83b', '#b23a63', '#77706a'] },
    ],
  },
};
export const kinds = Object.keys(KINDS);

const NUMBERS = 'no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const wordsOf = (quote) => quote.trim().split(/\s+/).map((w) => (w.match(/[\p{L}\p{N}]/gu) || []).join('').toLowerCase()).filter(Boolean);

// How the piece should be hung: wall colour, frame, and the words for its label.
export function look(quote, style) {
  const words = wordsOf(quote);
  let [kind, n] = (style || '').split('-');
  if (!KINDS[kind]) {
    const r = rng(words.join(' '));
    kind = kinds[Math.floor(r() * kinds.length)];
    n = Math.floor(r() * 90);
  }
  n = Number(n) || 0;
  const k = KINDS[kind];
  const count = NUMBERS[words.length] || words.length;
  const many = words.length === 1 ? '' : 's';
  return {
    words, kind, n, code: `${kind}-${n}`, palette: k.palettes[n % k.palettes.length], frame: k.frame,
    wall: k.palettes[n % k.palettes.length].wall,
    title: `${k.title} in ${count} word${many}`,
    alt: `Painting: ${k.title.toLowerCase()} made of ${count} ${k.shape}${many}, one for each word.`,
  };
}

export function paint(canvas, quote, style, width = 640) {
  const l = look(quote, style);
  canvas.width = width;
  canvas.height = Math.round(width * H / W);
  const ctx = canvas.getContext('2d');
  ctx.scale(width / W, width / W);
  ctx.lineCap = ctx.lineJoin = 'round';
  if (l.words.length) {
    const items = l.words.map((w, i) => ({ len: w.length, r: rng(`${w}|${i}|${l.n}`), i }));
    KINDS[l.kind].draw(ctx, items, l.palette, rng('ground' + l.code));
  } else {
    ctx.fillStyle = '#ece4d3';
    ctx.fillRect(0, 0, W, H);
  }
  weave(ctx);
  return l;
}

/* ---------- the hand ---------- */

function rng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
const between = (r, a, b) => a + r() * (b - a);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function shade(hex, by, alpha = 1) {
  const to = by > 0 ? 255 : 0, k = Math.abs(by);
  return `rgba(${rgb(hex).map((v) => Math.round(v + (to - v) * k)).join(',')},${alpha})`;
}
// Spreads shapes evenly without moving earlier ones when a word is added.
const spread = (i, mx, my) => [mx + ((0.5 + 0.7548777 * i) % 1) * (W - 2 * mx), my + ((0.5 + 0.5698403 * i) % 1) * (H - 2 * my)];

// Fills a path with visible brushwork.
function brush(ctx, path, color, r, { x = 0, y = 0, w = W, h = H, angle = 0.3, size = 26, vary = 0.13 } = {}) {
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = color;
  ctx.fillRect(x - 40, y - 40, w + 80, h + 80);
  const strokes = Math.min(150, Math.round((w * h) / (size * 95)) + 8);
  for (let i = 0; i < strokes; i++) {
    const cx = x + r() * w, cy = y + r() * h, l = between(r, 40, 150), a = angle + between(r, -0.25, 0.25);
    ctx.strokeStyle = shade(color, between(r, -vary, vary * 1.2), 0.5);
    ctx.lineWidth = between(r, size * 0.25, size);
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(a) * l, cy - Math.sin(a) * l);
    ctx.quadraticCurveTo(cx + between(r, -8, 8), cy + between(r, -8, 8), cx + Math.cos(a) * l, cy + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.restore();
}
function box(x, y, w, h) { const p = new Path2D(); p.rect(x, y, w, h); return p; }
function circle(x, y, rad) { const p = new Path2D(); p.arc(x, y, rad, 0, 7); return p; }

let cloth;
function weave(ctx) {
  if (!cloth) {
    cloth = document.createElement('canvas');
    cloth.width = cloth.height = 180;
    const c = cloth.getContext('2d'), r = rng('cloth'), d = c.createImageData(180, 180);
    for (let i = 0; i < d.data.length; i += 4) {
      const x = (i / 4) % 180, y = Math.floor(i / 720);
      const v = 128 + (r() - 0.5) * 70 + ((x % 3 === 0) !== (y % 3 === 0) ? 16 : -8);
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 46;
    }
    c.putImageData(d, 0, 0);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = ctx.createPattern(cloth, 'repeat');
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

/* ---------- the kinds ---------- */

// Mirrors a profile of [height, half-width] points into a turned vessel.
function vessel(cx, base, h, w, points) {
  const p = new Path2D(), top = base - h;
  const side = (s) => points.map(([t, k]) => [cx + s * k * w / 2, top + t * h]);
  const right = side(1), left = side(-1).reverse();
  p.moveTo(...left.at(-1));
  p.lineTo(...right[0]);
  const run = (pts) => {
    for (let i = 1; i < pts.length - 1; i++) p.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    p.lineTo(...pts.at(-1));
  };
  run(right);
  p.quadraticCurveTo(cx, base + w * 0.1, ...left[0]);
  run(left);
  p.closePath();
  return p;
}
const PROFILES = [
  [[0, 0.3], [0.04, 0.32], [0.3, 0.27], [0.4, 0.75], [0.52, 1], [0.8, 1], [1, 0.94]],
  [[0, 0.55], [0.1, 0.3], [0.3, 0.55], [0.55, 1.1], [0.85, 0.62], [1, 0.5]],
  [[0, 0.62], [0.12, 0.5], [0.4, 0.86], [0.68, 1.06], [0.9, 0.8], [1, 0.72]],
  [[0, 0.86], [0.02, 0.9], [0.5, 0.9], [1, 0.84]],
  [[0, 0.2], [0.05, 0.22], [0.45, 0.2], [0.62, 0.8], [0.8, 1.05], [1, 0.8]],
];
function stillLife(ctx, items, p, g) {
  brush(ctx, box(0, 0, W, H), p.bg[0], g, { angle: 1.2, size: 60, vary: 0.1 });
  brush(ctx, box(0, 640, W, 360), p.bg[1], g, { y: 640, h: 360, angle: 0.03, size: 40 });
  const n = items.length, rows = n <= 5 ? 1 : n <= 13 ? 2 : n <= 27 ? 3 : 4;
  const per = Math.ceil(n / rows);
  const order = items.map((it) => ({ ...it, row: it.i % rows, col: Math.floor(it.i / rows) }));
  for (let row = 0; row < rows; row++) {
    const base = rows === 1 ? 800 : 670 + (row / (rows - 1)) * 230;
    const gap = (W - 120) / per;
    for (const it of order.filter((o) => o.row === row)) {
      const { r, len } = it, c = p.c[(it.i * 3 + Math.floor(r() * 2)) % p.c.length];
      const x = 60 + gap * (it.col + 0.5 + (row % 2 ? 0.2 : -0.1)) + between(r, -8, 8);
      const w = Math.min(gap * 1.12, 170) * between(r, 0.82, 1.05);
      const round = len <= 2;
      const h = round ? w * 0.8 : Math.min(560, (130 + len * 46) * (1.12 - 0.3 * (row / rows)));
      const shape = round ? circle(x, base - w * 0.36, w * 0.4) : vessel(x, base, h, w, pick(r, PROFILES));
      ctx.fillStyle = shade(p.bg[1], -0.45, 0.45);
      ctx.beginPath();
      ctx.ellipse(x + w * 0.42, base + 4, w * 0.8, w * 0.13, 0.04, 0, 7);
      ctx.fill();
      brush(ctx, shape, c, r, { x: x - w, y: base - h, w: w * 2, h, angle: 1.5, size: 16, vary: 0.12 });
      ctx.save();
      ctx.clip(shape);
      const s = ctx.createLinearGradient(x - w * 0.5, 0, x + w * 0.5, 0);
      s.addColorStop(0, shade(c, 0.35, 0.55)); s.addColorStop(0.35, shade(c, 0, 0)); s.addColorStop(1, shade(c, -0.6, 0.75));
      ctx.fillStyle = s;
      ctx.fillRect(x - w, base - h - 10, w * 2, h + 30);
      ctx.fillStyle = 'rgba(255,255,255,.4)';
      ctx.beginPath();
      ctx.ellipse(x - w * 0.24, base - (round ? w * 0.5 : h * 0.36), w * 0.04, round ? w * 0.08 : h * 0.13, 0.05, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  }
}

// A paper leaf with one pair of lobes per letter.
function leaf(len, size, r) {
  const p = new Path2D(), n = Math.max(2, Math.min(9, len)), L = size * (0.62 + n * 0.07);
  p.ellipse(0, 0, size * 0.05, L * 0.56, 0, 0, 7);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, y = (t - 0.5) * L, reach = size * (0.2 + 0.2 * Math.sin(Math.PI * (0.2 + t * 0.75)));
    for (const s of [-1, 1]) {
      const long = reach * between(r, 0.85, 1.15);
      p.moveTo(0, y);
      p.ellipse(s * long * 0.62, y - long * 0.34, long * 0.72, L / n * 0.34, -s * 0.55, 0, 7);
    }
  }
  p.moveTo(0, -L * 0.6);
  p.ellipse(0, -L * 0.6, size * 0.07, L * 0.12, 0, 0, 7);
  return p;
}
function cutOuts(ctx, items, p, g) {
  const cols = 2, rows = 3, start = Math.floor(g() * 6);
  for (let i = 0; i < 6; i++) {
    const x = (i % cols) * W / cols, y = Math.floor(i / cols) * H / rows;
    brush(ctx, box(x, y, W / cols + 1, H / rows + 1), p.bg[(i + start) % p.bg.length], g, { x, y, w: W / cols, h: H / rows, size: 34, vary: 0.05 });
  }
  const size = Math.min(520, 1080 / Math.sqrt(items.length + 1.6));
  for (const { r, len, i } of items) {
    const [x, y] = spread(i, size * 0.45, size * 0.5);
    const under = p.bg[(Math.floor(y / (H / rows)) * cols + Math.floor(x / (W / cols)) + start) % p.bg.length];
    let c = p.c[(i + Math.floor(r() * 2)) % p.c.length];
    if (c === under) c = p.c[(p.c.indexOf(c) + 1) % p.c.length];
    const shape = leaf(len, size, r);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(between(r, -0.9, 0.9));
    ctx.save(); ctx.translate(5, 7); ctx.fillStyle = 'rgba(20,16,10,.2)'; ctx.fill(shape); ctx.restore();
    brush(ctx, shape, c, r, { x: -size, y: -size, w: size * 2, h: size * 2, size: 30, vary: 0.06 });
    ctx.restore();
  }
}

function grid(ctx, items, p, g) {
  const cells = [{ x: 0, y: 0, w: W, h: H, it: items[0] }];
  for (const it of items.slice(1)) {
    cells.sort((a, b) => b.w * b.h - a.w * a.h);
    const c = cells.shift(), t = [0.32, 0.38, 0.44, 0.56, 0.62, 0.68][(it.len + it.i) % 6];
    if (c.w > c.h) cells.push({ ...c, w: c.w * t }, { ...c, x: c.x + c.w * t, w: c.w * (1 - t), it });
    else cells.push({ ...c, h: c.h * t }, { ...c, y: c.y + c.h * t, h: c.h * (1 - t), it });
  }
  const pale = p.c.slice(3, 5), strong = [...p.c.slice(0, 3), p.c[5]];
  for (const c of cells) {
    const col = c.it.len >= 5 || items.length === 1 ? strong[(c.it.len + c.it.i) % (c.it.len > 6 ? 4 : 3)] : pale[c.it.len % 2];
    brush(ctx, box(c.x, c.y, c.w, c.h), col, c.it.r, { ...c, angle: c.w > c.h ? 0 : 1.57, size: 24, vary: 0.06 });
  }
  ctx.strokeStyle = '#15161a';
  ctx.lineCap = 'butt';
  for (const c of cells) { ctx.lineWidth = 13; ctx.strokeRect(c.x, c.y, c.w, c.h); }
}

function field(ctx, items, p, g) {
  brush(ctx, box(0, 0, W, H), p.bg[0], g, { size: 90, vary: 0.12, angle: 0 });
  const total = items.reduce((s, it) => s + it.len + 2, 0), gap = Math.min(20, 170 / items.length);
  const room = H - 90 - gap * (items.length - 1);
  let y = 45;
  for (const { r, len, i } of items) {
    const h = room * (len + 2) / total, c = p.c[(i * 2 + (i >> 1) + Math.floor(r() * 2)) % p.c.length];
    for (let k = 0; k < 16; k++) {
      const e = 16 - k;
      ctx.fillStyle = shade(c, between(r, -0.08, 0.08), 0.2);
      ctx.beginPath();
      ctx.roundRect(48 + e * between(r, -1, 1.4), y + Math.min(e * 0.5, h * 0.2) * between(r, -0.6, 1), W - 96 - e * between(r, -1, 2), Math.max(4, h - Math.min(e, h * 0.3)), Math.min(14, h / 3));
      ctx.fill();
    }
    const body = box(62, y + h * 0.12, W - 124, h * 0.76);
    ctx.globalAlpha = 0.6;
    brush(ctx, body, c, r, { x: 62, y, w: W - 124, h, angle: 0, size: 34, vary: 0.13 });
    ctx.globalAlpha = 1;
    y += h + gap;
  }
}

function orbits(ctx, items, p, g) {
  brush(ctx, box(0, 0, W, H), p.bg[0], g, { size: 80, vary: 0.05, angle: 0.8 });
  const unit = 720 / Math.sqrt(items.length + 0.6);
  const discs = items.map((it) => ({ ...it, rad: unit * (0.3 + Math.min(it.len, 10) * 0.055), at: spread(it.i, 90, 110) }));
  discs.sort((a, b) => b.rad - a.rad);
  for (const { r, len, i, rad, at: [x, y] } of discs) {
    const rings = Math.max(2, Math.min(7, len)), turn = between(r, 0, 6.28), halves = r() < 0.7;
    for (let k = 0; k < rings; k++) {
      const q = rad * (1 - k / rings);
      const a = p.c[(i + k * 2) % p.c.length], b = p.c[(i + k * 2 + 3) % p.c.length];
      brush(ctx, circle(x, y, q), a, r, { x: x - q, y: y - q, w: q * 2, h: q * 2, angle: turn, size: 18, vary: 0.09 });
      if (halves) {
        const s = new Path2D();
        s.arc(x, y, q, turn, turn + Math.PI);
        s.closePath();
        brush(ctx, s, b, r, { x: x - q, y: y - q, w: q * 2, h: q * 2, angle: turn, size: 18, vary: 0.09 });
      }
    }
  }
}

function sky(ctx, p, g, bottom) {
  const s = ctx.createLinearGradient(0, 0, 0, bottom);
  s.addColorStop(0, p.bg[0]); s.addColorStop(1, p.bg[1]);
  ctx.fillStyle = s;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 110; i++) {
    const y = g() * bottom;
    ctx.strokeStyle = shade(pick(g, p.bg), between(g, -0.05, 0.25), 0.28);
    ctx.lineWidth = between(g, 8, 26);
    const x = g() * W, l = between(g, 40, 170);
    ctx.beginPath(); ctx.moveTo(x - l, y); ctx.quadraticCurveTo(x, y - between(g, 2, 16), x + l, y); ctx.stroke();
  }
}
function hills(ctx, items, p, g) {
  sky(ctx, p, g, 560);
  const sx = between(g, 170, 630), sun = circle(sx, 215, 78);
  brush(ctx, sun, p.bg[2], g, { x: sx - 80, y: 130, w: 160, h: 160, size: 14, vary: 0.08 });
  const n = items.length;
  for (const { r, len, i } of items) {
    const t = n === 1 ? 0.6 : i / (n - 1), base = 400 + t * 500, amp = 26 + len * 15;
    const c = p.c[Math.min(p.c.length - 1, Math.floor(t * p.c.length * 0.999))], peak = between(r, 90, 710), wide = between(r, 170, 330), f = between(r, 0, 6);
    const top = (x) => base - amp * Math.exp(-(((x - peak) / wide) ** 2)) - 14 * Math.sin(x / 130 + f);
    const s = new Path2D();
    s.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 10; x += 20) s.lineTo(x, top(x));
    s.lineTo(W + 10, H + 10); s.closePath();
    const tone = shade(c, i % 2 ? 0.1 : -0.06).replace(/rgba\((\d+),(\d+),(\d+),1\)/, (_, a, b, d) => '#' + [a, b, d].map((v) => (+v).toString(16).padStart(2, '0')).join(''));
    const band = n === 1 ? 600 : Math.min(600, amp + 500 / (n - 1) + 60);
    brush(ctx, s, tone, r, { y: base - amp, h: band, angle: between(r, -0.4, 0.4), size: 26 });
    ctx.save();
    ctx.clip(s);
    const dots = Math.min(620, Math.round(4200 / n));
    for (let d = 0; d < dots; d++) {
      const x = r() * W, y = top(x) + (r() ** 1.5) * band;
      ctx.fillStyle = shade(r() < 0.75 ? c : pick(r, p.c), between(r, -0.3, 0.45), 0.8);
      ctx.beginPath(); ctx.arc(x, y, between(r, 2.5, 6.5), 0, 7); ctx.fill();
    }
    ctx.restore();
  }
}
function sea(ctx, items, p, g) {
  sky(ctx, p, g, 480);
  const sx = between(g, 200, 600);
  brush(ctx, circle(sx, 250, 108), p.bg[2], g, { x: sx - 110, y: 140, w: 220, h: 220, size: 16, vary: 0.07 });
  const n = items.length;
  for (const { r, len, i } of items) {
    const t = n === 1 ? 0.3 : i / (n - 1), base = 400 + t * 480, amp = 14 + len * 6.5, wave = between(r, 130, 210) + t * 90, f = between(r, 0, 6.28);
    const c = p.c[(i + Math.floor(t * 2)) % p.c.length];
    const top = (x) => { const a = x / wave * Math.PI + f; return base - amp * (Math.abs(Math.sin(a)) ** 0.7) - amp * 0.35 * Math.sin(2 * a); };
    const s = new Path2D();
    s.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 10; x += 8) s.lineTo(x, top(x));
    s.lineTo(W + 10, H + 10); s.closePath();
    brush(ctx, s, c, r, { y: base - amp, h: 500, angle: 0, size: 26, vary: 0.09 });
    ctx.save();
    ctx.clip(s);
    for (let k = 0; k < 4; k++) {
      ctx.strokeStyle = k ? shade(c, k % 2 ? -0.35 : 0.45, 0.55) : '#fbf6e8';
      ctx.lineWidth = k ? 4 : 15;
      ctx.beginPath();
      for (let x = -10; x <= W + 10; x += 8) ctx.lineTo(x, top(x) + k * (12 + t * 8));
      ctx.stroke();
    }
    ctx.restore();
  }
}

function tilt(ctx, items, p, g) {
  brush(ctx, box(0, 0, W, H), p.bg[0], g, { size: 80, vary: 0.04, angle: 0.8 });
  const lean = between(g, -0.95, -0.55), k = 1.9 / Math.sqrt(1 + items.length / 6);
  const parts = items.map((it) => ({ ...it, at: spread(it.i, 130, 150), l: (70 + it.len * 42) * k, t: between(it.r, 24, 92) * k }));
  parts.sort((a, b) => b.l * b.t - a.l * a.t);
  for (const { r, len, i, at: [x, y], l, t } of parts) {
    const c = p.c[(i + Math.floor(r() * 2)) % p.c.length];
    let s = box(-l / 2, -t / 2, l, t);
    if (len <= 2) s = circle(0, 0, 44 * k);
    else if (len === 3 && i % 2) { s = new Path2D(); s.moveTo(-l * 0.4, t); s.lineTo(l * 0.45, t * 0.7); s.lineTo(-l * 0.1, -t * 1.2); s.closePath(); }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean + (i % 5 === 3 ? 1.57 : 0) + between(r, -0.1, 0.1));
    brush(ctx, s, c, r, { x: -l / 2, y: -l / 2, w: l, h: l, angle: 0, size: 18, vary: 0.08 });
    ctx.restore();
  }
}
