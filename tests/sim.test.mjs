// Plays every game start to finish with pretend players and a pretend clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { Engine, code as id32 } from '../js/engine.js';
import { GAMES } from '../js/games/index.js';
import { CATS } from '../js/content/trivia.js';
import { LINES as VOICE } from '../tools/clips.mjs';
import * as SAY from '../js/content/host.js';
import quiz, { right, number, VALUES } from '../js/games/quiz.js';
import { TOPICS } from '../js/content/quiz.js';
import { code, wires, symbols } from '../js/games/heist.js';

const rngOf = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function bot(p, rng, eng) { // what a phone would send
  const pick = a => a[Math.floor(rng() * a.length)], b = p.pub, v = p.priv, ph = p.phase;
  if (ph === 'draft') return b.by === p.id ? pick(['?', ...b.list.map(x => x.name)]) : undefined;
  switch (p.game) {
    case 'countdown': return ph === 'run' && p.now > b.t0 + b.dark * 1000 + 500 + rng() * 9000 ? { t: p.now } : undefined;
    case 'know': return ph === 'write' ? 'Thing ' + Math.floor(rng() * 9) : ph === 'pick' ? Math.floor(rng() * 4) : ph === 'vote' && b.hot !== p.id && !(v && v.knew) ? pick(b.opts.map((_, i) => i).filter(i => !v || v.own !== i)) : undefined;
    case 'doodle': return ph === 'draw' && v ? [{ c: 1, w: 5, p: [1, 2, 30, 40] }] : ph === 'guess' && v ? 'guess' : ph === 'fav' ? 0 : ph === 'live' ? (b.drawer === p.id ? [{ c: 0, w: 5, p: [1, 1] }] : ['nope', rng() < 0.7 ? eng.g.word : 'zzz']) : undefined;
    case 'trivia': return ph === 'cat' && b.picker === p.id ? pick(b.cats).i : ph === 'ask' ? { v: Math.floor(rng() * 4), ms: rng() * 9000 } : undefined;
    case 'quiz': return ph === 'pick' ? (b.chooser === p.id ? pick(b.board.flatMap((t, c) => t.open.map((o, r) => o && { c, r })).filter(Boolean)) : undefined) : ph === 'buzz' ? (b.out.includes(p.id) || p.now < b.open ? undefined : rng() < 0.3 ? { pass: 1 } : { t: p.now }) : b.by !== p.id ? undefined : ph === 'mode' ? pick(['type', 'mc']) : ph === 'type' ? (rng() < 0.6 ? eng.g.x.a.toLowerCase() : 'nope') : ph === 'mc' && v ? Math.floor(rng() * v.opts.length) : undefined;
    case 'predict': return ph === 'write' ? { room: 'A', world: 'B' + p.id, bold: '' } : ph === 'show' && b.by !== p.id ? +(rng() < 0.5) : undefined;
    case 'punch': return ph === 'write' && v ? Object.fromEntries(v.filter(() => rng() < 0.9).map(x => [x.i, 'Joke ' + Math.floor(rng() * 99)])) : ph === 'vote' && b.can.includes(p.id) ? pick(b.o.map((_, i) => i).filter(i => !v || v.own !== i)) : undefined;
    case 'impostor': return ph === 'peek' ? 1 : ph === 'clue' && b.turn === p.id ? 1 : ph === 'vote' && v ? (b.two ? +(rng() < 0.5) : pick(eng.g.ps.filter(x => x !== p.id))) : ph === 'guess' && b.imp === p.id ? Math.floor(rng() * b.opts.length) : undefined;
    case 'emoji': return ph === 'choose' && v ? Math.floor(rng() * 3) : ph === 'live' ? (b.by === p.id ? ['🐟', '👀', 'nope'] : v && v.ok ? undefined : ['zzz', rng() < 0.6 ? eng.g.x.q.toLowerCase() : 'qqq']) : undefined;
    case 'closest': return ph === 'num' ? Math.round(rng() * 3000) : undefined;
    case 'potato': return ph === 'hot' ? (b.at === p.id ? { pass: b.n } : b.no && b.from && b.from !== p.id && rng() < 0.05 ? { no: b.n } : undefined) : undefined;
    case 'majority': return ph === 'side' ? Math.floor(rng() * b.o.length) : undefined;
    case 'heist': {
      if (ph !== 'lock') return; const g = eng.g;
      if (b.t === 'press') return { a: b.att, t: p.now };
      if (b.t === 'dials') return Object.fromEntries(v.mine.map(n => [n, g.x.find(d => d.n === n).v]));
      return b.op === p.id ? { tries: [b.t === 'wires' ? (g.x.ans + 1) % 5 : 'wrong', g.x.ans] } : undefined;
    }
  }
}
function play(id, n, seed, o = {}) {
  let t = 1e12, room, eng, tick = 0, boards = 0; const priv = {}, rng = rngOf(seed), docs = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, emoji: 'x' })), phases = new Set(); let writes = 0;
  const io = { opts: o.opts, now: () => t, rng, room: r => { room = JSON.parse(JSON.stringify(r)); writes++; assert.ok(JSON.stringify(r).length < 9e5); }, priv: (p, v) => { priv[p] = JSON.parse(JSON.stringify(v)); }, midnight: o.midnight ? t + o.midnight : 0, capsule: (v, cb) => cb('CAP'), save: () => {}, draw: () => { const S = eng.S; if (S.phase === 'board') { boards++; assert.ok(S.g.board.rows.every((r, i, a) => !i || a[i - 1].pts >= r.pts)); } else if (S.game && !['intro', 'over'].includes(S.phase)) { const h = eng.games[S.game].tv(eng); assert.ok(!/undefined|NaN|\[object/.test(h), h); } } };
  eng = new Engine(GAMES, io); eng.onPlayers(docs); if (o.any) eng.S.nye = false; docs[0].cmd = { id: 'a', do: 'start', game: id }; eng.onPlayers(docs); assert.equal(eng.S.game, id);
  const t0 = t;
  while (eng.S.phase !== 'over') {
    assert.ok(t - t0 < 45 * 60e3, id + ' never ends'); t += 150; phases.add(room.phase);
    if (o.restart && rng() < 0.01 && eng.S.savedAt) { eng = new Engine(GAMES, io, JSON.parse(JSON.stringify(eng.S))); }
    if (!['intro', 'over', 'board'].includes(room.phase) && !room.frozen) docs.forEach((d, i) => {
      if (o.away && i >= n - o.away) return; if (d.hidden) return; const pv = priv[d.id];
      if (d.act && d.act.k === room.k && !(room.pub.t === 'press' && d.act.v.a !== room.pub.att) && !(room.phase === 'hot' && d.act.v.pass !== room.pub.n && d.act.v.no !== room.pub.n)) return; if (rng() > 0.05) return;
      const p = { game: room.game, id: d.id, phase: room.phase, pub: room.pub, priv: pv && pv.k === room.k ? pv.v : null, now: t };
      const v = bot(p, rng, eng); if (v !== undefined) { d.act = { k: room.k, v }; }
      const h = eng.games[room.game].phone({ ...p, acted: undefined, name: x => x }); assert.ok(!/undefined|NaN|\[object/.test(h), h);
    });
    if (o.drop) docs.forEach((d, i) => { if (i === n - 1) { d.hb = 1; d.hidden = (t - t0) > 30000 && (t - t0) < 90000; } });
    eng.onPlayers(docs); eng.tick();
  }
  assert.equal(eng.S.result.rows.length, n);
  return { eng, mins: (t - t0) / 60e3, phases, writes, boards };
}
for (const g of GAMES) for (const n of [2, 3, 4, 5, 8, 12]) test(g.id + ' with ' + n, () => { let m = 0; for (let s = 0; s < 6; s++) { const r = play(g.id, n, s * 97 + n); m = Math.max(m, r.mins); } console.log(g.id, n, 'players, up to', m.toFixed(1), 'min with quick bots'); });
for (const g of GAMES) { test(g.id + ' survives TV reloads', () => play(g.id, 5, 7, { restart: true })); test(g.id + ' carries on when someone leaves their phone', () => play(g.id, 4, 11, { away: 1 })); test(g.id + ' pauses for midnight', () => { const r = play(g.id, 3, 5, { midnight: 60000 }); assert.ok(r.eng.S.midDone); }); }
test('every safe has exactly one code, and few enough clues', () => { for (let s = 0; s < 150; s++) { const c = new Engine(GAMES, { now: () => 0, rng: rngOf(s) }), x = code(c, 3); assert.equal(x.left, 1); assert.ok(x.clues.length <= 9, String(x.clues.length)); } });
test('wires and symbols are solvable', () => { for (let s = 0; s < 200; s++) { const c = new Engine(GAMES, { now: () => 0, rng: rngOf(s) }); assert.ok(wires(c).ans in [0, 1, 2, 3, 4]); const y = symbols(c, 5); assert.equal(y.cols.filter(k => y.four.every(f => k.includes(f))).length, 1); } });
test('trivia is well formed, with plenty to choose from and no question twice', () => {
  const seen = new Set(); assert.ok(CATS.length >= 50); assert.equal(new Set(CATS.map(k => k.name)).size, CATS.length);
  CATS.forEach(k => { assert.ok(k.icon && k.qs.length >= 16, k.name); k.qs.forEach(q => { assert.ok(q.o.length === 4 && q.o.every(Boolean) && new Set(q.o).size === 4, q.q); const s = q.q.toLowerCase().replace(/[^a-z0-9]/g, ''); assert.ok(!seen.has(s), 'twice: ' + q.q); seen.add(s); }); });
});

for (const g of GAMES) {
  for (const len of [0, 2]) for (const nye of [true, false]) test(g.id + ' length ' + len + (nye ? '' : ' without New Year'), () => { for (const n of [2, 3, 5]) play(g.id, n, n + len, { opts: { len, pace: len ? 1.5 : 0.7 }, any: !nye }); });
  test(g.id + ' works around a phone that drops out and comes back', () => { for (const n of [2, 3, 5]) play(g.id, n, n * 3, { drop: true }); });
}
test('the first to join is the host and has the controls; others have to ask; only the TV changes the mode', () => {
  let room, t = 1e12, exits = 0; const ev = [], set = [], docs = ['a', 'b', 'c'].map(id => ({ id, name: id.toUpperCase() })), e = new Engine(GAMES, { now: () => t, room: r => { room = r; }, priv() {}, event: x => ev.push(x), setOpt: (...x) => set.push(x), exit: () => { exits++; }, kick: id => { docs.splice(docs.findIndex(d => d.id === id), 1); } });
  let n = 0; const say = (id, m) => { docs.find(d => d.id === id).cmd = { id: 'c' + n++, k: e.S.k, ...m }; e.onPlayers(docs); }, tv = m => { e.cmd({ k: e.S.k, ...m }, 'tv'); e.flush(); };
  e.onPlayers(docs.slice(0, 1)); e.onPlayers(docs); assert.equal(room.host, 'a');
  say('a', { do: 'nye', on: false }); assert.equal(e.S.nye, true); say('a', { do: 'opt', opt: 'mode', v: 'any' }); say('b', { do: 'opt', opt: 'theme', v: 'ocean' }); assert.equal(set.length, 0); say('a', { do: 'opt', opt: 'theme', v: 'ocean' }); assert.equal(set.length, 1);
  say('b', { do: 'start', game: 'trivia' }); const k = e.S.k; say('b', { do: 'skip' }); say('b', { do: 'pause' }); say('b', { do: 'reset' }); say('b', { do: 'exit' }); say('b', { do: 'host', pid: 'b' }); assert.equal(e.S.k, k); assert.equal(room.frozen, 0); assert.equal(exits, 0); assert.equal(room.host, 'a');
  say('a', { do: 'pause' }); assert.ok(room.paused); say('b', { do: 'resume' }); assert.ok(room.paused); say('a', { do: 'resume' }); assert.ok(!room.paused);
  say('b', { do: 'end' }); assert.equal(room.ask.pid, 'b'); say('c', { do: 'answer', yes: true }); assert.equal(e.S.game, 'trivia'); const left = e.S.endsAt - t; t += 60000; e.tick(); say('a', { do: 'answer', yes: false }); assert.equal(e.S.game, 'trivia'); assert.equal(room.frozen, 0); assert.equal(e.S.endsAt - t, left);
  say('b', { do: 'end' }); say('b', { do: 'nvm' }); assert.equal(room.ask, null); say('b', { do: 'end' }); tv({ do: 'answer', yes: true }); assert.equal(room.phase, 'lobby'); assert.match(room.note.text, /agreed/);
  say('a', { do: 'start', game: 'know' }); say('a', { do: 'pause' }); say('a', { do: 'skip' }); assert.equal(e.S.phase, 'write'); assert.equal(room.frozen, 0); say('a', { do: 'end' }); assert.equal(room.phase, 'lobby');
  e.S.stars.a = 5; say('a', { do: 'reset' }); assert.deepEqual(e.S.stars, {}); assert.match(room.note.text, /reset/);
  say('a', { do: 'kick', pid: 'c' }); e.onPlayers(docs); assert.equal(docs.length, 2); assert.ok(ev.includes('removed'));
  say('a', { do: 'host', pid: 'b' }); assert.equal(room.host, 'b'); docs.splice(1, 1); e.onPlayers(docs); assert.equal(room.host, 'a'); say('a', { do: 'exit' }); assert.equal(exits, 1);
});

test('a leaderboard follows every review but the last, and fast reviews are quicker', () => {
  for (const id of ['know', 'trivia', 'countdown']) { const a = play(id, 5, 3), b = play(id, 5, 3, { opts: { review: 'fast' } }); assert.ok(a.phases.has('board'), id); assert.ok(b.mins < a.mins, id + ' ' + a.mins + ' ' + b.mins); }
  for (const id of ['heist', 'quiz']) assert.ok(!play(id, 4, 3).phases.has('board'), id);
});
test('changing the speed halfway through a review takes effect at once', () => {
  let t = 1e12; const opts = { review: 'normal' }, e = new Engine(GAMES, { opts, now: () => t, room() {}, priv() {}, setOpt: (k, v) => { opts[k] = v; } }), docs = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]; e.onPlayers(docs); let n = 0;
  const say = m => { docs[0].cmd = { id: 'x' + n++, k: e.S.k, ...m }; e.onPlayers(docs); }; say({ do: 'start', game: 'trivia' }); say({ do: 'skip' }); say({ do: 'skip' }); say({ do: 'skip' }); assert.equal(e.S.phase, 'answer');
  const full = e.S.dur; t += 1000; say({ do: 'opt', opt: 'review', v: 'fast' }); assert.ok(e.S.dur < full); assert.equal(e.S.endsAt, t - 1000 + e.S.dur); say({ do: 'opt', opt: 'review', v: 'normal' }); assert.equal(e.S.dur, full); say({ do: 'skip' }); assert.equal(e.S.phase, 'board'); say({ do: 'skip' }); assert.equal(e.S.phase, 'ask');
});

