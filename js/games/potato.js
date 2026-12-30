import { esc } from '../util.js';
import { face, big, wait } from '../ui.js';
import { mix } from '../content/lines.js';
import * as C from '../content/potato.js';
const total = c => [4, 6, 9][c.opt('len', 1)], HOLD = 900; // HOLD: too fast to have said anything
function ready(c) {
  const g = c.g; c.admit(); if (g.i + 1 >= g.cats.length) return c.finish(); g.i++; const on = c.on();
  g.ring = c.shuffle(on); if (g.lost && on.includes(g.lost)) g.ring = [g.lost, ...g.ring.filter(id => id !== g.lost)]; // whoever it blew up on starts
  g.at = g.ring[0]; g.from = null; g.n = 0; g.no = []; g.back = false; c.go('ready', 6); c.call(g.cats[g.i]);
}
const after = (c, id) => { const g = c.g, on = c.on(), i = g.ring.indexOf(id); for (let k = 1; k <= g.ring.length; k++) { const x = g.ring[(i + k) % g.ring.length]; if (on.includes(x) && x !== id) return x; } return c.ps().find(x => x !== id); };
const need = c => c.g.ring.length < 3 ? 99 : Math.floor((c.g.ring.length - 1) / 2) + 1; // how many it takes to send it back
function pass(c, to, from) { const g = c.g; g.from = from; g.at = to; g.n++; g.no = []; g.t = c.clock(); c.dirty = true; }
export default {
  id: 'potato', name: 'Hot Potato', nyeName: 'Hot Potato', icon: '💣', blurb: 'Name one, pass it on, don’t get blown up', mins: 5,
  how: ['The TV shows a category and a ticking bomb.', 'When you’re holding it, say something that fits out loud, then tap to pass it on. No repeats!', 'Bad answer? The others can tap to send it back. Don’t be holding it when it blows.'],
  how2: ['The TV shows a category and a ticking bomb.', 'When you’re holding it, say something that fits out loud, then tap to pass it.', 'No repeats, and don’t be holding it when it blows.'],
  reviews: ['boom'], boards: ['boom'], last: c => c.g.i >= c.g.cats.length - 1, cheers: ['Safe!', 'Phew!', 'You survived!', 'Not it!'], cheer: () => 'Survivors!', quiet: true,
  start(c) { const g = c.g; g.cats = mix(c, 'potato', C.NYE, C.ANY, total(c)); g.i = -1; g.lost = null; c.soon(g.cats); ready(c); },
  wait() { return null; },
  shift(g, ms) { ['boom', 't', 't0'].forEach(k => { if (g[k]) g[k] += ms; }); },
  dropped(c, id) { const g = c.g; if (c.phase === 'hot' && g.at === id) { const to = after(c, id); if (to) pass(c, to, null); } },
  tick(c) { if (c.phase === 'hot' && c.clock() >= c.g.boom) c.advance('time'); },
  next(c) {
    const g = c.g; if (c.phase === 'boom') return ready(c);
    if (c.phase === 'ready') { if (!c.ps().includes(g.at)) g.at = after(c, g.at); c.go('hot', 99); c.S.endsAt = 0; g.t = g.t0 = c.clock(); g.boom = g.t + (16 + c.rng() * 16 + Math.min(12, g.ring.length * 2)) * 1000 * (c.io.speed || 1); return; } // no clock on show: that would give the bomb away
    g.lost = g.at; g.win = {}; c.ps().forEach(id => { if (id !== g.at) { c.add(id, 50); g.win[id] = 50; } }); c.sfx('strike'); c.go('boom', 6);
  },
  input(c, pid, v) {
    const g = c.g; if (c.phase !== 'hot' || !v || typeof v !== 'object') return;
    if (v.pass === g.n && pid === g.at) { if (c.clock() - g.t < HOLD) return; g.back = false; const to = after(c, pid); if (to) { pass(c, to, pid); c.sfx('ok'); } }
    else if (v.no === g.n && pid !== g.from && g.from && c.ps().includes(g.from) && !g.no.includes(pid)) { g.no.push(pid); c.dirty = true; if (g.no.length >= need(c)) { const to = g.from; pass(c, to, null); g.back = true; c.sfx('womp'); } }
  },
  view(c) { const g = c.g; return { pub: { cat: g.cats[g.i], at: g.at, from: g.from, n: g.n, no: need(c) < 99, back: g.back, next: c.phase === 'hot' ? after(c, g.at) : null, lost: c.phase === 'boom' ? g.lost : null } }; },
  tv(c) {
    const g = c.g, k = 'Round ' + (g.i + 1) + ' of ' + g.cats.length, cat = esc(g.cats[g.i]);
    if (c.phase === 'ready') return big(k + ' · Get ready', cat, face(c, g.at) + ' starts');
    if (c.phase === 'boom') return '<div class="blast">💥</div>' + big('BOOM!', face(c, g.at) + ' was holding it', 'Everyone else gets 50 points.');
    return big(k, cat) + '<div class="bomb" data-bomb><i>💣</i></div><div class="holder">' + face(c, g.at) + (g.back ? '<small>It came back! Say another one.</small>' : g.no.length ? '<small>' + g.no.length + ' of ' + need(c) + ' say that didn’t count</small>' : '') + '</div><div class="queue">' + g.ring.filter(id => c.S.players[id]).map(id => '<span class="' + (id === g.at ? 'cur' : '') + '">' + face(c, id) + '</span>').join('') + '</div>';
  },
  /** Runs every frame on the TV: the ticking gets faster. */
  frame(c, el) {
    const g = c.g, b = c.phase === 'hot' && el.querySelector('[data-bomb]'); if (!b) return;
    const t = c.clock(), x = Math.min(1, (t - g.t0) / (g.boom - g.t0)), gap = 850 - 620 * x; if (b.t && t - b.t < gap && t >= b.t) return; b.t = t; c.sfx('tick');
    if (b.animate) b.animate([{ transform: 'scale(' + (1.1 + x * 0.2) + ') rotate(' + (b.r = -(b.r || 5)) + 'deg)' }, { transform: 'none' }], { duration: gap * 0.8, easing: 'ease-out' });
  },
  pkey: p => p.phase === 'hot' ? [p.pub.n, p.pub.at].join('-') : undefined,
  phone(p) {
    const b = p.pub, me = b.at === p.id;
    if (p.phase === 'boom') return b.lost === p.id ? wait('💥', 'BOOM!', 'It got you. You start the next one.') : wait('😮‍💨', 'Safe!');
    if (p.phase === 'ready') return wait(me ? '💣' : '⏳', me ? 'You start!' : 'Get ready', 'The category: ' + esc(b.cat));
    return '<p class="q center">' + esc(b.cat) + '</p>' + (me ? '<p class="hint center">' + (b.back ? 'They sent it back! Say another one, then pass.' : 'Say one out loud, then pass!') + '</p><button class="tap" data-pass>SAID IT!<br>PASS 💣</button>' : wait(b.next === p.id ? '😰' : '😌', esc(p.name(b.at)) + ' has it', b.next === p.id ? 'You’re next!' : '') + (b.no && b.from && b.from !== p.id ? '<button class="btn alt mid" data-no>👎 ' + esc(p.name(b.from)) + '’s answer didn’t count</button>' : ''));
  },
  bind(el, p) {
    const go = el.querySelector('[data-pass]'), no = el.querySelector('[data-no]'), n = p.pub.n, t0 = Date.now(); if (go && p.phase === 'hot' && navigator.vibrate) navigator.vibrate(120);
    if (go) go.onpointerdown = e => { e.preventDefault(); if (Date.now() - t0 < HOLD) return p.toast('Say one first!'); go.innerHTML = 'PASSING…'; go.disabled = true; p.send({ pass: n }); setTimeout(() => { if (go.isConnected) { go.disabled = false; go.innerHTML = 'SAID IT!<br>PASS 💣'; } }, 2500); };
    if (no) no.onclick = () => { no.disabled = true; no.textContent = 'You said it didn’t count'; p.send({ no: n }); };
  }
};
