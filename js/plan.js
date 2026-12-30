// The game night planner: which games, in which order. Used on the start screen before a room opens, and in the TV's menu during the night.
import { esc } from './util.js';
import { GAMES } from './games/index.js';
export const MAX = 13, SUGGESTED = ['countdown', 'trivia', 'punch', 'know', 'potato', 'impostor', 'quiz', 'predict'], KEY = 'gn_plan';
const by = Object.fromEntries(GAMES.map(g => [g.id, g])); let uid = 1;
const items = ids => ids.filter(g => by[g]).slice(0, MAX).map(g => ({ u: uid++, g }));
export const make = ids => ({ list: items(ids || []) });
export const ids = st => st.list.map(x => x.g);
export const load = () => { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a.filter(g => by[g]).slice(0, MAX) : []; } catch (e) { return []; } };
export const save = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { console.warn(e); } };
export const length = a => { const m = a.reduce((n, g) => n + by[g].mins, 0), h = Math.floor(m / 60); return (h ? h + ' h ' : '') + (m % 60 || !h ? m % 60 + ' min' : '').trim(); };
/** o: { nye, done: [game ids already played], buttons } */
export function html(st, o) {
  const name = g => esc(o.nye ? g.nyeName : g.name), done = o.done || [], n = done.length, all = [...done, ...ids(st)], full = all.length >= MAX, b = (id, l, x) => '<button class="tbtn" data-nav="pl:' + id + '"' + (x || '') + '>' + l + '</button>';
  return '<div class="plan' + (all.length > 10 ? ' many' : '') + '"><section><h3>Add games</h3><div class="padds">' + GAMES.map((g, i) => '<button class="padd" data-nav="pl:add:' + g.id + '"' + (i ? '' : ' data-first') + (full ? ' disabled' : '') + '><i>' + g.icon + '</i><span>' + name(g) + '</span><b>' + (all.filter(x => x === g.id).length ? '✓' : '＋') + '</b></button>').join('') + '</div></section><section><h3>Your line-up<small>' + (all.length ? all.length + (all.length === 1 ? ' game' : ' games') + ' · about ' + length(all) : '') + '</small></h3><div class="plrows">' +
    done.map((g, i) => '<div class="plrow done"><b>' + (i + 1) + '</b><i>' + by[g].icon + '</i><span>' + name(by[g]) + '</span><small>Played ✓</small></div>').join('') +
    st.list.map((x, i) => '<div class="plrow" data-u="' + x.u + '"><b>' + (n + i + 1) + '</b><i>' + by[x.g].icon + '</i><span>' + name(by[x.g]) + '</span><button data-nav="pl:up:' + x.u + '" aria-label="Move earlier"' + (i ? '' : ' class="off"') + '>▲</button><button data-nav="pl:dn:' + x.u + '" aria-label="Move later"' + (i < st.list.length - 1 ? '' : ' class="off"') + '>▼</button><button data-nav="pl:rm:' + x.u + '" aria-label="Remove">✕</button></div>').join('') +
    (all.length ? '' : '<p class="plempty">Pick games on the left, or start from the suggested night.</p>') + '</div></section></div><div class="acts">' + o.buttons.map(([id, l, x]) => b(id, l, x)).join('') + b('suggest', '✨ Suggested') + b('shuffle', '🔀 Shuffle', st.list.length > 1 ? '' : ' disabled') + b('clear', 'Clear', st.list.length ? '' : ' disabled') + '</div>';
}
/** Changes the line-up. Returns the button to select next, or null if this wasn't an editing button. */
export function act(st, id, played = 0) {
  const [, a, x] = id.split(':'), L = st.list, i = L.findIndex(y => y.u === +x);
  if (a === 'add') { if (L.length + played < MAX) L.push(...items([x])); return L.length + played < MAX ? id : 'pl:go'; }
  if (a === 'up' || a === 'dn') { const j = i + (a === 'up' ? -1 : 1); if (i >= 0 && j >= 0 && j < L.length) [L[i], L[j]] = [L[j], L[i]]; return id; }
  if (a === 'rm') { if (i >= 0) L.splice(i, 1); const y = L[Math.min(i, L.length - 1)]; return y ? 'pl:rm:' + y.u : 'pl:add:' + GAMES[0].id; }
  if (a === 'suggest') { st.list = items(SUGGESTED).slice(0, MAX - played); return 'pl:go'; }
  if (a === 'shuffle') { for (let k = L.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [L[k], L[j]] = [L[j], L[k]]; } return id; }
  if (a === 'clear') { st.list = []; return 'pl:add:' + GAMES[0].id; }
  return null;
}
/** Redraws, then slides each row from where it was to where it is now. */
export function slide(root, redraw) {
  const at = () => new Map([...root.querySelectorAll('.plrow[data-u]')].map(e => [e.dataset.u, e])), top = e => e.offsetTop, was = new Map([...at()].map(([u, e]) => [u, top(e)])); redraw();
  at().forEach((e, u) => { const d = was.has(u) ? was.get(u) - top(e) : null; if (d === null) e.animate([{ opacity: 0, transform: 'translateX(-120px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.2)' }); else if (d) e.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.1)' }); });
}
