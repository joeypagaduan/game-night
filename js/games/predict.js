import { esc, tidy } from '../util.js';
import { face, waitRow, big, wait } from '../ui.js';
const ASK = [
  { k: 'room', l: 'Someone in this room', p: 'Someone here will…' },
  { k: 'world', l: 'The world', p: 'By this time next year…' },
  { k: 'bold', l: 'Your boldest prediction', p: 'Nobody will believe this, but…' }
];
/** Finds the likeliest and boldest, and saves everything for next year. */
function seal(c) {
  const g = c.g; const best = k => g.list.slice().sort((a, b) => (b[k] - b[k === 'yes' ? 'no' : 'yes']) - (a[k] - a[k === 'yes' ? 'no' : 'yes']))[0]; g.likely = best('yes'); g.bold = best('no'); if (g.bold === g.likely) g.bold = null;
      if (c.io.capsule) c.io.capsule({ at: Date.now(), list: g.list.concat(g.all.filter(x => !g.list.includes(x))).map(({ name, about, t, yes, no }) => ({ name, about, t, yes, no })) }, id => { g.link = id; if (c.S.g === g && c.S.result) c.S.result.link = id; c.dirty = true; });
}
function stars(c) {
  const g = c.g;
    const st = Object.fromEntries(c.ps().map(id => [id, 2])); [g.likely, g.bold].forEach(x => { if (x && st[x.by]) st[x.by] += 2; });
    c.finish({ stars: st, title: 'Sealed until next New Year’s Eve', note: 'Scan to keep the link. Save it somewhere you’ll find it in a year.', link: g.link || ' ' });
}
export default {
  id: 'predict', name: '2027 Predictions', nyeName: '2027 Predictions', icon: '🔮', blurb: 'Seal them now, open them next year', mins: 8,
  how: ['Everyone secretly writes three predictions for 2027.', 'They show up on the TV one at a time. Vote: will it happen, or no way?', 'They’re saved so you can open them next New Year’s Eve.'],
  reviews: ['tally', 'awards'],
  early(c) { if (!c.g.list) return false; if (!c.g.likely) seal(c); stars(c); return true; }, // still worth keeping
  start(c) { c.go('write', 180); },
  wait(c) { return c.phase === 'show' || c.phase === 'write' ? (c.phase === 'show' ? c.ps().filter(id => id !== c.g.list[c.g.i].by) : c.ps()) : null; },
  next(c) {
    const g = c.g;
    if (c.phase === 'write') {
      const by = c.shuffle(c.ps()); g.all = [];
      ASK.forEach(a => by.forEach(id => { const t = tidy((c.acts[id] || {})[a.k], 140); if (t) g.all.push({ by: id, name: c.name(id), k: a.k, about: a.l, t, yes: 0, no: 0 }); }));
      if (!g.all.length) return c.finish({ title: 'No predictions this time', stars: {} });
      g.list = c.shuffle(g.all.slice(0, [6, 12, 20][c.opt('len', 1)])); g.i = 0; return c.go('show', 18);
    }
    if (c.phase === 'show') { const x = g.list[g.i]; Object.keys(c.acts).forEach(id => { if (id !== x.by) x[c.acts[id] ? 'yes' : 'no']++; }); return c.go('tally', 5); }
    if (c.phase === 'tally') { if (++g.i < g.list.length) return c.go('show', 18); seal(c);
      c.sfx('yay'); return c.go('awards', 12); }
    stars(c);
  },
  view(c) { const g = c.g; return { pub: c.phase === 'show' ? { t: g.list[g.i].t, by: g.list[g.i].by } : {} }; },
  tv(c) {
    const g = c.g;
    if (c.phase === 'write') return big('Three each', 'What will happen in 2027?', 'Someone here, the world, and your boldest one.') + waitRow(c, c.ps(), ['Writing…', 'Sealed']);
    if (c.phase === 'awards') return '<div class="two">' + [['Most likely', g.likely, '👍'], ['Boldest', g.bold, '🤯']].filter(x => x[1]).map(([l, x, i]) => '<div class="card"><p class="kick">' + i + ' ' + l + '</p><h2>' + esc(x.t) + '</h2>' + face(c, x.by) + '</div>').join('') + '</div>';
    const x = g.list[g.i], tot = x.yes + x.no;
    return big('Prediction ' + (g.i + 1) + ' of ' + g.list.length + ' · ' + esc(x.about), '“' + esc(x.t) + '”', c.phase === 'tally' ? 'by ' + face(c, x.by) : 'Will it happen?') + (c.phase === 'tally' ? '<div class="tally"><div style="flex:' + (x.yes + 0.35) + '">👍 ' + x.yes + '</div><div style="flex:' + (x.no + 0.35) + '">👎 ' + x.no + '</div></div>' : waitRow(c, this.wait(c), ['Deciding…', 'Voted']));
  },
  phone(p) {
    if (p.phase === 'write') return p.acted !== undefined ? wait('🔮', 'Sealed', 'Waiting for the others.') : '<p class="q">Your predictions for 2027</p><form>' + ASK.map(a => '<label>' + a.l + '<textarea name="' + a.k + '" rows="2" maxlength="140" placeholder="' + a.p + '"></textarea></label>').join('') + '<button class="btn">Seal them</button></form>';
    if (p.phase === 'show') return p.pub.by === p.id ? wait('🤐', 'This one’s yours', 'Act natural.') : p.acted !== undefined ? wait('✅', 'Voted') : '<p class="q">“' + esc(p.pub.t) + '”</p><div class="stack"><button class="btn alt" data-v="1">👍 It’ll happen</button><button class="btn alt" data-v="0">👎 No way</button></div>';
    return wait('👀', 'Look at the TV');
  },
  bind(el, p) {
    const f = el.querySelector('form'); el.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => p.send(+b.dataset.v); });
    if (f) { const get = () => Object.fromEntries(ASK.map(a => [a.k, f[a.k].value.trim()])), any = v => Object.values(v).some(Boolean); f.onsubmit = e => { e.preventDefault(); const v = get(); if (any(v)) p.send(v); }; p.auto(() => any(get()) && p.send(get())); }
  }
};
