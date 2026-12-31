import { esc, nth } from '../util.js';
import { face, waitRow, big, wait } from '../ui.js';
import { team, early } from './team.js';
import { TOPICS } from '../content/impostor.js';
const max = c => c.g.two ? [4, 6, 8][c.opt('len', 1)] : [3, 5, 8][c.opt('len', 1)];
function round(c) {
  const g = c.g; c.admit(); const ids = c.ps(); g.two = ids.length === 2; if (!g.two) g.co = false;
  if (g.n >= max(c)) return g.co ? team(c, g.hits, g.max) : c.finish();
  g.n++; const T = c.pick('imp', TOPICS, 1)[0], w = c.pick('imp:' + T.q, T.w, g.two ? 2 : 1); g.topic = T.q; g.word = w[0]; g.gone = g.caught = g.stole = false; g.opts = null; g.votes = {}; g.win = {};
  if (g.two) { g.alike = !c.rnd(2); g.words = { [ids[0]]: w[0], [ids[1]]: g.alike ? w[0] : w[1] }; g.imp = null; }
  else { // those who've had fewer turns are likelier, but nobody is ever ruled out
    const least = Math.min(...ids.map(id => g.had[id] || 0)), hat = ids.flatMap(id => (g.had[id] || 0) === least ? [id, id, id] : [id]); g.imp = hat[c.rnd(hat.length)]; g.had[g.imp] = (g.had[g.imp] || 0) + 1;
  }
  let o = c.shuffle(ids); if (o[0] === g.imp && c.rnd(3)) o = [...o.slice(1), o[0]]; // going first is hard when you don't know the word
  g.turns = Array.from({ length: g.two ? 3 : ids.length <= 4 ? 2 : 1 }, () => o).flat(); g.t = -1; c.go('peek', 25);
}
function turn(c) { const g = c.g, on = c.on(); do g.t++; while (g.t < g.turns.length && !on.includes(g.turns[g.t])); return g.t < g.turns.length ? c.go('clue', 35) : c.go('vote', 75); }
function unmask(c) { const g = c.g; c.sfx('reveal', !Object.keys(g.win).length); c.go('unmask', 10); }
const give = (c, id, n) => { c.add(id, n); c.g.win[id] = (c.g.win[id] || 0) + n; };
export default {
  id: 'impostor', name: 'The Impostor', nyeName: 'The Impostor', icon: '🥸', blurb: 'Everyone knows the word. Except one.', mins: 10,
  how: ['Every phone shows the same secret word, except the impostor’s.', 'Take turns saying a one-word clue out loud. Prove you know it, but don’t give it away.', 'Vote for the impostor. If you catch them, they can still steal points by guessing the word.'],
  how2: ['You each get a secret word from the same topic. It might be the same word, or it might not.', 'Take turns saying one-word clues out loud.', 'Then decide: same word or different? You score when you’re both right.'],
  reviews: ['unmask'], boards: ['unmask'], late: ['unmask'], last: c => c.g.co || c.g.n >= max(c), early,
  cheers: ['Nice one!', 'Well played!', 'Sneaky good!', 'Brilliant!'], cheer: c => c.g.two ? 'In sync!' : c.g.gone ? '' : c.g.caught ? c.g.stole ? 'Caught, but stole it!' : 'Caught!' : 'Fooled you all!',
  start(c) { const g = c.g; g.n = 0; g.had = {}; g.hits = g.max = 0; g.co = c.ps().length === 2; round(c); },
  wait(c) { const g = c.g; return { peek: c.ps(), clue: [g.turns[g.t]], vote: c.ps(), guess: [g.imp] }[c.phase] || null; },
  dropped(c, id) { if (c.phase === 'clue' && c.g.turns[c.g.t] === id) turn(c); },
  next(c) {
    const g = c.g; if (c.phase === 'unmask') return round(c);
    if (g.two ? c.ps().length !== 2 || c.ps().some(id => !g.words[id]) : !c.S.players[g.imp]) { g.gone = true; g.win = {}; return unmask(c); } // the impostor left
    if (c.phase === 'peek' || c.phase === 'clue') return turn(c);
    if (c.phase === 'vote') {
      g.votes = Object.fromEntries(c.ps().filter(id => c.acts[id] !== undefined).map(id => [id, c.acts[id]]));
      if (g.two) { g.max++; if (c.ps().every(id => g.votes[id] === +g.alike)) { g.hits++; c.ps().forEach(id => give(c, id, 100)); } return unmask(c); }
      const n = {}; Object.keys(g.votes).forEach(id => { const v = g.votes[id]; if (v !== id && c.S.players[v]) n[v] = (n[v] || 0) + 1; });
      const top = Math.max(0, ...Object.values(n)); g.caught = top > 0 && n[g.imp] === top && Object.values(n).filter(x => x === top).length === 1;
      Object.keys(g.votes).forEach(id => { if (id !== g.imp && g.votes[id] === g.imp) give(c, id, 100); });
      if (!g.caught) { give(c, g.imp, 200); return unmask(c); }
      const T = TOPICS.find(t => t.q === g.topic); g.opts = c.shuffle([g.word, ...c.shuffle(T.w.filter(w => w !== g.word)).slice(0, 7)]); return c.go('guess', 30);
    }
    if (c.phase === 'guess') { g.said = nth(g.opts, c.acts[g.imp]) || ''; g.stole = g.said === g.word; if (g.stole) give(c, g.imp, 100); unmask(c); }
  },
  view(c) {
    const g = c.g, ph = c.phase, pub = { topic: g.topic, two: g.two, turn: ph === 'clue' ? g.turns[g.t] : null, imp: ph === 'guess' || ph === 'unmask' ? g.imp : null, opts: ph === 'guess' ? g.opts : null }, priv = {};
    if (ph === 'peek' || ph === 'clue' || ph === 'vote') c.ps().forEach(id => { priv[id] = g.two ? { w: g.words[id] || g.word } : id === g.imp ? { imp: true } : { w: g.word }; });
    return { pub, priv };
  },
  tv(c) {
    const g = c.g, ph = c.phase, k = 'Round ' + g.n + ' of ' + max(c) + ' · Topic: ' + esc(g.topic);
    if (ph === 'peek') return big(k, g.two ? 'Peek at your word' : 'One of you is the impostor', 'Look at your phone, and keep it to yourself.') + waitRow(c, c.ps(), ['Peeking…', 'Ready']);
    if (ph === 'clue') { const lap = g.turns.length / new Set(g.turns).size, n = new Set(g.turns).size; return big(k + (lap > 1 ? ' · Clue ' + (Math.floor(g.t / n) + 1) + ' of ' + lap : ''), face(c, g.turns[g.t]) + '<br>one word, out loud!') + '<div class="queue">' + g.turns.slice(Math.floor(g.t / n) * n, Math.floor(g.t / n) * n + n).map((id, i) => '<span class="' + (i < g.t % n ? 'past' : i === g.t % n ? 'cur' : '') + '">' + face(c, id) + '</span>').join('') + '</div>'; }
    if (ph === 'vote') return big(k, g.two ? 'Same word, or different?' : 'Who’s the impostor?', g.two ? 'No talking now. Decide on your phones.' : 'Argue about it, then vote on your phones.') + waitRow(c, c.ps(), ['Deciding…', 'Voted']);
    if (ph === 'guess') return big('Caught!', face(c, g.imp) + ' can still steal it', 'What was the word?') + '<div class="opts words">' + g.opts.map(w => '<div class="opt"><span>' + esc(w) + '</span></div>').join('') + '</div>';
    if (g.gone) return big(k, 'Someone left, so this round doesn’t count', 'The word was ' + esc(g.word));
    if (g.two) { const [a, b] = c.ps(); return big(k, g.alike ? 'Same word!' : 'Different words!', '') + '<div class="two reveal2">' + [a, b].map(id => '<div class="card"><h2>' + esc(g.words[id] || '') + '</h2>' + face(c, id) + '<p>said “' + (g.votes[id] === undefined ? 'nothing' : g.votes[id] ? 'same' : 'different') + '”</p></div>').join('') + '</div>'; }
    return big('The impostor was…', '<span class="land">' + face(c, g.imp) + '</span>', 'The word was <b class="gold">' + esc(g.word) + '</b>' + (g.caught ? g.stole ? ', and they guessed it!' : g.said ? '. They guessed “' + esc(g.said) + '”.' : '' : '. They got away with it!')) + '<div class="votes">' + Object.keys(g.votes).filter(id => c.S.players[id] && c.S.players[g.votes[id]]).map(id => '<span class="' + (g.votes[id] === g.imp && id !== g.imp ? 'hit' : '') + '">' + face(c, id) + ' → ' + face(c, g.votes[id]) + '</span>').join('') + '</div>';
  },
  pkey: p => p.phase === 'clue' || p.phase === 'vote' ? JSON.stringify([p.acted, p.priv]) : undefined,
  phone(p) {
    const b = p.pub, me = p.priv, card = me ? '<div class="secret' + (me.imp ? ' imp' : '') + '"><small>' + (me.imp ? 'Topic: ' + esc(b.topic) : 'Your secret word') + '</small><b>' + (me.imp ? 'You’re the impostor!' : esc(me.w)) + '</b></div>' : '';
    if (p.phase === 'unmask') return wait('👀', 'Look at the TV');
    if (p.phase === 'guess') return b.imp !== p.id ? wait('😬', 'Caught!', 'But they can still guess the word.') : p.acted !== undefined ? wait('🤞', 'Let’s see…') : '<p class="q">They caught you! What was the word?</p><div class="stack">' + b.opts.map((w, i) => '<button class="btn alt" data-v="' + i + '">' + esc(w) + '</button>').join('') + '</div>';
    if (!me) return wait('🍿', 'You’re in next round');
    if (p.phase === 'peek') return p.acted !== undefined ? wait('🤐', 'Keep it secret') : card + '<p class="hint center">' + (me.imp ? 'Nobody knows but you. Listen to the clues and blend in.' : b.two ? 'The other player’s word may be the same, or not.' : 'Everyone has this word except the impostor.') + ' Don’t show your screen!</p><button class="btn" data-v="1">Got it</button>';
    if (p.phase === 'clue') return card + (b.turn !== p.id ? '<p class="hint center">' + esc(p.name(b.turn)) + ' is giving a clue. Listen closely.</p>' : p.acted !== undefined ? wait('👍', 'Nice') : '<p class="q center">Your turn! Say one word out loud.</p><button class="btn" data-v="1">I said it</button>');
    if (p.acted !== undefined) return wait('✅', 'Voted');
    return b.two ? card + '<p class="q center">Do you both have the same word?</p><div class="stack"><button class="btn alt mid" data-v="1">👯 Same word</button><button class="btn alt mid" data-v="0">🔀 Different words</button></div>' : card + '<p class="q">Who’s the impostor?</p><div class="stack" data-people></div>';
  },
  bind(el, p) {
    const box = el.querySelector('[data-people]'); if (box) box.innerHTML = p.people().filter(x => x.id !== p.id).map(x => '<button class="btn alt" data-w="' + esc(x.id) + '">' + esc(x.emoji + ' ' + x.name) + '</button>').join('');
    el.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => p.send(+b.dataset.v); }); el.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => p.send(b.dataset.w); });
  }
};
