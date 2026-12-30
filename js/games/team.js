// With only two players, some games are played as a team: the pair scores together.
export const team = (c, hits, max) => c.finish({ stars: Object.fromEntries(c.ps().map(id => [id, hits >= max * 0.75 ? 5 : hits >= max / 2 ? 3 : 2])), title: hits + ' out of ' + max, note: hits >= max * 0.75 ? 'Practically telepathic.' : hits >= max / 2 ? 'A solid team.' : 'Well, you’ll always have tonight.' });
/** Ended early: a team keeps what it has. */
export const early = c => { const g = c.g; if (!g.co || !g.hits) return false; team(c, g.hits, g.max); return true; };
