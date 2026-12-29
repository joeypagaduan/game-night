// Bits of HTML shared by the games.
import { esc } from './util.js';
export const face = (c, id, cls) => { const p = c.S.players[id]; return p ? '<span class="face ' + (cls || '') + (c.S.away[id] ? ' zzz' : '') + '" style="--c:' + p.color + '"><i>' + esc(p.emoji) + '</i>' + esc(p.name) + '</span>' : ''; };
/** Who's answered so far (on the TV). */
export const waitRow = (c, ids, words = ['Thinking…', 'Locked in']) => '<div class="waitrow">' + ids.filter(id => c.S.players[id]).map(id => {
  const on = c.acts[id] !== undefined; return '<div class="lock ' + (on ? 'in' : c.S.away[id] ? 'gone' : 'out') + '">' + face(c, id) + '<small>' + (on ? '🔒 ' + words[1] : c.S.away[id] ? '💤 Away' : words[0]) + '</small></div>';
}).join('') + '</div>';
/** Running scores (on the TV). */
/** Places gained or lost, beside a name. Nothing the first time, when nobody had a place yet. */
export const moved = (r, first) => { const d = r.from - r.place; return d && !first ? '<i class="mv ' + (d > 0 ? 'up">▲' : 'down">▼') + Math.abs(d) + '</i>' : ''; };
export const scoreRow = c => { const { rows, first } = c.ranked(); return '<div class="scorerow">' + rows.slice(0, 8).map(r => '<span class="sc" data-was="' + r.was + '" data-mv="' + (first ? 0 : r.from - r.place) + '">' + face(c, r.id) + moved(r, first) + '<b data-p="' + r.id + '" data-from="' + r.was + '">' + r.pts + '</b></span>').join('') + '</div>'; };
/** Normal / Fast, shown during every review on the TV and the host's phone. The gold pill slides between them. */
export const speed = (v, attr, tag = '') => '<div class="speed ' + (v === 'fast' ? 'fast' : '') + '" ' + tag + '><span class="pill"></span><button type="button" ' + attr + '="r-normal" aria-pressed="' + (v !== 'fast') + '"><i>▶</i> Normal</button><button type="button" ' + attr + '="r-fast" aria-pressed="' + (v === 'fast') + '"><i>⏩</i> Fast</button></div>';
export const big = (kicker, head, sub) => '<div class="big">' + (kicker ? '<p class="kick">' + kicker + '</p>' : '') + '<h2>' + head + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>';
export const wait = (icon, head, sub) => '<div class="wait"><div class="ic">' + icon + '</div><h2>' + head + '</h2><p>' + (sub || '') + '</p></div>';