test('Buzz In! questions are well formed, and no wrong choice counts as right', () => TOPICS.forEach(t => { assert.equal(t.levels.length, 4, t.name); assert.ok(t.levels.every(l => l.length >= 6), t.name); t.levels.flat().forEach(x => { assert.equal(new Set([x.a, ...x.w]).size, 4, x.q); assert.equal(x.w.length, 3); [x.a, x.a.toUpperCase(), 'what is ' + x.a + '?', ...x.alt].forEach(a => assert.ok(right(a, x), x.q + ' ' + a)); x.w.forEach(w => assert.ok(!right(w, x), x.q + ' ' + w)); assert.ok(!right('', x) && !right('no idea', x) && !right('?', x)); }); }));
test('typed answers are judged kindly', () => {
  const by = a => TOPICS.flatMap(t => t.levels.flat()).find(x => x.a === a), yes = (a, ...ts) => ts.forEach(t => assert.ok(right(t, by(a)), a + ' <- ' + t)), no = (a, ...ts) => ts.forEach(t => assert.ok(!right(t, by(a)), a + ' <- ' + t));
  yes('Italy', 'ITALY', ' italy ', 'itlay', 'Itally', 'its italy'); yes('Freddie Mercury', 'freddy mercury', 'FREDDIE MERCURRY', 'mercury'); yes('8', '8', 'eight', 'Eight legs', '8 planets', 'it is eight'); yes('206', 'two hundred and six', '206 bones'); yes('1945', 'nineteen forty five', '1945'); yes('200', '$200', 'two hundred', '200 dollars'); yes('32', '32°', 'thirty-two', 'thirty two degrees'); yes('Milky Way', 'the milky way', 'milkyway', 'Milky Way Galaxy'); yes('The Beatles', 'beatles', 'the beetles'); yes('Chickpeas', 'chick peas', 'chickpea', 'garbanzo beans'); yes('Pompeii', 'pompei'); yes('The Sun', 'sun'); yes('King John', 'john');
  no('Italy', 'spain', 'france', 'italy or spain'); no('8', '9', 'eighty', '18', '8 or 9'); no('1945', '1944', '1954'); no('Mars', 'mark', 'venus'); no('Lion', 'tiger'); no('Red', 'blue', 'bed');
  assert.equal(number('sixty four'), 64); assert.equal(number('one hundred'), 100); assert.equal(number('nineteen twelve'), 1912); assert.equal(number('cat'), null);
});
test('Buzz In! rules: first to press wins, wrong costs points and reopens, right doubles when typed and chooses next', () => {
  let t = 1e12, room; const priv = {}, docs = ['a', 'b', 'c'].map(id => ({ id, name: id })), e = new Engine([quiz], { now: () => t, rng: rngOf(4), room: r => { room = JSON.parse(JSON.stringify(r)); }, priv: (p, v) => { priv[p] = v; } }), S = e.S; e.onPlayers(docs);
  const send = (id, v) => { docs.find(d => d.id === id).act = { k: S.k, v }; e.onPlayers(docs); }, run = ms => { for (let x = 0; x < ms; x += 50) { t += 50; e.tick(); } }, choose = () => { const c = S.g.grid.findIndex(q => q.qs.some(Boolean)), r = S.g.grid[c].qs.findIndex(Boolean); send(S.g.chooser, { c, r }); run(800); assert.equal(S.phase, 'buzz'); }, live = () => { while (t < S.g.open) run(50); };
  e.cmd({ do: 'start', game: 'quiz' }, 'tv'); e.advance('skip'); assert.equal(S.phase, 'pick'); S.g.chooser = 'a'; choose(); assert.ok(!JSON.stringify(room).includes('"a":"'), 'the answer stays off the phones');
  live(); run(300); send('b', { t: t - 20 }); send('c', { t: t - 200 }); run(500); assert.equal(S.phase, 'mode'); assert.equal(S.g.by, 'c', 'the earlier press wins even if it arrives later');
  const v = S.g.val; send('c', 'mc'); run(800); assert.equal(S.phase, 'mc'); assert.deepEqual(room.need, ['c']); const bad = S.g.opts.findIndex(o => o !== S.g.x.a), said = S.g.opts[bad]; send('c', bad); run(800); assert.equal(S.phase, 'said'); assert.equal(room.pub.said, said); run(3300);
  assert.equal(S.phase, 'buzz'); assert.equal(S.g.pts.c, -v); assert.ok(!S.g.opts.includes(said)); live(); send('c', { t }); run(700); assert.equal(S.phase, 'buzz', 'someone who was wrong can’t buzz again');
  send('b', { t }); run(500); assert.equal(S.g.by, 'b'); send('b', 'type'); run(800); send('b', S.g.x.a.toUpperCase()); run(800); assert.equal(S.phase, 'solved'); assert.equal(S.g.pts.b, v * 2); assert.equal(S.g.chooser, 'b');
  run(11000); assert.equal(S.phase, 'pick'); choose(); const w = S.g.val; for (const id of ['a', 'b', 'c']) { live(); send(id, { t }); run(500); assert.equal(S.g.by, id); send(id, 'type'); run(800); send(id, 'nope'); run(4100); } assert.equal(S.phase, 'solved'); assert.equal(S.g.pts.a, -w); assert.equal(S.g.pts.b, v * 2 - w); assert.equal(S.g.chooser, 'b', 'nobody got it: the same player chooses');
  run(11000); choose(); live(); ['a', 'b', 'c'].forEach(id => send(id, { pass: 1 })); run(100); assert.equal(S.phase, 'solved'); assert.equal(S.g.chooser, 'b'); run(11000); choose(); live(); run(12000); assert.equal(S.phase, 'solved'); assert.equal(S.g.pts.a, -w, 'not buzzing costs nothing');
  while (S.phase !== 'pick') run(50); choose(); const o = S.g.open - t; e.freeze('pause'); t += 60000; e.unfreeze('pause'); assert.equal(S.g.open - t, o, 'a pause doesn’t eat the reading time');
  live(); send('a', { t }); run(500); docs.splice(0, 1); e.onPlayers(docs); run(1500); assert.equal(S.phase, 'buzz', 'if the player who buzzed leaves, the others can go');
});

