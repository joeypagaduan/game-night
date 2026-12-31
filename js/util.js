// Small helpers shared by the TV, the phones and the games. Nothing here touches the page until it's called.
import qrcode from './qrcode.js';
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const base = () => location.origin + location.pathname.replace(/index\.html$/, '') + location.search.replace(/[?&](as|midnight|fast)=[^&]*/g, '').replace(/^&/, '?');
export const joinLink = code => base() + '#/' + code;
export const capsuleLink = id => base() + '#/capsule/' + id;

export function qrSvg(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), size = n + 6; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + 3) + ' ' + (r + 3) + 'h1v1h-1z';
  return '<svg class="qr" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="QR code" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '"/></svg>';
}
let tt;
export function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = msg; el.className = 'show'; clearTimeout(tt); tt = setTimeout(() => { el.className = ''; }, 2600);
}
let lock = null;
export function keepAwake() {
  if (!('wakeLock' in navigator)) return;
  const ask = () => { if (document.visibilityState === 'visible' && !lock) navigator.wakeLock.request('screen').then(l => { lock = l; l.addEventListener('release', () => { lock = null; }); }).catch(() => {}); };
  ask(); document.addEventListener('visibilitychange', ask); addEventListener('pointerdown', ask);
}

/* Full screen. iPhones only allow it for pages opened from the Home Screen; everything else can do it from a tap. */
const root = () => document.documentElement, ask = () => root().requestFullscreen || root().webkitRequestFullscreen;
export const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement) || navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
export const canFull = () => !!ask() && !/iP(hone|od)/.test(navigator.userAgent);
export function goFull() { try { const r = ask().call(root(), { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); } catch (e) {} }

/** Lower case, no punctuation or leading article, for comparing what people type. */
export const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim().replace(/^(a|an|the) /, '');
export function lev(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return p[b.length];
}
/** Same thing, allowing a small typo in longer answers. */
export const same = (a, b) => { a = norm(a).replace(/ /g, ''); b = norm(b).replace(/ /g, ''); return !!a && (a === b || lev(a, b) <= (Math.min(a.length, b.length) >= 8 ? 2 : Math.min(a.length, b.length) >= 5 ? 1 : 0)); };
/** Close enough for a guessed phrase: most of the words that matter are there. */
export function close(a, b) {
  if (same(a, b)) return true;
  const w = s => norm(s).split(' ').filter(x => x.length > 2 && !/^(the|and|with|for|from|into|your)$/.test(x)), A = w(a), B = w(b);
  if (!A.length || !B.length) return false;
  return B.filter(x => A.some(y => same(x, y))).length / Math.max(B.length, A.length) >= 0.6;
}
/** Tidies typed answers so the real one doesn't stand out: first letter capital, no full stop at the end. */
export const tidy = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim().slice(0, n || 70).replace(/\.+$/, ''); return s.charAt(0).toUpperCase() + s.slice(1); };

/* ----- never trust what arrives from someone else's device ----- */
const KINDS = { name: 'string', emoji: 'string', hb: 'number', hidden: 'boolean', act: 'object', cmd: 'object' }, TRAPS = new Set(['__proto__', 'constructor', 'toString', 'valueOf']);
/** A phone's document, as the TV sees it. The id is always the document's own: a phone can't claim to be someone else. Anything malformed is left out. */
export function unpack(id, d) {
  const o = {};
  for (const k of Object.keys(KINDS)) {
    if (typeof d[k] !== 'string' || d[k].length > 300000) continue;
    try { const v = JSON.parse(d[k], (key, x) => TRAPS.has(key) ? undefined : x); if (v !== null && typeof v === KINDS[k]) o[k] = v; } catch (e) {} // not JSON: ignore it
  }
  o.id = id; return o;
}
/** Item i of a list, if i really is a position in it. */
export const nth = (list, i) => Number.isInteger(i) ? list[i] : undefined;
/** What a room or a saved link sends, with the characters that could start or break out of a tag swapped for lookalikes. */
export const defang = v => typeof v === 'string' ? v.replace(/</g, '‹').replace(/"/g, '”') : Array.isArray(v) ? v.map(defang) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [defang(k), defang(x)])) : v;
