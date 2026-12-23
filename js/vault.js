// Locks and unlocks the collection. Shared by the pages and by tools/collection.mjs.
//
// Everything personal sits in one encrypted "box". The key to that box is random,
// and is itself locked once per accepted answer (the "slots"), so neither the
// answers nor the key ever appear in this code.

const text = new TextEncoder();
const untext = new TextDecoder();
const ROUNDS = 600000;

const toB64 = (bytes) => {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s);
};
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random = (n) => crypto.getRandomValues(new Uint8Array(n));
const importKey = (bytes) => crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function lock(key, bytes) {
  const iv = random(12);
  return { iv: toB64(iv), ct: toB64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes)) };
}
const unlock = (key, { iv, ct }) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, key, fromB64(ct));

async function keyFromAnswer(answer, kdf) {
  const base = await crypto.subtle.importKey('raw', text.encode(normalise(answer)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromB64(kdf.salt), iterations: kdf.rounds }, base, 256);
  return importKey(bits);
}

// Forgives capitals, punctuation, spacing and polite run-ups such as "you should just...".
export function normalise(answer) {
  return answer.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    .replace(/^((then|you|u|should|must|can|could|just|simply|go|and|to|always|maybe)\s+)+/, '')
    .replace(/(\s+(instead|then|please|of course))+$/, '');
}

export async function createVault(contents, answers) {
  const keyBytes = random(32);
  const kdf = { rounds: ROUNDS, salt: toB64(random(16)) };
  const slots = await Promise.all([...new Set(answers.map(normalise))]
    .map(async (a) => lock(await keyFromAnswer(a, kdf), keyBytes)));
  const key = toB64(keyBytes);
  return { key, vault: await reseal({ v: 1, kdf, slots }, key, contents) };
}

// Same locks, new contents.
export async function reseal(vault, key, contents) {
  const box = await lock(await importKey(fromB64(key)), text.encode(JSON.stringify(contents)));
  return { ...vault, box };
}

export async function openWithKey(vault, key) {
  return JSON.parse(untext.decode(await unlock(await importKey(fromB64(key)), vault.box)));
}

// Resolves to the key, or null when the answer fits none of the locks.
export async function keyFor(vault, answer) {
  if (!normalise(answer)) return null;
  const k = await keyFromAnswer(answer, vault.kdf);
  for (const slot of vault.slots) {
    try { return toB64(await unlock(k, slot)); } catch { /* not this one */ }
  }
  return null;
}

export const toBase64Text = (s) => toB64(text.encode(s));
export const fromBase64Text = (s) => untext.decode(fromB64(s.replace(/\s/g, '')));
