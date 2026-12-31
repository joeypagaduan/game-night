import { esc, nth, same, tidy } from '../util.js';
import { face, waitRow, big, wait } from '../ui.js';
import * as C from '../content/know.js';
const L = 'ABCDEFGHIJ';
const fill = (c, q, id) => q.replace(/\{n\}/g, c.name(id));

function round(c) {
  const g = c.g; if (!g.two) c.admit();
  g.n++;
  const left = g.queue.filter(id => c.ps().includes(id)); // newcomers get a turn too
  if (!g.two) c.ps().forEach(id => { if (!g.had.includes(id) && !left.includes(id) && g.total < g.cap) { left.push(id); g.total++; } });
  if (!left.length || g.n > g.max) return c.finish({ note: g.two ? 'You read each other right ' + g.hits + ' out of ' + (g.n - 1) + ' times.' : '' });
  g.hot = left.shift(); g.queue = left; g.had.push(g.hot);
  if (g.two) { const q = c.pick('know2', c.S.nye ? [...C.PICK_NYE, ...C.PICK_ANY] : C.PICK_ANY, 1)[0]; g.q = q.q; g.opts = q.o.map(t => ({ t })); return c.go('pick', 35); }
  const mine = c.S.custom.shift(), q = mine || c.pick('know', c.S.nye && g.n % 3 ? C.NYE : c.S.nye ? [...C.NYE, ...C.ANY] : C.ANY, 1)[0];
  g.q = q.q; g.d = q.d; g.opts = null; g.knew = []; c.go('write', 75);
}
export default {
  id: 'know', name: 'Who Knows Who?', nyeName: 'Resolutions & Regrets', icon: '🕵️', blurb: 'Fake an answer, spot the real one', mins: 12,
  how: ['One person is in the hot seat and answers truthfully.', 'Everyone else makes up an answer that sounds like them.', 'Find the real one. You also score when your fake fools someone.'],
  how2: ['One of you secretly picks an answer about yourself.', 'The other predicts what you picked.', 'Take turns. Most right predictions wins.'],
  reviews: ['reveal'], boards: ['reveal'], last(c) { const g = c.g; return g.n >= g.max || !g.queue.some(id => c.ps().includes(id)); },
  start(c) {
    const g = c.g, ids = c.shuffle(c.ps()); g.two = ids.length === 2; g.n = 0; g.had = []; g.hits = 0;
    const len = c.opt('len', 1);
    g.queue = g.two ? Array.from({ length: [6, 10, 14][len] }, (_, i) => ids[i % 2]) : len === 0 ? ids.slice(0, 5) : len === 2 ? [...ids, ...ids].slice(0, 12) : ids.length <= 4 ? [...ids, ...ids] : ids.slice(0, 8);
    g.total = g.queue.length; g.max = Math.max(10, g.total); g.cap = [5, 8, 12][len]; round(c);
  },
  wait(c) { const g = c.g; return c.phase === 'reveal' ? null : c.phase === 'vote' ? c.ps().filter(id => id !== g.hot && !g.knew.includes(id)) : c.ps(); },
  next(c, why) {
    const g = c.g;
    if (c.phase === 'pick') {
      const other = c.ps().find(id => id !== g.hot), a = c.acts[g.hot], b = c.acts[other];
      g.a = a; g.b = b; g.other = other; g.ok = a !== undefined && a === b; g.win = {}; if (g.ok) { c.add(other, 100); g.win[other] = 100; g.hits++; } c.sfx('reveal', !g.ok); return c.go('reveal', 6);
    }
    if (c.phase === 'write') {
      const real = tidy(c.acts[g.hot]); g.win = {}; if (!real) { g.opts = null; return c.go('reveal', 4); }
      const opts = [{ t: real, real: true, by: [] }]; g.knew = [];
      c.shuffle(c.ps().filter(id => id !== g.hot)).forEach(id => {
        const t = tidy(c.acts[id]); if (!t) return;
        if (same(t, real)) { g.knew.push(id); c.add(id, 100); g.win[id] = 100; return; }
        const o = opts.find(o => !o.real && same(o.t, t)); if (o) o.by.push(id); else if (opts.length < 8) opts.push({ t, by: [id] });
      });
      c.shuffle(g.d).forEach(t => { if (opts.length < 4 && !opts.some(o => same(o.t, t))) opts.push({ t, by: [], app: true }); });
      g.opts = c.shuffle(opts);
      if (!c.ps().some(id => id !== g.hot && !g.knew.includes(id))) { g.opts.forEach(o => { o.v = []; }); c.sfx('reveal'); return c.go('reveal', 6 + g.opts.length * 0.6); } // everyone wrote the real answer: nobody left to vote
      return c.go('vote', 40);
    }
    if (c.phase === 'vote') {
      g.opts.forEach(o => { o.v = []; });
      Object.keys(c.acts).forEach(id => { const o = nth(g.opts, c.acts[id]); if (!o || id === g.hot || o.by.includes(id) || g.knew.includes(id)) return; o.v.push(id); if (o.real) { c.add(id, 100); g.win[id] = 100; c.add(g.hot, 25); } else o.by.forEach(b => c.add(b, 50)); });
      c.sfx('reveal', !Object.keys(g.win).length); return c.go('reveal', 6 + g.opts.length * 0.6);
    }
    round(c);
  },
  view(c) {
    const g = c.g, pub = { hot: g.hot, q: fill(c, g.q, g.hot), n: g.n, of: g.total, two: g.two }, priv = {};
    if (c.phase === 'pick' || c.phase === 'vote') pub.opts = g.opts.map(o => o.t);
    if (c.phase === 'vote') g.opts.forEach((o, i) => o.by.forEach(id => { priv[id] = { own: i }; }));
    if (c.phase === 'vote') g.knew.forEach(id => { priv[id] = { knew: true }; });
    return { pub, priv };
  },
  tv(c) {
    const g = c.g, q = fill(c, g.q, g.hot).split(c.name(g.hot)).map(esc).join('<em>' + esc(c.name(g.hot)) + '</em>'), kick = 'Round ' + g.n + ' · ' + face(c, g.hot) + ' is in the hot seat';
    if (c.phase === 'write') return big(kick, q, 'Hot seat: tell the truth. Everyone else: make something up.') + waitRow(c, c.ps());
    if (c.phase === 'pick') return big(kick, q) + '<div class="opts">' + g.opts.map((o, i) => '<div class="opt"><b>' + L[i] + '</b><span>' + esc(o.t) + '</span></div>').join('') + '</div>' + waitRow(c, c.ps());
    if (c.phase === 'vote') return big('Which one is real?', q) + '<div class="opts">' + g.opts.map((o, i) => '<div class="opt"><b>' + L[i] + '</b><span>' + esc(o.t) + '</span></div>').join('') + '</div>' + waitRow(c, this.wait(c));
    if (g.two) return big(g.ok ? 'Yes!' : g.a === undefined ? 'No answer this time' : 'Not quite', q) + '<div class="opts">' + g.opts.map((o, i) => '<div class="opt ' + (i === g.a ? 'real' : 'dim') + '"><b>' + L[i] + '</b><span>' + esc(o.t) + '</span><small>' + (i === g.a ? face(c, g.hot) : '') + (i === g.b ? face(c, g.other) : '') + '</small></div>').join('') + '</div>' ;
    if (!g.opts) return big('No answer from the hot seat', 'Moving on…');
    return big('The truth is out', q) + '<div class="opts">' + g.opts.map((o, i) => '<div class="opt ' + (o.real ? 'real' : 'dim') + '"><b>' + L[i] + '</b><span>' + esc(o.t) + '<u>' + (o.real ? 'The real answer' : o.app ? 'Made up by the game' : 'Faked by ' + o.by.map(id => esc(c.name(id))).join(' and ')) + '</u></span><small>' + o.v.map(id => face(c, id)).join('') + '</small></div>').join('') + '</div>' + (g.knew.length ? '<p class="note">' + g.knew.map(id => esc(c.name(id))).join(' and ') + ' wrote the real answer. +100!</p>' : '');
  },
  phone(p) {
    const b = p.pub, hot = b.hot === p.id;
    if (p.phase === 'reveal') return wait('👀', 'Look at the TV');
    if (p.acted !== undefined) return wait('✅', 'Got it', 'Waiting for the others.');
    if (p.phase === 'write') return '<p class="q">' + esc(b.q) + '</p><form><p class="hint">' + (hot ? 'This one’s about you. Tell the truth.' : 'Make up an answer that sounds like ' + esc(p.name(b.hot)) + '.') + '</p><input name="t" maxlength="70" autocomplete="off" placeholder="' + (hot ? 'Your real answer' : 'Your fake answer') + '" aria-label="Your answer"><button class="btn">Send</button></form>';
    if (p.phase === 'vote' && hot) return wait('🤫', 'Keep a straight face', 'They’re trying to find your answer.');
    if (p.phase === 'vote' && p.priv && p.priv.knew) return wait('🎯', 'You wrote the real answer!', '100 points. Don’t give it away.');
    return '<p class="q">' + esc(b.q) + '</p><p class="hint">' + (p.phase === 'vote' ? 'Which one is real?' : hot ? 'Pick your honest answer.' : 'What will ' + esc(p.name(b.hot)) + ' pick?') + '</p><div class="stack">' +
      b.opts.map((t, i) => p.priv && p.priv.own === i ? '<button class="btn ghost" disabled>' + esc(t) + ' (yours)</button>' : '<button class="btn alt" data-v="' + i + '">' + esc(t) + '</button>').join('') + '</div>';
  },
  bind(el, p) {
    const f = el.querySelector('form'); if (f) { f.onsubmit = e => { e.preventDefault(); if (f.t.value.trim()) p.send(f.t.value.trim()); }; p.auto(() => f.t.value.trim() && p.send(f.t.value.trim())); }
    el.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => p.send(+b.dataset.v); });
  }
};
