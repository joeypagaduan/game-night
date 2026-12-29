// Bits of HTML shared by the games.
import { esc } from './util.js';
export const face = (c, id, cls) => { const p = c.S.players[id]; return p ? '<span class="face ' + (cls || '') + (c.S.away[id] ? ' zzz' : '') + '" style="--c:' + p.color + '"><i>' + esc(p.emoji) + '</i>' + esc(p.name) + '</span>' : ''; };
/** Who's answered so far (on the TV). */
export const waitRow = (c, ids, words = ['Thinking…', 'Locked in']) => '<div class="waitrow">' + ids.filter(id => c.S.players[id]).map(id => {
  const on = c.acts[id] !== undefined; return '<div class="lock ' + (on ? 'in' : c.S.away[id] ? 'gone' : 'out') + '">' + face(c, id) + '<small>' + (on ? '🔒 ' + words[1] : c.S.away[id] ? '💤 Away' : words[0]) + '</small></div>';
}).join('') + '</div>';
/** Running scores (on the TV). */
export const scoreRow = c => '<div class="scorerow">' + c.ps().sort((a, b) => (c.g.pts[b] || 0) - (c.g.pts[a] || 0)).slice(0, 8).map(id => face(c, id) + '<b data-p="' + id + '">' + (c.g.pts[id] || 0) + '</b>').join('') + '</div>';
/** Normal / Fast, shown during every review on the TV and the host's phone. The gold pill slides between them. */
export const speed = (v, attr, tag = '') => '<div class="speed ' + (v === 'fast' ? 'fast' : '') + '" ' + tag + '><span class="pill"></span><button type="button" ' + attr + '="r-normal" aria-pressed="' + (v !== 'fast') + '"><i>▶</i> Normal</button><button type="button" ' + attr + '="r-fast" aria-pressed="' + (v === 'fast') + '"><i>⏩</i> Fast</button></div>';
export const big = (kicker, head, sub) => '<div class="big">' + (kicker ? '<p class="kick">' + kicker + '</p>' : '') + '<h2>' + head + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>';
export const wait = (icon, head, sub) => '<div class="wait"><div class="ic">' + icon + '</div><h2>' + head + '</h2><p>' + (sub || '') + '</p></div>';
