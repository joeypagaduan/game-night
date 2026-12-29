import { waitRow, face, big, wait } from '../ui.js';
const ROUNDS = [{ from: 10, dark: 5 }, { from: 10, dark: 7 }, { from: 15, dark: 11 }, { from: 12, dark: 9, fake: true }, { from: 8, dark: 3 }, { from: 15, dark: 9, fake: true }, { from: 20, dark: 17 }];
const plan = c => c.S.tie ? [1, 5, 6] : [[0, 1, 6], [0, 1, 2, 3, 6], [0, 1, 2, 3, 4, 5, 6]][c.opt('len', 1)];
function round(c) { const g = c.g; c.admit(); if (g.r >= g.plan.length) return c.finish(); g.R = { ...ROUNDS[g.plan[g.r++]], last: g.r === g.plan.length }; g.t0 = c.clock() + 4000; c.go('run', 4 + g.R.from + 6); }
const secs = ms => (Math.abs(ms) / 1000).toFixed(2) + ' s ' + (ms < 0 ? 'early' : 'late');
export default {
  id: 'countdown', name: 'Countdown', nyeName: 'Countdown', icon: '⏱️', blurb: 'The clock goes dark. Tap at zero.', mins: 3,
  how: ['The TV starts counting down, then goes dark.', 'Keep counting in your head.', 'Tap your phone at exactly zero. Closest wins the round.'],
  reviews: ['res'], boards: ['res'], last: c => c.g.r >= c.g.plan.length,
  start(c) { c.g.r = 0; c.g.plan = plan(c); round(c); },
  wait(c) { return c.phase === 'run' ? c.ps() : null; },
  fixed: true, // the pace setting must not stretch a countdown
  shift(g, ms) { if (g.t0) g.t0 += ms; },
  next(c) {
    const g = c.g;
    if (c.phase === 'run') {
      const zero = g.t0 + g.R.from * 1000, x = g.R.last ? 2 : 1;
      g.res = c.ps().filter(id => c.acts[id] && c.acts[id].t).map(id => ({ id, ms: Math.round(c.acts[id].t - zero) })).sort((a, b) => Math.abs(a.ms) - Math.abs(b.ms));
      g.res.forEach((r, i) => { r.pts = ([100, 60, 40][i] || 20) * x + (Math.abs(r.ms) < 150 ? 50 : 0); c.add(r.id, r.pts); }); g.win = {}; g.res.forEach((r, i) => { if (!i || Math.abs(r.ms) < 150) g.win[r.id] = r.pts; }); c.sfx('yay'); return c.go('res', 6);
    }
    round(c);
  },
  view(c) { const g = c.g; return { pub: c.phase === 'run' ? { t0: Math.round(g.t0), dark: g.R.dark } : { res: g.res } }; },
  tv(c) {
    const g = c.g;
    if (c.phase === 'run') return '<div class="cd"><p class="kick">Round ' + g.r + ' of ' + g.plan.length + (g.R.last ? ' · double points' : g.R.fake ? ' · don’t trust your eyes' : '') + '</p><div class="num" data-live></div></div>' + waitRow(c, c.ps(), ['Counting…', 'Tapped']);
    return big('Zero was…', g.res.length ? face(c, g.res[0].id) + ' was closest' : 'Nobody tapped!') + '<div class="rows">' + g.res.slice(0, 8).map(r => '<div class="rw">' + face(c, r.id) + '<span>' + secs(r.ms) + '</span><b>+' + r.pts + '</b></div>').join('') + '</div>';
  },
  /** Runs every frame on the TV. */
  frame(c, el) {
    const n = el.querySelector('[data-live]'); if (!n || c.phase !== 'run') return;
    const g = c.g, t = (c.now() - g.t0) / 1000, s = Math.floor(t); let txt;
    if (t < 0) txt = 'Get ready'; else if (t < g.R.dark) txt = String(g.R.from - s); else txt = g.R.fake ? String(3 + (s * 7) % 19) : '?';
    if (c.S.early) txt = '✓';
    if (n.textContent !== txt) { n.textContent = txt; if (n.animate && !g.R.fake) n.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1.3)' }); n.className = 'num' + (t < 0 ? ' small' : t >= g.R.dark ? ' dark' : ''); if (t >= 0 && t < g.R.dark) c.sfx('tick'); }
  },
  phone(p) {
    if (p.phase === 'res') { const r = p.pub.res.find(x => x.id === p.id); return r ? wait(Math.abs(r.ms) < 150 ? '🎯' : '⏱️', secs(r.ms), '+' + r.pts + ' points') : wait('😴', 'You didn’t tap'); }
    if (p.acted !== undefined) return wait('🤞', 'Tapped!', 'Let’s see how close.');
    return '<button class="tap" data-tap>TAP<br>AT ZERO</button><p class="hint center">Count along with the TV. One tap only.</p>';
  },
  bind(el, p) {
    const b = el.querySelector('[data-tap]'); if (b) b.onpointerdown = e => { e.preventDefault(); const t = p.now(); if (t < p.pub.t0 + p.pub.dark * 1000) { p.toast('Not yet! Wait until the TV goes dark.'); return; } p.send({ t: Math.round(t) }); };
  }
};
