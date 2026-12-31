import { esc, nth, same, close, norm } from '../util.js';
import { face, big, wait } from '../ui.js';
import { team, early } from './team.js';
import * as C from '../content/emoji.js';
const OK = new Set(C.KEYS.flatMap(k => k[1])), LONGEST = 12, ASK = k => k === 'Thing' ? 'What' : 'What ' + (k === 'TV show' ? k : k.toLowerCase());
export const hit = (t, x) => [x.q, ...x.alt].some(a => same(t, a) || (norm(a).length > 4 && (' ' + norm(t) + ' ').includes(' ' + norm(a) + ' '))) || (norm(x.q).split(' ').length > 2 && close(t, x.q));
function round(c) {
  const g = c.g; c.admit(); if (c.ps().length > 2) g.co = false;
  if (c.ps().length > 2) c.ps().forEach(id => { if (!g.had.includes(id) && !g.queue.includes(id) && g.n + g.queue.length < g.cap) g.queue.push(id); }); // newcomers get a turn too
  do g.by = g.queue.shift(); while (g.by && !c.ps().includes(g.by));
  if (!g.by) return g.co ? team(c, g.hits, g.max) : c.finish();
  g.n++; g.had.push(g.by); g.three = c.pick('emoji', c.S.nye && g.n % 3 === 1 ? C.NYE : C.ANY, 3); g.x = null; g.em = []; g.got = []; g.wrong = []; g.seen = {}; g.win = {}; g.half = false; c.go('choose', 18);
}
const guessers = c => c.ps().filter(id => id !== c.g.by);
function done(c) { const g = c.g; if (g.co) { g.max++; if (g.got.length) g.hits++; } c.sfx(g.got.length ? 'yay' : 'womp'); c.go('told', 7); }
export default {
  id: 'emoji', name: 'Emoji Charades', nyeName: 'Emoji Charades', icon: '🤪', blurb: 'Describe it using only emojis', mins: 9,
  how: ['One player gets a movie, song, show or saying.', 'They can only describe it with emojis, which show up live on the TV.', 'Everyone else types guesses. The fastest get the most points, and the emoji player scores for each person who gets it.'],
  how2: ['One of you gets a movie, song, show or saying, and can only use emojis.', 'The other types guesses, as many as they like.', 'You’re a team: get as many as you can.'],
  reviews: ['told'], boards: ['told'], last: c => c.g.co || !c.g.queue.some(id => c.ps().includes(id)), cheer: c => c.g.got.length ? 'Got it!' : '', early,
  start(c) { const g = c.g, ids = c.shuffle(c.ps()), len = c.opt('len', 1), n = ids.length; g.n = 0; g.cap = [6, 9, 12][len]; g.had = []; g.hits = g.max = 0; g.co = n === 2; const laps = g.co ? [2, 3, 5][len] : n <= 3 ? [1, 2, 3][len] : n <= 4 ? [1, 2, 2][len] : [1, 1, 2][len]; g.queue = Array.from({ length: laps }, () => ids).flat().slice(0, g.cap); round(c); },
  wait(c) { return c.phase === 'choose' ? [c.g.by] : null; },
  dropped(c, id) { const g = c.g; if (!c.S.players[id] && id === g.by && c.phase !== 'told') return round(c); if (c.phase === 'live' && guessers(c).length && guessers(c).every(x => g.got.includes(x))) done(c); },
  next(c) {
    const g = c.g; if (c.phase === 'told') return round(c); if (c.phase === 'live') return done(c);
    g.x = nth(g.three, c.acts[g.by]) || g.three[0]; c.go('live', 75);
  },
  tick(c) { const g = c.g; if (c.phase === 'live' && !g.half && c.S.endsAt - c.clock() < c.S.dur / 2) { g.half = true; c.dirty = true; } }, // halfway: show the first letters
  input(c, pid, v) {
    const g = c.g; if (c.phase !== 'live') return;
    if (pid === g.by) { if (Array.isArray(v)) g.em = v.filter(e => OK.has(e)).slice(0, LONGEST); c.dirty = true; return; }
    if (!Array.isArray(v) || g.got.includes(pid)) return;
    const from = g.seen[pid] || 0; g.seen[pid] = v.length;
    for (const t of v.slice(from, from + 8).map(x => String(x).slice(0, 50))) {
      if (!hit(t, g.x)) { if (norm(t)) g.wrong = [{ by: pid, t }, ...g.wrong].slice(0, 6); c.dirty = true; continue; }
      const pts = [100, 80, 60][g.got.length] || 40; g.got.push(pid); c.add(pid, pts); g.win[pid] = pts; c.add(g.by, 40); g.win[g.by] = (g.win[g.by] || 0) + 40; c.dirty = true;
      if (guessers(c).every(id => g.got.includes(id))) return done(c); c.sfx('join'); return;
    }
  },
  view(c) {
    const g = c.g, pub = { by: g.by, kind: g.x ? g.x.k : '' }, priv = {};
    if (c.phase === 'choose') priv[g.by] = { three: g.three.map(x => ({ k: x.k, q: x.q })) };
    if (c.phase === 'live') { priv[g.by] = { q: g.x.q, k: g.x.k }; g.got.forEach(id => { priv[id] = { ok: g.win[id] }; }); }
    return { pub, priv };
  },
  tv(c) {
    const g = c.g, k = 'Round ' + g.n + ' of ' + (g.n + g.queue.length);
    if (c.phase === 'choose') return big(k, face(c, g.by) + ' is choosing…', 'A movie, a song, a show or a saying');
    const live = c.phase === 'live', row = '<div class="emojis' + (g.em.length > 6 ? ' many' : '') + '">' + (g.em.length ? g.em.map(e => '<i>' + e + '</i>').join('') : '<span>' + (live ? 'Waiting for the first emoji…' : '…') + '</span>') + '</div>';
    if (!live) return big(face(c, g.by) + ' meant', esc(g.x.q), g.got.length ? '' : 'Nobody got it!') + row;
    const blanks = g.x.q.split(' ').map(w => '<u>' + [...w].map((ch, i) => /[\p{L}\p{N}]/u.test(ch) ? g.half && !i ? esc(ch.toUpperCase()) : '_' : esc(ch)).join(' ') + '</u>').join('');
    return big(k + ' · ' + face(c, g.by), ASK(g.x.k) + ' is this?') + row + '<div class="blanks">' + blanks + '</div><div class="guessed">' + g.got.map(id => '<span class="hit">✓ ' + face(c, id) + '</span>').join('') + g.wrong.map(w => '<span>' + face(c, w.by) + ' “' + esc(w.t) + '”</span>').join('') + '</div>';
  },
  pkey: p => p.phase === 'live' ? 'live' + (p.priv && p.priv.ok ? 'ok' : '') : undefined, // keep the keyboard as it is while sending
  phone(p) {
    const b = p.pub, me = p.priv;
    if (p.phase === 'told') return wait('👀', 'Look at the TV');
    if (p.phase === 'choose') return b.by !== p.id ? wait('🤔', esc(p.name(b.by)) + ' is choosing', 'Get ready to guess.') : p.acted !== undefined || !me ? wait('✅', 'Good choice') : '<p class="q">Pick one to describe with emojis</p><div class="stack">' + me.three.map((x, i) => '<button class="btn alt" data-v="' + i + '"><b>' + esc(x.k) + '</b>' + esc(x.q) + '</button>').join('') + '</div>';
    if (b.by === p.id) return me ? '<p class="q">' + esc(me.k) + ': <em>' + esc(me.q) + '</em></p><div class="strip"><span></span><button type="button" data-del aria-label="Delete the last emoji">⌫</button></div><div class="tabs">' + C.KEYS.map((k, i) => '<button type="button" data-t="' + i + '">' + k[0] + '</button>').join('') + '</div><div class="keys"></div>' : '';
    if (me && me.ok) return wait('🎉', 'You got it!', '+' + me.ok + ' points');
    return '<p class="q">' + ASK(b.kind) + ' is it?</p><p class="hint">Watch the TV and guess as often as you like.</p><form><input name="t" maxlength="50" autocomplete="off" placeholder="Your guess" aria-label="Your guess"><button class="btn">Guess</button></form><ul class="tries"></ul>';
  },
  bind(el, p) {
    el.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => p.send(+b.dataset.v); });
    const keys = el.querySelector('.keys'), f = el.querySelector('form');
    if (keys) {
      const out = Array.isArray(p.acted) ? p.acted.slice() : [], strip = el.querySelector('.strip span'); let t = 0;
      const show = () => { strip.textContent = out.join(' ') || 'Tap emojis below'; strip.className = out.length ? '' : 'none'; }, push = () => { show(); if (!t) t = setTimeout(() => { t = 0; if (keys.isConnected) p.send(out.slice()); }, 350); };
      const tab = i => { el.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', +b.dataset.t === i)); keys.innerHTML = C.KEYS[i][1].map(e => '<button type="button">' + e + '</button>').join(''); keys.scrollTop = 0; };
      keys.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (out.length >= LONGEST) return p.toast('That’s the most you can use. Delete one first.'); out.push(b.textContent); push(); };
      el.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => tab(+b.dataset.t); }); el.querySelector('[data-del]').onclick = () => { if (out.pop()) push(); }; tab(0); show();
    }
    if (f) { const g = Array.isArray(p.acted) ? p.acted.slice() : [], ul = el.querySelector('.tries'), show = () => { ul.innerHTML = g.slice(-5).reverse().map(x => '<li>' + esc(x) + '</li>').join(''); }; show(); f.onsubmit = e => { e.preventDefault(); const v = f.t.value.trim(); if (!norm(v)) return; g.push(v); f.t.value = ''; f.t.focus(); show(); p.send(g.slice()); }; }
  }
};
