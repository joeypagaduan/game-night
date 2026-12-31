// A phone: joins a room, shows whatever this player needs right now, sends what they do.
import { GAMES } from './games/index.js';
import { esc, defang, toast, keepAwake, capsuleLink, isFull, canFull, goFull } from './util.js';
import { wait, speed } from './ui.js';
import { medal, trophy, PLACE } from './awards.js';
import { OPTS } from './options.js';
const FACES = ['🦊', '🐼', '🐸', '🦄', '🐙', '🦖', '🐝', '🦩', '🐧', '🦁', '🐨', '🐳', '🍕', '🌮', '🍩', '🥑', '🎸', '🚀', '👑', '👻', '🤖', '🧙', '🕺', '💃'];
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };

export async function start(app, fb, code) {
  const id = fb.uid(), subs = []; let room = null, priv = null, me = await fb.getMe(code).catch(() => null), key = '', lastKind = '', auto = null, autoK = 0, menu = false, off = 0, face = '', joining = false, gone = false, left = false, heard = Date.now(), noteId = null, note = null, noteT = 0, sure = null, wasHost = false; // menu: false, or the page that's open
  const now = () => Date.now() + off, games = Object.fromEntries(GAMES.map(g => [g.id, g]));
  app.innerHTML = '<main class="phone"><header><span class="me"></span><span class="timer"></span><button class="full" aria-label="Full screen"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button><button class="dots" aria-label="Menu">⋯</button></header><div class="body"></div><div class="dock"></div><div class="veil"></div></main>';
  app.firstChild.addEventListener('submit', e => e.preventDefault()); // a form must never reload the page mid-game
  const body = app.querySelector('.body'), veil = app.querySelector('.veil'), timer = app.querySelector('.timer'), meEl = app.querySelector('.me'), dots = app.querySelector('.dots'), full = app.querySelector('.full');
  const err = e => { console.error(e); toast(e.code === 'permission-denied' ? 'The TV’s database rules need publishing.' : 'Couldn’t send. Check your connection.'); };
  const cmd = (m, keep) => { if (!keep) menu = false; fb.setMe(code, { cmd: { ...m, k: room.k, id: Math.random().toString(36).slice(2) } }).catch(err); paint(); };
  const send = v => { me = { ...me, act: { k: room.k, v } }; fb.setMe(code, { act: me.act }).catch(err); if (navigator.vibrate) navigator.vibrate(15); paint(); };
  const mine = () => room.players.find(p => p.id === id), nm = i => (room.players.find(p => p.id === i) || { name: 'Someone' }).name;

  const boss = () => room.host === id;

  function ctx() {
    const G = games[room.game], ready = !room.need.includes(id) || (priv && priv.k === room.k);
    return { G, ready, id, phase: room.phase, pub: room.pub, priv: room.need.includes(id) && ready ? priv.v : null, acted: me && me.act && me.act.k === room.k ? me.act.v : undefined,
      endsAt: room.endsAt, dur: room.dur, now, name: nm, people: () => room.players.filter(p => !room.ps || room.ps.includes(p.id)), send, toast, auto: f => { auto = f; autoK = room.k; } };
  }
  function set(k, html, bind) { if (k === key) return; key = k; auto = null; const kind = k.replace(/[^a-z].*/, ''), again = kind === 'lobby' && lastKind === kind; lastKind = kind; body.innerHTML = html; body.scrollTop = 0; body.classList.remove('in'); if (!again) { void body.offsetWidth; body.classList.add('in'); } body.dataset.p = room && room.phase || ''; if (bind) bind(); }

  /** Tells the TV we're still here, or that this phone was locked or put away. */
  const beat = hidden => { if (room && room.players && !left && mine()) fb.setMe(code, { hb: Date.now(), hidden: !!hidden }).catch(e => console.warn(e)); };
  const vis = () => { const h = document.visibilityState === 'hidden'; heard = Date.now(); beat(h); if (!h) { got = 0; look(); } }, bye = () => beat(true);
  document.addEventListener('visibilitychange', vis); addEventListener('pagehide', bye);
  /* Updates normally arrive by themselves. If they go quiet, or the time is up and nothing changed, go and look: some phones, iPhones above all, can sit on an update until the next one comes. */
  let got = Date.now(), looking = false, slowTill = 0;
  function take(r) { // from either route; older news never replaces newer
    r = defang(r);
    if (r && r.v && room && room.v && r.v < room.v) return false; const same = !!(r && room && r.v && r.v === room.v); if (same) return false;
    gone = r === null; const first = !room; room = r; heard = Date.now(); const n = r && r.note; if (n && n.id !== noteId) { noteId = n.id; if (!first) { note = n; noteT = Date.now() + 6000; menu = false; } } if (r && !n) note = null; paint(); return true;
  }
  const lacks = () => !!(room && room.need && room.need.includes(id) && !(priv && priv.k === room.k)), takePriv = v => { v = defang(v); if (v && priv && v.k < priv.k) return; priv = v; if (room) paint(); };
  async function look() {
    if (looking || gone || document.visibilityState === 'hidden' || !fb.peek) return; looking = true;
    try { const x = await fb.peek(code, lacks()); got = Date.now(); if (x.priv) takePriv(x.priv); if (x.room && take(x.room)) { slowTill = Date.now() + 600000; if (lacks()) got = 0; } } catch (e) { got = Date.now(); console.warn('peek', e); } looking = false;
  }
  function watchful() {
    if (!room || !room.players || room.closed || left) return; const quietFor = Date.now() - got, over = room.endsAt && !room.frozen && room.phase !== 'lobby' && now() > room.endsAt + 3200;
    if (quietFor > (lacks() ? 1200 : over || Date.now() < slowTill ? 1800 : room.phase === 'lobby' ? 9000 : fb.apple ? 2500 : 5000)) look();
  }
  let typed = 0; app.addEventListener('input', () => { if (Date.now() - typed > 8000) { typed = Date.now(); beat(false); } }); // busy writing counts as being here
  const fullBtn = () => { full.style.display = isFull() || !(canFull() || /iP(hone|od)/.test(navigator.userAgent)) ? 'none' : ''; }, touch = matchMedia('(pointer: coarse)').matches;
  let wantFull = touch && !!(me && me.name); const firstTap = () => { if (wantFull && canFull() && !isFull()) goFull(); wantFull = false; }; addEventListener('click', firstTap); // after a reload, the next tap brings it back
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(e => document.addEventListener(e, fullBtn));
  full.onclick = () => { wantFull = false; if (canFull()) return goFull(); menu = false; note = { icon: '📲', text: 'Full screen on an iPhone', sub: 'Tap Safari’s Share button, choose “Add to Home Screen”, then open Game Night from there. It joins as a new player, so do it before the first game and leave the game here first (⋯ menu).' }; noteId = 'full'; noteT = Date.now() + 60000; veils(); };
  async function leave() { left = true; menu = false; veils(); paint(); try { await fb.removePlayer(code, id); } catch (e) { err(e); } }

  function join() {
    const saved = store('gn_me') || {}; face = face || saved.emoji || FACES[Math.floor(Math.random() * FACES.length)];
    set('join', '<h1>Join the game</h1><form><label>Your name<input name="n" maxlength="14" autocomplete="off" value="' + esc(saved.name || '') + '"></label><p class="hint">Pick a face</p><div class="picker">' + FACES.map(f => '<button type="button" data-f="' + f + '">' + f + '</button>').join('') + '</div><button class="btn">I’m in</button></form><p class="credit">coded by <b>whathappened</b></p>', () => {
      const f = body.querySelector('form'), sel = () => body.querySelectorAll('[data-f]').forEach(b => b.classList.toggle('on', b.dataset.f === face)); sel();
      body.querySelectorAll('[data-f]').forEach(b => { b.onclick = () => { face = b.dataset.f; sel(); }; });
      f.onsubmit = async e => { e.preventDefault(); const name = f.n.value.trim(); if (!name) return toast('What should we call you?'); store('gn_me', { name, emoji: face }); joining = true; left = false; keepAwake(); if (touch && canFull() && !isFull()) goFull(); paint(); try { await fb.setMe(code, { name, emoji: face, hb: Date.now(), hidden: false }); } catch (x) { joining = false; err(x); paint(); } };
    });
  }
  /** A planned night: what's been played, what's next, and a button to start it. */
  function lineup() {
    const next = room.plan.find(x => !x.done), few = room.players.length < 2, can = room.pick !== 'host' || boss(), G = g => esc(room.nye ? games[g].nyeName : games[g].name);
    set('lobby' + few + can + boss() + room.nye + JSON.stringify([room.players, room.plan]), '<h2>' + (next ? 'Game ' + (room.plan.indexOf(next) + 1) + ' of ' + room.plan.length : 'That was the last game!') + '</h2>' + (few ? '<p class="hint">You need at least two players.</p>' : '') +
      (can ? '<button class="btn" data-next' + (few ? ' disabled' : '') + '>' + (next ? '▶ Start ' + G(next.g) : '👑 Crown the champion') + '</button>' : '<p class="hint">' + esc(nm(room.host)) + ' starts the next game.</p>') +
      '<div class="line">' + room.plan.map((x, i) => '<div class="' + (x.done ? 'done' : x === next ? 'next' : '') + '"><b>' + (i + 1) + '</b><i>' + games[x.g].icon + '</i><span>' + G(x.g) + '</span><small>' + (x.done ? x.win.length ? '🏆 ' + x.win.map(w => esc(nm(w))).join(', ') : '✓' : x === next ? 'Up next' : '') + '</small></div>').join('') + '</div>' + (boss() ? '<button class="btn alt" data-ctl>👑 Host controls</button>' : ''), () => {
      const b = body.querySelector('[data-next]'), hc = body.querySelector('[data-ctl]'); if (b) b.onclick = () => cmd(next ? { do: 'start', game: next.g } : { do: 'crown' }); if (hc) hc.onclick = () => { menu = 'menu'; veils(); };
    });
  }
  /** This player's place tonight, by stars. */
  const tonight = () => { const s = m => m.stars, my = s(mine()); return { stars: my, place: 1 + room.players.filter(p => s(p) > my).length }; };
  function lobby() {
    if (room.plan) return lineup();
    const two = room.players.length < 2, host = room.pick === 'host' && !boss();
    set('lobby' + two + host + boss() + room.nye + JSON.stringify(room.players), '<h2>' + (host ? esc(nm(room.host)) + ' picks the games' : 'Pick a game') + '</h2>' + (two ? '<p class="hint">You need at least two players.</p>' : '') + '<div class="games">' + GAMES.map(g => '<button data-g="' + g.id + '"' + (two || host ? ' disabled' : '') + '><i>' + g.icon + '</i><span><b>' + esc(room.nye ? g.nyeName : g.name) + '</b><small>' + esc(g.blurb) + ' · ' + g.mins + '&nbsp;min</small></span></button>').join('') + '</div>' +
      (boss() ? '<button class="btn alt" data-ctl>👑 Host controls</button>' : '') + (room.players.some(p => p.stars) ? '<button class="btn alt" data-crown>👑 Crown tonight’s champion</button>' : '') +
      '<details><summary>Add your own question</summary><form><p class="hint">For Who Knows Who? Write {n} where the person’s name goes, like “What did {n} break last year?”</p><input name="t" maxlength="120" autocomplete="off" placeholder="What did {n} …?" aria-label="Your question"><button class="btn alt">Add it</button></form></details>', () => {
      body.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => cmd({ do: 'start', game: b.dataset.g }); });
      const hc = body.querySelector('[data-ctl]'); if (hc) hc.onclick = () => { menu = 'menu'; veils(); };
      const c = body.querySelector('[data-crown]'); if (c) c.onclick = () => cmd({ do: 'crown' });
      const f = body.querySelector('form'); f.onsubmit = e => { e.preventDefault(); const t = f.t.value.trim(); if (!t) return; cmd({ do: 'custom', text: t }); f.t.value = ''; toast('Added. It’ll come up in the next game.'); };
    });
  }
  function paint() {
    const m = room && room.players && !room.closed && mine(); dots.style.display = m && !left && !room.closed ? '' : 'none';
    meEl.textContent = m && !left && !room.closed ? (boss() ? '👑 ' : '') + m.emoji + ' ' + m.name + (m.stars ? '  ★ ' + m.stars : '') : ''; if (m) app.querySelector('.phone').style.setProperty('--c', m.color);
    dock(); fullBtn();
    if (gone) return set('gone', wait('🤔', 'No room called ' + esc(code), 'Check the code on the TV.') + '<a class="btn" href="#">Try another code</a>');
    if (room && room.theme) document.body.dataset.theme = room.theme;
    if (room && room.closed) { veils(); const w = (room.players || []).slice().sort((a, b) => b.stars - a.stars), me2 = w.find(p => p.id === id); return set('closed', wait('👋', 'The host ended the night', 'Thanks for playing!' + (me2 ? ' You finished with ' + me2.stars + ' ★.' : '')) + '<a class="btn" href="#">Join another room</a>'); }
    if (left && room && room.players) { veils(); return set('left', wait('🚪', 'You left the game', 'The others can keep playing.') + '<button class="btn" data-re>Join again</button>', () => { body.querySelector('[data-re]').onclick = () => { left = false; key = ''; paint(); }; }); }
    if (!room || !room.players) return set('load', wait('📺', 'Connecting to the TV…'));
    if (!m) return joining ? set('joining', wait('👋', 'Joining…', 'Make sure the TV is on.')) : join();
    joining = false;
    if (boss() !== wasHost) { wasHost = boss(); menu = false; const f = 'gn_host_' + code; if (wasHost && !sessionStorage.getItem(f)) { sessionStorage.setItem(f, 1); note = { icon: '👑', text: 'You’re the host!', sub: 'Tap ⋯ any time to pause, skip, end a game, change options or close the room.' }; noteId = 'host'; noteT = Date.now() + 12000; } if (!wasHost) sessionStorage.removeItem(f); }
    const p = room.phase; veils();
    if (p === 'lobby') return lobby();
    if (p === 'stand') { const t = tonight(), r = room.pub && room.pub.rows.find(x => x.id === id), d = r && !room.pub.first ? r.from - r.place : 0; return set('stand' + room.k, wait(t.place === 1 ? '👑' : d > 0 ? '🚀' : '⭐', 'You’re ' + NTH(t.place) + ' tonight', t.stars + ' ★ so far' + shift(d))); }
    if (p === 'crown') { // nothing is given away before the TV announces it
      const C = room.pub, i = C.rows.findIndex(r => r.id === id), r = C.rows[i], out = r && i >= C.rows.length - C.n, last = C.n === C.rows.length;
      if (!out) return set('awards' + room.k + C.rolling, wait(C.rolling ? '🥁' : '🎬', C.rolling ? 'It’s down to the champion…' : 'The awards are starting', 'Watch the TV. Your moment is coming.'));
      return set('prize' + room.k + (r.place === 1 || last), '<div class="yay award" style="--late:500ms">' + bits() + '<div class="ring"></div><div class="ic">' + (r.place === 1 ? '🏆' : r.place < 4 ? medal(r.place) : trophy()) + '</div><h2>' + (r.place === 1 ? 'You’re the champion!' : r.place < 4 ? PLACE[r.place] + '!' : 'Participation trophy!') + '</h2><p class="aw">' + (r.line ? esc(r.line) + '<br>' : '') + r.stars + ' ★</p></div>', () => { if (navigator.vibrate) navigator.vibrate(r.place === 1 ? [60, 60, 60, 60, 60, 60, 400] : [60, 60, 160]); });
    }
    const G = games[room.game];
    if (room.tie && !room.tie.includes(id)) return set('tie' + room.k, wait('⚔️', 'Sudden death!', room.tie.map(i => esc(nm(i))).join(' and ') + ' are tied. Cheer them on!'));
    if (room.tie && p === 'intro') return set('intro' + room.k, wait('⚔️', 'Sudden death!', 'You’re tied for first. Tap at exactly zero to win the night.') + '<button class="btn" data-go>Start now</button>', () => { body.querySelector('[data-go]').onclick = () => cmd({ do: 'go' }); });
    if (room.ps && !room.ps.includes(id)) return set('late' + room.k, wait('🍿', 'You’re in soon', 'You’ll join at the next round or the next game.'));
    if (p === 'intro') {
      const own = room.opts.cats === 'all', sw = G.drafts && boss(); // the host decides who chooses the categories
      return set('intro' + room.k + sw + own, wait(G.icon, esc(room.nye ? G.nyeName : G.name), 'How to play is on the TV.') + (sw ? '<div class="catwho"><p>Who chooses the categories?</p><div><button data-w="all" aria-pressed="' + own + '">🗳️ Players</button><button data-w="game" aria-pressed="' + !own + '">🎲 Random</button></div></div>' : '') + '<button class="btn" data-go>Skip the instructions</button>', () => { body.querySelector('[data-go]').onclick = () => cmd({ do: 'go' }); body.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => cmd({ do: 'opt', opt: 'cats', v: b.dataset.w }); }); });
    }
    if (p === 'over') {
      const r = room.pub, i = r.rows.find(x => x.id === id), l = r.link.trim();
      return set('over' + room.k + l, wait(r.coop ? '🤝' : i && i.place === 1 ? '🏆' : '🎉', r.title ? esc(r.title) : i ? (i.place === 1 ? 'You won!' : 'You came ' + ['', '1st', '2nd', '3rd'][i.place] || i.place + 'th') : 'Game over', i ? '+' + i.stars + ' ★' + (r.coop ? '' : ' · ' + i.pts + ' points') : '') + (l ? '<a class="btn" target="_blank" href="' + esc(capsuleLink(l)) + '">Open the predictions link</a>' : '') + '<button class="btn alt mid" data-go>' + 'Continue' + '</button>', () => { body.querySelector('[data-go]').onclick = () => cmd({ do: 'go' }); });
    }
    if (p === 'board') {
      const r = room.pub.rows.find(x => x.id === id); if (!r) return set('board' + room.k, wait('📊', 'Look at the TV')); const up = r.from - r.place;
      return set('board' + room.k, wait(r.place === 1 && r.pts > 0 ? '👑' : up > 0 && !room.pub.first ? '🚀' : '📊', 'You’re ' + NTH(r.place), r.pts + ' points' + (r.pts > r.was ? ' (+' + (r.pts - r.was) + ')' : r.pts < r.was ? ' (−' + (r.was - r.pts) + ')' : '') + shift(room.pub.first ? 0 : up)));
    }
    if (room.review && id in room.win) { // you got it right
      const n = room.win[id], late = p === 'reveal' || p === 'answer' || p === 'solved' || (G.late || []).includes(p) ? 800 : 0, yay = G.cheers || CHEERS;
      return set('win' + room.k, '<div class="yay" style="--late:' + late + 'ms">' + bits() + '<div class="ring"></div><div class="ic">' + ['🎉', '🥳', '🌟', '🏆', '🔥'][room.k % 5] + '</div><h2>' + yay[room.k % yay.length] + '</h2>' + (n ? '<p>+' + n + '</p>' : '') + '</div>', () => { if (navigator.vibrate) setTimeout(() => navigator.vibrate([40, 60, 40, 60, 120]), late); });
    }
    const x = ctx(); if (!x.ready) return;
    const extra = G.pkey ? G.pkey(x) : undefined;
    set([room.k, extra !== undefined ? extra : JSON.stringify(x.acted)].join('~'), G.phone(x), () => { if (G.bind) G.bind(body, { ...x, get pub() { return room.pub; }, get endsAt() { return room.endsAt; }, get acted() { return me && me.act && me.act.k === room.k ? me.act.v : undefined; } }); });
  }
  /** The host's Normal / Fast switch. It stays put for the whole review, so the pill can slide. */
  function dock() {
    const el = app.querySelector('.dock'), on = !!(room && room.players && !room.closed && !left && room.review && mine() && boss()); el.classList.toggle('on', on); if (!on) return;
    if (!el.firstChild) { el.innerHTML = '<p>Review speed</p>' + speed(room.opts.review, 'data-r'); el.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => { const v = b.dataset.r.slice(2); el.querySelector('.speed').classList.toggle('fast', v === 'fast'); if (navigator.vibrate) navigator.vibrate(12); cmd({ do: 'opt', opt: 'review', v }); }; }); }
    el.querySelector('.speed').classList.toggle('fast', room.opts.review === 'fast'); el.querySelectorAll('[data-r]').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === 'r-' + room.opts.review));
  }
  const shift = d => d ? d > 0 ? ' · ▲ up ' + d : ' · ▼ down ' + -d : '';
  const CHEERS = ['Correct!', 'You got it!', 'Nailed it!', 'Yes!', 'Brilliant!', 'Spot on!'], NTH = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const bits = () => '<div class="bits">' + Array.from({ length: 34 }, (_, i) => '<i style="--x:' + Math.round(Math.random() * 100) + ';--d:' + (Math.random() * 0.5).toFixed(2) + 's;--r:' + Math.round(Math.random() * 720 - 360) + 'deg;--h:' + (40 + Math.round(Math.random() * 45)) + ';background:' + ['#ff6b5e', '#2fd0b5', '#ffc93c', '#fff', '#5aa9ff', '#ff8fd0'][i % 6] + '"></i>').join('') + '</div>';
  let veilKey = '';
  function veils() {
    const on = room.players && !room.closed && !left && mine(), k = !on ? '' : Date.now() - heard > 60000 ? 'lost' : room.mid ? room.mid : room.ask ? 'ask' + room.ask.pid + room.ask.do : note ? 'note' + noteId : room.hold && !menu ? 'hold' : room.frozen && !menu ? 'paused' + boss() : menu ? 'menu' + menu + boss() + room.k + room.paused + JSON.stringify([room.players.map(p => p.name), room.opts, room.host, sure && sure.t]) : ''; if (k === veilKey) return; veilKey = k; veil.classList.toggle('on', !!k);
    if (!k) { veil.innerHTML = ''; return; }
    if (k === 'lost') { veil.innerHTML = wait('📺', 'Lost touch with the TV', 'The game may have been closed. This goes away if the TV comes back.') + '<a class="btn ghost" href="#">Leave</a>'; return; }
    if (room.ask && !room.mid) {
      const mineAsk = room.ask.pid === id, end = room.ask.do === 'end';
      if (boss() && !mineAsk) { veil.innerHTML = wait('✋', esc(nm(room.ask.pid)) + (end ? ' wants to end the game' : ' wants to remove ' + esc(nm(room.ask.who))), 'The game is paused until you decide, here or on the TV.') + '<button class="btn" data-a="0">' + (end ? 'Keep playing' : 'No') + '</button><button class="btn alt mid" data-a="1">' + (end ? 'End the game' : 'Remove them') + '</button>'; veil.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => cmd({ do: 'answer', yes: b.dataset.a === '1' }); }); return; } veil.innerHTML = wait('✋', mineAsk ? 'Waiting for the host' : esc(nm(room.ask.pid)) + (end ? ' wants to end the game' : ' wants to remove someone'), mineAsk ? 'They can say yes on the TV or their phone.' : 'The host is deciding.') + (mineAsk ? '<button class="btn alt mid">Never mind</button>' : '');
      if (mineAsk) veil.querySelector('button').onclick = () => cmd({ do: 'nvm' }); return;
    }
    if (note && !room.mid) { veil.innerHTML = wait(note.icon, esc(note.text), note.sub) + '<button class="btn">OK</button>'; veil.querySelector('button').onclick = () => { note = null; veils(); }; return; }
    if (room.hold && !menu && !room.mid) { veil.innerHTML = wait('⏸️', 'One moment', 'The host has the menu open.'); return; }
    if (room.mid) { veil.innerHTML = wait(room.mid === 'party' ? '🎆' : '🥂', room.mid === 'party' ? 'Happy New Year!' : 'Look at the TV!', room.mid === 'party' ? 'Go hug someone.' : 'It’s almost midnight.'); return; }
    if (room.frozen && !menu) { veil.innerHTML = wait('⏸️', 'Paused', boss() ? '' : esc(nm(room.host)) + ' can resume the game.') + (boss() ? '<button class="btn" data-r>Resume</button><button class="btn alt mid" data-h>Host controls</button>' : ''); if (boss()) { veil.querySelector('[data-r]').onclick = () => cmd({ do: 'resume' }); veil.querySelector('[data-h]').onclick = () => { menu = 'menu'; veils(); }; } return; }
    if (boss()) return hostMenu();
    const play = !!room.game;
    veil.innerHTML = (play ? '<button class="btn alt" data-m="end">Ask to end this game</button>' : '') + '<details><summary>Ask to remove a player</summary><div class="stack">' + room.players.filter(p => p.id !== id).map(p => '<button class="btn alt" data-kick="' + p.id + '">' + esc(p.emoji + ' ' + p.name) + '</button>').join('') + '</div></details><button class="btn alt" data-leave>Leave the game</button><button class="btn ghost" data-x>Close</button>';
    veil.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => cmd({ do: b.dataset.m }); });
    veil.querySelectorAll('[data-kick]').forEach(b => { b.onclick = () => cmd({ do: 'kick', pid: b.dataset.kick }); });
    veil.querySelector('[data-leave]').onclick = e => { if (e.target.dataset.sure) return leave(); e.target.dataset.sure = 1; e.target.textContent = 'Tap again to leave'; };
    veil.querySelector('[data-x]').onclick = () => { menu = false; veils(); };
  }
  /** The host's controls: the same as the TV's menu, apart from the New Year's mode, which only the TV can change. */
  function hostMenu() {
    const play = room.phase !== 'lobby' && room.phase !== 'crown' && room.phase !== 'stand', b = (k, l, c) => '<button class="btn ' + (c === undefined ? 'alt' : c) + '" data-k="' + k + '">' + l + '</button>', go = p => { menu = p; veils(); }, top = t => '<h2>' + t + '</h2>';
    const ask = (t, s, y, m) => { sure = { t, s, y, m }; go('sure'); };
    if (menu === 'sure') veil.innerHTML = wait('🤔', esc(sure.t), sure.s) + b('no', 'Cancel', '') + b('yes', sure.y, 'red');
    else if (menu === 'options') veil.innerHTML = top('Options') + OPTS.filter(o => !o.tv).map(o => o.h ? '<h3>' + o.h + '</h3>' : '<label class="sel-row">' + o.l + '<select data-o="' + o.id + '">' + o.v.map(([v, l], i) => '<option value="' + i + '"' + (room.opts[o.id] === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>').join('') + '<p class="hint">New Year’s mode is changed on the TV. Game settings start with the next game.</p>' + b('back', 'Done', '');
    else if (menu === 'players') veil.innerHTML = top('Players') + (room.players.length < 2 ? '<p class="hint">Nobody else is here yet.</p>' : '') + room.players.filter(p => p.id !== id).map(p => '<div class="prow"><span>' + esc(p.emoji + ' ' + p.name) + (room.away.includes(p.id) ? ' 💤' : '') + '</span><button class="btn alt" data-mk="' + p.id + '">👑 Make host</button><button class="btn red" data-rm="' + p.id + '">Remove</button></div>').join('') + b('back', 'Back', '');
    else veil.innerHTML = top('👑 Host controls') + (play ? (room.paused ? b('resume', 'Resume', '') : b('pause', 'Pause', '')) + (room.phase === 'over' ? '' : b('skip', 'Skip ahead') + b('end', 'End this game')) : '') + b('options', 'Options') + b('players', 'Players') + b('reset', 'Reset the night') + b('exit', 'Close the room', 'red') + b('leave', 'Leave the game') + b('close', 'Close this menu', 'ghost');
    const A = {
      no: () => go('menu'), back: () => go('menu'), close: () => go(false), options: () => go('options'), players: () => go('players'), pause: () => cmd({ do: 'pause' }), resume: () => cmd({ do: 'resume' }), skip: () => cmd({ do: 'skip' }),
      yes: () => { const m = sure.m; sure = null; menu = false; if (m === 'leave') leave(); else cmd(m); },
      end: () => ask('End this game?', 'The points so far count toward the night.', 'End the game', { do: 'end' }), reset: () => ask('Reset the night?', 'Stops any game and sets everyone’s stars back to zero.', 'Reset', { do: 'reset' }),
      exit: () => ask('Close the room?', 'The night ends for everyone, and scores are lost.', 'Close the room', { do: 'exit' }), leave: () => ask('Leave the game?', 'The next person who joined becomes the host.', 'Leave', 'leave')
    };
    veil.querySelectorAll('[data-k]').forEach(e => { e.onclick = A[e.dataset.k]; });
    veil.querySelectorAll('[data-o]').forEach(e => { e.onchange = () => cmd({ do: 'opt', opt: e.dataset.o, v: OPTS.find(o => o.id === e.dataset.o).v[+e.value][0] }, true); });
    veil.querySelectorAll('[data-mk]').forEach(e => { e.onclick = () => ask('Make ' + nm(e.dataset.mk) + ' the host?', 'You’ll lose these controls.', 'Make host', { do: 'host', pid: e.dataset.mk }); });
    veil.querySelectorAll('[data-rm]').forEach(e => { e.onclick = () => ask('Remove ' + nm(e.dataset.rm) + '?', 'They can scan the code to join again.', 'Remove', { do: 'kick', pid: e.dataset.rm }); });
  }
  dots.onclick = () => { menu = menu ? false : 'menu'; veils(); };
  const hbt = setInterval(() => { if (document.visibilityState !== 'hidden') beat(false); }, 20000);
  const iv = setInterval(() => {
    if (!room || !room.players || room.closed) return; watchful(); if (note && Date.now() > noteT) note = null; veils();
    const s = room.endsAt && room.phase !== 'crown' && room.phase !== 'over' && room.phase !== 'intro' && room.phase !== 'read' ? Math.max(0, Math.ceil((room.endsAt - (room.frozen || now())) / 1000)) : 0, t = !s || left || (room.game === 'countdown') ? '' : s > 99 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : String(s);
    if (timer.textContent !== t) { timer.textContent = t; timer.classList.toggle('hot', s <= 5); }
    if (auto && autoK === room.k && !room.frozen && now() >= room.endsAt) { const f = auto; auto = null; f(); }
  }, 150);
  subs.push(fb.watchRoom(code, r => { got = Date.now(); take(r); }, e => { console.error(e); body.innerHTML = wait('😵', 'Couldn’t connect', e.code === 'permission-denied' ? 'The database rules haven’t been published yet.' : 'Check your connection and reload.'); }));
  subs.push(fb.watchPriv(code, takePriv, console.error));
  fb.syncClock(code).then(o => { off = o; }).catch(e => console.warn('clock', e));
  document.addEventListener('pointerdown', keepAwake, { once: true });
  return () => { bye(); clearInterval(iv); clearInterval(hbt); document.removeEventListener('visibilitychange', vis); removeEventListener('pagehide', bye); removeEventListener('click', firstTap); ['fullscreenchange', 'webkitfullscreenchange'].forEach(e => document.removeEventListener(e, fullBtn)); subs.forEach(f => f()); };
}
