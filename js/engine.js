// The night, run by the TV: who's here, which game and phase we're in, timers, scores. No page code, so tests can run it.
// A game is { id, name, icon, blurb, how[], start(c), next(c, why), wait(c), view(c), input?(c,pid,v), tick?(c), shift?(g,ms), tv(c), phone(p), bind?(el,p), pkey?(p) }
export const GRACE = 1400; // after a phase's time is up, how long to wait for the phones' last answers
export const COLORS = ['#ff6b5e', '#2fd0b5', '#ffc93c', '#5aa9ff', '#ff8fd0', '#9be15d', '#ff9f43', '#b79cff', '#4de0ff', '#f7e08b', '#ff7a9a', '#8fd3a8'];

export class Engine {
  constructor(games, io, saved) {
    this.games = Object.fromEntries(games.map(g => [g.id, g])); this.list = games; this.io = io; this.rng = io.rng || Math.random;
    this.S = saved || { players: {}, order: [], stars: {}, used: {}, custom: [], nye: true, game: null, g: null, phase: 'lobby', k: 1, dur: 0, endsAt: 0, acts: {}, seen: {}, miss: {}, frozen: 0, mid: null, midDone: false, result: null, plays: 0 };
    if (saved && saved.savedAt && !saved.frozen) this.shift(Math.max(0, io.now() - saved.savedAt)); // the TV was reloaded: carry on where it was
    this.lastPub = ''; this.lastPriv = {};
  }
  /* ----- what games use ----- */
  get g() { return this.S.g; }
  get acts() { return this.S.acts; }
  get phase() { return this.S.phase; }
  now() { return this.io.now(); }
  ids() { return this.S.order.filter(id => this.S.players[id]); }
  /** This game's players who are still here. */
  ps() { return this.g.ps.filter(id => this.S.players[id]); }
  name(id) { const p = this.S.players[id]; return p ? p.name : 'Someone'; }
  rnd(n) { return Math.floor(this.rng() * n); }
  shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = this.rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /** n items not used yet tonight (by `key`), starting over once they run out. */
  pick(key, list, n) {
    const id = x => typeof x === 'string' ? x : x.q;
    let used = this.S.used[key] || [], free = list.filter(x => !used.includes(id(x)));
    if (free.length < n) { used = []; free = list; }
    const out = this.shuffle(free).slice(0, n);
    this.S.used[key] = used.concat(out.map(id)); return out;
  }
  add(pid, pts) { this.g.pts[pid] = (this.g.pts[pid] || 0) + pts; }
  go(phase, secs) { const S = this.S; S.phase = phase; S.k++; S.acts = {}; S.early = false; S.dur = secs * 1000 * (this.io.speed || 1); S.endsAt = this.now() + S.dur; this.dirty = true; this.sfx('phase'); }
  sfx(n, opt) { if (this.io.sfx) this.io.sfx(n, opt); }
  /** People who joined since the game started come in at the next round. */
  admit() { this.ids().forEach(id => { if (!this.g.ps.includes(id)) this.g.ps.push(id); }); }
  /** Ends the game. opt.stars: { pid: n } for co-op games; otherwise stars go by place. */
  finish(opt = {}) {
    const S = this.S, pts = S.g.pts, ids = this.ps(), rows = ids.map(id => ({ id, pts: pts[id] || 0 })).sort((a, b) => b.pts - a.pts);
    rows.forEach((r, i) => {
      r.place = i && rows[i - 1].pts === r.pts ? rows[i - 1].place : i + 1;
      r.stars = opt.stars ? opt.stars[r.id] || 0 : r.pts > 0 ? [0, 5, 3, 2][r.place] || 1 : 1;
      S.stars[r.id] = (S.stars[r.id] || 0) + r.stars;
    });
    S.result = { rows, title: opt.title || '', note: opt.note || '', coop: !!opt.stars, link: opt.link || '' };
    this.go('over', opt.link ? 90 : 25); this.sfx(opt.lost ? 'womp' : 'fanfare');
  }
  /* ----- players and what their phones send ----- */
  onPlayers(list) {
    this.lastList = list; const S = this.S, here = new Set(list.map(p => p.id));
    Object.keys(S.players).forEach(id => { if (!here.has(id)) { delete S.players[id]; this.dirty = true; } });
    list.forEach(p => {
      if (!p.name) return;
      const old = S.players[p.id];
      if (!old) { if (!S.order.includes(p.id)) S.order.push(p.id); this.sfx('join'); }
      const color = COLORS[S.order.indexOf(p.id) % COLORS.length];
      if (!old || old.raw !== p.name || old.emoji !== p.emoji) {
        let name = String(p.name).trim().slice(0, 14) || 'Guest', n = 2, b = name;
        while (Object.keys(S.players).some(id => id !== p.id && S.players[id].name.toLowerCase() === name.toLowerCase())) name = b + ' ' + n++;
        S.players[p.id] = { raw: p.name, name, emoji: String(p.emoji || '🎉').slice(0, 8), color }; this.dirty = true;
      }
    });
    list.forEach(p => {
      if (!S.players[p.id]) return;
      if (p.act && p.act.k === S.k && !S.frozen) this.act(p.id, p.act.v);
      if (p.cmd && p.cmd.id && S.seen[p.id] !== p.cmd.id) { S.seen[p.id] = p.cmd.id; this.cmd(p.cmd, p.id); }
    });
    if (S.game && !this.ids().length) { S.game = null; S.g = null; S.phase = 'lobby'; S.k++; S.endsAt = 0; this.dirty = true; }
    this.flush();
  }
  act(pid, v) {
    const S = this.S, js = JSON.stringify(v);
    if (!S.g || (S.g.ps && !S.g.ps.includes(pid)) || JSON.stringify(S.acts[pid]) === js) return;
    const first = S.acts[pid] === undefined, k = S.k;
    S.acts[pid] = v; S.miss[pid] = 0; this.changed = true;
    const G = this.games[S.game];
    if (S.phase !== 'intro' && S.phase !== 'over' && G.input) G.input(this, pid, v);
    if (S.k !== k) return;
    const w = this.waiting(); if (first && w) this.sfx('ding');
    if (w && !w.length && !S.early) { S.early = true; S.endsAt = Math.min(S.endsAt, this.now() + 700); this.dirty = true; }
  }
  /** Who we're waiting for, or null if this phase just runs on its timer. Phones that missed the last two phases don't hold things up. */
  waiting() {
    const S = this.S; if (!S.game || S.phase === 'intro' || S.phase === 'over') return null;
    const w = this.games[S.game].wait(this); if (!w) return null;
    const need = w.filter(id => S.players[id]), left = need.filter(id => S.acts[id] === undefined);
    const active = left.filter(id => (S.miss[id] || 0) < 2);
    return active.length || left.length === need.length ? left : [];
  }
  cmd(m, pid) {
    const S = this.S; this.dirty = true;
    if (m.do === 'start' && !S.game && this.games[m.game] && this.ids().length >= 2) this.startGame(m.game);
    else if (m.do === 'go' && S.k === m.k) this.advance('skip');
    else if (m.do === 'skip' && S.k === m.k && !S.frozen) this.advance('skip');
    else if (m.do === 'end' && S.game) this.lobby();
    else if (m.do === 'pause' && !S.mid) { if (!S.frozen) S.frozen = this.now(); }
    else if (m.do === 'resume' && !S.mid) this.thaw();
    else if (m.do === 'nye') S.nye = !!m.on;
    else if (m.do === 'crown' && !S.game) { this.go('crown', 25); this.sfx('fanfare'); }
    else if (m.do === 'custom' && m.text) S.custom.push({ q: String(m.text).slice(0, 120), d: ['It’s complicated', 'Ask me after midnight', 'No comment'] });
    else if (m.do === 'kick' && m.pid && this.io.kick) this.io.kick(m.pid);
  }
  startGame(id) { const S = this.S; S.game = id; S.plays++; S.result = null; S.miss = {}; S.g = { ps: this.ids(), pts: {} }; this.go('intro', 14); this.sfx('whoosh'); }
  lobby() { const S = this.S; S.game = null; S.g = null; S.phase = 'lobby'; S.k++; S.acts = {}; S.endsAt = 0; S.dur = 0; this.dirty = true; }
  advance(why) {
    const S = this.S;
    if (S.phase === 'crown' || S.phase === 'over') return this.lobby();
    if (!S.game) return;
    const G = this.games[S.game];
    if (S.phase === 'intro') return G.start(this);
    const w = G.wait(this);
    if (w && why !== 'skip') w.forEach(id => { if (S.acts[id] === undefined) S.miss[id] = (S.miss[id] || 0) + 1; });
    if (this.ps().length < 2) return this.finish({ title: 'Not enough players left' });
    G.next(this, why);
  }
  /* ----- time ----- */
  shift(ms) { const S = this.S; if (S.endsAt) S.endsAt += ms; if (S.game && this.games[S.game].shift) this.games[S.game].shift(S.g, ms); }
  thaw() { const S = this.S; if (!S.frozen) return; this.shift(this.now() - S.frozen); S.frozen = 0; this.dirty = true; if (this.lastList) this.onPlayers(this.lastList); }
  tick() {
    const S = this.S, now = this.now(), m = this.io.midnight;
    if (m && !S.midDone) { // the real New Year's countdown takes over whatever's on
      if (now > m + 40000) { if (S.mid) { S.mid = null; this.thaw(); } S.midDone = true; this.dirty = true; }
      else if (now >= m && S.mid !== 'party') { if (!S.frozen) S.frozen = now; S.mid = 'party'; this.dirty = true; this.sfx('midnight'); }
      else if (now >= m - 15000 && !S.mid) { if (!S.frozen) S.frozen = now; S.mid = 'count'; this.dirty = true; }
    }
    if (!S.frozen) {
      if (S.game && S.phase !== 'intro' && S.phase !== 'over' && this.games[S.game].tick) this.games[S.game].tick(this);
      if (S.endsAt && now >= S.endsAt + (S.early || !this.waiting() ? 0 : GRACE)) this.advance('time');
    }
    if (now - (S.savedAt || 0) > 2000 && this.io.save) { S.savedAt = now; this.io.save(S); } // so a reloaded TV knows how long it was away
    this.flush();
  }
  /* ----- sending it out ----- */
  flush() {
    if (!this.dirty && !this.changed) return;
    const S = this.S, playing = S.game && S.phase !== 'intro' && S.phase !== 'over';
    const v = playing ? this.games[S.game].view(this) : { pub: S.phase === 'over' ? S.result : null };
    const priv = v.priv || {};
    const room = { k: S.k, game: S.game, phase: S.phase, dur: S.dur, endsAt: Math.round(S.endsAt), frozen: S.frozen, mid: S.mid, nye: S.nye, pub: v.pub, need: Object.keys(priv), ps: S.g ? S.g.ps : null,
      players: this.ids().map(id => { const p = S.players[id]; return { id, name: p.name, emoji: p.emoji, color: p.color, stars: S.stars[id] || 0 }; }) };
    for (const id in priv) { const o = { k: S.k, v: priv[id] }, js = JSON.stringify(o); if (this.lastPriv[id] !== js) { this.lastPriv[id] = js; this.io.priv(id, o); } }
    const js = JSON.stringify(room); if (js !== this.lastPub) { this.lastPub = js; this.io.room(room); }
    this.dirty = this.changed = false; S.savedAt = this.now(); if (this.io.save) this.io.save(S); if (this.io.draw) this.io.draw();
  }
}
