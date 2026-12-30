// Everything the TV's voice can say: one clip each.
import { CATS } from '../js/content/trivia.js'; import { TOPICS } from '../js/content/quiz.js'; import * as closest from '../js/content/closest.js'; import * as majority from '../js/content/majority.js'; import * as punch from '../js/content/punch.js'; import * as potato from '../js/content/potato.js';
import * as host from '../js/content/host.js'; import { GAMES } from '../js/games/index.js';
export const LINES = [...new Set([...CATS.flatMap(c => c.qs), ...TOPICS.flatMap(t => t.levels.flat()), ...[closest, majority, punch, potato].flatMap(m => [...m.NYE, ...m.ANY]), ...host.all(GAMES)].map(x => typeof x === 'string' ? x : x.q))];
