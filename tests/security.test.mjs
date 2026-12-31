// What a tampered phone, room or link could send. None of it may crash the TV, take it over or put code on a page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/engine.js';
import { GAMES } from '../js/games/index.js';
import { unpack, defang, nth, esc } from '../js/util.js';
import { drawing } from '../js/draw.js';

const doc = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)]));
const person = (id, x) => unpack(id, doc({ name: id, emoji: 'x', hb: 1, ...x }));
function tv(seed = 1) {
  const h = { t: 1e12, exited: false, kicked: [] }; let s = seed;
  h.eng = new Engine(GAMES, { opts: {}, now: () => h.t, rng: () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, room: v => { h.room = JSON.parse(JSON.stringify(v)); }, priv() {}, kick: id => h.kicked.push(id), exit: () => { h.exited = true; } });
  return h;
}

test('a phone can’t claim another id, so it can’t act as the TV or the host', () => {
  for (const id of ['tv', 'A', '"><img src=x onerror=alert(1)>']) for (const cmd of [{ do: 'exit' }, { do: 'kick', pid: 'B' }]) {
    const h = tv(), a = person('A'), b = person('B'); h.eng.onPlayers([a, b]);
    const bad = person('C', { id, cmd: { ...cmd, id: 'x' } }); assert.equal(bad.id, 'C');
    h.eng.onPlayers([a, b, bad]); assert.equal(h.exited, false); assert.deepEqual(h.kicked, []); assert.deepEqual(h.room.players.map(p => p.id), ['A', 'B', 'C']);
  }
});
test('the host’s own phone still has its controls', () => {
  const h = tv(), b = person('B'); h.eng.onPlayers([person('A'), b]); h.eng.onPlayers([person('A', { cmd: { do: 'exit', id: 'x' } }), b]); assert.equal(h.exited, true);
});
test('malformed documents are ignored, and good ones come through unchanged', () => {
  assert.deepEqual(unpack('A', { name: 'not json', emoji: 5, act: '[', cmd: 'null', hb: '"x"', other: '1' }), { id: 'A' });
  assert.deepEqual(unpack('A', { name: '{"toString":1}' }), { id: 'A' });
  const good = { name: 'Al "<3"', emoji: '🦊', hb: 5, hidden: false, act: { k: 3, v: ['a', { p: [1, 2] }] }, cmd: { do: 'go', k: 1, id: 'q' } };
  assert.deepEqual(unpack('A', doc(good)), { ...good, id: 'A' });
});
test('only real games can be started', () => {
  const h = tv(), b = person('B'); h.eng.onPlayers([person('A'), b]);
  ['constructor', '__proto__', 'toString', 'nope'].forEach((game, i) => { h.eng.onPlayers([person('A', { cmd: { do: 'start', game, id: 'x' + i } }), b]); assert.equal(h.eng.S.game, null); });
});
test('rooms and links can’t put code on a page', () => {
  const v = defang({ '<b>': 1, note: { icon: '<img src=x onerror=alert(1)>', n: 3 }, l: ['" onclick="x', true, null] }), s = JSON.stringify(Object.values(v).concat(Object.keys(v)).flat());
  assert.ok(!s.includes('<')); assert.equal(v.l[0], '” onclick=”x'); assert.equal(v.note.n, 3); assert.equal(v.l[1], true); assert.equal(v.l[2], null); assert.equal(defang(null), null); assert.equal(defang(undefined), undefined);
});
test('categories that phones send back survive the clean-up', () => { for (const g of GAMES) assert.equal(defang(g.id), g.id); });
test('positions must be real positions', () => { assert.equal(nth(['a'], 0), 'a'); for (const i of ['map', '0', -1, 5, null, undefined, 0.5, {}]) assert.equal(nth(['a'], i), undefined); });
test('broken drawings don’t break the page', () => {
  for (const d of [null, 'x', 5, {}, [null], [{}], [{ p: 'x' }], [{ p: [] }], [{ c: 'map', w: '"><script>', p: ['"><script>', {}] }]]) assert.ok(!drawing(d, 'self').includes('script'));
  assert.ok(drawing([{ c: 1, w: 5, p: [1, 2, 30, 40] }]).includes('points="1 2 30 40"'));
});

const X = '<img src=x onerror=alert(1)>';
const JUNK = [null, 0, -1, 1e308, 'map', 'constructor', X, '', true, [], {}, [null], [{}], [[[]]], [X], ['map', { a: 1 }], { v: 'map', ms: X, t: X, a: 'x' }, { tries: [null, {}, X, 'map'] }, { tries: 5 }, { c: 'map', r: 'map' }, { pass: X, no: X }, { t: {}, a: 0 }, { toString: 1, valueOf: 1 }, [{ toString: 1 }], { room: { toString: 1 }, world: X, bold: [] }, { 0: { toString: 1 }, 1: X, 2: [null] }, [{ c: 1, w: 5 }], [{ c: 0, w: 5, p: [X, null] }]];
for (const G of GAMES) for (const n of [2, 3, 5]) test(G.id + ' survives junk from every phone, ' + n + ' players', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const h = tv(seed * 7919), { eng } = h, ids = Array.from({ length: n }, (_, i) => 'p' + i); let r = seed, turn = 0; const acts = {};
    const roll = m => (r = (r * 48271 + 11) % 2147483647) % m;
    const send = cmd => eng.onPlayers(ids.map((id, i) => person(id, { name: X + i, act: acts[id] || null, ...(cmd && !i ? { cmd } : {}) })));
    send(); send({ id: 'go', do: 'start', game: G.id }); assert.equal(eng.S.game, G.id); const t0 = h.t;
    while (eng.S.phase !== 'over') {
      assert.ok(h.t - t0 < 60 * 60e3, 'stuck in ' + eng.S.phase); h.t += 400;
      if (turn++ % 4 === 0) { ids.forEach(id => { if (roll(3)) acts[id] = { k: eng.S.k, v: JUNK[roll(JUNK.length)] }; }); send(); }
      eng.tick();
      if (eng.S.phase !== 'over' && eng.S.phase !== 'intro' && eng.S.phase !== 'board') assert.ok(!G.tv(eng).includes('<img'), 'unescaped on the TV in ' + eng.S.phase);
    }
  }
});
