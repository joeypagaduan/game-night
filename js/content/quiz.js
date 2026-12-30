// The question bank, shared by Buzz In! and Trivia Showdown. The questions are in bank/, as plain text:
//   # Topic name 🗺️
//   question|right answer|wrong|wrong|wrong|other ways to type the right answer;separated by semicolons
// A blank line starts the next level: four per topic, for 100, 200, 300 and 400 points.
import classic from './bank/classic.js';
import a from './bank/a.js';
import b from './bank/b.js';
import c from './bank/c.js';
import d from './bank/d.js';
import slang from './bank/slang.js';
/** Splits a bank file into { name, icon, levels: [[{ q, a, w, alt }]] }. */
export const parse = text => text.trim().split(/^# /m).filter(Boolean).map(t => {
  const [head, ...rest] = t.trim().split('\n'), m = head.match(/^(.*?)(?: (\P{ASCII}+))?$/u);
  return { name: m[1], icon: m[2] || '', levels: rest.join('\n').trim().split(/\n\s*\n/).map(l => l.trim().split('\n').map(x => { const [q, a, w1, w2, w3, alt] = x.split('|'); return { q, a, w: [w1, w2, w3], alt: alt ? alt.split(';') : [] }; })) };
});
export const TOPICS = [classic, a, b, c, d, slang].flatMap(parse);