test('a planned night: set order, standings, edits, a tie-breaker and one champion', () => {
  let t = 1e12, room; const docs = ['a', 'b', 'c'].map(id => ({ id, name: id })), e = new Engine(GAMES, { now: () => t, rng: rngOf(9), room: r => { room = JSON.parse(JSON.stringify(r)); }, priv() {} }), S = e.S, tv = m => { e.cmd({ k: S.k, ...m }, 'tv'); e.flush(); }; let n = 0; e.onPlayers(docs);
  const say = (id, m) => { docs.find(d => d.id === id).cmd = { id: 'p' + n++, k: S.k, ...m }; e.onPlayers(docs); }, win = pts => { e.advance('skip'); S.g.pts = pts; e.finish(); assert.equal(S.phase, 'over'); e.advance('skip'); e.flush(); };
  S.stars = { a: 9 }; say('a', { do: 'plan', list: ['heist'] }); assert.ok(!S.plan, 'only the TV can plan'); tv({ do: 'plan', list: ['trivia', 'nonsense', 'know', 'doodle', 'trivia'] }); assert.deepEqual(S.plan.list.map(x => x.g), ['trivia', 'know', 'doodle', 'trivia']); assert.deepEqual(S.stars, {}, 'everyone starts level');
  say('b', { do: 'start', game: 'doodle' }); assert.equal(S.phase, 'lobby', 'no jumping ahead'); say('b', { do: 'crown' }); assert.equal(S.phase, 'lobby', 'no early crowning'); say('b', { do: 'start', game: 'trivia' }); assert.equal(S.game, 'trivia');
  tv({ do: 'end' }); assert.equal(e.nextUp().g, 'trivia', 'a game that was stopped still counts as next'); assert.ok(!S.plan.list[0].done); tv({ do: 'start', game: 'trivia' }); win({ a: 300, b: 200, c: 100 });
  assert.equal(S.phase, 'stand'); assert.deepEqual(S.stand.rows.map(r => [r.id, r.pts, r.was]), [['a', 5, 0], ['b', 3, 0], ['c', 2, 0]]); assert.deepEqual(room.plan[0].win, ['a']); e.advance('time'); assert.equal(S.phase, 'lobby');
  tv({ do: 'plan', list: ['doodle', 'quiz'] }); assert.deepEqual(S.plan.list.map(x => [x.g, x.done]), [['trivia', true], ['doodle', false], ['quiz', false]]); assert.equal(S.stars.a, 5, 'editing keeps the stars');
  tv({ do: 'start', game: 'doodle' }); tv({ do: 'plan', list: [] }); assert.equal(S.plan.list.length, 3, 'no edits during a game'); win({ a: 1, b: 9, c: 5 }); assert.deepEqual(S.stars, { a: 7, b: 8, c: 5 }); e.advance('skip'); tv({ do: 'start', game: 'quiz' }); win({ a: 9, b: 5, c: 1 }); assert.equal(S.stars.a, 12);
  assert.equal(S.phase, 'crown', '12 to 11: no tie'); assert.ok(room.final); assert.deepEqual(S.cer.rows.map(r => r.id), ['a', 'b', 'c']); e.advance('skip'); assert.equal(S.phase, 'crown', 'the first skip jumps to the podium'); assert.equal(S.cer.n, 3); e.advance('skip'); assert.equal(S.phase, 'lobby'); assert.equal(S.plan, null);
  tv({ do: 'plan', list: ['trivia', 'quiz'] }); assert.deepEqual(S.stars, {}); tv({ do: 'start', game: 'trivia' }); win({ a: 9, b: 5 , c: 1 }); e.advance('skip'); tv({ do: 'start', game: 'quiz' }); win({ a: 5, b: 9, c: 1 });
  assert.equal(S.phase, 'intro'); assert.deepEqual(room.tie, ['a', 'b']); docs.push({ id: 'd', name: 'd' }); e.onPlayers(docs); e.advance('skip'); assert.deepEqual(e.ps(), ['a', 'b'], 'only the tied players play'); assert.equal(S.g.plan.length, 3);
  S.g.pts = {}; e.finish(); assert.deepEqual([S.stars.a, S.stars.b], [8, 8]); e.advance('skip'); assert.equal(S.phase, 'intro', 'still level: again'); e.advance('skip'); while (S.phase !== 'over') { if (S.phase === 'run' && t > S.g.t0 + S.g.R.from * 1000) docs.forEach((d, i) => { if (i < 2) d.act = { k: S.k, v: { t: S.g.t0 + S.g.R.from * 1000 + 200 + i * 100 } }; }); t += 150; e.onPlayers(docs); e.tick(); }
  assert.deepEqual([S.stars.a, S.stars.b], [9, 8]); e.advance('skip'); assert.equal(S.phase, 'crown'); assert.equal(S.tie, null);
  e.advance('skip'); e.advance('skip'); tv({ do: 'plan', list: ['know', 'quiz'] }); tv({ do: 'start', game: 'know' }); win({ a: 3 }); e.advance('skip'); tv({ do: 'reset' }); assert.equal(e.nextUp().g, 'know'); assert.deepEqual(S.stars, {}); tv({ do: 'unplan' }); assert.equal(room.plan, null); say('b', { do: 'start', game: 'heist' }); assert.equal(S.game, 'heist');
});

