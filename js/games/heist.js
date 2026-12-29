// Save the Ball Drop: co-op. Each lock splits what you need to know across the phones. The generators are exported for the tests.
import { esc, norm } from '../util.js';
import { face, wait } from '../ui.js';
const ORD = ['first', 'second', 'third', 'fourth', 'fifth'];
const HUE = { red: '#e8413c', blue: '#2a7de1', gold: '#ffc93c', green: '#2fae5f', white: '#ffffff' }, COL = Object.keys(HUE);

/* Wires: the operator sees the wires, the others have the rules. */
export function wires(c) {
  const w = Array.from({ length: 5 }, () => COL[c.rnd(5)]), n = k => w.filter(x => x === k).length, [a, b, d, e] = c.shuffle(COL);
  const act = i => ({ t: 'cut the ' + ORD[i] + ' wire', i });
  const conds = c.shuffle([
    { t: 'there are no ' + a + ' wires', ok: !n(a) }, { t: 'there is more than one ' + b + ' wire', ok: n(b) > 1 }, { t: 'the last wire is ' + d, ok: w[4] === d },
    { t: 'the first wire is ' + e, ok: w[0] === e }, { t: 'there is exactly one ' + a + ' wire', ok: n(a) === 1 }, { t: 'two wires next to each other match', ok: w.some((x, i) => i && x === w[i - 1]) }
  ]).slice(0, 4).map(x => ({ ...x, ...{ a: act(c.rnd(5)) } }));
  const other = act(c.rnd(5)), hit = conds.find(x => x.ok);
  return { w, ans: (hit ? hit.a : other).i, clues: [...conds.map((x, i) => 'Rule ' + (i + 1) + ': If ' + x.t + ', ' + x.a.t + '.'), 'Rule 5: If no other rule fits, ' + other.t + '.'] };
}
/* Code: a 4-digit code worked out from everyone's clues. The clues always leave exactly one answer. */
export function code(c, min) {
  const d = Array.from({ length: 4 }, () => c.rnd(10)), N = i => ORD[i], pool = [];
  pool.push({ t: 'All four digits add up to ' + d.reduce((a, b) => a + b) + '.', f: x => x[0] + x[1] + x[2] + x[3] === d.reduce((a, b) => a + b) });
  for (let i = 0; i < 4; i++) {
    pool.push({ t: 'The ' + N(i) + ' digit is ' + (d[i] % 2 ? 'odd' : 'even') + '.', f: x => x[i] % 2 === d[i] % 2 }, d[i] > 4 ? { t: 'The ' + N(i) + ' digit is 5 or more.', f: x => x[i] > 4 } : { t: 'The ' + N(i) + ' digit is less than 5.', f: x => x[i] < 5 });
    for (let j = i + 1; j < 4; j++) {
      pool.push({ t: 'The ' + N(i) + ' and ' + N(j) + ' digits add up to ' + (d[i] + d[j]) + '.', f: x => x[i] + x[j] === d[i] + d[j] });
      const [p, q] = d[i] >= d[j] ? [i, j] : [j, i], df = d[p] - d[q]; pool.push({ t: df ? 'The ' + N(p) + ' digit is ' + df + ' more than the ' + N(q) + '.' : 'The ' + N(p) + ' and ' + N(q) + ' digits are the same.', f: x => x[p] - x[q] === df });
    }
  }
  let left = []; for (let i = 0; i < 1e4; i++) left.push([Math.floor(i / 1000), Math.floor(i / 100) % 10, Math.floor(i / 10) % 10, i % 10]);
  const use = [], rest = [];
  c.shuffle(pool).forEach(k => { const f = left.filter(k.f); if (left.length > 1 && f.length < left.length * 0.6) { left = f; use.push(k); } else rest.push(k); });
  for (const k of rest) { if (left.length === 1) break; const f = left.filter(k.f); if (f.length < left.length) { left = f; use.push(k); } }
  rest.filter(k => !use.includes(k)).forEach(k => { if (use.length < min) use.push(k); });
  return { ans: d.join(''), clues: use.map(k => k.t), left: left.length };
}
/* Symbols: only one list has all four of the operator's symbols; press them in that list's order. */
const SYM = ['🎩', '🥂', '🎷', '🦩', '🕰️', '🧦', '🍇', '🎈', '🪩', '🌙', '🔔', '🎻', '🦚', '🍒', '🗝️', '🎭', '🧨', '🐘'];
export function symbols(c, lists) {
  const s = c.shuffle(SYM), four = s.slice(0, 4), good = c.shuffle(s.slice(0, 6)), cols = [good];
  while (cols.length < lists) { const miss = c.rnd(4), col = c.shuffle([...four.filter((_, i) => i !== miss), ...c.shuffle(s.slice(6)).slice(0, 3)]); cols.push(col); }
  return { four: c.shuffle(four), ans: good.filter(x => four.includes(x)), cols: c.shuffle(cols) };
}
/* Word: the TV shows icons in order, each phone knows which letters some icons stand for. */
const WORDS = ['CONFETTI', 'MIDNIGHT', 'SPARKLER', 'FIREWORK', 'CELEBRATE', 'JANUARY', 'CHAMPAGNE', 'COUNTDOWN', 'BALLOONS', 'DECEMBER', 'GLITTER', 'TOMORROW'];
export function word(c) { const w = c.pick('heistword', WORDS, 1)[0], ls = [...new Set(w)], ic = c.shuffle(SYM).slice(0, ls.length); return { ans: w, icons: [...w].map(x => ic[ls.indexOf(x)]), clues: c.shuffle(ls.map((x, i) => ic[i] + ' = ' + x)) }; }
/* Dials: you turn yours, somebody else knows what to. */
const DIAL = ['Bubble pressure', 'Glitter flow', 'Confetti charge', 'Disco speed', 'Kazoo volume', 'Sparkle voltage', 'Tuxedo tension', 'Balloon altitude', 'Noisemaker gain', 'Toast temperature', 'Party horn RPM', 'Crowd hype', 'Streamer torque', 'Cork velocity', 'Sequin density', 'Jazz level', 'Top hat angle', 'Countdown drift', 'Punch bowl depth', 'Limo coolant'];
export function dials(c, ids) {
  const per = ids.length === 2 ? 3 : ids.length < 5 ? 2 : 1, names = c.shuffle(DIAL), out = [];
  while (names.length < ids.length * per) names.push('Dial ' + (names.length + 1));
  for (let r = 0; r < per; r++) ids.forEach((id, i) => out.push({ n: names[out.length], owner: id, teller: ids[(i + 1 + r % (ids.length - 1)) % ids.length], v: 1 + c.rnd(9) }));
  return out;
}
const TITLE = { word: ['Password', 'Your phones know which letter each icon stands for.'], wires: ['Cut one wire', 'Only one phone can see the wires. The others have the rules. The lowest-numbered rule that fits wins.'], code: ['Crack the safe', 'Put your clues together to find the four digits.'], symbols: ['Secret handshake', 'One list has all four symbols. Tap them in that list’s order.'], dials: ['Steady the machine', 'Somebody else knows where your dial should be. Talk!'], press: ['Release the ball', 'Everyone press at the same moment. Count it down out loud!'] };

