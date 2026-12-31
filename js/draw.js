// Drawings are lists of strokes on a 400 x 300 page: { c: color number, w: width, p: [x, y, x, y, ...] }
export const INK = ['#1b1e3c', '#e8413c', '#ff9f1c', '#ffd23f', '#2fae5f', '#2a7de1', '#8d5bd6', '#8a5a3c', '#ffffff'];
/** Only strokes that can be drawn, whatever a phone sent. */
const drawable = a => Array.isArray(a) ? a.filter(s => s && Array.isArray(s.p) && s.p.length > 1).slice(0, 4500) : [];
export const drawing = (strokes, cls) => '<svg class="drawing ' + (cls || '') + '" viewBox="0 0 400 300" role="img" aria-label="Drawing"><rect width="400" height="300" fill="#fff"/>' +
  drawable(strokes).map((s, i, all) => '<polyline' + (cls === 'self' ? ' pathLength="1" style="--d:' + (0.5 + 2 * i / all.length).toFixed(2) + 's;--l:' + Math.max(0.15, 2 / all.length).toFixed(2) + 's"' : '') + ' fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="' + (INK[+s.c] || INK[0]) + '" stroke-width="' + (+s.w || 4) + '" points="' + (s.p.length === 2 ? [...s.p, s.p[0] + 0.1, s.p[1]] : s.p).map(Number).join(' ') + '"/>').join('') + '</svg>';

export const padHtml = '<div class="pad"><canvas width="800" height="600"></canvas><div class="inks">' +
  INK.map((c, i) => '<button type="button" data-ink="' + i + '" style="--k:' + c + '" aria-label="' + (i === 8 ? 'Eraser' : 'Color ' + (i + 1)) + '">' + (i === 8 ? '🧽' : '') + '</button>').join('') +
  '</div><div class="tools"><button type="button" data-w>Thick</button><button type="button" data-undo>Undo</button><button type="button" data-clear>Clear</button></div></div>';

export function bindPad(root, strokes, onChange) {
  const cv = root.querySelector('canvas'), cx = cv.getContext('2d'); let ink = 0, thick = false, cur = null, pts = strokes.reduce((n, s) => n + s.p.length, 0);
  cx.lineCap = cx.lineJoin = 'round';
  const line = s => { cx.strokeStyle = INK[s.c]; cx.lineWidth = s.w * 2; cx.beginPath(); cx.moveTo(s.p[0] * 2, s.p[1] * 2); for (let i = 2; i < s.p.length; i += 2) cx.lineTo(s.p[i] * 2, s.p[i + 1] * 2); if (s.p.length === 2) cx.lineTo(s.p[0] * 2 + 0.2, s.p[1] * 2); cx.stroke(); };
  const redraw = () => { cx.fillStyle = '#fff'; cx.fillRect(0, 0, 800, 600); strokes.forEach(line); };
  const at = e => { const r = cv.getBoundingClientRect(); return [Math.round(Math.max(0, Math.min(400, (e.clientX - r.left) / r.width * 400))), Math.round(Math.max(0, Math.min(300, (e.clientY - r.top) / r.height * 300)))]; };
  cv.onpointerdown = e => { e.preventDefault(); if (cur || pts > 9000) return; try { cv.setPointerCapture(e.pointerId); } catch (x) {} cur = { c: ink, w: ink === 8 ? 26 : thick ? 14 : 5, p: at(e), id: e.pointerId }; strokes.push(cur); pts += 2; line(cur); };
  cv.onpointermove = e => { if (!cur || e.pointerId !== cur.id) return; const p = at(e), n = cur.p.length; if (Math.hypot(p[0] - cur.p[n - 2], p[1] - cur.p[n - 1]) < 3) return; cur.p.push(...p); pts += 2; line({ ...cur, p: cur.p.slice(-4) }); onChange(); };
  cv.onpointerup = cv.onpointercancel = e => { if (cur && e.pointerId === cur.id) { delete cur.id; cur = null; onChange(); } };
  cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  const sel = () => root.querySelectorAll('[data-ink]').forEach(b => b.classList.toggle('on', +b.dataset.ink === ink));
  root.querySelectorAll('[data-ink]').forEach(b => { b.onclick = () => { ink = +b.dataset.ink; sel(); }; });
  root.querySelector('[data-w]').onclick = e => { thick = !thick; e.target.classList.toggle('on', thick); };
  root.querySelector('[data-undo]').onclick = () => { const s = strokes.pop(); if (s) pts -= s.p.length; redraw(); onChange(); };
  root.querySelector('[data-clear]').onclick = () => { strokes.length = 0; pts = 0; redraw(); onChange(); };
  sel(); redraw();
}
/** A copy that's safe to send (no working fields). */
export const clean = strokes => strokes.map(s => ({ c: s.c, w: s.w, p: s.p.slice() }));
