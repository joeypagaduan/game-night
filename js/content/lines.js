// The party games' prompts are plain text, one per line, with parts split by |. This turns them into lists.
export const lines = (s, f) => s.trim().split('\n').map(l => f(l.split('|').map(x => x.trim())));
/** New Year's prompts come up about as often as the rest, however many there are of each. */
export const mix = (c, key, nye, any, n) => { if (!c.S.nye) return c.pick(key, any, n); const k = Math.min(nye.length, Math.ceil(n / 2)); return c.shuffle([...c.pick(key, nye, k), ...c.pick(key, any, n - k)]); };
