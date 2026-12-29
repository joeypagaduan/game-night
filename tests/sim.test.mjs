// Plays every game start to finish with pretend players and a pretend clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/engine.js';
import { GAMES } from '../js/games/index.js';
import { CATS } from '../js/content/trivia.js';
import { code, wires, symbols } from '../js/games/heist.js';

const rngOf = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function bot(p, rng, eng) { // what a phone would send
  const pick = a => a[Math.floor(rng() * a.length)], b = p.pub, v = p.priv, ph = p.phase;
  switch (p.game) {
    case 'countdown': return ph === 'run' && p.now > b.t0 + b.dark * 1000 + 500 + rng() * 9000 ? { t: p.now } : undefined;
    case 'know': return ph === 'write' ? 'Thing ' + Math.floor(rng() * 9) : ph === 'pick' ? Math.floor(rng() * 4) : ph === 'vote' && b.hot !== p.id && !(v && v.knew) ? pick(b.opts.map((_, i) => i).filter(i => !v || v.own !== i)) : undefined;
    case 'doodle': return ph === 'draw' && v ? [{ c: 1, w: 5, p: [1, 2, 30, 40] }] : ph === 'guess' && v ? 'guess' : ph === 'fav' ? 0 : ph === 'live' ? (b.drawer === p.id ? [{ c: 0, w: 5, p: [1, 1] }] : ['nope', rng() < 0.7 ? eng.g.word : 'zzz']) : undefined;
    case 'trivia': return ph === 'cat' && b.picker === p.id ? pick(b.cats).i : ph === 'ask' ? { v: Math.floor(rng() * 4), ms: rng() * 9000 } : undefined;
    case 'predict': return ph === 'write' ? { room: 'A', world: 'B' + p.id, bold: '' } : ph === 'show' && b.by !== p.id ? +(rng() < 0.5) : undefined;
    case 'heist': {
      if (ph !== 'lock') return; const g = eng.g;
      if (b.t === 'press') return { a: b.att, t: p.now };
      if (b.t === 'dials') return Object.fromEntries(v.mine.map(n => [n, g.x.find(d => d.n === n).v]));
      return b.op === p.id ? { tries: [b.t === 'wires' ? (g.x.ans + 1) % 5 : 'wrong', g.x.ans] } : undefined;
    }
  }
}
function play(id, n, seed, o = {}) {
  let t = 1e12, room, eng, tick = 0; const priv = {}, rng = rngOf(seed), docs = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, emoji: 'x' })), phases = new Set(); let writes = 0;
  const io = { opts: o.opts, now: () => t, rng, room: r => { room = JSON.parse(JSON.stringify(r)); writes++; assert.ok(JSON.stringify(r).length < 9e5); }, priv: (p, v) => { priv[p] = JSON.parse(JSON.stringify(v)); }, midnight: o.midnight ? t + o.midnight : 0, capsule: (v, cb) => cb('CAP'), save: () => {}, draw: () => { const S = eng.S; if (S.game && !['intro', 'over'].includes(S.phase)) { const h = eng.games[S.game].tv(eng); assert.ok(!/undefined|NaN|\[object/.test(h), h); } } };
  eng = new Engine(GAMES, io); eng.onPlayers(docs); if (o.any) eng.S.nye = false; docs[0].cmd = { id: 'a', do: 'start', game: id }; eng.onPlayers(docs); assert.equal(eng.S.game, id);
  const t0 = t;
  while (eng.S.phase !== 'over') {
    assert.ok(t - t0 < 45 * 60e3, id + ' never ends'); t += 150; phases.add(room.phase);
    if (o.restart && rng() < 0.01 && eng.S.savedAt) { eng = new Engine(GAMES, io, JSON.parse(JSON.stringify(eng.S))); }
    if (!['intro', 'over'].includes(room.phase) && !room.frozen) docs.forEach((d, i) => {
      if (o.away && i >= n - o.away) return; if (d.hidden) return; const pv = priv[d.id];
      if (d.act && d.act.k === room.k && !(room.pub.t === 'press' && d.act.v.a !== room.pub.att)) return; if (rng() > 0.05) return;
      const p = { game: room.game, id: d.id, phase: room.phase, pub: room.pub, priv: pv && pv.k === room.k ? pv.v : null, now: t };
      const v = bot(p, rng, eng); if (v !== undefined) { d.act = { k: room.k, v }; }
      const h = eng.games[room.game].phone({ ...p, acted: undefined, name: x => x }); assert.ok(!/undefined|NaN|\[object/.test(h), h);
    });
    if (o.drop) docs.forEach((d, i) => { if (i === n - 1) { d.hb = 1; d.hidden = (t - t0) > 30000 && (t - t0) < 90000; } });
    eng.onPlayers(docs); eng.tick();
  }
  assert.equal(eng.S.result.rows.length, n);
  return { eng, mins: (t - t0) / 60e3, phases, writes };
}
for (const g of GAMES) for (const n of [2, 3, 4, 5, 8, 12]) test(g.id + ' with ' + n, () => { let m = 0; for (let s = 0; s < 6; s++) { const r = play(g.id, n, s * 97 + n); m = Math.max(m, r.mins); } console.log(g.id, n, 'players, up to', m.toFixed(1), 'min with quick bots'); });
for (const g of GAMES) { test(g.id + ' survives TV reloads', () => play(g.id, 5, 7, { restart: true })); test(g.id + ' carries on when someone leaves their phone', () => play(g.id, 4, 11, { away: 1 })); test(g.id + ' pauses for midnight', () => { const r = play(g.id, 3, 5, { midnight: 60000 }); assert.ok(r.eng.S.midDone); }); }
test('every safe has exactly one code, and few enough clues', () => { for (let s = 0; s < 150; s++) { const c = new Engine(GAMES, { now: () => 0, rng: rngOf(s) }), x = code(c, 3); assert.equal(x.left, 1); assert.ok(x.clues.length <= 9, String(x.clues.length)); } });
test('wires and symbols are solvable', () => { for (let s = 0; s < 200; s++) { const c = new Engine(GAMES, { now: () => 0, rng: rngOf(s) }); assert.ok(wires(c).ans in [0, 1, 2, 3, 4]); const y = symbols(c, 5); assert.equal(y.cols.filter(k => y.four.every(f => k.includes(f))).length, 1); } });
test('trivia is well formed', () => CATS.forEach(k => { assert.ok(k.qs.length >= 6); k.qs.forEach(q => { assert.equal(new Set(q.o).size, 4, q.q); }); }));

for (const g of GAMES) {
  for (const len of [0, 2]) for (const nye of [true, false]) test(g.id + ' length ' + len + (nye ? '' : ' without New Year'), () => { for (const n of [2, 3, 5]) play(g.id, n, n + len, { opts: { len, pace: len ? 1.5 : 0.7 }, any: !nye }); });
  test(g.id + ' works around a phone that drops out and comes back', () => { for (const n of [2, 3, 5]) play(g.id, n, n * 3, { drop: true }); });
}
test('only the TV can end a game, reset or change the mode; phones have to ask', () => {
  let room, t = 1e12; const ev = [], docs = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], e = new Engine(GAMES, { now: () => t, room: r => { room = r; }, priv() {}, event: x => ev.push(x), kick: id => { docs.splice(docs.findIndex(d => d.id === id), 1); } });
  let n = 0; const say = (i, m) => { docs[i].cmd = { id: 'c' + n++, k: e.S.k, ...m }; e.onPlayers(docs); }, tv = m => { e.cmd({ k: e.S.k, ...m }, 'tv'); e.flush(); };
  e.onPlayers(docs); say(0, { do: 'nye', on: false }); assert.equal(e.S.nye, true); say(0, { do: 'reset' });
  say(0, { do: 'start', game: 'trivia' }); say(1, { do: 'end' }); assert.equal(e.S.game, 'trivia'); assert.equal(room.ask.pid, 'b'); assert.ok(room.frozen);
  say(0, { do: 'skip' }); say(0, { do: 'resume' }); assert.ok(room.frozen); const left = e.S.endsAt - t; t += 60000; e.tick(); tv({ do: 'answer', yes: false }); assert.equal(e.S.game, 'trivia'); assert.equal(room.frozen, 0); assert.equal(e.S.endsAt - t, left);
  say(1, { do: 'end' }); say(1, { do: 'nvm' }); assert.equal(room.ask, null); say(1, { do: 'end' }); tv({ do: 'answer', yes: true }); assert.equal(room.phase, 'lobby'); assert.match(room.note.text, /agreed/); assert.equal(room.frozen, 0);
  say(0, { do: 'kick', pid: 'b' }); assert.equal(docs.length, 2); tv({ do: 'answer', yes: true }); e.onPlayers(docs); assert.equal(docs.length, 1); assert.ok(ev.includes('removed'));
  e.S.stars.a = 5; tv({ do: 'reset' }); assert.deepEqual(e.S.stars, {}); assert.match(room.note.text, /reset/);
});
