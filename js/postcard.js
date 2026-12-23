// Draws a quote as a postcard image and offers it to the family chat.
import { look, paint } from './paintings.js';

const W = 1080, H = 1350, TOP = 790, INK = '#1d1b18';
const $ = (id) => document.getElementById(id);
let url;

function wrap(ctx, words, width) {
  const lines = [''];
  for (const w of words) {
    const longer = (lines.at(-1) + ' ' + w).trim();
    if (ctx.measureText(longer).width > width && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = longer;
  }
  return lines;
}

export async function draw(work, artist, stampUrl) {
  await Promise.all(['52px Marcellus', '600 28px "Libre Franklin"', '28px "Libre Franklin"'].map((f) => document.fonts.load(f))).catch(() => {});
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d'), art = document.createElement('canvas'), l = look(work.quote, work.style);
  paint(art, work.quote, work.style, W);
  ctx.fillStyle = '#fbf5e8';
  ctx.fillRect(0, 0, W, H);
  const cut = l.kind === 'still' ? 470 : 280;
  ctx.drawImage(art, 0, cut, W, TOP, 0, 0, W, TOP);

  // the quote, as large as fits beside the stamp
  const words = `\u201c${work.quote}\u201d`.split(/\s+/), top = TOP + 62, room = H - top - 112;
  let size = 92, lines;
  do {
    size -= 2;
    ctx.font = `${size}px Marcellus, Georgia, serif`;
    lines = wrap(ctx, words, 700);
  } while (size > 22 && (lines.length * size * 1.2 > room || lines.some((x) => ctx.measureText(x).width > 700)));
  ctx.fillStyle = INK;
  ctx.textBaseline = 'top';
  lines.forEach((x, i) => ctx.fillText(x, 60, top + i * size * 1.2));
  ctx.font = '600 28px "Libre Franklin", Arial, sans-serif';
  ctx.fillText(artist.name, 60, H - 82);
  if (work.when) {
    const w = ctx.measureText(artist.name).width;
    ctx.font = '28px "Libre Franklin", Arial, sans-serif';
    ctx.fillStyle = '#5d574d';
    let when = work.when;
    while (when.length > 4 && ctx.measureText(when).width > W - w - 150) when = when.slice(0, -2).trimEnd() + '\u2026';
    ctx.fillText(when, 60 + w + 22, H - 82);
  }

  if (stampUrl) {
    const stamp = new Image();
    stamp.src = stampUrl;
    await stamp.decode().catch(() => {});
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    ctx.drawImage(stamp, W - 280, TOP + 48, 222, 266);
    ctx.restore();
    ctx.save();
    ctx.translate(W - 268, TOP + 306);
    ctx.rotate(-0.22);
    ctx.strokeStyle = ctx.fillStyle = 'rgba(29,27,24,.72)';
    ctx.lineWidth = 4;
    for (const r of [70, 47]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); }
    for (let i = 0; i < 4; i++) { ctx.beginPath(); for (let x = 0; x <= 190; x += 6) ctx.lineTo(74 + x, -27 + i * 18 + Math.sin(x / 15) * 5); ctx.stroke(); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '600 25px "Libre Franklin", Arial, sans-serif';
    const now = new Date();
    ctx.fillText(artist.aka || 'Post', 0, -13);
    ctx.font = '600 19px "Libre Franklin", Arial, sans-serif';
    ctx.fillText(now.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), 0, 13);
    ctx.restore();
  }
  return c;
}

export async function offer(work, artist, stampUrl) {
  const box = $('card'), note = $('card-says');
  note.textContent = '';
  $('card-image').removeAttribute('src');
  $('card-send').hidden = true;
  box.showModal();
  const canvas = await draw(work, artist, stampUrl);
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
  const file = new File([blob], 'postcard.jpg', { type: 'image/jpeg' });
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(blob);
  $('card-image').src = $('card-save').href = url;
  $('card-image').alt = `Postcard: \u201c${work.quote}\u201d ${artist.name}`;
  let can = false;
  try { can = !!navigator.canShare?.({ files: [file] }); } catch { /* not here */ }
  $('card-send').hidden = !can;
  $('card-send').onclick = async () => {
    try { await navigator.share({ files: [file] }); box.close(); } catch (err) {
      if (err.name !== 'AbortError') note.textContent = "Your phone wouldn't share it. Save the picture and send that.";
    }
  };
}
$('card-close').onclick = () => $('card').close();
