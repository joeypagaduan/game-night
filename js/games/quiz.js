// Buzz In!: a board of topics. First to buzz answers; typing it in is worth double, and a wrong answer costs points.
import { esc, nth, norm, lev } from '../util.js';
import { face, scoreRow, big, wait } from '../ui.js';
import { TOPICS } from '../content/quiz.js';
import { draft } from './draft.js';
export const VALUES = [100, 200, 300, 400];
const L = 'ABCD', LOCK = 250, NET = 450; // after the first buzz arrives, how long to wait for one pressed earlier on a slower connection

/* ----- judging what people type: capitals, accents, small typos, "what is…" and spelled-out numbers are all fine ----- */
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const FILL = new Set('what whats who whos where when which is are was were it its the a an i think um uh maybe probably'.split(' '));
/** "sixty four" is 64, "two hundred and six" is 206, "nineteen forty five" is 1945; null if it isn't a number. */
export function number(s) {
  const w = s.split(' ').filter(x => x !== 'and'); if (/^\d+$/.test(w.join(''))) return w.length === 1 ? +w[0] : null;
  const parts = []; let cur = null, tens = false;
  for (const x of w) {
    if (x === 'hundred') { cur = (cur || 1) * 100; tens = false; continue; }
    const t = TENS.indexOf(x), o = ONES.indexOf(x); if (t < 0 && o < 0) return null; const v = t >= 0 ? (t + 2) * 10 : o;
    if (cur === null) cur = v; else if (cur % 100 === 0 && cur) cur += v; else if (tens && o > 0 && o < 10) cur += v; else { parts.push(cur); cur = v; } tens = t >= 0;
  }
  if (cur === null) return null; parts.push(cur); return +parts.join('');
}
const plain = s => { let w = norm(String(s).replace(/&/g, ' and ').replace(/[-–—/]/g, ' ')).split(' '); const all = w; while (w.length > 1 && FILL.has(w[0])) w = w.slice(1); return (w.length ? w : all).join(' '); };
function alike(a, b) {
  a = a.replace(/ /g, ''); b = b.replace(/ /g, ''); if (!a || !b) return false; if (a === b || a === b + 's' || b === a + 's') return true;
  if (/\d/.test(a + b)) return false; const n = Math.min(a.length, b.length);
  if (n >= 4 && a.length === b.length) for (let i = 0; i < n - 1; i++) if (a[i] !== b[i]) { if (a.slice(0, i) + a[i + 1] + a[i] + a.slice(i + 2) === b) return true; break; } // two letters swapped
  return lev(a, b) <= (n >= 7 ? 2 : n >= 5 ? 1 : 0);
}
export function right(typed, x) {
  const t = plain(typed); if (!t) return false; const goods = [x.a, ...x.alt].map(plain);
  if (/^\d+$/.test(goods[0])) { const ds = t.match(/\d+/g); return ds ? ds.length === 1 && +ds[0] === +goods[0] : number(t) === +goods[0] || number(t.split(' ').slice(0, -1).join(' ')) === +goods[0]; } // "32 degrees", "eight legs"
  if (goods.includes(t)) return true; const bads = x.w.map(plain); if (bads.includes(t)) return false;
  if (goods.some(g => alike(t, g))) return true;
  const w = t.split(' '), has = g => { const n = g.split(' ').length; return g.length > 2 && w.length > n && w.length <= n + 2 && w.some((_, i) => i + n <= w.length && alike(w.slice(i, i + n).join(' '), g)); }; // a word or two extra, like "Milky Way galaxy"
  return goods.some(has) && !bads.some(has);
}

/* ----- the rules ----- */
const wide = c => [3, 4, 6][c.opt('len', 1)]; // topics on the board
/** Lays out the board. When players chose more topics than usual, every topic still gets a column (up to six) and the questions are
    spread between them, so there are always as many questions as in a normal game, and as many of each value. */
