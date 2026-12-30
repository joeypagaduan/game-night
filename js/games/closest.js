import { esc } from '../util.js';
import { face, waitRow, big, wait } from '../ui.js';
import { mix } from '../content/lines.js';
import * as C from '../content/closest.js';
/** "1,200", "2.5 million", "40k" and "$12" are all fine. */
export function number(s) { const m = String(s).toLowerCase().replace(/[\s,$]/g, '').match(/^(\d*\.?\d+)(k|thousand|m|mil|million|b|billion)?$/); if (!m) return null; const n = m[1] * ({ k: 1e3, t: 1e3, m: 1e6, b: 1e9 }[(m[2] || '')[0]] || 1); return n <= 1e15 ? n : null; }
export const show = (n, x) => x.u === 'year' ? String(n) : n.toLocaleString('en-US', { maximumFractionDigits: 2 });
const total = c => [5, 8, 12][c.opt('len', 1)];
function ask(c) { const g = c.g; c.admit(); if (g.i + 1 >= g.qs.length) return c.finish(); g.i++; if (!c.read(g.qs[g.i].q)) guess(c); }
const guess = c => c.go('num', 40);
export default {
  id: 'closest', name: 'Closest Wins', nyeName: 'Closest Wins', icon: '🎯', blurb: 'Every answer is a number. Just guess!', mins: 7,
  how: ['Every answer is a number, like “How many bones do you have?”', 'Type your best guess. Nobody knows these.', 'The closest guess scores the most. Hit it exactly for 100 extra.'],
  reviews: ['truth'], boards: ['truth'], late: ['truth'], last: c => c.g.i >= c.g.qs.length - 1, cheers: ['Closest!', 'So close!', 'Great guess!', 'Sharp!'], cheer: c => c.g.res.some(r => !r.off) ? 'Exactly right!' : 'Closest!',
  start(c) { const g = c.g; g.qs = mix(c, 'closest', C.NYE, C.ANY, total(c)); g.i = -1; c.soon(g.qs); ask(c); },
  wait(c) { return c.phase === 'num' ? c.ps() : null; },
  next(c) {
    const g = c.g; if (c.phase === 'truth') return ask(c); if (c.phase === 'read') return guess(c);
    const x = g.qs[g.i], pay = c.ps().length > 3 ? [100, 60, 30] : c.ps().length > 2 ? [100, 50] : [100]; g.win = {};
    g.res = c.ps().filter(id => typeof c.acts[id] === 'number' && isFinite(c.acts[id])).map(id => ({ id, v: c.acts[id], off: Math.abs(c.acts[id] - x.a) })).sort((a, b) => a.off - b.off);
    g.res.forEach(r => { const place = g.res.filter(o => o.off < r.off).length; r.pts = (pay[place] || 0) + (r.off ? 0 : 100); if (r.pts) c.add(r.id, r.pts); if (!place) g.win[r.id] = r.pts; });
    c.sfx('reveal', !g.res.length); c.go('truth', 8);
  },
  view(c) { const x = c.g.qs[c.g.i]; return { pub: c.phase !== 'truth' ? { q: x.q, u: x.u } : { res: c.g.res.map(r => ({ id: r.id, pts: r.pts, t: show(r.v, x) })), a: show(x.a, x) } }; },
  tv(c) {
    const g = c.g, x = g.qs[g.i], k = 'Question ' + (g.i + 1) + ' of ' + g.qs.length;
    if (c.phase === 'read') return big(k, esc(x.q)) + '<div class="qlight">🔊 Listen…</div>';
    if (c.phase === 'num') return big(k, esc(x.q), 'Closest guess wins.') + waitRow(c, c.ps(), ['Guessing…', 'Locked in']);
    return big(esc(x.q), '<span class="land huge">' + show(x.a, x) + (x.u && x.u !== 'year' ? '<small> ' + esc(x.u) + '</small>' : '') + '</span>') + (g.res.length ? '<div class="rows near">' + g.res.slice(0, 6).map((r, i) => '<div class="rw' + (r.id in g.win ? ' best' : '') + '" style="--i:' + (i + 5) + '"><div>' + face(c, r.id) + '</div><span>' + show(r.v, x) + '<small>' + (r.off ? show(r.off, {}) + ' off' : 'exactly!') + '</small></span><b>' + (r.pts ? '+' + r.pts : '') + '</b></div>').join('') + '</div>' : '<p class="note">Nobody guessed!</p>');
  },
  phone(p) {
    const b = p.pub;
    if (p.phase === 'truth') { const r = b.res.find(x => x.id === p.id); return wait(r && r.pts ? '👏' : '🎯', b.a, r ? 'You said ' + r.t + (r.pts ? '. +' + r.pts + ' points' : '') : 'You didn’t guess'); }
    if (p.phase === 'read') return '<p class="q">' + esc(b.q) + '</p>' + wait('🔊', 'Listen…', 'You can guess when the question is finished.');
    if (p.acted !== undefined) return wait('🔒', 'Locked in', 'Waiting for the others.');
    return '<p class="q">' + esc(b.q) + '</p><form><input class="numb" name="t" inputmode="decimal" maxlength="20" autocomplete="off" placeholder="' + (b.u === 'year' ? 'A year' : 'A number') + '" aria-label="Your guess"><button class="btn">Lock it in</button></form>';
  },
  bind(el, p) {
    const f = el.querySelector('form'); if (!f) return; const get = () => number(f.t.value);
    f.onsubmit = e => { e.preventDefault(); const n = get(); if (n === null) return p.toast('Type a number, like 1200.'); p.send(n); }; p.auto(() => { const n = get(); if (n !== null) p.send(n); });
  }
};
