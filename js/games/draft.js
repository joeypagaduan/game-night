// "Players choose the categories": before a trivia game, everyone adds a category to the pool, in the order they joined.
// Used by Buzz In! and Trivia Showdown. The phases are 'draft' (one per pick) and 'drafted' (a look at the whole pool).
import { esc } from '../util.js';
import { face, big, wait } from '../ui.js';

/** Whose turn it is: whoever has picked least, and joined first. Null once everyone's had a turn and there are enough. */
function turn(c) {
  const d = c.g.dr, on = c.on(), n = id => d.got.filter(x => x.by === id).length, ids = c.ids().filter(id => on.includes(id)), low = Math.min(...ids.map(n));
  return d.got.length >= d.list.length || (low > 0 && d.got.length >= d.need) ? null : ids.find(id => n(id) === low) || null;
}
function step(c) { c.admit(); const d = c.g.dr; d.by = turn(c); if (d.by) c.go('draft', 25); else { c.go('drafted', 4); c.sfx('board'); } }
export const draft = {
  /** list: [{ name, icon }]; need: how many categories the game has room for. False if the host has this turned off. */
  start(c, list, need) { if (c.opt('cats', 'game') !== 'all') return false; c.g.dr = { list: list.map(({ name, icon }) => ({ name, icon })), need: Math.min(need, list.length), got: [], by: null }; step(c); return true; },
  on: c => c.phase === 'draft' || c.phase === 'drafted',
  wait: c => c.phase === 'draft' ? [c.g.dr.by] : null,
  /** Moves on. Returns the names picked once it's over. */
  next(c) {
    const d = c.g.dr; if (c.phase === 'drafted') return d.got.map(x => x.name);
    if (c.S.players[d.by]) { // no answer, or "Surprise me": something nobody has had lately
      const free = d.list.filter(x => !d.got.some(y => y.name === x.name)), v = c.acts[d.by], name = free.some(x => x.name === v) ? v : c.pick('cats', free.map(x => x.name), 1)[0], x = free.find(x => x.name === name);
      d.got.push({ ...x, by: d.by });
    }
    step(c); return null;
  },
  view(c) { const d = c.g.dr; return { pub: { by: d.by, got: d.got.map(x => ({ name: x.name, by: x.by })), list: c.phase === 'draft' ? d.list : [] } }; },
  tv(c) {
    const d = c.g.dr, over = c.phase === 'drafted', left = over ? 0 : Math.max(d.need, c.on().length) - d.got.length;
    return big('Building the category pool', over ? 'Here’s what you’ll play!' : face(c, d.by) + ' adds a category', over ? '' : 'Choose on your phone. There are ' + d.list.length + ' to pick from.') +
      '<div class="pool' + (d.got.length + left > 8 ? ' many' : '') + '">' + d.got.map((x, i) => '<div class="pc' + (i === d.got.length - 1 && !over ? ' new' : '') + '" style="--i:' + i + '"><i>' + x.icon + '</i><b>' + esc(x.name) + '</b>' + face(c, x.by) + '</div>').join('') + Array.from({ length: Math.max(0, left) }, () => '<div class="pc none"><i>?</i></div>').join('') + '</div>';
  },
  phone(p) {
    const b = p.pub, mine = b.got.filter(x => x.by === p.id).map(x => esc(x.name)).join(', ');
    if (p.phase === 'drafted') return wait('🎲', 'The pool is ready', mine ? 'You added ' + mine + '.' : '');
    if (b.by !== p.id) return wait('🗳️', esc(p.name(b.by)) + ' is choosing', mine ? 'You added ' + mine + '.' : 'Your turn is coming. Which category do you want?');
    if (p.acted !== undefined) return wait('✅', p.acted === '?' ? 'Surprise!' : esc(p.acted), 'It’s in the pool.');
    return '<p class="q">Add a category to the pool</p><button class="btn mid" data-n="?">🎲 Surprise me</button><div class="catlist">' + b.list.map(x => { const t = b.got.find(y => y.name === x.name); return '<button data-n="' + esc(x.name) + '"' + (t ? ' disabled' : '') + '><i>' + x.icon + '</i><span>' + esc(x.name) + (t ? '<small>' + esc(p.name(t.by)) + '</small>' : '') + '</span></button>'; }).join('') + '</div>';
  },
  bind(el, p) { el.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => p.send(b.dataset.n); }); }
};
