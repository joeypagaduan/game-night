import { esc } from '../util.js';
import { face, waitRow, big, wait } from '../ui.js';
import { mix } from '../content/lines.js';
import { team, early } from './team.js';
import * as C from '../content/majority.js';
const L = 'ABCD', total = c => [6, 10, 15][c.opt('len', 1)];
function ask(c) { const g = c.g; c.admit(); if (c.ps().length > 2) g.co = false; if (g.i + 1 >= g.qs.length) return g.co ? team(c, g.hits, g.max) : c.finish(); g.i++; if (!c.read(g.qs[g.i].q)) choose(c); }
const choose = c => c.go('side', 25);
export default {
  id: 'majority', name: 'Majority Rules', nyeName: 'Majority Rules', icon: '🐑', blurb: 'Pick what everyone else will pick', mins: 6,
  how: ['The TV asks something silly, like “Is a hot dog a sandwich?”', 'Don’t pick what you think. Pick what you think most people here will pick.', 'Everyone in the biggest group scores 100.'],
  how2: ['The TV asks something silly, like “Is a hot dog a sandwich?”', 'Without talking, try to pick the same answer.', 'You’re a team: match as often as you can.'],
  reviews: ['herd'], boards: ['herd'], late: ['herd'], last: c => c.g.co || c.g.i >= c.g.qs.length - 1, early, cheers: ['With the crowd!', 'Majority!', 'Great minds!', 'You read the room!'],
  cheer: c => { const n = Object.keys(c.g.win).length; return !n ? '' : c.g.co ? 'A match!' : n >= c.ps().length ? 'Everyone agrees!' : 'With the crowd!'; },
  start(c) { const g = c.g; g.qs = mix(c, 'majority', C.NYE, C.ANY, total(c)); g.i = -1; g.hits = g.max = 0; g.co = c.ps().length === 2; c.soon(g.qs); ask(c); },
  wait(c) { return c.phase === 'side' ? c.ps() : null; },
  next(c) {
    const g = c.g; if (c.phase === 'herd') return ask(c); if (c.phase === 'read') return choose(c);
    const x = g.qs[g.i]; g.v = x.o.map((_, i) => c.ps().filter(id => c.acts[id] === i)); const top = Math.max(...g.v.map(v => v.length)); g.top = top > 1 ? top : 0; g.win = {};
    if (g.top) g.v.forEach(v => { if (v.length === top) v.forEach(id => { c.add(id, 100); g.win[id] = 100; }); }); if (g.co) { g.max++; if (g.top) g.hits++; }
    c.sfx('reveal', !g.top); c.go('herd', 7);
  },
  view(c) { const g = c.g, x = g.qs[g.i]; return { pub: c.phase === 'read' ? { q: x.q } : c.phase === 'side' ? { q: x.q, o: x.o } : { v: g.v } }; },
  tv(c) {
    const g = c.g, x = g.qs[g.i], k = (g.i + 1) + ' of ' + g.qs.length;
    if (c.phase === 'read') return big(k, esc(x.q)) + '<div class="qlight">🔊 Listen…</div>';
    if (c.phase === 'side') return big(k, esc(x.q), g.co ? 'Pick the same one. No talking!' : 'Pick what most people will pick.') + '<div class="opts">' + x.o.map((o, i) => '<div class="opt"><b>' + L[i] + '</b><span>' + esc(o) + '</span></div>').join('') + '</div>' + waitRow(c, c.ps(), ['Deciding…', 'Locked in']);
    const n = Math.max(1, ...g.v.map(v => v.length));
    return big(k, esc(x.q), g.top ? '' : 'No two of you agree!') + '<div class="herd">' + x.o.map((o, i) => '<div class="hb' + (g.top && g.v[i].length === g.top ? ' won' : '') + '" style="--i:' + i + ';--w:' + (g.v[i].length / n).toFixed(3) + '"><div class="fill"></div><span>' + esc(o) + '</span><div>' + g.v[i].map(id => face(c, id)).join('') + '</div><b>' + g.v[i].length + '</b></div>').join('') + '</div>';
  },
  phone(p) {
    const b = p.pub;
    if (p.phase === 'herd') { const v = b.v.find(x => x.includes(p.id)); return !v ? wait('😴', 'You didn’t pick') : wait(v.length < 2 ? '🐺' : '🐑', v.length < 2 ? 'Lone wolf!' : 'Smaller herd', v.length < 2 ? 'Nobody else picked that.' : 'More people went the other way.'); }
    if (p.phase === 'read') return '<p class="q">' + esc(b.q) + '</p>' + wait('🔊', 'Listen…', 'The choices come up when the question is finished.');
    if (p.acted !== undefined) return wait('🔒', 'Locked in', 'Waiting for the others.');
    return '<p class="q">' + esc(b.q) + '</p><p class="hint">Which will most people pick?</p><div class="stack">' + b.o.map((o, i) => '<button class="btn alt" data-v="' + i + '"><b>' + L[i] + '</b>' + esc(o) + '</button>').join('') + '</div>';
  },
  bind(el, p) { el.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => p.send(+b.dataset.v); }); }
};