function deal(c, names) {
  const nt = wide(c), n = Math.min(6, Math.max(nt, names.length)); names = names.length > n ? c.shuffle(names).slice(0, n) : names;
  c.g.grid = names.map((name, i) => { const t = TOPICS.find(x => x.name === name); return { name, icon: t.icon, qs: VALUES.map((v, r) => (i + r * nt) % names.length < nt ? c.pick('qa', t.levels[r], 1)[0] : null) }; });
  c.g.chooser = c.shuffle(c.ps())[0]; c.soon(c.g.grid.flatMap(t => t.qs).filter(Boolean).map(x => x.q)); pick(c);
}
const cells = g => g.grid.flatMap((t, c) => t.qs.map((x, r) => x ? { c, r } : null)).filter(Boolean);
function pick(c) {
  const g = c.g; c.admit(); if (!cells(g).length) return c.finish();
  const ids = c.ps(); if (!ids.includes(g.chooser)) { const on = c.on(); g.chooser = on[c.rnd(on.length)]; }
  c.go('pick', 20);
}
function open(c, again) { // `again`: after a wrong answer, when everyone has already read it
  // the buzzers unlock at the same moment on every phone, after a little time to read
  const g = c.g, sp = c.io.speed || 1, lead = again ? 1.5 : Math.min(5, Math.max(2.5, 1.2 + g.x.q.length * 0.04)), secs = (again ? 8 : 10) * c.opt('pace', 1);
  g.by = null; g.buzz = {}; g.pass = {}; g.close = 0; g.live = false; g.open = c.clock() + lead * 1000 * sp; g.lead = [lead * 1000 * sp, secs * 1000 * sp]; c.go('buzz', lead + secs);
  g.voiced = !again && c.say(g.x.q); if (g.voiced) g.open = 0; // read aloud: the buzzers stay shut until it's finished
}
function solve(c, by) { const g = c.g; g.win = by ? { [by]: g.gain } : {}; c.sfx('reveal', !by); c.go('solved', 4.5); }
const fresh = c => c.ps().filter(id => !c.g.out.includes(id));
function wrong(c, said) {
  const g = c.g; if (c.S.players[g.by]) { c.add(g.by, -g.val); g.tries.push({ id: g.by, said: said || '' }); g.out.push(g.by); c.go('said', 3.2); return c.sfx('verdict'); }
  g.out.push(g.by); reopen(c);
}
const reopen = c => fresh(c).length ? open(c, true) : solve(c, null);
export default {
  id: 'quiz', name: 'Buzz In!', nyeName: 'Buzz In!', icon: '🔔', blurb: 'Pick a topic, race to the buzzer', mins: 10,
  how: ['Choose a question from the board. Harder ones are worth more.', 'Buzz in first, then type the answer for double points or pick from four choices.', 'Right: you choose next. Wrong: you lose the points and others can buzz. Tap too early and your buzzer locks!'],
  reviews: ['solved'],
  drafts: true,
  start(c) { const nt = wide(c); if (!draft.start(c, TOPICS, nt)) deal(c, c.pick('cats', TOPICS.map(t => t.name), nt)); },
  wait(c) { return draft.on(c) ? draft.wait(c) : c.phase === 'pick' ? [c.g.chooser] : ['mode', 'type', 'mc'].includes(c.phase) ? [c.g.by] : null; },
  input(c, pid, v) {
    const g = c.g; if (c.phase !== 'buzz' || !v || g.out.includes(pid) || g.buzz[pid]) return;
    if (v.pass) { g.pass[pid] = 1; c.dirty = true; return; }
    if (!g.open) return; // still being read
    const now = c.now(); g.buzz[pid] = Math.min(Math.max(+v.t || now, g.open), Math.max(now, g.open)); if (!g.close) g.close = Math.max(now, g.open) + NET;
  },
  /** The question is being read, and ends in `ms`. Every phone is told the moment its buzzer opens. */
  heard(c, ms) { const g = c.g, S = c.S, lead = ms || g.lead[0]; g.voiced = !!ms; g.open = c.clock() + lead; S.dur = lead + g.lead[1]; S.endsAt = c.clock() + S.dur; },
  tick(c) {
    const g = c.g, now = c.now(); if (c.phase !== 'buzz') return;
    if (!g.live && g.open && now >= g.open) { g.live = true; c.dirty = true; c.sfx('go'); }
    if (g.close) { if (now >= g.close) c.advance('buzz'); return; }
    if (Object.keys(g.pass).length && !fresh(c).some(id => !g.pass[id] && !c.S.away[id])) c.advance('pass');
  },
  shift(g, ms) { if (g.open) g.open += ms; if (g.close) g.close += ms; },
  next(c, why) {
    if (draft.on(c)) { const names = draft.next(c); if (names) deal(c, names); return; }
    const g = c.g, a = c.acts[g.by];
    if (c.phase === 'pick') {
      const left = cells(g), v = c.acts[g.chooser], at = left.find(x => v && x.c === v.c && x.r === v.r) || left[c.rnd(left.length)], t = g.grid[at.c];
      g.prev = { ...g.pts }; g.x = t.qs[at.r]; t.qs[at.r] = null; g.val = VALUES[at.r]; g.topic = { name: t.name, icon: t.icon }; g.opts = c.shuffle([g.x.a, ...g.x.w]); g.out = []; g.tries = []; g.win = {}; g.typed = false; g.said = '';
      return open(c, false);
    }
    if (c.phase === 'buzz') {
      const ids = Object.keys(g.buzz).filter(id => c.S.players[id]).sort((x, y) => g.buzz[x] - g.buzz[y]);
      if (!ids.length || why === 'skip') return solve(c, null);
      g.by = ids[0]; c.go('mode', 8); return c.sfx('buzz');
    }
    if (c.phase === 'solved') return pick(c);
    if (c.phase === 'said') return reopen(c);
    if (!c.S.players[g.by]) return wrong(c); // they left: the others get their chance
    if (why === 'skip' && a === undefined) return solve(c, null); // the host moved on: nobody loses points
    if (c.phase === 'mode') return a === 'type' ? c.go('type', 25) : c.go('mc', 14);
    g.typed = c.phase === 'type'; const said = g.typed ? String(a || '').trim().slice(0, 60) : nth(g.opts, a) || '';
    if (!(g.typed ? right(said, g.x) : said === g.x.a)) { if (!g.typed) g.opts = g.opts.filter(o => o !== said); else g.opts = g.opts.filter(o => o === g.x.a || plain(o) !== plain(said)); return wrong(c, said); }
    g.said = said; g.gain = g.val * (g.typed ? 2 : 1); c.add(g.by, g.gain); g.chooser = g.by; solve(c, g.by);
  },
  view(c) {
    if (draft.on(c)) return draft.view(c);
    const g = c.g; if (c.phase === 'pick') return { pub: { chooser: g.chooser, board: g.grid.map(t => ({ name: t.name, icon: t.icon, open: t.qs.map(x => !!x) })) } };
    const pub = { q: g.x.q, topic: g.topic, val: g.val, by: g.by, out: g.out, open: g.open || 9e15 }; if (c.phase === 'solved') { pub.a = g.x.a; pub.said = g.said; } if (c.phase === 'said') pub.said = g.tries[g.tries.length - 1].said;
    return { pub, priv: c.phase === 'mc' ? { [g.by]: { opts: g.opts } } : {} }; // the choices are only ever sent to the player who buzzed
  },
  tv(c) {
    if (draft.on(c)) return draft.tv(c);
    const g = c.g, ph = c.phase;
    if (ph === 'pick') {
      const nv = g.grid[0].qs.length; let h = '<h2 class="qpick">' + face(c, g.chooser) + ' picks a question</h2><div class="qb" style="--n:' + g.grid.length + '">' + g.grid.map((t, i) => '<div class="qh" style="--i:' + i + '"><i>' + t.icon + '</i>' + esc(t.name) + '</div>').join('');
      for (let r = 0; r < nv; r++) h += g.grid.map((t, i) => '<div class="qc' + (t.qs[r] ? '' : ' used') + '" style="--i:' + (i + r) + '">' + (t.qs[r] ? VALUES[r] : '') + '</div>').join('');
      return h + '</div>' + scoreRow(c);
    }
    const who = g.by && c.S.players[g.by] ? face(c, g.by) : 'Someone', head = '<div class="qcard' + (g.tries.length || ph !== 'buzz' ? ' stay' : '') + '"><p class="kick">' + g.topic.icon + ' ' + esc(g.topic.name) + ' · ' + g.val + ' points</p><h2>' + esc(g.x.q) + '</h2></div>';
    const tries = g.tries.length ? '<div class="qtries">' + g.tries.map(t => '<div>' + face(c, t.id) + ' <s>' + (t.said ? esc(t.said) : 'No answer') + '</s> <b>−' + g.val + '</b></div>').join('') + '</div>' : '';
    const card = (ok, said, pts) => '<div class="qsaid ' + (ok ? 'yes' : 'no') + '"><p>' + who + (said ? g.typed ? ' typed' : ' said' : ' ran out of time') + '</p><h2>' + (said ? '“' + esc(said) + '”' : '…') + '</h2><b class="stamp">' + (ok ? '✓ Correct!' : '✗ Wrong!') + '</b><em>' + pts + '</em></div>';
    if (ph === 'said') return head + card(false, g.tries[g.tries.length - 1].said, '−' + g.val);
    if (ph === 'solved') return head + (g.win[g.by] ? card(true, g.said, '+' + g.gain) + (norm(g.said) === norm(g.x.a) ? '' : '<p class="note">The answer: ' + esc(g.x.a) + '</p>') : '<div class="qans"><small>The answer</small>' + esc(g.x.a) + '</div>') + tries;
    if (ph === 'buzz') return head + tries + '<div class="qlight' + (g.live ? ' live' : '') + '">' + (g.live ? 'BUZZ!' : g.voiced ? '🔊 Listen…' : 'Get ready…') + '</div><div class="qwho">' + fresh(c).map(id => face(c, id, g.pass[id] ? 'out' : '')).join('') + '</div>';
    return head + '<div class="qbuzz"><i>🔔</i>' + who + '</div><p class="note">' + (ph === 'mode' ? 'Type it for ' + g.val * 2 + ', or pick from ' + ['', 'one', 'two', 'three', 'four'][g.opts.length] + ' for ' + g.val + '?' : ph === 'type' ? 'Typing the answer for ' + g.val * 2 + ' points…' : 'Choosing from ' + g.opts.length + ' answers for ' + g.val + ' points…') + '</p>' + tries;
  },
  phone(p) {
    if (draft.on(p)) return draft.phone(p);
    const b = p.pub, qn = '<p class="q">' + esc(b.q) + '</p>';
    if (p.phase === 'pick') return b.chooser !== p.id ? wait('👀', esc(p.name(b.chooser)) + ' is choosing', 'Get your buzzer finger ready.') : p.acted !== undefined ? wait('✅', 'Good choice') :
      '<p class="q">Pick a question</p>' + b.board.map((t, c) => t.open.some(Boolean) ? '<div class="qrow"><span>' + t.icon + ' ' + esc(t.name) + '</span><div>' + t.open.map((o, r) => '<button data-c="' + c + '" data-r="' + r + '"' + (o ? '' : ' disabled') + '>' + (o ? VALUES[r] : '') + '</button>').join('') + '</div></div>' : '').join('');
    if (p.phase === 'said') return b.by === p.id ? wait('😬', b.said ? '“' + esc(b.said) + '” is wrong' : 'Out of time', '−' + b.val + ' points') : wait('❌', esc(p.name(b.by)) + (b.said ? ' said “' + esc(b.said) + '”' : ' ran out of time'), b.out.includes(p.id) ? 'That’s wrong too.' : 'Wrong! Get ready to buzz.');
    if (p.phase === 'solved') return wait(b.out.includes(p.id) ? '😬' : '💡', esc(b.a), b.out.includes(p.id) ? 'You lost ' + b.val + ' points.' : 'That was the answer.');
    if (p.phase === 'buzz') {
      if (b.out.includes(p.id)) return wait('😬', '−' + b.val + ' points', 'The others can buzz in now.');
      if (p.acted !== undefined) return p.acted.pass ? wait('🤷', 'Passed', 'Let’s see who knows it.') : wait('🔔', 'Buzzed!', 'Checking who was first…');
      return '<div class="bzs">' + qn + '<div class="bzwrap"><button class="bz">Wait…</button></div><button class="btn ghost" data-pass>I don’t know this one</button></div>';
    }
    if (b.by !== p.id) return wait('🔔', esc(p.name(b.by)) + ' buzzed in', b.out.includes(p.id) ? '' : 'If they get it wrong, you can buzz in.');
    if (p.acted !== undefined) return wait('🔒', 'Locked in', p.phase === 'mode' ? '' : esc(p.phase === 'mc' ? p.priv.opts[p.acted] : p.acted));
    if (p.phase === 'mode') return qn + '<div class="stack"><button class="btn mid" data-m="type">⌨️ Type the answer<br><b>' + b.val * 2 + ' points</b></button><button class="btn alt mid" data-m="mc">🔠 Pick from the choices<br><b>' + b.val + ' points</b></button></div><p class="hint">A wrong answer costs ' + b.val + ' either way.</p>';
    if (p.phase === 'type') return qn + '<form><input name="t" maxlength="60" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="Your answer" aria-label="Your answer"><button class="btn">Lock it in for ' + b.val * 2 + '</button></form><p class="hint">Capitals and small typos don’t matter.</p>';
    return qn + '<div class="stack">' + p.priv.opts.map((o, i) => '<button class="btn alt" data-v="' + i + '"><b>' + L[i] + '</b> ' + esc(o) + '</button>').join('') + '</div>';
  },
  bind(el, p) {
    if (draft.on(p)) return draft.bind(el, p);
    el.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => p.send({ c: +b.dataset.c, r: +b.dataset.r }); });
    el.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => p.send(b.dataset.m); });
    el.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => p.send(+b.dataset.v); });
    const pass = el.querySelector('[data-pass]'); if (pass) pass.onclick = () => p.send({ pass: 1 });
    const f = el.querySelector('form'); if (f) { const go = () => f.t.value.trim() && p.send(f.t.value.trim()); f.onsubmit = e => { e.preventDefault(); go(); }; p.auto(go); f.t.focus(); }
    const z = el.querySelector('.bz'); if (!z) return;
    // Tapping early locks the buzzer, and each tap while it's locked starts the lock again, so hammering it never pays.
    let lock = 0, hit = false; const isOpen = () => p.now() >= p.pub.open;
    const run = () => { if (!z.isConnected || !p.pub) return; const locked = performance.now() < lock, on = isOpen() && !locked, t = on ? 'BUZZ!' : locked ? 'Too soon!' : 'Wait…'; z.classList.toggle('on', on); z.classList.toggle('early', locked); if (z.textContent !== t) z.textContent = t; requestAnimationFrame(run); }; run();
    const tap = onButton => {
      if (hit) return; const t = performance.now();
      if (!isOpen() || t < lock) { lock = t + LOCK; if (navigator.vibrate) navigator.vibrate(20); return; }
      if (!onButton) return; hit = true; if (navigator.vibrate) navigator.vibrate(60); p.send({ t: Math.round(p.now()) });
    };
    el.querySelector('.bzwrap').onpointerdown = e => { e.preventDefault(); tap(z.contains(e.target)); };
    z.onclick = e => { if (!e.detail) tap(true); }; // a keyboard or screen reader
  }
};
