// Trivia Showdown's categories: the New Year's ones (bank/year.js), then every topic in the question bank as multiple choice.
import { TOPICS, parse } from './quiz.js';
import year from './bank/year.js';
import extra from './bank/extra.js';
const mc = x => ({ q: x.q, o: [x.a, ...x.w] }), more = Object.fromEntries(parse(extra).map(t => [t.name, t.levels.flat()])); // the first option is the right one; the app shuffles them
export const CATS = [
  ...parse(year).map(t => ({ name: t.name, icon: t.icon, nye: true, qs: t.levels.flat().map(mc) })),
  ...TOPICS.map(t => ({ name: t.name, icon: t.icon, nye: false, qs: [...t.levels.flat(), ...(more[t.name] || [])].map(mc) }))
];