test('ending a game early keeps the points so far, and moves a planned night along', () => {
  const setup = (n, list) => { const docs = Array.from({ length: n }, (_, i) => ({ id: 'abcde'[i], name: 'abcde'[i] })), x = { t: 1e12, saved: 0 }, e = new Engine(GAMES, { now: () => x.t, rng: rngOf(3), room: r => { x.room = r; }, priv() {}, capsule: (v, cb) => { x.saved = v.list.length; cb('CAP'); } }); e.onPlayers(docs); const tv = m => { e.cmd({ k: e.S.k, ...m }, 'tv'); e.flush(); }; tv({ do: 'plan', list }); tv({ do: 'start', game: list[0] }); return { e, S: e.S, tv, x }; };
  let { e, S, tv, x } = setup(3, ['trivia', 'know', 'quiz']); tv({ do: 'end' }); assert.equal(S.phase, 'lobby'); assert.equal(e.nextUp().g, 'trivia', 'nobody had scored'); tv({ do: 'start', game: 'trivia' }); e.advance('skip'); S.g.pts = { a: 100, c: 300 }; tv({ do: 'pause' }); tv({ do: 'end' });
  assert.equal(S.phase, 'over'); assert.equal(S.frozen, 0); assert.deepEqual(S.stars, { a: 3, b: 1, c: 5 }); assert.match(x.room.note.text, /count/); tv({ do: 'end' }); assert.equal(S.phase, 'stand', 'ending twice doesn’t pay twice'); assert.equal(S.stars.c, 5); e.advance('skip'); assert.equal(e.nextUp().g, 'know');
  ({ e, S, tv, x } = setup(2, ['doodle'])); e.advance('skip'); S.g.hits = 5; tv({ do: 'end' }); assert.deepEqual(S.stars, { a: 3, b: 3 });
  ({ e, S, tv, x } = setup(2, ['predict'])); e.advance('skip'); S.acts = { a: { room: 'one', world: 'two' }, b: { bold: 'three' } }; e.advance('time'); assert.equal(S.phase, 'show'); tv({ do: 'end' }); assert.equal(S.phase, 'over'); assert.equal(x.saved, 3, 'the predictions are still sealed'); assert.equal(S.result.link, 'CAP');
});
test('the awards: last to first, a drumroll, no spoilers, and a pause holds them', () => {
  for (const n of [2, 3, 5, 12]) { let t = 1e12, room; const heard = [], docs = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i })), e = new Engine(GAMES, { now: () => t, rng: rngOf(n), room: r => { room = r; }, priv() {}, sfx: x => heard.push(x) }), S = e.S; e.onPlayers(docs); S.plays = 1; docs.forEach((d, i) => { S.stars[d.id] = 20 - i; }); e.cmd({ do: 'crown' }, 'tv');
    const order = []; let was = 0, t0 = t; while (S.cer.n < n) { t += 100; e.tick(); if (S.cer.n > was) { assert.equal(S.cer.n, was + 1); was++; order.push(S.cer.rows[n - was].place); } if (t - t0 === 4000) { const c = S.cer.n; e.freeze('pause'); t += 60000; e.tick(); e.unfreeze('pause'); e.tick(); assert.ok(S.cer.n - c <= 1); t0 += 60000; } assert.ok(t - t0 < 60000); }
    assert.deepEqual(order, Array.from({ length: n }, (_, i) => n - i)); assert.equal(heard.filter(x => x === 'trophy').length, Math.max(0, n - 3)); assert.equal(heard.filter(x => x === 'medal').length, Math.min(2, n - 1)); assert.ok(heard.indexOf('drum') < heard.indexOf('fanfare')); console.log('awards for', n, 'take', ((t - t0) / 1000).toFixed(0), 's'); assert.equal(S.phase, 'crown'); t += 63000; e.tick(); assert.equal(S.phase, 'lobby'); }
});

