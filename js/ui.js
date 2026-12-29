// Bits of HTML shared by the games.
import { esc } from './util.js';
export const face = (c, id, cls) => { const p = c.S.players[id]; return p ? '<span class="face ' + (cls || '') + '" style="--c:' + p.color + '"><i>' + esc(p.emoji) + '</i>' + esc(p.name) + '</span>' : ''; };
/** Who's answered so far (on the TV). */
export const waitRow = (c, ids) => '<div class="waitrow">' + ids.filter(id => c.S.players[id]).map(id => face(c, id, c.acts[id] !== undefined ? 'in' : 'out')).join('') + '</div>';
/** Running scores (on the TV). */
export const scoreRow = c => '<div class="scorerow">' + c.ps().sort((a, b) => (c.g.pts[b] || 0) - (c.g.pts[a] || 0)).slice(0, 8).map(id => face(c, id) + '<b data-p="' + id + '">' + (c.g.pts[id] || 0) + '</b>').join('') + '</div>';
export const big = (kicker, head, sub) => '<div class="big">' + (kicker ? '<p class="kick">' + kicker + '</p>' : '') + '<h2>' + head + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>';
export const wait = (icon, head, sub) => '<div class="wait"><div class="ic">' + icon + '</div><h2>' + head + '</h2><p>' + (sub || '') + '</p></div>';