function lock(c, again) {
  const g = c.g; if (!again) g.i++; if (g.i >= g.plan.length) return done(c, true);
  const ids = c.on(), t = g.plan[g.i]; g.t = t; g.op = ids[g.i % ids.length]; g.x = null; g.msg = again || ''; g.seen = 0; g.att = 0; g.first = 0; g.clue = {};
  const others = ids.filter(id => id !== g.op), give = (list, to) => list.forEach((x, i) => { const id = to[i % to.length]; (g.clue[id] = g.clue[id] || []).push(x); });
  if (t === 'wires') { g.x = wires(c); give(g.x.clues, others); }
  if (t === 'code') { g.x = code(c, others.length); give(g.x.clues, ids.length === 2 ? ids : others); }
  if (t === 'symbols') { g.x = symbols(c, Math.max(3, Math.min(6, others.length))); give(g.x.cols, others); others.forEach((id, i) => { if (!g.clue[id]) g.clue[id] = [g.x.cols[i % g.x.cols.length]]; }); }
  if (t === 'word') { g.x = word(c); give(g.x.clues, ids); }
  if (t === 'dials') g.x = dials(c, ids);
  if (t === 'press') g.pt = c.clock();
  c.go('lock', 1); c.S.dur = g.full; c.S.endsAt = c.clock() + g.left; // one clock for all the locks
}
function solved(c, skipped) { const g = c.g; if (!skipped) g.left = c.S.endsAt - c.now(); else g.left = c.S.endsAt - c.now() - 30000; if (g.left <= 0) return done(c, false); g.state.push(skipped ? 'skip' : 'ok'); if (!skipped) c.sfx('yay'); c.go('open', 4); }
function strike(c, msg) { const g = c.g; g.msg = msg + ' −15 seconds'; g.strikes++; c.S.endsAt -= 15000; c.dirty = true; c.sfx('strike'); }
function done(c, win) { const g = c.g, s = Math.max(0, Math.round(g.left / 1000)); c.finish({ stars: Object.fromEntries(c.ps().map(id => [id, win ? (g.strikes ? 4 : 5) : 1])), lost: !win, title: win ? 'The ball drops on time!' : 'Stuck at the top…', note: win ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' to spare, ' + g.strikes + ' mistake' + (g.strikes === 1 ? '' : 's') + '.' : 'You opened ' + g.state.filter(x => x === 'ok').length + ' of ' + g.plan.length + ' locks. Try again?' }); }
export default {
  id: 'heist', name: 'Team Heist', nyeName: 'Save the Ball Drop', icon: '🔐', blurb: 'One team, one clock, lots of shouting', mins: 7,
  how: ['The ball is stuck and you’re all on the same team.', 'Every phone shows something different. Read yours out loud, and don’t show your screen.', 'Open every lock before time runs out. Mistakes cost 15 seconds.'],
  start(c) { const g = c.g, n = c.ps().length; g.ps = c.shuffle(g.ps); g.full = (n === 2 ? 420 : n < 5 ? 450 : 480) * 1000 * (c.io.speed || 1) * c.opt('pace', 1); g.left = g.full; const mid = c.shuffle(['wires', 'code', 'symbols', 'dials']), len = c.opt('len', 1); g.plan = ['word', ...(len === 0 ? mid.slice(0, 2) : len === 2 ? [...mid, ...c.shuffle(['wires', 'code', 'symbols'])] : mid), 'press']; if (len !== 1) g.full = g.left = Math.round(g.full * (len ? 1.5 : 0.65)); g.i = -1; g.state = []; g.strikes = 0; lock(c); },
  wait() { return null; },
  next(c, why) { const g = c.g; if (c.phase === 'open') return lock(c); if (why === 'skip') return solved(c, true); g.left = 0; done(c, false); },
  shift(g, ms) { if (g.pt) g.pt += ms; if (g.first) g.first += ms; },
  input(c, pid, v) {
    const g = c.g; if (c.phase !== 'lock' || !v) return;
    if (g.t === 'dials') { if (g.x.every(d => ((c.acts[d.owner] || {})[d.n] || 0) === d.v)) solved(c); return; }
    if (g.t === 'press') { if (v.a !== g.att) return; if (!g.first) g.first = c.now(); return this.press(c); }
    if (pid !== g.op || !Array.isArray(v.tries)) return;
    const k = c.S.k;
    for (; g.seen < v.tries.length && c.S.k === k;) {
      const x = v.tries[g.seen++], ok = g.t === 'wires' ? x === g.x.ans : g.t === 'symbols' ? String(x) === String(g.x.ans) : norm(x) === norm(g.x.ans);
      if (ok) solved(c); else strike(c, g.t === 'wires' ? 'Wrong wire!' : g.t === 'symbols' ? 'Wrong order!' : 'That’s not it.');
    }
  },
  dropped(c, id) { // deal the lock again if the missing phone was needed for it
    const g = c.g; if (c.phase !== 'lock' || c.on().length < 2 || c.on().includes(id)) return;
    if (id !== g.op && g.t !== 'dials' && !(g.clue[id] || []).length) return;
    g.left = c.S.endsAt - c.clock(); lock(c, 'Someone dropped out. New clues!');
  },
  press(c) {
    const g = c.g, t = c.on().map(id => c.acts[id]).filter(v => v && v.a === g.att).map(v => v.t), all = c.on().length;
    const need = c.now() - g.pt > 30000 && all > 2 ? all - 1 : all; // after half a minute, one phone may be missing
    if (t.length >= need) { const s = Math.max(...t) - Math.min(...t); g.first = 0; if (s <= 1000) return solved(c); g.att++; g.msg = 'You were ' + (s / 1000).toFixed(1) + ' seconds apart. Get within 1 second.'; c.dirty = true; c.sfx('strike'); }
    else if (g.first && c.now() - g.first > 5000) { g.first = 0; g.att++; g.msg = 'Only ' + t.length + ' of ' + all + ' pressed. Try again, together.'; c.dirty = true; c.sfx('strike'); }
  },
  tick(c) { if (c.phase === 'lock' && c.g.t === 'press' && c.g.first) this.press(c); },
  view(c) {
    const g = c.g, priv = {}, pub = { t: g.t, op: g.op, msg: g.msg, att: g.att, open: c.phase === 'open' };
    if (c.phase === 'lock') c.ps().forEach(id => {
      const v = { clues: g.clue[id] || [] };
      if (g.t === 'dials') { v.mine = g.x.filter(d => d.owner === id).map(d => d.n); v.tell = g.x.filter(d => d.teller === id).map(d => ({ n: d.n, v: d.v, who: d.owner })); }
      else if (id === g.op) { if (g.t === 'wires') v.w = g.x.w; if (g.t === 'symbols') v.four = g.x.four; }
      priv[id] = v;
    });
    return { pub, priv };
  },
  tv(c) {
    const g = c.g, n = g.plan.length, up = g.state.length, [title, sub] = TITLE[g.t];
    const pole = '<div class="pole"><div class="ball" style="bottom:' + (78 - up / n * 74) + '%"></div></div>', dots = '<div class="dots">' + g.plan.map((_, i) => '<i class="' + (g.state[i] || (i === g.i ? 'now' : '')) + '"></i>').join('') + '</div>';
    if (c.phase === 'open') { const s = g.state[up - 1]; return pole + '<div class="hmain">' + dots + '<h2>' + (s === 'skip' ? 'Skipped (−30 seconds)' : 'Unlocked!') + '</h2><p class="sub">' + (up < n ? 'Next lock coming up…' : 'Here it comes…') + '</p></div>'; }
    let x = '';
    if (g.t === 'word') x = '<div class="icons">' + g.x.icons.map(i => '<span>' + i + '</span>').join('') + '</div>';
    if (g.t === 'dials') { const ok = g.x.filter(d => ((c.acts[d.owner] || {})[d.n] || 0) === d.v).length; x = '<div class="meter"><i style="width:' + ok / g.x.length * 100 + '%"></i></div><p class="sub">' + ok + ' of ' + g.x.length + ' steady</p>'; }
    if (g.t === 'press') x = '<div class="icons">' + c.ps().map(id => face(c, id, c.acts[id] && c.acts[id].a === g.att ? 'in' : 'out')).join('') + '</div>';
    return pole + '<div class="hmain">' + dots + '<p class="kick">Lock ' + (g.i + 1) + ' of ' + n + '</p><h2>' + title + '</h2><p class="sub">' + sub + '</p>' + x + (g.t === 'dials' || g.t === 'press' ? '' : '<p class="opr">' + face(c, g.op) + ' has the controls</p>') + (g.msg ? '<p class="strike">' + esc(g.msg) + '</p>' : '') + '</div>';
  },
  pkey: p => p.pub.t + '|' + p.pub.att + '|' + p.pub.open,
  phone(p) {
    const b = p.pub, v = p.priv; if (b.open || !v) return wait('🔓', b.open ? 'Look at the TV' : 'One moment…');
    const op = b.op === p.id, clues = v.clues.length ? '<div class="clues"><p class="hint">Read this out loud. Don’t show your phone.</p>' + v.clues.map(x => Array.isArray(x) ? '<div class="clue sym">' + x.join('<i>›</i>') + '</div>' : '<div class="clue">' + esc(x) + '</div>').join('') + '</div>' : '';
    if (b.t === 'press') return '<button class="tap" data-press>PRESS<br>TOGETHER</button><p class="hint center">Count down out loud, then all press at once.</p>';
    if (b.t === 'dials') return !v.mine.length ? wait('🗣️', 'Help the others', 'You’re back in at the next lock.') : '<p class="q">Your dial' + (v.mine.length > 1 ? 's' : '') + '</p>' + v.mine.map(n => '<div class="dial" data-d="' + esc(n) + '"><span>' + esc(n) + '</span><button type="button" data-s="-1" aria-label="Down">−</button><b>0</b><button type="button" data-s="1" aria-label="Up">+</button></div>').join('') + '<div class="clues"><p class="hint">Tell the others:</p>' + v.tell.map(x => '<div class="clue">' + esc(p.name(x.who)) + ': set <b>' + esc(x.n) + '</b> to <b>' + x.v + '</b></div>').join('') + '</div>';
    let ctl = '';
    if (op && b.t === 'wires') ctl = '<p class="q">Describe your wires, then cut one</p><div class="wires">' + v.w.map((w, i) => '<button type="button" data-w="' + i + '"><i style="background:' + HUE[w] + '"></i><span>' + (i + 1) + '. ' + w + '</span></button>').join('') + '</div>';
    if (op && b.t === 'symbols') ctl = '<p class="q">Tap these in the right order</p><div class="four">' + v.four.map(s => '<button type="button" data-y="' + s + '">' + s + '</button>').join('') + '</div><p class="hint center">Who has one list with all four?</p>';
    if (op && (b.t === 'code' || b.t === 'word')) ctl = '<p class="q">' + (b.t === 'code' ? 'Enter the 4-digit code' : 'Type the password') + '</p><form><input name="t" ' + (b.t === 'code' ? 'inputmode="numeric" maxlength="4" placeholder="0000"' : 'maxlength="12" placeholder="Password" autocapitalize="characters"') + ' autocomplete="off" aria-label="Answer" class="code"><button class="btn">Unlock</button></form>';
    return ctl + (clues || (op ? '' : wait('🗣️', 'Help the others'))) + (op ? '' : '<p class="hint center">' + esc(p.name(b.op)) + ' has the controls.</p>');
  },
  bind(el, p) {
    const tries = () => ((p.acted || {}).tries || []).slice(), go = x => p.send({ tries: [...tries(), x] }), f = el.querySelector('form');
    if (f) f.onsubmit = e => { e.preventDefault(); if (f.t.value.trim()) { go(f.t.value.trim()); f.t.value = ''; } };
    el.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => { if (b.classList.contains('cut')) return; b.classList.add('cut'); go(+b.dataset.w); }; });
    let seq = []; const ys = el.querySelectorAll('[data-y]'); ys.forEach(b => { b.onclick = () => { if (seq.includes(b.dataset.y)) return; seq.push(b.dataset.y); b.classList.add('on'); if (seq.length === 4) { go(seq); seq = []; setTimeout(() => ys.forEach(y => y.classList.remove('on')), 500); } }; });
    const pr = el.querySelector('[data-press]'); if (pr) pr.onpointerdown = e => { e.preventDefault(); if (pr.disabled) return; pr.disabled = true; pr.innerHTML = 'HOLD ON…'; p.send({ a: p.pub.att, t: Math.round(p.now()) }); };
    const val = { ...(p.acted || {}) }; let tm = 0;
    el.querySelectorAll('.dial').forEach(d => { const n = d.dataset.d, o = d.querySelector('b'); o.textContent = val[n] || 0; d.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => { val[n] = Math.max(0, Math.min(10, (val[n] || 0) + +b.dataset.s)); o.textContent = val[n]; clearTimeout(tm); tm = setTimeout(() => p.send({ ...val }), 250); }; }); });
  }
};