test('names moving up and down: places before and after, in every kind of scoreboard', () => {
  const x = { t: 1e12 }, e = new Engine(GAMES, { now: () => x.t, rng: rngOf(4), room: r => { x.room = r; }, priv() {} }), S = e.S; e.onPlayers(['a', 'b', 'c'].map(id => ({ id, name: id }))); const tv = m => { e.cmd({ k: S.k, ...m }, 'tv'); e.flush(); }, mv = r => Object.fromEntries(r.rows.map(q => [q.id, q.from - q.place]));
  tv({ do: 'start', game: 'trivia' }); e.advance('skip'); S.g.pts = { a: 300, b: 200, c: 100 }; e.showBoard(); assert.ok(S.g.board.first); S.g.pts = { a: 300, b: 200, c: 400 }; e.showBoard(); assert.ok(!S.g.board.first); assert.deepEqual(mv(S.g.board), { c: 2, a: -1, b: -1 });
  S.g.pts.b = 900; e.finish(); assert.deepEqual(mv(S.result), { b: 2, c: -1, a: -1 }); assert.deepEqual(S.stars, { b: 5, c: 3, a: 2 }); tv({ do: 'go' }); assert.equal(S.phase, 'stand', 'free play shows the standings too'); assert.ok(x.room.pub.first); e.advance('time'); assert.equal(S.phase, 'lobby');
  tv({ do: 'start', game: 'quiz' }); e.advance('skip'); assert.equal(S.phase, 'pick'); assert.ok(e.ranked().first); S.g.pts = { a: 500 }; e.advance('time'); assert.deepEqual(S.g.prev, { a: 500 }); S.g.pts = { a: 200, b: 400 }; assert.deepEqual(mv(e.ranked()), { b: 1, a: -1, c: -1 });
  S.g.pts = { a: 900 }; e.finish(); tv({ do: 'go' }); assert.deepEqual(S.stars, { a: 7, b: 6, c: 4 }); assert.deepEqual(mv(x.room.pub), { a: 2, b: -1, c: -1 });
});

test('someone slow keeps their full time, however many screens they missed', () => {
  for (const game of ['know', 'trivia']) { let t = 1e12; const docs = ['a', 'b', 'c', 'd'].map(id => ({ id, name: id, hb: 1 })), e = new Engine(GAMES, { now: () => t, rng: rngOf(6), room() {}, priv() {} }), S = e.S, beat = () => { docs.forEach(d => { if (!d.gone) d.hb = t; }); e.onPlayers(docs); }, run = ms => { for (let i = 0; i < ms; i += 200) { t += 200; if (i % 10000 === 0) beat(); e.tick(); } }, to = p => { for (let i = 0; S.phase !== p && i < 3000; i++) run(200); };
    const p = game === 'know' ? 'write' : 'ask', v = game === 'know' ? 'x' : { v: 0, ms: 9 }; beat(); e.cmd({ do: 'start', game }, 'tv'); for (let i = 0; i < 4; i++) { to(p); while (S.phase === p) run(200); } to(p); run(2000); // four screens with no answers at all
    const end = S.endsAt; docs[0].act = { k: S.k, v }; beat(); assert.equal(S.endsAt, end, 'one answer leaves the clock alone'); docs[1].act = { k: S.k, v }; docs[2].act = { k: S.k, v }; beat(); assert.equal(S.endsAt, end);
    docs[3].hidden = true; docs[3].gone = true; e.onPlayers(docs); run(5000); assert.ok(S.early, 'a locked phone is skipped'); assert.ok(S.endsAt - t > 3000, 'but not at once'); docs[3].hidden = false; docs[3].gone = false; beat(); run(200); assert.equal(S.endsAt, end, 'back in time: the clock is restored'); docs[3].act = { k: S.k, v }; beat(); assert.ok(S.endsAt - t <= 700); }
});
test('a tap that arrives twice only counts once, and every update is newer than the last', () => {
  let t = 1e12; const vs = [], docs = ['a', 'b'].map(id => ({ id, name: id, hb: 1 })), e = new Engine(GAMES, { now: () => t, rng: rngOf(1), room: r => vs.push(r.v), priv() {} }), S = e.S; e.onPlayers(docs); const tap = (id, m) => { docs[0].cmd = { id, k: S.k, ...m }; e.onPlayers(docs); };
  tap('1', { do: 'start', game: 'trivia' }); tap('2', { do: 'pause' }); assert.ok(S.frozen); tap('3', { do: 'resume' }); assert.ok(!S.frozen); tap('2', { do: 'pause' }); assert.ok(!S.frozen, 'an old tap delivered again'); assert.ok(vs.length > 3); assert.ok(vs.every((v, i) => !i || v > vs[i - 1]));
});
test('no two sounds share a name', async () => {
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../js/fx.js', import.meta.url), 'utf8'), body = src.slice(src.indexOf('export const SOUNDS = {'), src.indexOf('\n};', src.indexOf('export const SOUNDS = {'))), names = [...body.matchAll(/^  (\w+): \(/gm)].map(m => m[1]); assert.ok(names.length > 15); assert.equal(new Set(names).size, names.length);
});

test('players choose the categories: in joining order, everyone at least once, and the questions still add up', () => {
  for (const game of ['quiz', 'trivia']) for (const len of [0, 1, 2]) for (const n of [2, 3, 5, 7]) {
    let t = 1e12, room; const docs = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i })), e = new Engine(GAMES, { now: () => t, rng: rngOf(n + len), opts: { cats: 'all', len }, room: r => { room = JSON.parse(JSON.stringify(r)); }, priv() {} }), S = e.S; e.onPlayers(docs); e.cmd({ do: 'start', game }, 'tv'); e.advance('skip'); e.flush();
    const turns = [], names = []; while (S.phase === 'draft') { const by = room.pub.by, free = room.pub.list.filter(x => !room.pub.got.some(y => y.name === x.name)); assert.equal(free.length, room.pub.list.length - turns.length); turns.push(by); const x = free[turns.length * 5]; names.push(x.name); docs.find(d => d.id === by).act = { k: S.k, v: x.name }; e.onPlayers(docs); t += 800; e.tick(); }
    const need = game === 'quiz' ? [3, 4, 6][len] : S.g.rounds; assert.equal(turns.length, Math.max(n, need)); assert.deepEqual(turns, turns.map((_, i) => 'p' + i % n)); assert.equal(S.phase, 'drafted'); assert.deepEqual(room.pub.got.map(x => x.name), names); e.advance('time');
    if (game === 'quiz') { const g = S.g.grid; assert.equal(g.length, Math.min(6, turns.length)); assert.ok(g.every(c => names.includes(c.name) && c.qs.some(Boolean))); for (let r = 0; r < 4; r++) assert.equal(g.filter(c => c.qs[r]).length, need, 'as many questions as ever'); }
    else { const played = []; for (let i = 0; S.phase !== 'over'; i++) { assert.ok(i < 200); if (S.phase === 'cat') assert.ok(S.g.cats.length > 1 && S.g.cats.every(i => names.includes(CATS[i].name))); if (S.phase === 'ask' && S.g.i === 0) played.push(CATS[S.g.cat].name); e.advance('time'); } assert.equal(new Set(played).size, need); assert.ok(played.every(x => names.includes(x))); }
  }
});
test('choosing categories copes with silence, nonsense, repeats and people leaving; full games run with it on', () => {
  let t = 1e12; const docs = ['a', 'b', 'c'].map(id => ({ id, name: id })), e = new Engine(GAMES, { now: () => t, rng: rngOf(8), opts: { cats: 'all' }, room() {}, priv() {} }), S = e.S, send = (id, v) => { docs.find(d => d.id === id).act = { k: S.k, v }; e.onPlayers(docs); t += 800; e.tick(); }; e.onPlayers(docs); e.cmd({ do: 'start', game: 'quiz' }, 'tv'); e.advance('skip'); const G = S.g.dr;
  send('b', 'Space'); assert.equal(G.got.length, 0, 'not their turn'); send('a', 'Space'); assert.equal(G.got[0].name, 'Space'); send('b', 'Space'); assert.equal(G.got.length, 2); assert.notEqual(G.got[1].name, 'Space'); assert.equal(G.by, 'c');
  docs.splice(2, 1); e.onPlayers(docs); t += 800; e.tick(); assert.equal(G.got.length, 2, 'someone who left picks nothing'); assert.equal(G.by, 'a'); t += 30000; e.tick(); assert.equal(G.got.length, 3, 'no answer: a random one'); assert.equal(G.by, 'b'); send('b', 'nonsense'); assert.equal(S.phase, 'drafted'); assert.equal(new Set(G.got.map(x => x.name)).size, 4); t += 5000; e.tick(); assert.equal(S.phase, 'pick');
  e.S.nye = false; e.cmd({ do: 'end' }, 'tv'); e.cmd({ do: 'start', game: 'trivia' }, 'tv'); e.advance('skip'); assert.ok(!S.g.dr.list.some(x => /2026|Midnight/.test(x.name)), 'no New Year topics in anytime mode');
  for (const id of ['quiz', 'trivia']) for (const n of [2, 5, 12]) for (const o of [{}, { restart: true }, { away: 1 }, { drop: true }, { any: true }]) if (!(n === 2 && o.away)) play(id, n, n * 7, { ...o, opts: { cats: 'all', len: 1 } });
});
test('questions don’t come back until the rest have been asked, across both trivia games and across nights', () => {
  let used = {}; const seen = new Map(), asked = []; let last = 0;
  for (let night = 0; night < 12; night++) { // a new room each night, on the same TV
    const e = new Engine(GAMES, { now: () => 0, rng: rngOf(night), used: JSON.parse(JSON.stringify(used)), room() {}, priv() {} }); e.S.nye = false;
    const names = e.pick('cats', TOPICS.map(t => t.name), 4); names.forEach(n => { const T = TOPICS.find(t => t.name === n); T.levels.forEach(l => { const q = e.pick('qa', l, 1)[0].q; assert.ok(!seen.has(q), q); seen.set(q, night); asked.push(q); }); e.pick('qa', CATS.find(c => c.name === n).qs, 3).forEach(x => { assert.ok(!seen.has(x.q), x.q); seen.set(x.q, night); }); }); used = e.S.used;
  }
  assert.ok(new Set(seen.keys()).size === 12 * 4 * 7); const e = new Engine(GAMES, { now: () => 0, rng: rngOf(1), room() {}, priv() {} }), L = Array.from({ length: 10 }, (_, i) => 'q' + i), first = [...e.pick('x', L, 5), ...e.pick('x', L, 5)]; assert.equal(new Set(first).size, 10); const again = e.pick('x', L, 2); assert.ok(again.every(x => first.slice(0, 5).includes(x)), 'then the ones from longest ago'); assert.equal(e.S.used.x.length, 10); assert.equal(e.pick('x', L, 99).length, 10); assert.ok(JSON.stringify(used).length < 12000);
});

