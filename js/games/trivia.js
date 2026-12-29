import { esc } from '../util.js';
import { face, waitRow, scoreRow, big, wait } from '../ui.js';
import { CATS } from '../content/trivia.js';
const L = 'ABCD', PER = 3;
function pickCat(c) {
  const g = c.g; c.admit(); const ids = c.ps();
  if (g.r >= g.rounds) return c.finish();
  g.order = g.order.filter(id => ids.includes(id)); if (!g.order.length) g.order = c.shuffle(ids);
  g.picker = g.order.shift(); g.r++;
  const all = CATS.map((x, i) => i).filter(i => (c.S.nye || !CATS[i].nye) && !g.done.includes(i));
  const nye = c.shuffle(all.filter(i => CATS[i].nye)), any = c.shuffle(all.filter(i => !CATS[i].nye));
  g.cats = c.shuffle([...nye.slice(0, 2), ...any].slice(0, 4)); c.go('cat', 20);
}
function ask(c) { const g = c.g, q = g.qs[g.i]; g.q = q.q; g.opts = c.shuffle(q.o); g.right = g.opts.indexOf(q.o[0]); c.go('ask', 22); }
export default {
  id: 'trivia', name: 'Trivia Showdown', nyeName: 'The Year in Review', icon: '🧠', blurb: 'Fast fingers, big points', mins: 8,
  how: ['Take turns choosing a category.', 'Everyone answers every question on their phone.', 'Right answers score 100, plus up to 100 more for speed.'],
  reviews: ['answer'], boards: ['answer'], last: c => c.g.i >= c.g.qs.length - 1 && c.g.r >= c.g.rounds,
  start(c) { const g = c.g, n = c.ps().length; g.rounds = Math.min(CATS.filter(x => c.S.nye || !x.nye).length, (n === 2 ? 4 : Math.min(5, n + (n === 3 ? 1 : 0))) + [-2, 0, 3][c.opt('len', 1)]); g.r = 0; g.done = []; g.order = c.shuffle(c.ps()); pickCat(c); },
  wait(c) { return c.phase === 'cat' ? [c.g.picker] : c.phase === 'ask' ? c.ps() : null; },
  next(c) {
    const g = c.g;
    if (c.phase === 'cat') { let i = c.acts[g.picker]; if (!g.cats.includes(i)) i = g.cats[c.rnd(g.cats.length)]; g.cat = i; g.done.push(i); g.qs = c.pick('trivia' + i, CATS[i].qs, PER); g.i = 0; return ask(c); }
    if (c.phase === 'ask') {
      g.got = {}; g.sel = {}; c.ps().forEach(id => { const a = c.acts[id]; if (!a) return; g.sel[id] = a.v; if (a.v === g.right) { const pts = 100 + Math.round(100 * Math.max(0, Math.min(1, 1 - (+a.ms || 0) / c.S.dur))); g.got[id] = pts; c.add(id, pts); } });
      c.sfx('reveal', !Object.keys(g.got).length); g.win = g.got; return c.go('answer', 5.5);
    }
    g.i++; if (g.i < g.qs.length) return ask(c); pickCat(c);
  },
  view(c) {
    const g = c.g, pub = { picker: g.picker };
    if (c.phase === 'cat') pub.cats = g.cats.map(i => ({ i, name: CATS[i].name, icon: CATS[i].icon }));
    else { pub.q = g.q; pub.opts = g.opts; }
    if (c.phase === 'answer') { pub.right = g.right; pub.got = g.got; }
    return { pub };
  },
  tv(c) {
    const g = c.g;
    if (c.phase === 'cat') return big('Round ' + g.r + ' of ' + g.rounds, face(c, g.picker) + ' picks the category') + '<div class="opts cats">' + g.cats.map(i => '<div class="opt"><b>' + CATS[i].icon + '</b><span>' + esc(CATS[i].name) + '</span></div>').join('') + '</div>' + scoreRow(c);
    const rev = c.phase === 'answer';
    return big(CATS[g.cat].icon + ' ' + esc(CATS[g.cat].name) + ' · question ' + (g.i + 1) + ' of ' + g.qs.length, esc(g.q)) + '<div class="opts">' + g.opts.map((o, i) => '<div class="opt ' + (rev ? i === g.right ? 'real' : 'dim' : '') + '"><b>' + L[i] + '</b><span>' + esc(o) + '</span><small>' + (rev ? c.ps().filter(id => g.sel[id] === i).map(id => face(c, id)).join('') : '') + '</small></div>').join('') + '</div>' + (rev ? '' : waitRow(c, c.ps()));
  },
  phone(p) {
    const b = p.pub;
    if (p.phase === 'cat') return b.picker !== p.id ? wait('🎲', esc(p.name(b.picker)) + ' is choosing') : p.acted !== undefined ? wait('✅', 'Good choice') : '<p class="q">Pick a category</p><div class="stack">' + b.cats.map(x => '<button class="btn alt" data-c="' + x.i + '">' + x.icon + ' ' + esc(x.name) + '</button>').join('') + '</div>';
    if (p.phase === 'answer') return b.got[p.id] ? wait('🎉', '+' + b.got[p.id], 'Nice one.') : wait('😬', p.acted === undefined ? 'Not this time' : 'Nope', 'It was: ' + esc(b.opts[b.right]));
    if (p.acted !== undefined) return wait('🔒', 'Locked in', esc(b.opts[p.acted.v]));
    return '<p class="q">' + esc(b.q) + '</p><div class="stack">' + b.opts.map((o, i) => '<button class="btn alt" data-v="' + i + '"><b>' + L[i] + '</b> ' + esc(o) + '</button>').join('') + '</div>';
  },
  bind(el, p) {
    el.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => p.send(+b.dataset.c); });
    el.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => p.send({ v: +b.dataset.v, ms: Math.max(0, Math.round(p.now() - (p.endsAt - p.dur))) }); });
  }
};
