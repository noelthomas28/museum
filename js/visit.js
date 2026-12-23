// Fetches the locked collection and remembers this device's key.
const KEY = 'museum.key';

export async function loadVault() {
  const res = await fetch('data/collection.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('The collection could not be fetched.');
  return res.json();
}
export const savedKey = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const remember = (key) => { try { localStorage.setItem(KEY, key); } catch { /* private browsing */ } };
export const forget = () => { try { localStorage.removeItem(KEY); } catch { /* private browsing */ } };

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// el('p', { class: 'note' }, 'text', child) - text is always set as text, never as markup.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && k !== 'list') node[k] = v;
    else node.setAttribute(k === 'class' ? 'class' : k, v === true ? '' : v);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