test('everyone writing the real answer goes straight to the reveal', () => {
  let t = 1e12; const e = new Engine(GAMES, { now: () => t, rng: rngOf(3), room() {}, priv() {} }), S = e.S, ids = ['a', 'b', 'c'];
  e.onPlayers(ids.map(id => ({ id, name: id, hb: t }))); e.cmd({ do: 'start', game: 'know' }, 'tv'); e.advance('skip'); assert.equal(S.phase, 'write');
  ids.forEach(id => { S.acts[id] = 'Pizza'; }); e.advance('time'); assert.equal(S.phase, 'reveal'); assert.equal(S.g.knew.length, 2); assert.ok(S.g.opts.every(o => Array.isArray(o.v)));
  e.flush && e.flush();
});

const table = (n, seed = 3, opts) => { const x = { t: 1e12, priv: {} }, docs = Array.from({ length: n }, (_, i) => ({ id: 'abcdefghijkl'[i], name: 'abcdefghijkl'[i] })), e = new Engine(GAMES, { opts, now: () => x.t, rng: rngOf(seed), room: r => { x.room = JSON.parse(JSON.stringify(r)); }, priv: (id, v) => { x.priv[id] = v; } }); e.onPlayers(docs); return { e, S: e.S, x, docs, run: ms => { for (let i = 0; i < ms; i += 100) { x.t += 100; e.tick(); } }, say: (id, v) => { docs.find(d => d.id === id).act = { k: e.S.k, v }; e.onPlayers(docs); }, open: g => { e.cmd({ do: 'start', game: g }, 'tv'); e.advance('skip'); e.flush(); } }; };
test('party prompts are well formed', async () => {
  const [P, M, H, C, E, I] = await Promise.all(['punch', 'majority', 'potato', 'closest', 'emoji', 'impostor'].map(f => import('../js/content/' + f + '.js')));
  for (const m of [P, M, H, C, E]) { const q = [...m.NYE, ...m.ANY].map(x => x.q || x); assert.equal(new Set(q).size, q.length); assert.ok(q.length >= 70); }
  [...P.NYE, ...P.ANY].forEach(x => assert.ok(x.h.length === 3 && x.h.every(h => h && h.length <= 80), x.q)); [...M.NYE, ...M.ANY].forEach(x => assert.ok(x.o.length > 1 && x.o.length < 5 && x.o.every(Boolean), x.q)); [...C.NYE, ...C.ANY].forEach(x => assert.ok(x.a > 0, x.q)); I.TOPICS.forEach(t => assert.ok(t.w.length >= 12 && new Set(t.w).size === t.w.length, t.q));
  const { hit } = await import('../js/games/emoji.js'); [...E.NYE, ...E.ANY].forEach(x => { assert.ok(hit(x.q.toLowerCase(), x), x.q); assert.ok(!hit('banana', x)); }); const say = (t, q) => hit(t, E.ANY.find(x => x.q === q)); assert.ok(say('is it finding nemo', 'Finding Nemo')); assert.ok(say('spiderman', 'Spider-Man')); assert.ok(!say('upside down', 'Up')); assert.ok(!say('the', 'The Lion King'));
});
test('numbers people type', async () => { const { number } = await import('../js/games/closest.js'); for (const [s, n] of [['1,200', 1200], ['$40', 40], ['2.5 million', 2.5e6], ['40k', 40000], ['13.5', 13.5], ['.5', 0.5], ['3 thousand', 3000], ['abc', null], ['', null], ['12 feet', null], ['-4', null]]) assert.equal(number(s), n, s); });
test('Closest Wins pays the nearest, and more for an exact answer', () => {
  const T = table(4); T.open('closest'); const a = T.e.g.qs[0].a; T.say('a', a); T.say('b', a + 1); T.say('c', a - 1); T.say('d', a + 50); T.run(1000); assert.equal(T.S.phase, 'truth'); assert.deepEqual(T.e.g.pts, { a: 200, b: 60, c: 60 });
});
test('Majority Rules pays the biggest group, ties share, and loners get nothing', () => {
  const T = table(5); T.open('majority'); T.e.g.qs[0] = { q: 'x', o: ['p', 'q', 'r'] }; [['a', 0], ['b', 0], ['c', 1], ['d', 1], ['e', 2]].forEach(([id, v]) => T.say(id, v)); T.run(1000); assert.deepEqual(T.e.g.pts, { a: 100, b: 100, c: 100, d: 100 });
  const U = table(3); U.open('majority'); U.e.g.qs[0] = { q: 'x', o: ['p', 'q', 'r'] }; ['a', 'b', 'c'].forEach((id, i) => U.say(id, i)); U.run(1000); assert.deepEqual(U.e.g.pts, {});
});
test('The Impostor: only one phone is left out, and catching, escaping and stealing all score', () => {
  for (const how of ['caught', 'stole', 'escaped']) {
    const T = table(4, 5), { e, S, x } = T; T.open('impostor'); const g = e.g, imp = g.imp, rest = ['a', 'b', 'c', 'd'].filter(id => id !== imp); assert.equal(rest.filter(id => x.priv[id].v.w === g.word).length, 3); assert.deepEqual(x.priv[imp].v, { imp: true }); assert.ok(!JSON.stringify(x.room).includes(g.word) && x.room.pub.imp === null);
    ['a', 'b', 'c', 'd'].forEach(id => T.say(id, 1)); T.run(1000); let n = 0; while (S.phase === 'clue' && n++ < 20) { T.say(g.turns[g.t], 1); T.run(1000); } assert.equal(n, 8); assert.equal(S.phase, 'vote');
    rest.forEach((id, i) => T.say(id, how === 'escaped' && i ? rest[0] : imp)); T.say(imp, rest[0]); T.run(1000);
    if (how === 'escaped') assert.deepEqual(g.pts, { [rest[0]]: 100, [imp]: 200 }); else { assert.equal(S.phase, 'guess'); T.say(imp, how === 'stole' ? g.opts.indexOf(g.word) : g.opts.findIndex(w => w !== g.word)); T.run(1000); assert.equal(g.pts[imp] || 0, how === 'stole' ? 100 : 0); rest.forEach(id => assert.equal(g.pts[id], 100)); }
    assert.equal(S.phase, 'unmask');
  }
  const T = table(4, 6); T.open('impostor'); T.docs.splice(T.docs.findIndex(d => d.id === T.e.g.imp), 1); T.e.onPlayers(T.docs); T.e.advance('skip'); assert.equal(T.S.phase, 'unmask'); assert.ok(T.e.g.gone); assert.deepEqual(T.e.g.pts, {});
});
test('Hot Potato: passing, sending back, hiding the fuse, and people leaving', () => {
  const T = table(4), { e, S, x } = T; T.open('potato'); e.advance('time'); e.flush(); const g = e.g; assert.equal(S.phase, 'hot'); assert.equal(x.room.endsAt, 0); assert.ok(!JSON.stringify(x.room).includes('fuse') && x.room.pub.boom === undefined); g.boom = x.t + 60000; const a = g.at;
  T.say(a, { pass: 0 }); assert.equal(g.at, a, 'too fast'); delete T.docs.find(d => d.id === a).act; S.acts = {}; T.run(1000); T.say(a, { pass: 0 }); const b = g.at; assert.notEqual(b, a); T.say(a, { pass: 0 }); assert.equal(g.at, b, 'an old tap does nothing'); T.say(a, { no: 1 }); assert.equal(g.no.length, 0, 'not your own');
  T.say(b, { no: 1 }); assert.equal(g.at, b); T.say(['a', 'b', 'c', 'd'].find(i => i !== a && i !== b), { no: 1 }); assert.equal(g.at, a, 'sent back'); assert.ok(g.back);
  T.docs.splice(T.docs.findIndex(d => d.id === a), 1); e.onPlayers(T.docs); assert.ok(g.at !== a && S.players[g.at]); const left = g.boom - x.t; e.cmd({ do: 'pause' }, 'tv'); T.run(90000); assert.equal(S.phase, 'hot'); e.cmd({ do: 'resume' }, 'tv'); assert.equal(g.boom - x.t, left); T.run(left + 200); assert.equal(S.phase, 'boom'); assert.equal(g.pts[g.lost], undefined); assert.equal(Object.keys(g.pts).length, 2);
});
test('Emoji Charades: only real emojis show, first right answers score most, and phones are told', () => {
  const T = table(4), { e, S, x } = T; T.open('emoji'); const g = e.g, by = g.by, o = ['a', 'b', 'c', 'd'].filter(i => i !== by); assert.ok(!JSON.stringify(x.room.pub).includes(g.three[1].q)); T.say(by, 1); T.run(1000); assert.equal(S.phase, 'live'); T.say(by, ['🐟', 'hello', '👀']); assert.deepEqual(g.em, ['🐟', '👀']); assert.ok(!JSON.stringify(x.room.pub).includes(g.x.q));
  T.say(o[0], ['zzz']); T.say(o[0], ['zzz', g.x.q]); T.say(o[1], [g.x.q]); assert.deepEqual([g.pts[o[0]], g.pts[o[1]], g.pts[by]], [100, 80, 80]); assert.equal(x.priv[o[0]].v.ok, 100); assert.equal(g.wrong.length, 1); T.say(o[2], [g.x.q]); assert.equal(S.phase, 'told');
});
test('Punchline Party: writers sit out their own vote, the game fills gaps, and the last round counts double', () => {
  const T = table(5), { e, S, x } = T; T.open('punch'); const g = e.g; ['a', 'b', 'c', 'd', 'e'].forEach(id => assert.equal(x.priv[id].v.length, 2)); const quiet = 'a';
  ['b', 'c', 'd', 'e'].forEach(id => T.say(id, Object.fromEntries(x.priv[id].v.map(p => [p.i, 'by ' + id])))); e.advance('skip'); e.flush(); assert.equal(S.phase, 'vote'); assert.equal(g.list.length, 5); assert.equal(g.list.filter(m => m.a.some(a => !a.by)).length, 2); g.list.forEach(m => assert.ok(!m.a.some(a => a.by === quiet)));
  let m = g.list[0], can = x.room.pub.can; assert.ok(m.a.every(a => !can.includes(a.by))); const i = m.a.findIndex(a => a.by); can.forEach(id => T.say(id, i)); T.run(1000); assert.equal(S.phase, 'laugh'); assert.equal(g.pts[m.a[i].by], 400); g.round = 2; e.advance('skip'); m = g.list[1]; can = e.S.phase === 'vote' ? ['a', 'b', 'c', 'd', 'e'].filter(id => !m.a.some(a => a.by === id)) : []; const j = m.a.findIndex(a => a.by), was = g.pts[m.a[j].by] || 0; can.forEach(id => T.say(id, j)); T.run(1000); assert.equal(g.pts[m.a[j].by] - was, 800);
});
test('two players are a team in four of the party games', () => { for (const id of ['punch', 'impostor', 'emoji', 'majority']) { const r = play(id, 2, 21); assert.ok(r.eng.S.result.coop, id); assert.match(r.eng.S.result.title, /^\d+ out of [1-9]\d*$/); assert.equal(r.eng.S.result.rows[0].stars, r.eng.S.result.rows[1].stars); assert.ok(!r.phases.has('board'), id); } });

