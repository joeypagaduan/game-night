import { esc, nth, tidy } from '../util.js';
import { face, waitRow, big, wait } from '../ui.js';
import { mix } from '../content/lines.js';
import { team, early } from './team.js';
import * as C from '../content/punch.js';
const L = 'ABCDEFGH', rounds = c => [1, 2, 3][c.opt('len', 1)];
/** Who writes what. Two or three players answer everything; up to seven get two prompts each, shared with a neighbor; bigger groups get one. */
function deal(c) {
  const g = c.g; c.admit(); g.round++; const ids = c.shuffle(c.ps()), n = ids.length; if (n > 2) g.co = false; g.two = n === 2;
  const by = n <= 3 ? [ids, ids, ids] : n <= 7 ? ids.map((id, i) => [id, ids[(i + 1) % n]]) : Array.from({ length: n >> 1 }, (_, i) => ids.slice(i * 2, i * 2 + (n % 2 && i === (n >> 1) - 1 ? 3 : 2)));
  g.list = mix(c, 'punch', C.NYE, C.ANY, by.length).map((p, i) => ({ q: p.q, h: c.shuffle(p.h), by: by[i] })); g.i = -1; c.soon(g.list);
  c.go('write', n <= 3 ? 150 : n <= 7 ? 110 : 70);
}
const now = g => g.list[g.i];
/** Everyone votes, but not for themselves. In a head to head, the two writers sit it out. */
const voters = c => { const g = c.g, m = now(g), all = c.ps(), out = all.filter(id => !m.a.some(x => x.by === id)); return m.a.length === 2 && out.length ? out : all.filter(id => m.a.some(x => x.by !== id)); };
function show(c) {
  const g = c.g; g.i++;
  if (g.i >= g.list.length) return g.round < rounds(c) ? deal(c) : g.co ? team(c, g.hits, g.max) : c.finish();
  if (!c.read(now(g).q)) vote(c);
}
const vote = c => c.go('vote', 35);
export default {
  id: 'punch', name: 'Punchline Party', nyeName: 'Punchline Party', icon: '😂', blurb: 'Write the funniest answer', mins: 9,
  how: ['Your phone gives you silly prompts. Write something funny.', 'Answers go head to head on the TV, with no names.', 'Everyone else votes. The last round is worth double.'],
  how2: ['You both answer the same prompts.', 'Your answers are mixed in with two from the game. Each of you picks a favorite.', 'You score as a team every time you pick each other’s over the game’s.'],
  reviews: ['laugh'], boards: ['laugh'], late: ['laugh'], cheers: ['They loved it!', 'Hilarious!', 'Comedy gold!', 'Take a bow!'],
  last: c => c.g.co || c.g.i < c.g.list.length - 1 || c.g.round >= rounds(c), // scores show once a round
  cheer: c => c.g.co ? 'Great minds!' : c.g.sweep ? 'Clean sweep!' : 'Crowd favorite!',
  early,
  start(c) { const g = c.g; g.round = 0; g.hits = g.max = 0; g.co = c.ps().length === 2; deal(c); },
  wait(c) { return c.phase === 'write' ? c.ps().filter(id => c.g.list.some(m => m.by.includes(id))) : c.phase === 'vote' ? voters(c) : null; },
  next(c) {
    const g = c.g;
    if (c.phase === 'write') {
      g.list.forEach((m, i) => {
        m.a = m.by.map(by => ({ by, t: tidy((c.acts[by] || {})[i], 80) })).filter(x => x.t); if (!m.a.length) return;
        if (g.two) m.a.push(...m.h.slice(0, 2).map(t => ({ by: null, t }))); else if (m.a.length < 2) m.a.push({ by: null, t: m.h[0] }); // someone wrote nothing: the game steps in
        m.a = c.shuffle(m.a);
      });
      g.list = g.list.filter(m => m.a.length); return show(c);
    }
    if (c.phase === 'vote') {
      const m = now(g), ok = voters(c), x = !g.two && g.round >= rounds(c) ? 2 : 1; m.a.forEach(a => { a.v = []; a.pts = 0; });
      ok.forEach(id => { const a = nth(m.a, c.acts[id]); if (a && a.by !== id) a.v.push(id); }); g.win = {}; g.sweep = false;
      const all = m.a.reduce((n, a) => n + a.v.length, 0), top = Math.max(...m.a.map(a => a.v.length));
      if (g.two) m.a.forEach(a => a.v.forEach(id => { g.max++; if (a.by) { g.hits++; a.pts = 100; [id, a.by].forEach(p => { c.add(p, 50); g.win[p] = 100; }); } }));
      else if (all) { g.sweep = top === all && all > 1; m.a.forEach(a => { a.pts = (Math.round(30 * a.v.length / all) * 10 + (g.sweep && a.v.length ? 100 : 0)) * x; if (a.by && a.pts) { c.add(a.by, a.pts); if (a.v.length === top) g.win[a.by] = a.pts; } }); }
      c.sfx('reveal', !Object.keys(g.win).length); return c.go('laugh', 7);
    }
    if (c.phase === 'read') return vote(c);
    show(c);
  },
  view(c) {
    const g = c.g, priv = {};
    if (c.phase === 'write') { c.ps().forEach(id => { const a = g.list.map((m, i) => m.by.includes(id) ? { i, q: m.q, s: g.two ? '' : m.h[2] } : null).filter(Boolean); if (a.length) priv[id] = a; }); return { pub: {}, priv }; }
    const m = now(g); if (c.phase === 'read') return { pub: { q: m.q } }; if (c.phase === 'vote') m.a.forEach((a, i) => { if (a.by) priv[a.by] = { own: i }; });
    return { pub: { q: m.q, o: m.a.map(a => a.t), can: c.phase === 'vote' ? voters(c) : [] }, priv };
  },
  tv(c) {
    const g = c.g, m = now(g);
    if (c.phase === 'write') return big('Round ' + g.round + ' of ' + rounds(c) + (!g.two && g.round > 1 && g.round >= rounds(c) ? ' · double points' : ''), 'Be funny. Look at your phone.', 'Laughing at your own jokes is allowed.') + waitRow(c, this.wait(c) || [], ['Writing…', 'Done']);
    if (c.phase === 'read') return big((g.i + 1) + ' of ' + g.list.length, esc(m.q)) + '<div class="qlight">🔊 Listen…</div>';
    const done = c.phase === 'laugh', top = Math.max(...m.a.map(a => (a.v || []).length));
    return big((g.i + 1) + ' of ' + g.list.length, esc(m.q), done ? '' : 'Which one is funnier?') + '<div class="versus n' + m.a.length + '">' + m.a.map((a, i) => '<div class="joke' + (done ? a.v.length && a.v.length === top ? ' won' : ' lost' : '') + '"><b>' + L[i] + '</b><h3>' + esc(a.t) + '</h3>' + (done ? '<div class="who2">' + (a.by ? face(c, a.by) || 'Someone who left' : '<em>The game</em>') + (a.pts ? '<strong>+' + a.pts + '</strong>' : '') + '</div><div class="fans">' + (a.v.length ? '❤️ ' + a.v.map(id => face(c, id)).join('') : '') + '</div>' : '') + '</div>').join('') + '</div>' + (done ? '' : waitRow(c, voters(c), ['Deciding…', 'Voted']));
  },
  phone(p) {
    const b = p.pub;
    if (p.phase === 'write') {
      if (p.acted !== undefined) return wait('😏', 'Sent', 'Waiting for the other comedians.'); if (!p.priv) return wait('🍿', 'You’re in next round');
      return '<form>' + p.priv.map(x => '<label class="gag"><span class="q">' + esc(x.q) + '</span><textarea name="a' + x.i + '" rows="2" maxlength="80" placeholder="Something funny"></textarea>' + (x.s ? '<button type="button" class="stuck" data-s="' + x.i + '">🎲 Stuck? Use one from the game</button>' : '') + '</label>').join('') + '<button class="btn">Send</button></form>';
    }
    if (p.phase === 'laugh') return wait('👀', 'Look at the TV');
    if (p.phase === 'read') return '<p class="q">' + esc(b.q) + '</p>' + wait('🔊', 'Listen…', 'The answers come up next.');
    if (!b.can.includes(p.id)) return wait('🤫', 'Your answer is up!', 'Act natural.');
    if (p.acted !== undefined) return wait('❤️', 'Voted');
    return '<p class="q">' + esc(b.q) + '</p><p class="hint">Tap your favorite.</p><div class="stack">' + b.o.map((t, i) => p.priv && p.priv.own === i ? '<button class="btn ghost" disabled>' + esc(t) + ' (yours)</button>' : '<button class="btn alt" data-v="' + i + '">' + esc(t) + '</button>').join('') + '</div>';
  },
  bind(el, p) {
    el.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => p.send(+b.dataset.v); }); const f = el.querySelector('form'); if (!f || !p.priv) return;
    const get = () => Object.fromEntries(p.priv.map(x => [x.i, f['a' + x.i].value.trim()]).filter(x => x[1]));
    el.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => { f['a' + b.dataset.s].value = p.priv.find(x => x.i === +b.dataset.s).s; }; });
    f.onsubmit = e => { e.preventDefault(); const v = get(), n = Object.keys(v).length; if (n < p.priv.length && !f.dataset.sure) { f.dataset.sure = n ? 1 : ''; return p.toast(n ? 'One’s still empty. Tap Send again to skip it.' : 'Write something first!'); } if (n) p.send(v); };
    p.auto(() => { const v = get(); if (Object.keys(v).length) p.send(v); });
  }
};
