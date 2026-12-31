// The night, run by the TV: who's here, which game and phase we're in, timers, scores. No page code, so tests can run it.
// A game is { id, name, icon, blurb, how[], start(c), next(c, why), wait(c), view(c), input?(c,pid,v), tick?(c), heard?(c,ms), shift?(g,ms), tv(c), phone(p), bind?(el,p), pkey?(p) }
export const GRACE = 2500; // after a phase's time is up, how long to wait for the phones' last answers
export const COLORS = ['#ff6b5e', '#2fd0b5', '#ffc93c', '#5aa9ff', '#ff8fd0', '#9be15d', '#ff9f43', '#b79cff', '#4de0ff', '#f7e08b', '#ff7a9a', '#8fd3a8'];

import * as SAY from './content/host.js';
/** What participation trophies are for. */
const LINES = ['For outstanding vibes', 'For bravery under pressure', 'For excellent snack management', 'For keeping it interesting', 'For most dramatic reactions', 'For believing until the end', 'For being a very good sport', 'For confidence, if not accuracy', 'For showing up with style', 'For making the winners work for it', 'Most likely to want a rematch', 'For services to laughter'];

/** A short id for a question. Also the name of its voice clip. */
export const code = x => { let h = 5381; for (const ch of typeof x === 'string' ? x : x.q) h = (h * 33 ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };

export class Engine {
  constructor(games, io, saved) {
    this.games = Object.fromEntries(games.map(g => [g.id, g])); this.list = games; this.io = io; this.rng = io.rng || Math.random;
    this.S = saved || { players: {}, order: [], stars: {}, used: io.used || {}, custom: [], nye: true, game: null, g: null, phase: 'lobby', k: 1, dur: 0, endsAt: 0, acts: {}, seen: {}, miss: {}, frozen: 0, why: {}, away: {}, ask: null, host: null, note: null, hb: 0, mid: null, midDone: false, result: null, plays: 0 };
    if (saved && saved.savedAt && !saved.frozen) this.shift(Math.max(0, io.now() - saved.savedAt)); // the TV was reloaded: carry on where it was
    this.lastPub = ''; this.lastPriv = {}; this.beats = {}; this.kicked = new Set();
    if (saved) this.unfreeze('menu');
  }
  /* ----- what games use ----- */
  get g() { return this.S.g; }
  get acts() { return this.S.acts; }
  get phase() { return this.S.phase; }
  now() { return this.io.now(); }
  ids() { return this.S.order.filter(id => this.S.players[id]); }
  /** This game's players who are still here. */
  ps() { return this.g.ps.filter(id => this.S.players[id]); }
  /** Players who are here and not away (everyone, if that leaves fewer than two). */
  on() { const a = this.ps().filter(id => !this.S.away[id]); return a.length > 1 ? a : this.ps(); }
  opt(k, def) { const o = this.io.opts; return o && o[k] !== undefined ? o[k] : def; }
  /** Now, or the moment the game was paused. */
  clock() { return this.S.frozen || this.now(); }
  name(id) { const p = this.S.players[id]; return p ? p.name : 'Someone'; }
  /** Reads a question aloud on the TV, if the voice is on. The phase then waits, with no time limit, until the TV knows how long the clip has left to run
      and calls the game's `heard(c, ms)`: ms is 0 if it couldn't be played. False: there's no voice, so carry on as usual. */
  say(q) {
    const S = this.S; if (!this.talks()) return false;
    S.hush = this.clock() + 4000; S.dur = 0; S.endsAt = 0; this.dirty = true;
    const k = S.k; this.io.say(code(q), k, ms => { if (!S.hush || S.k !== k) return false; this.heard(ms); this.flush(); return true; }); // false: too late, don't play it
    return true;
  }
  /** Reads a question in a phase of its own (`read`), where nobody can answer yet. The game's next() carries on from there. False: no voice. */
  read(q) { if (!this.talks()) return false; this.go('read', 4); return this.say(q); }
  /** An announcement. Nothing waits for it, and a question always comes first. */
  call(line) { if (this.io.call && this.talks() && !this.S.hush) this.io.call(code(line), this.S.k); }
  talks() { return !!this.io.say && !!this.opt('voice', 0); }
  heard(ms) {
    const S = this.S, G = this.games[S.game]; S.hush = 0; this.dirty = true; ms = ms ? ms + 200 : 0;
    if (G.heard) G.heard(this, ms); else if (ms) { S.dur = ms; S.endsAt = this.clock() + ms; } else this.advance('time');
  }
  /** Questions that may be read soon, so their clips are ready. */
  soon(qs) { if (this.io.soon && this.talks()) this.io.soon(qs.map(code)); }
  rnd(n) { return Math.floor(this.rng() * n); }
  shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = this.rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /** n items not used before (by `key`). Once those run out, ones from longest ago. The TV remembers across nights, so what's kept is short: a code for each item, oldest first. */
  pick(key, list, n) {
    const used = this.S.used[key] || [], when = new Map(used.map((h, i) => [h, i])), age = x => when.get(code(x)), free = list.filter(x => age(x) === undefined), out = this.shuffle(free).slice(0, n), more = Math.min(n, list.length) - out.length;
    if (more) { const old = list.filter(x => age(x) !== undefined).sort((a, b) => age(a) - age(b)); out.push(...this.shuffle(old.slice(0, Math.max(more, Math.ceil(old.length / 3)))).slice(0, more)); }
    const now = out.map(code); this.S.used[key] = used.filter(h => !now.includes(h)).concat(now); return out;
  }
  add(pid, pts) { this.g.pts[pid] = (this.g.pts[pid] || 0) + pts; }
  go(phase, secs) { const S = this.S; S.phase = phase; S.k++; S.acts = {}; S.early = false; S.hush = 0;
    const G = this.games[S.game], timed = G && !G.fixed && phase !== 'board' && phase !== 'intro' && phase !== 'over' && phase !== 'crown' && G.wait(this);
    S.secs = secs; S.dur = this.isReview() ? this.reviewMs() : Math.round(secs * 1000 * (this.io.speed || 1) * (timed ? this.opt('pace', 1) : 1)); S.endsAt = this.clock() + S.dur; this.dirty = true; this.sfx('phase'); }
  /* Reviews are the screens that show how everyone did. The host can switch them between normal and fast, even halfway through one. */
  isReview() { const S = this.S, G = S.game && this.games[S.game]; return !!G && (S.phase === 'board' || (G.reviews || []).includes(S.phase)); }
  reviewMs() { const s = this.S.secs; return Math.round((this.opt('review', 'normal') === 'fast' ? Math.max(2.8, s * 0.5) : s) * 1000 * (this.io.speed || 1)); }
  rescale() { const S = this.S; if (!this.isReview() || S.early) return; const t0 = S.endsAt - S.dur; S.dur = this.reviewMs(); S.endsAt = Math.max(this.clock() + 400, t0 + S.dur); this.dirty = true; }
  /** Adds places: `from` (before) and `place` (now). Best first. */
  rank(rows) {
    const rank = (k, out) => rows.slice().sort((a, b) => b[k] - a[k]).forEach((r, i, l) => { r[out] = i && l[i - 1][k] === r[k] ? l[i - 1][out] : i + 1; });
    rank('was', 'from'); rank('pts', 'place'); return rows.sort((a, b) => b.pts - a.pts || a.from - b.from);
  }
  /** This game's scores, with where everyone was the last time they were shown (g.prev). */
  ranked() { const g = this.g, prev = g.prev || {}; return { rows: this.rank(this.ps().map(id => ({ id, pts: g.pts[id] || 0, was: prev[id] || 0 }))), first: !Object.values(prev).some(Boolean) }; }
  /** The leaderboard between questions: where everyone was, and where they are now. */
  showBoard() {
    const S = this.S, g = S.g;
    g.board = this.ranked(); g.prev = { ...g.pts }; g.after = S.phase; this.go('board', 5); this.sfx('board');
  }
  sfx(n, opt) { if (this.io.sfx) this.io.sfx(n, opt); }
  /** People who joined since the game started come in at the next round. */
  admit() { if (this.S.tie) return; this.ids().forEach(id => { if (!this.g.ps.includes(id)) this.g.ps.push(id); }); }
  /** Ends the game. opt.stars: { pid: n } for co-op games; otherwise stars go by place. */
  finish(opt = {}) {
    const S = this.S, { rows, first } = this.ranked();
    S.before = { ...S.stars };
    rows.forEach(r => {
      r.stars = opt.stars ? opt.stars[r.id] || 0 : r.pts > 0 ? [0, 5, 3, 2][r.place] || 1 : 1;
    });
    const best = rows.filter(r => r.place === 1); if (S.tie) rows.forEach(r => { r.stars = r.place === 1 && best.length === 1 ? 1 : 0; });
    rows.forEach(r => { S.stars[r.id] = (S.stars[r.id] || 0) + r.stars; });
    const item = !S.tie && this.nextUp(); if (item) { item.done = true; item.win = opt.stars || opt.title ? [] : best.map(r => r.id); }
    S.result = { rows, first, title: opt.title || '', note: opt.note || '', coop: !!opt.stars, link: opt.link || '' };
    this.go('over', opt.link ? 90 : 25); this.sfx(opt.lost ? 'womp' : 'fanfare');
  }
  /* ----- a planned game night: games in a set order, then one champion ----- */
  nextUp() { const p = this.S.plan; return p ? p.list.find(x => !x.done) || null : null; }
  /** Sets the games still to come. A new line-up starts everyone at zero; changing one keeps what's been played. */
  setPlan(list) {
    const S = this.S, ids = (list || []).filter(g => this.games[g]), done = S.plan ? S.plan.list.filter(x => x.done) : [];
    if (!ids.length && !done.length) { S.plan = null; return; }
    if (!S.plan) { S.stars = {}; S.plays = 0; S.result = null; }
    S.plan = { list: done.concat(ids.map(g => ({ g, done: false, win: [] }))) };
  }
  standings() {
    const S = this.S, was = S.before || {}, list = S.plan ? S.plan.list : [], rows = this.rank(this.ids().map(id => ({ id, pts: S.stars[id] || 0, was: was[id] || 0 })));
    const n = list.filter(x => x.done).length; this.lobby(); S.stand = { rows, n, of: list.length, first: !Object.values(was).some(Boolean) }; this.go('stand', 14); this.sfx('board');
  }
  /** Every game is played: crown the champion, or send players tied for first into a sudden-death Countdown. */
  decide() {
    const S = this.S, ids = this.ids(), top = Math.max(0, ...ids.map(id => S.stars[id] || 0)), tied = ids.filter(id => (S.stars[id] || 0) === top); S.ties = S.ties || 0;
    if (tied.length > 1 && S.ties < 3 && this.games.countdown) { S.ties++; this.startGame('countdown'); S.tie = tied; S.g.ps = tied.slice(); this.call(SAY.TIE); return; }
    this.crown(true);
  }
  /** The awards: everyone gets a moment, from last place to first, then the podium stays up. `at` is when each one comes, in ms. */
  crown(final) {
    const S = this.S, sp = this.io.speed || 1; this.lobby(); S.final = final;
    const rows = this.rank(this.ids().map(id => ({ id, pts: S.stars[id] || 0, was: 0 }))), others = rows.filter(r => r.place > 3).length, lines = this.shuffle(LINES); let t = 3800, drum = 0;
    rows.slice().reverse().forEach((r, i) => { r.line = r.place > 3 ? lines[i % lines.length] : ''; if (r.place === 1 && !drum) { drum = t; t += 3000; } r.at = t * sp; t += r.place > 3 ? (others > 4 ? 2600 : 3800) : r.place === 1 ? 2500 : 4600; });
    S.cer = { rows: rows.map(({ id, place, pts, line, at }) => ({ id, place, stars: pts, line, at })), drum: drum * sp, n: 0, rolling: false }; this.go('crown', t / 1000 + 60); this.sfx('whoosh'); this.soon([SAY.THIRD, SAY.SECOND, this.topLine()]); this.call(SAY.AWARDS);
  }
  topLine() { const S = this.S; return S.cer.rows.filter(r => r.place === 1).length > 1 ? SAY.WINNERS : S.final ? SAY.CHAMPION : SAY.WINNER; }
  ceremony() {
    const S = this.S, C = S.cer; if (!C) return; const t = S.dur - (S.endsAt - this.clock()), n = C.rows.filter(r => r.at <= t).length;
    if (!C.rolling && C.drum && t >= C.drum) { C.rolling = true; this.dirty = true; if (n === C.n) this.sfx('drum'); }
    const next = C.rows[C.rows.length - 1 - n]; // "In third place…", just before the name
    if (next && next.place < 4 && C.said !== next.place && t >= next.at - (next.place > 1 ? 1600 : 2300) * (this.io.speed || 1)) { C.said = next.place; this.call(next.place === 1 ? this.topLine() : next.place === 2 ? SAY.SECOND : SAY.THIRD); }
    if (n > C.n) { C.n = n; this.dirty = true; const r = C.rows[C.rows.length - n]; this.sfx(r.place === 1 ? 'fanfare' : r.place > 3 ? 'trophy' : 'medal'); }
  }
  /* ----- players and what their phones send ----- */
  onPlayers(list) {
    this.lastList = list; const S = this.S, here = new Set(list.filter(p => p.name).map(p => p.id));
    Object.keys(S.players).forEach(id => { if (!here.has(id)) { const p = S.players[id]; delete S.players[id]; delete S.away[id]; delete this.beats[id]; this.dirty = true; this.event(this.kicked.delete(id) ? 'removed' : 'left', p); this.dropped(id); } });
    list.forEach(p => {
      if (!p.name) return;
      const old = S.players[p.id], b = this.beats[p.id] || (this.beats[p.id] = { t: this.now(), hid: 0 });
      if (b.hb !== p.hb) { b.hb = p.hb; b.t = this.now(); }
      b.hid = p.hidden ? b.hid || this.now() : 0;
      if (!old) { if (!S.order.includes(p.id)) S.order.push(p.id); this.sfx('join'); }
      const color = COLORS[S.order.indexOf(p.id) % COLORS.length];
      if (!old || old.raw !== p.name || old.emoji !== p.emoji) {
        let name = String(p.name).trim().slice(0, 14) || 'Guest', n = 2, b = name;
        while (Object.keys(S.players).some(id => id !== p.id && S.players[id].name.toLowerCase() === name.toLowerCase())) name = b + ' ' + n++;
        S.players[p.id] = { raw: p.name, name, emoji: String(p.emoji || '🎉').slice(0, 8), color }; this.dirty = true;
      }
    });
    this.pickHost();
    list.forEach(p => {
      if (!S.players[p.id]) return;
      if (p.act && p.act.k === S.k && !S.frozen) this.act(p.id, p.act.v);
      if (p.cmd && p.cmd.id && ![].concat(S.seen[p.id] || []).includes(p.cmd.id)) { S.seen[p.id] = [].concat(S.seen[p.id] || [], p.cmd.id).slice(-20); // a slow phone can deliver the same tap twice
        this.cmd(p.cmd, p.id); }
    });
    if (S.game && !this.ids().length) { S.game = null; S.g = null; S.phase = 'lobby'; S.k++; S.endsAt = 0; this.dirty = true; }
    this.flush();
  }
  /** The host is the first person to join. If they leave, it passes to whoever joined next. */
  pickHost() { const S = this.S; if (S.host && S.players[S.host]) return; const ids = this.ids(); S.host = ids.find(id => !S.away[id]) || ids[0] || null; this.dirty = true; }
  act(pid, v) {
    const S = this.S, js = JSON.stringify(v);
    if (!S.g || (S.g.ps && !S.g.ps.includes(pid)) || JSON.stringify(S.acts[pid]) === js) return;
    const first = S.acts[pid] === undefined, k = S.k;
    S.acts[pid] = v; S.miss[pid] = 0; this.changed = true;
    const G = this.games[S.game];
    if (S.phase !== 'intro' && S.phase !== 'over' && S.phase !== 'board' && G.input) G.input(this, pid, v);
    if (S.k !== k) return;
    if (first && this.waiting()) this.sfx('ding');
    this.checkIn();
  }
  /** Moves on shortly after the last person has answered. */
  checkIn() { const S = this.S, w = this.waiting(); if (w && !w.length && !S.early) { S.early = true; S.full = { k: S.k, at: S.endsAt }; S.endsAt = Math.min(S.endsAt, this.clock() + (this.missing() ? 5000 : 700) * (this.io.speed || 1)); this.dirty = true; } }
  /** Is anyone we'd like an answer from away? Then they get a few seconds to come back. */
  missing() { const S = this.S; return this.games[S.game].wait(this).some(id => S.players[id] && S.acts[id] === undefined); }
  /** Someone came back before time was called: give the time back. */
  comeBack(id) { const S = this.S; if (!S.early || !S.full || S.full.k !== S.k || S.acts[id] !== undefined) return; const w = this.waiting(); if (w && w.includes(id)) { S.early = false; S.endsAt = Math.max(S.endsAt, S.full.at); this.dirty = true; } }
  event(type, p) { if (this.io.event && p) this.io.event(type, p); }
  /** Someone went away or left mid-game: don't wait for them, and let the game work around them. */
  dropped(id) { const S = this.S, G = S.game && this.games[S.game]; if (!G || S.phase === 'intro' || S.phase === 'over') return; if (G.dropped) G.dropped(this, id); this.checkIn(); }
  /** Phones check in every 20 seconds, and say so when they're locked or switched to another app. */
  presence() {
    const S = this.S, now = this.now();
    this.ids().forEach(id => {
      const b = this.beats[id]; if (!b || b.hb === undefined) return;
      const away = (b.hid && now - b.hid > 4000) || now - b.t > 55000; if (!!away === !!S.away[id]) return;
      if (away) S.away[id] = true; else { delete S.away[id]; S.miss[id] = 0; this.comeBack(id); }
      this.dirty = true; this.event(away ? 'away' : 'back', S.players[id]); if (away) this.dropped(id);
    });
  }
  /** Who we're waiting for, or null if this phase just runs on its timer. Only phones that are locked, closed or gone are skipped: someone slow always gets their full time. */
  waiting() {
    const S = this.S; if (!S.game || S.phase === 'intro' || S.phase === 'over' || S.phase === 'board') return null;
    const w = this.games[S.game].wait(this); if (!w) return null;
    const need = w.filter(id => S.players[id]), left = need.filter(id => S.acts[id] === undefined);
    const active = left.filter(id => !S.away[id]);
    return active.length || left.length === need.length ? left : [];
  }
  cmd(m, pid) {
    const S = this.S, tv = pid === 'tv', boss = tv || pid === S.host; this.dirty = true; // boss: the TV or the host's phone
    if (!tv && m.do === 'nvm') { if (S.ask && S.ask.pid === pid) { S.ask = null; this.unfreeze('ask'); } return; }
    if (!boss && (S.why.menu || S.why.ask) && m.do !== 'custom') return; // the host is busy deciding something
    if (!tv && S.mid) return;
    if (m.do === 'start' && (!S.plan || (this.nextUp() || {}).g === m.game) && S.phase === 'lobby' && (boss || this.opt('pick', 'all') === 'all') && !S.game && Object.hasOwn(this.games, m.game) && this.ids().length >= 2) this.startGame(m.game);
    else if (m.do === 'go' && S.k === m.k) this.advance('skip');
    else if (boss && m.do === 'skip' && S.k === m.k) { this.unfreeze('pause'); if (!S.frozen) this.advance('skip'); }
    else if (m.do === 'end' && S.game) { if (boss) this.endGame('The host ended the game.'); else this.askTv({ do: 'end', pid }); }
    else if (boss && m.do === 'answer' && S.ask) {
      const a = S.ask; S.ask = null; this.unfreeze('ask');
      if (a.do === 'end' && S.game && m.yes) this.endGame('The host agreed to end the game.'); else if (a.do === 'kick' && m.yes) this.kick(a.who); else if (!m.yes) this.tell('👍', a.do === 'end' ? 'The host says keep playing!' : 'The host said no.');
    }
    else if (tv && m.do === 'menu') { if (m.on) this.freeze('menu'); else this.unfreeze('menu'); }
    else if (boss && m.do === 'reset') { S.stars = {}; S.plays = 0; S.result = null; S.ties = 0; if (S.plan) S.plan.list.forEach(x => { x.done = false; x.win = []; }); this.lobby(); this.tell('🔄', 'The host reset the night. Scores are back to zero.'); }
    else if (boss && m.do === 'opt' && m.opt !== 'mode' && this.io.setOpt) { this.io.setOpt(m.opt, m.v); this.rescale(); }
    else if (boss && m.do === 'exit' && this.io.exit) this.io.exit();
    else if (boss && m.do === 'host' && S.players[m.pid]) S.host = m.pid;
    else if (boss && m.do === 'pause' && !S.mid) { this.freeze('pause'); }
    else if (boss && m.do === 'resume' && !S.mid) this.unfreeze('pause');
    else if (tv && m.do === 'nye') S.nye = !!m.on;
    else if (tv && m.do === 'plan' && S.phase === 'lobby') this.setPlan(m.list);
    else if (tv && m.do === 'unplan' && S.phase === 'lobby') S.plan = null;
    else if (m.do === 'crown' && S.plan) { if (S.phase === 'lobby' && !this.nextUp()) { S.ties = 0; this.decide(); } }
    else if (m.do === 'crown' && S.phase === 'lobby') this.crown(false);
    else if (m.do === 'custom' && m.text) S.custom.push({ q: String(m.text).slice(0, 120), d: ['It’s complicated', 'Ask me after midnight', 'No comment'] });
    else if (m.do === 'kick' && S.players[m.pid]) { if (m.pid === pid) return; if (boss) this.kick(m.pid); else this.askTv({ do: 'kick', pid, who: m.pid }); }
  }
  kick(id) { this.kicked.add(id); if (this.io.kick) this.io.kick(id); }
  /** A phone wants something only the TV can allow: pause and ask there. */
  askTv(a) { if (this.S.ask) return; this.S.ask = a; this.freeze('ask'); this.sfx('ask'); }
  /** A message that pops up on every phone. */
  tell(icon, text) { this.S.note = { id: Math.round(this.now()) + '-' + this.S.k, icon, text }; this.dirty = true; }
  /** Stops the game. If anyone has scored, it finishes with the scores so far, which count toward the night. */
  endGame(text) {
    const S = this.S, G = this.games[S.game]; if (S.phase === 'over') return this.advance('skip');
    const scored = !S.tie && S.phase !== 'intro' && (G.early || Object.values(S.g.pts).some(p => p > 0));
    if (scored) { ['ask', 'pause', 'menu'].forEach(w => { if (S.why[w]) this.unfreeze(w); }); const done = G.early && G.early(this); if (!done && S.phase !== 'over' && Object.values(S.g.pts).some(p => p > 0)) this.finish({ note: 'Ended early. The points so far count.' }); }
    if (S.phase === 'over') return this.tell('🛑', text + ' The points so far count.');
    this.lobby(); this.tell('🛑', text);
  }
  startGame(id) { const S = this.S; S.note = null; S.game = id; S.plays++; S.result = null; S.miss = {}; S.g = { ps: this.ids(), pts: {} }; this.go('intro', 14); this.sfx('whoosh'); const G = this.games[id], line = SAY.intro(S.nye ? G.nyeName : G.name); this.soon([line, ...SAY.COUNT]); this.call(line); }
  lobby() { const S = this.S; S.ask = null; S.tie = null; S.final = false; S.cer = null; S.why = S.why.mid ? { mid: true } : S.why.menu ? { menu: true } : {}; if (!S.why.mid && !S.why.menu) S.frozen = 0; S.game = null; S.g = null; S.phase = 'lobby'; S.k++; S.acts = {}; S.hush = 0; S.endsAt = 0; S.dur = 0; this.dirty = true; }
  advance(why) {
    const S = this.S;
    if (S.phase === 'crown') { const C = S.cer; if (C && why === 'skip' && C.n < C.rows.length) { S.endsAt = this.clock() + S.dur - C.rows[0].at; C.rolling = true; C.n = C.rows.length - 1; this.ceremony(); this.dirty = true; return; } if (S.final) S.plan = null; return this.lobby(); }
    if (S.phase === 'stand') return this.lobby();
    if (S.phase === 'over') { if (S.tie) return this.decide(); if (!S.plan) return this.ids().length > 1 ? this.standings() : this.lobby(); if (this.nextUp()) return this.standings(); S.ties = 0; return this.decide(); }
    if (!S.game) return;
    const G = this.games[S.game];
    if (S.phase === 'intro') return G.start(this);
    const board = S.phase === 'board'; if (board) S.phase = S.g.after;
    const w = board ? null : G.wait(this);
    if (w && why !== 'skip') w.forEach(id => { if (S.acts[id] === undefined) S.miss[id] = (S.miss[id] || 0) + 1; });
    if (this.ps().length < 2) return this.finish({ title: 'Not enough players left' });
    if (!board && (G.boards || []).includes(S.phase) && !G.last(this)) return this.showBoard();
    G.next(this, why);
  }
  /* ----- time ----- */
  shift(ms) { const S = this.S; if (S.endsAt) S.endsAt += ms; if (S.full) S.full.at += ms; if (S.hush) S.hush += ms; if (S.game && this.games[S.game].shift) this.games[S.game].shift(S.g, ms); }
  /** The game can be paused for several reasons at once; it runs again when none are left. */
  freeze(why) { const S = this.S; S.why[why] = true; if (!S.frozen) S.frozen = this.now(); this.dirty = true; }
  unfreeze(why) { const S = this.S; delete S.why[why]; this.dirty = true; if (!Object.keys(S.why).length) this.thaw(); }
  thaw() { const S = this.S; if (!S.frozen) return; this.shift(this.now() - S.frozen); S.frozen = 0; this.dirty = true; if (this.lastList) this.onPlayers(this.lastList); }
  tick() {
    const S = this.S, now = this.now(), m = this.io.midnight;
    if (m && !S.midDone) { // the real New Year's countdown takes over whatever's on
      if (now > m + 40000) { if (S.mid) { S.mid = null; this.unfreeze('mid'); } S.midDone = true; this.dirty = true; }
      else if (now >= m && S.mid !== 'party') { this.freeze('mid'); S.mid = 'party'; this.sfx('midnight'); }
      else if (now >= m - 15000 && !S.mid) { this.freeze('mid'); S.mid = 'count'; }
    }
    this.presence(); if (S.phase === 'crown' && !S.frozen) this.ceremony();
    if (now - S.hb > 20000) { S.hb = Math.round(now); this.dirty = true; } // lets phones notice if the TV goes away
    if (!S.frozen) {
      if (S.game && S.phase !== 'intro' && S.phase !== 'over' && this.games[S.game].tick) this.games[S.game].tick(this);
      if (S.hush && now >= S.hush) this.heard(0); // the clip never started (no internet, or the TV was reloaded)
      if (S.endsAt && now >= S.endsAt + (S.early || !this.waiting() ? 0 : GRACE)) this.advance('time');
    }
    if (now - (S.savedAt || 0) > 2000 && this.io.save) { S.savedAt = now; this.io.save(S); } // so a reloaded TV knows how long it was away
    this.flush();
  }
  /* ----- sending it out ----- */
  flush() {
    if (!this.dirty && !this.changed) return;
    const S = this.S, playing = S.game && S.phase !== 'intro' && S.phase !== 'over';
    const v = S.phase === 'board' ? { pub: S.g.board } : playing ? this.games[S.game].view(this) : { pub: S.phase === 'over' ? S.result : S.phase === 'stand' ? S.stand : S.phase === 'crown' && S.cer ? { n: S.cer.n, rolling: S.cer.rolling, rows: S.cer.rows.map(({ id, place, stars, line }) => ({ id, place, stars, line })) } : null };
    const priv = v.priv || {};
    const rev = this.isReview(), room = { review: rev, win: rev && S.g.win || {}, hb: S.hb, host: S.host, opts: this.io.opts || {}, paused: !!S.why.pause, hold: !!(S.why.menu || S.why.ask), ask: S.ask ? { do: S.ask.do, pid: S.ask.pid, who: S.ask.who || '' } : null, note: S.note, theme: this.opt('theme', 'midnight'), pick: this.opt('pick', 'all'), away: Object.keys(S.away), k: S.k, game: S.game, phase: S.phase, plan: S.plan ? S.plan.list : null, tie: S.tie || null, final: !!S.final, dur: S.dur, endsAt: Math.round(S.endsAt), frozen: S.frozen, mid: S.mid, nye: S.nye, pub: v.pub, need: Object.keys(priv), ps: S.g ? S.g.ps : null,
      players: this.ids().map(id => { const p = S.players[id]; return { id, name: p.name, emoji: p.emoji, color: p.color, stars: S.stars[id] || 0 }; }) };
    for (const id in priv) { const o = { k: S.k, v: priv[id] }, js = JSON.stringify(o); if (this.lastPriv[id] !== js) { this.lastPriv[id] = js; this.io.priv(id, o); } }
    const js = JSON.stringify(room); if (js !== this.lastPub) { this.lastPub = js; S.v = Math.max((S.v || 0) + 1, Math.round(this.now())); this.io.room({ ...room, v: S.v }); } // v: phones use it to tell new from old
    this.dirty = this.changed = false; S.savedAt = this.now(); if (this.io.save) this.io.save(S); if (this.io.draw) this.io.draw();
  }
}