test('questions are read aloud first: no buzzing and no answering until the clip is over', () => {
  for (const game of ['quiz', 'trivia']) for (const how of ['plays', 'fails', 'never', 'pause']) {
    let t = 1e12, room, said = null; const docs = ['a', 'b', 'c'].map(id => ({ id, name: id })), e = new Engine(GAMES, { now: () => t, rng: rngOf(3), opts: { cats: 'game', voice: 2 }, room: r => { room = JSON.parse(JSON.stringify(r)); }, priv() {}, say: (id, k, cb) => { said = { id, cb }; } }), S = e.S;
    const act = (id, v) => { docs.find(d => d.id === id).act = { k: S.k, v }; e.onPlayers(docs); }, wait = ms => { for (const end = t + ms; t < end;) { t += 100; e.tick(); } };
    e.onPlayers(docs); e.cmd({ do: 'start', game }, 'tv'); e.advance('skip'); e.advance('time'); const ph = game === 'quiz' ? 'buzz' : 'read', k = S.k; assert.equal(S.phase, ph); assert.equal(said.id, id32(game === 'quiz' ? S.g.x.q : S.g.q));
    const shut = why => { e.tick(); assert.equal(S.k, k, why); if (game === 'quiz') { assert.ok(!S.g.live && room.pub.open > t, why); e.games.quiz.input(e, 'a', { t }); assert.ok(!S.g.close || S.g.close > t, why); S.g.buzz = {}; S.g.close = 0; } else assert.ok(room.phase === 'read' && !room.pub.opts, why); };
    wait(1000); shut('loading');
    if (how === 'pause') { e.cmd({ do: 'pause' }, 'tv'); wait(60000); e.cmd({ do: 'resume' }, 'tv'); shut('paused while loading'); }
    if (how === 'never') wait(3200); else said.cb(how === 'fails' ? 0 : 6000);
    if (how === 'plays' || how === 'pause') { wait(3000); shut('halfway'); if (how === 'pause') { e.cmd({ do: 'pause' }, 'tv'); wait(60000); e.cmd({ do: 'resume' }, 'tv'); shut('paused halfway'); } wait(2900); shut('nearly over'); wait(500); }
    else wait(5200);
    if (game === 'quiz') { assert.equal(S.phase, 'buzz'); assert.ok(S.g.live, how); assert.ok(S.endsAt - t > 7000, 'full time to buzz'); act('b', { t }); wait(700); assert.equal(S.phase, 'mode'); assert.equal(S.g.by, 'b'); }
    else { assert.equal(S.phase, 'ask'); assert.equal(room.pub.opts.length, 4); assert.ok(room.dur === 22000 && S.endsAt - t > 16000, 'the clock starts after the question'); }
    const k2 = S.k, end = S.endsAt; assert.equal(said.cb(9000), false); assert.ok(S.k === k2 && S.endsAt === end, 'a late clip changes nothing');
  }
});
test('the other games read their questions first too, and carry on without a clip', () => {
  for (const [game, open, line, secret] of [['closest', 'num', g => g.qs[g.i].q, 'u-none'], ['majority', 'side', g => g.qs[g.i].q, 'o'], ['punch', 'vote', g => g.list[g.i].q, 'o']]) for (const how of ['plays', 'fails', 'never', 'skip', 'off']) {
    let t = 1e12, room, said = null; const docs = ['a', 'b', 'c'].map(id => ({ id, name: id })), e = new Engine(GAMES, { now: () => t, rng: rngOf(5), opts: { voice: how === 'off' ? 0 : 2 }, room: r => { room = JSON.parse(JSON.stringify(r)); }, priv() {}, say: (id, k, cb) => { said = { id, cb }; } }), S = e.S;
    const wait = ms => { for (const end = t + ms; t < end;) { t += 100; e.tick(); } };
    e.onPlayers(docs); e.cmd({ do: 'start', game }, 'tv'); e.advance('skip');
    if (game === 'punch') { assert.equal(S.phase, 'write'); docs.forEach(d => { d.act = { k: S.k, v: { 0: 'x' + d.id, 1: 'y' + d.id, 2: 'z' + d.id } }; }); e.onPlayers(docs); while (S.phase === 'write') wait(100); }
    if (how === 'off') { assert.equal(S.phase, open, game); assert.equal(said, null); continue; }
    assert.equal(S.phase, 'read', game); assert.equal(said.id, id32(line(S.g))); e.flush(); assert.ok(room.pub.q && !room.pub[secret], 'no choices yet'); assert.equal(e.waiting(), null);
    if (how === 'plays') { said.cb(3000); wait(2900); assert.equal(S.phase, 'read'); wait(500); } else if (how === 'fails') { said.cb(0); } else if (how === 'skip') e.advance('skip'); else { wait(3000); assert.equal(S.phase, 'read'); wait(1300); }
    assert.equal(S.phase, open, game + ' ' + how); assert.ok(S.endsAt - t > 20000, 'a full clock'); if (how === 'skip') assert.equal(said.cb(3000), false);
  }
});
test('announcements: each game, Hot Potato’s category, and the awards in order', () => {
  const run = (stars, final, voice = 2) => { let t = 1e12; const heard = [], ids = Object.keys(stars), docs = ids.map(id => ({ id, name: id })), e = new Engine(GAMES, { now: () => t, rng: rngOf(3), opts: { voice }, room() {}, priv() {}, say() {}, call: id => heard.push({ id, t, n: e.S.cer ? e.S.cer.n : 0 }) }); e.onPlayers(docs); Object.assign(e.S.stars, stars);
    return { e, heard, docs, wait: ms => { for (const end = t + ms; t < end;) { t += 100; docs.forEach(d => { d.hb = t; }); e.tick(); } }, lines: () => heard.map(x => VOICE.find(l => id32(l) === x.id)) }; };
  const awards = (stars, final) => { const r = run(stars, final); r.e.crown(final); r.wait(40000); assert.equal(r.e.S.cer.n, Object.keys(stars).length); return r.lines(); };
  assert.deepEqual(awards({ a: 5, b: 4, c: 3, d: 2, e: 1 }, true), [SAY.AWARDS, SAY.THIRD, SAY.SECOND, SAY.CHAMPION]); assert.deepEqual(awards({ a: 5, b: 4 }, false), [SAY.AWARDS, SAY.SECOND, SAY.WINNER]);
  assert.deepEqual(awards({ a: 5, b: 5, c: 1 }, false), [SAY.AWARDS, SAY.THIRD, SAY.WINNERS]); assert.deepEqual(awards({ a: 5, b: 4, c: 4, d: 1 }, false), [SAY.AWARDS, SAY.SECOND, SAY.WINNER]);
  const p = run({ a: 0, b: 0, c: 0 }); p.e.cmd({ do: 'start', game: 'potato' }, 'tv'); p.e.advance('skip'); assert.deepEqual(p.lines(), [SAY.intro('Hot Potato'), p.e.g.cats[0]]);
  const off = run({ a: 0, b: 0 }, false, 0); off.e.cmd({ do: 'start', game: 'potato' }, 'tv'); off.e.advance('skip'); off.e.crown(false); off.wait(20000); assert.deepEqual(off.heard, []);
});
test('everything the voice says has a clip, and there are no strays', () => {
  const ids = new Set(VOICE.map(x => id32(x))), files = readdirSync(new URL('../voice/', import.meta.url)); assert.equal(ids.size, VOICE.length, 'no two lines share an id');
  assert.deepEqual(files.filter(f => !ids.has(f.replace('.ogg', ''))), []); assert.deepEqual([...ids].filter(i => !files.includes(i + '.ogg')), []);
});
