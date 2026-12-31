import { esc, nth, close, same, tidy, norm } from '../util.js';
import { face, waitRow, big, wait } from '../ui.js';
import { drawing, padHtml, bindPad, clean } from '../draw.js';
import * as C from '../content/doodle.js';

const holder = (g, i, step) => g.seat[(i + step) % g.seat.length]; // who has chain i at this step
const prompts = c => c.S.nye ? [...C.NYE, ...C.NYE, ...C.ANY].filter((x, i, a) => a.indexOf(x) === i) : C.ANY;
function deal(c) {
  const g = c.g; c.admit(); g.round++; g.seat = c.shuffle(c.ps()); const n = g.seat.length;
  g.len = n === 2 ? 2 : n === 3 ? 3 : Math.min(6, n - n % 2);
  g.chains = c.pick('doodle', prompts(c), n).map(t => ({ t, items: [] })); g.step = 0; c.go('draw', 80);
}
const rounds = c => [1, c.ps().length <= 5 ? 2 : 1, c.ps().length <= 5 ? 3 : 2][c.opt('len', 1)];
/** The two-player version is played as a team. */
function duo(c) { const g = c.g; c.finish({ stars: Object.fromEntries(c.ps().map(id => [id, g.hits >= g.max * 0.75 ? 5 : g.hits >= g.max / 2 ? 3 : 2])), title: g.hits + ' out of ' + g.max, note: g.hits >= g.max * 0.75 ? 'Practically telepathic.' : g.hits >= g.max / 2 ? 'A solid team.' : 'Art is subjective.' }); }
function live(c) {
  const g = c.g; if (g.n >= g.max) return duo(c);
  g.drawer = c.ps()[g.n % 2]; g.n++; g.word = c.pick('live', C.LIVE, 1)[0]; g.wrong = []; c.go('live', 70);
}
export default {
  id: 'doodle', name: 'Doodle Telephone', nyeName: 'Draw the Year', icon: '🎨', blurb: 'Draw it, guess it, watch it fall apart', mins: 10,
  how: ['You get something silly to draw.', 'The next person guesses your drawing, then someone draws that guess.', 'Watch what happened to each one on the TV, then vote for a favorite.'],
  how2: ['One of you draws on the phone. It shows up live on the TV.', 'The other types guesses.', 'You’re a team: get as many as you can.'],
  reviews: ['show', 'best', 'liveEnd'], boards: ['best'], last: c => c.g.round >= rounds(c),
  early(c) { if (!c.g.two || !c.g.hits) return false; duo(c); return true; },
  start(c) { const g = c.g; g.two = c.ps().length === 2; g.n = 0; g.hits = 0; g.max = [6, 8, 12][c.opt('len', 1)]; g.round = 0; g.gallery = []; g.two ? live(c) : deal(c); },
  wait(c) { const g = c.g; return c.phase === 'draw' || c.phase === 'guess' ? g.chains.map((_, i) => holder(g, i, g.step)) : c.phase === 'fav' ? c.ps() : null; },
  input(c, pid, v) {
    const g = c.g; if (c.phase !== 'live' || pid === g.drawer || !Array.isArray(v)) return;
    g.wrong = v.slice(-6).map(x => String(x).slice(0, 40));
    if (v.some(x => same(x, g.word))) { g.hits++; g.got = true; g.win = Object.fromEntries(c.ps().map(id => [id, 0])); c.sfx('yay'); g.art = c.acts[g.drawer]; c.go('liveEnd', 6); }
  },
  next(c) {
    const g = c.g;
    if (c.phase === 'live') { g.got = false; g.win = {}; g.art = c.acts[g.drawer]; c.sfx('womp'); return c.go('liveEnd', 6); }
    if (c.phase === 'liveEnd') return live(c);
    if (c.phase === 'draw' || c.phase === 'guess') {
      g.chains.forEach((ch, i) => { const by = holder(g, i, g.step), v = c.acts[by]; ch.items.push(c.phase === 'draw' ? { by, art: Array.isArray(v) ? v : [] } : { by, t: tidy(v, 60) || 'No idea' }); });
      g.step++;
      if (g.step < g.len) return g.step % 2 ? c.go('guess', 40) : c.go('draw', 80);
      g.show = [0, 0]; return c.go('show', 5);
    }
    if (c.phase === 'show') {
      g.win = {};
      const ch = g.chains[g.show[0]];
      if (g.show[1] < ch.items.length) { g.show[1]++; if (g.show[1] === ch.items.length) { const t = ch.items.filter(x => x.t).pop(); ch.ok = !!t && close(t.t, ch.t); if (ch.ok) { ch.items.forEach(x => { c.add(x.by, 50); g.win[x.by] = 50; }); c.sfx('yay'); } } return c.go('show', g.show[1] === ch.items.length ? 7 : 5); }
      if (g.show[0] < g.chains.length - 1) { g.show = [g.show[0] + 1, 0]; return c.go('show', 4); }
      g.gallery = c.shuffle(g.chains.flatMap(ch => ch.items.map((x, i) => ({ ...x, of: i ? ch.items[i - 1].t : ch.t })).filter(x => x.art && x.art.length))).slice(0, 10);
      if (!g.gallery.length) return this.after(c);
      return c.go('fav', 40);
    }
    if (c.phase === 'fav') {
      g.gallery.forEach(x => { x.v = 0; }); Object.keys(c.acts).forEach(id => { const x = nth(g.gallery, c.acts[id]); if (x && x.by !== id) { x.v++; c.add(x.by, 100); } }); g.win = {};
      const m = Math.max(...g.gallery.map(x => x.v)); g.best = m ? g.gallery.filter(x => x.v === m).slice(0, 3) : []; g.best.forEach(x => { g.win[x.by] = x.v * 100; }); c.sfx('yay'); return c.go('best', 7);
    }
    this.after(c);
  },
  after(c) { return c.g.round < rounds(c) ? deal(c) : c.finish(); },
  view(c) {
    const g = c.g, priv = {}, pub = { two: g.two };
    if (c.phase === 'live') { pub.drawer = g.drawer; priv[g.drawer] = { t: g.word }; }
    if (c.phase === 'draw' || c.phase === 'guess') g.chains.forEach((ch, i) => { const last = ch.items[ch.items.length - 1]; priv[holder(g, i, g.step)] = c.phase === 'draw' ? { t: last ? last.t : ch.t } : { art: last.art }; });
    if (c.phase === 'fav') pub.gal = g.gallery.map(x => ({ by: x.by, of: x.of, art: x.art }));
    return { pub, priv };
  },
  tv(c) {
    const g = c.g;
    if (c.phase === 'live' || c.phase === 'liveEnd') {
      const on = c.phase === 'live', half = on && c.S.endsAt - c.now() < c.S.dur / 2;
      const word = on ? g.word.split('').map((ch, i) => ch === ' ' ? '&nbsp;' : half && i === 0 ? esc(ch) : '_').join(' ') : esc(g.word);
      return '<div class="split"><div class="easel">' + drawing(on ? c.acts[g.drawer] : g.art) + '</div><div class="aside"><p class="kick">Drawing ' + g.n + ' of ' + g.max + ' · ' + g.hits + ' right</p><h2 class="word">' + word + '</h2>' + (on ? '<p>' + face(c, g.drawer) + ' is drawing</p><ul class="guesses">' + g.wrong.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '<h2>' + (g.got ? 'Got it! 🎉' : 'Time’s up') + '</h2>') + '</div></div>';
    }
    if (c.phase === 'draw') return big('Step ' + (g.step + 1) + ' of ' + g.len, 'Everyone’s drawing', 'No letters or numbers!') + waitRow(c, this.wait(c));
    if (c.phase === 'guess') return big('Step ' + (g.step + 1) + ' of ' + g.len, 'What on earth is it?', 'Type your best guess.') + waitRow(c, this.wait(c));
    if (c.phase === 'show') {
      g.win = {};
      const [i, n] = g.show, ch = g.chains[i], it = n ? ch.items[n - 1] : null, trail = '<div class="trail"><span>' + esc(ch.t) + '</span>' + ch.items.slice(0, Math.max(0, n - 1)).map(x => x.art ? drawing(x.art) : '<span>' + esc(x.t) + '</span>').join('') + '</div>';
      if (!it) return big('Doodle ' + (i + 1) + ' of ' + g.chains.length + ' started as…', '“' + esc(ch.t) + '”');
      return trail + (it.art ? '<div class="easel center">' + drawing(it.art, 'self') + '</div><p class="cap">' + face(c, it.by) + ' drew this</p>' : big(face(c, it.by) + ' guessed', '“' + esc(it.t) + '”')) + (n === ch.items.length ? '<p class="note">' + (ch.ok ? 'It survived! +50 each' : 'Started as “' + esc(ch.t) + '”') + '</p>' : '');
    }
    if (c.phase === 'fav') return big('', 'Vote for your favorite') + '<div class="gal">' + g.gallery.map(x => '<figure>' + drawing(x.art) + '<figcaption>' + esc(x.of) + '</figcaption></figure>').join('') + '</div>' + waitRow(c, c.ps());
    return big('Crowd favorite', g.best.length ? '' : 'Nobody voted. Tough crowd.') + '<div class="gal best">' + g.best.map(x => '<figure>' + drawing(x.art) + '<figcaption>' + esc(x.of) + '<br>' + face(c, x.by) + ' +' + x.v * 100 + '</figcaption></figure>').join('') + '</div>';
  },
  pkey: p => p.phase === 'live' ? 'live' : undefined, // keep the drawing pad and guess box as they are while sending
  phone(p) {
    const b = p.pub, me = p.priv;
    if (p.phase === 'live') return b.drawer === p.id ? (me ? '<p class="q">Draw: <em>' + esc(me.t) + '</em></p>' + padHtml : '') : '<p class="q">What is it?</p><p class="hint">Watch the TV and guess as often as you like.</p><form><input name="t" maxlength="40" autocomplete="off" placeholder="Your guess" aria-label="Your guess"><button class="btn">Guess</button></form><ul class="tries"></ul>';
    if (p.phase === 'fav') { if (p.acted !== undefined) return wait('❤️', 'Vote sent'); return '<p class="q">Tap your favorite</p><div class="pgal">' + b.gal.map((x, i) => x.by === p.id ? '' : '<button data-v="' + i + '">' + drawing(x.art) + '<span>' + esc(x.of) + '</span></button>').join('') + '</div>'; }
    if (p.phase !== 'draw' && p.phase !== 'guess') return wait('👀', 'Look at the TV');
    if (p.acted !== undefined) return wait('✅', 'Sent', 'Waiting for the others.');
    if (!me) return wait('⏳', 'Sit this one out', 'You’ll be back in next step.');
    if (p.phase === 'draw') return '<p class="q">Draw: <em>' + esc(me.t) + '</em></p>' + padHtml + '<button class="btn" data-done>Done</button>';
    return '<p class="q">What is this?</p>' + drawing(me.art, 'see') + '<form><input name="t" maxlength="60" autocomplete="off" placeholder="Your guess" aria-label="Your guess"><button class="btn">Send</button></form>';
  },
  bind(el, p) {
    const f = el.querySelector('form'), pad = el.querySelector('.pad');
    el.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => p.send(+b.dataset.v); });
    if (pad) {
      const s = p.phase === 'live' && Array.isArray(p.acted) ? clean(p.acted) : [];
      let t = 0; bindPad(pad, s, () => { if (p.phase === 'live' && !t) t = setTimeout(() => { t = 0; p.send(clean(s)); }, 800); });
      const d = el.querySelector('[data-done]'); if (d) { d.onclick = () => { if (s.length) p.send(clean(s)); }; p.auto(() => s.length && p.send(clean(s))); }
    }
    if (f && p.phase === 'live') { const g = Array.isArray(p.acted) ? p.acted.slice() : [], ul = el.querySelector('.tries'), show = () => { ul.innerHTML = g.slice(-5).reverse().map(x => '<li>' + esc(x) + '</li>').join(''); }; show(); f.onsubmit = e => { e.preventDefault(); const v = f.t.value.trim(); if (!norm(v)) return; g.push(v); f.t.value = ''; f.t.focus(); show(); p.send(g.slice(-40)); }; }
    else if (f) { f.onsubmit = e => { e.preventDefault(); if (f.t.value.trim()) p.send(f.t.value.trim()); }; p.auto(() => f.t.value.trim() && p.send(f.t.value.trim())); }
  }
};
