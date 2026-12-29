// A phone: joins a room, shows whatever this player needs right now, sends what they do.
import { GAMES } from './games/index.js';
import { esc, toast, keepAwake, capsuleLink } from './util.js';
import { wait } from './ui.js';
const FACES = ['🦊', '🐼', '🐸', '🦄', '🐙', '🦖', '🐝', '🦩', '🐧', '🦁', '🐨', '🐳', '🍕', '🌮', '🍩', '🥑', '🎸', '🚀', '👑', '👻', '🤖', '🧙', '🕺', '💃'];
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };

export async function start(app, fb, code) {
  const id = fb.uid(), subs = []; let room = null, priv = null, me = await fb.getMe(code).catch(() => null), key = '', lastKind = '', auto = null, autoK = 0, menu = false, off = 0, face = '', joining = false, gone = false;
  const now = () => Date.now() + off, games = Object.fromEntries(GAMES.map(g => [g.id, g]));
  app.innerHTML = '<main class="phone"><header><span class="me"></span><span class="timer"></span><button class="dots" aria-label="Menu">⋯</button></header><div class="body"></div><div class="veil"></div></main>';
  app.firstChild.addEventListener('submit', e => e.preventDefault()); // a form must never reload the page mid-game
  const body = app.querySelector('.body'), veil = app.querySelector('.veil'), timer = app.querySelector('.timer'), meEl = app.querySelector('.me'), dots = app.querySelector('.dots');
  const err = e => { console.error(e); toast(e.code === 'permission-denied' ? 'The TV’s database rules need publishing.' : 'Couldn’t send. Check your connection.'); };
  const cmd = m => { menu = false; fb.setMe(code, { cmd: { ...m, k: room.k, id: Math.random().toString(36).slice(2) } }).catch(err); paint(); };
  const send = v => { me = { ...me, act: { k: room.k, v } }; fb.setMe(code, { act: me.act }).catch(err); if (navigator.vibrate) navigator.vibrate(15); paint(); };
  const mine = () => room.players.find(p => p.id === id), nm = i => (room.players.find(p => p.id === i) || { name: 'Someone' }).name;

  function ctx() {
    const G = games[room.game], ready = !room.need.includes(id) || (priv && priv.k === room.k);
    return { G, ready, id, phase: room.phase, pub: room.pub, priv: room.need.includes(id) && ready ? priv.v : null, acted: me && me.act && me.act.k === room.k ? me.act.v : undefined,
      endsAt: room.endsAt, dur: room.dur, now, name: nm, send, toast, auto: f => { auto = f; autoK = room.k; } };
  }
  function set(k, html, bind) { if (k === key) return; key = k; auto = null; const kind = k.replace(/[^a-z].*/, ''), again = kind === 'lobby' && lastKind === kind; lastKind = kind; body.innerHTML = html; body.scrollTop = 0; body.classList.remove('in'); if (!again) { void body.offsetWidth; body.classList.add('in'); } body.dataset.p = room && room.phase || ''; if (bind) bind(); }

  function join() {
    const saved = store('gn_me') || {}; face = face || saved.emoji || FACES[Math.floor(Math.random() * FACES.length)];
    set('join', '<h1>Join the game</h1><form><label>Your name<input name="n" maxlength="14" autocomplete="off" value="' + esc(saved.name || '') + '"></label><p class="hint">Pick a face</p><div class="picker">' + FACES.map(f => '<button type="button" data-f="' + f + '">' + f + '</button>').join('') + '</div><button class="btn">I’m in</button></form><p class="credit">coded by <b>whathappened</b></p>', () => {
      const f = body.querySelector('form'), sel = () => body.querySelectorAll('[data-f]').forEach(b => b.classList.toggle('on', b.dataset.f === face)); sel();
      body.querySelectorAll('[data-f]').forEach(b => { b.onclick = () => { face = b.dataset.f; sel(); }; });
      f.onsubmit = async e => { e.preventDefault(); const name = f.n.value.trim(); if (!name) return toast('What should we call you?'); store('gn_me', { name, emoji: face }); joining = true; keepAwake(); paint(); try { await fb.setMe(code, { name, emoji: face }); } catch (x) { joining = false; err(x); paint(); } };
    });
  }
  function lobby() {
    const two = room.players.length < 2;
    set('lobby' + two + room.nye + JSON.stringify(room.players), '<h2>Pick a game</h2>' + (two ? '<p class="hint">You need at least two players.</p>' : '') + '<div class="games">' + GAMES.map(g => '<button data-g="' + g.id + '"' + (two ? ' disabled' : '') + '><i>' + g.icon + '</i><span><b>' + esc(room.nye ? g.nyeName : g.name) + '</b><small>' + esc(g.blurb) + ' · ' + g.mins + '&nbsp;min</small></span></button>').join('') + '</div>' +
      (room.players.some(p => p.stars) ? '<button class="btn alt" data-crown>👑 Crown tonight’s champion</button>' : '') +
      '<details><summary>Add your own question</summary><form><p class="hint">For Who Knows Who? Write {n} where the person’s name goes, like “What did {n} break last year?”</p><input name="t" maxlength="120" autocomplete="off" placeholder="What did {n} …?" aria-label="Your question"><button class="btn alt">Add it</button></form></details>' +
      '<label class="tog"><input type="checkbox"' + (room.nye ? ' checked' : '') + '> New Year’s edition</label>', () => {
      body.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => cmd({ do: 'start', game: b.dataset.g }); });
      const c = body.querySelector('[data-crown]'); if (c) c.onclick = () => cmd({ do: 'crown' });
      body.querySelector('.tog input').onchange = e => cmd({ do: 'nye', on: e.target.checked });
      const f = body.querySelector('form'); f.onsubmit = e => { e.preventDefault(); const t = f.t.value.trim(); if (!t) return; cmd({ do: 'custom', text: t }); f.t.value = ''; toast('Added. It’ll come up in the next game.'); };
    });
  }
  function paint() {
    const m = room && room.players && mine(); dots.style.display = m ? '' : 'none';
    meEl.textContent = m ? m.emoji + ' ' + m.name + (m.stars ? '  ★ ' + m.stars : '') : ''; if (m) app.querySelector('.phone').style.setProperty('--c', m.color);
    if (gone) return set('gone', wait('🤔', 'No room called ' + esc(code), 'Check the code on the TV.') + '<a class="btn" href="#">Try another code</a>');
    if (!room || !room.players) return set('load', wait('📺', 'Connecting to the TV…'));
    if (!m) return joining ? set('joining', wait('👋', 'Joining…', 'Make sure the TV is on.')) : join();
    joining = false; const p = room.phase; veils();
    if (p === 'lobby') return lobby();
    if (p === 'crown') return set('crown', wait('👑', 'Look at the TV'));
    const G = games[room.game];
    if (room.ps && !room.ps.includes(id)) return set('late' + room.k, wait('🍿', 'You’re in soon', 'You’ll join at the next round or the next game.'));
    if (p === 'intro') return set('intro' + room.k, wait(G.icon, esc(room.nye ? G.nyeName : G.name), 'How to play is on the TV.') + '<button class="btn" data-go>Skip the instructions</button>', () => { body.querySelector('[data-go]').onclick = () => cmd({ do: 'go' }); });
    if (p === 'over') {
      const r = room.pub, i = r.rows.find(x => x.id === id), l = r.link.trim();
      return set('over' + room.k + l, wait(r.coop ? '🤝' : i && i.place === 1 ? '🏆' : '🎉', r.title ? esc(r.title) : i ? (i.place === 1 ? 'You won!' : 'You came ' + ['', '1st', '2nd', '3rd'][i.place] || i.place + 'th') : 'Game over', i ? '+' + i.stars + ' ★' + (r.coop ? '' : ' · ' + i.pts + ' points') : '') + (l ? '<a class="btn" target="_blank" href="' + esc(capsuleLink(l)) + '">Open the predictions link</a>' : '') + '<button class="btn alt mid" data-go>Back to the games</button>', () => { body.querySelector('[data-go]').onclick = () => cmd({ do: 'go' }); });
    }
    const x = ctx(); if (!x.ready) return;
    const extra = G.pkey ? G.pkey(x) : undefined;
    set([room.k, extra !== undefined ? extra : JSON.stringify(x.acted)].join('~'), G.phone(x), () => { if (G.bind) G.bind(body, { ...x, get pub() { return room.pub; }, get endsAt() { return room.endsAt; }, get acted() { return me && me.act && me.act.k === room.k ? me.act.v : undefined; } }); });
  }
  let veilKey = '';
  function veils() {
    const k = room.mid ? room.mid : room.frozen ? 'paused' : menu ? 'menu' + room.k + room.players.length : ''; if (k === veilKey) return; veilKey = k; veil.classList.toggle('on', !!k);
    if (!k) { veil.innerHTML = ''; return; }
    if (room.mid) { veil.innerHTML = wait(room.mid === 'party' ? '🎆' : '🥂', room.mid === 'party' ? 'Happy New Year!' : 'Look at the TV!', room.mid === 'party' ? 'Go hug someone.' : 'It’s almost midnight.'); return; }
    if (room.frozen) { veil.innerHTML = wait('⏸️', 'Paused') + '<button class="btn">Resume</button>'; veil.querySelector('button').onclick = () => cmd({ do: 'resume' }); return; }
    const play = room.phase !== 'lobby';
    veil.innerHTML = (play ? '<button class="btn" data-m="skip">Move on now</button><button class="btn alt" data-m="pause">Pause</button><button class="btn alt" data-m="end">End this game</button>' : '') + '<details><summary>Remove a player</summary><div class="stack">' + room.players.filter(p => p.id !== id).map(p => '<button class="btn alt" data-kick="' + p.id + '">' + esc(p.emoji + ' ' + p.name) + '</button>').join('') + '</div></details><button class="btn ghost" data-x>Close</button>';
    veil.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => cmd({ do: b.dataset.m }); });
    veil.querySelectorAll('[data-kick]').forEach(b => { b.onclick = () => cmd({ do: 'kick', pid: b.dataset.kick }); });
    veil.querySelector('[data-x]').onclick = () => { menu = false; veils(); };
  }
  dots.onclick = () => { menu = !menu; veils(); };
  const iv = setInterval(() => {
    if (!room || !room.players) return;
    const s = room.endsAt && room.phase !== 'over' && room.phase !== 'intro' ? Math.max(0, Math.ceil((room.endsAt - (room.frozen || now())) / 1000)) : 0, t = !s || (room.game === 'countdown') ? '' : s > 99 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : String(s);
    if (timer.textContent !== t) { timer.textContent = t; timer.classList.toggle('hot', s <= 5); }
    if (auto && autoK === room.k && !room.frozen && now() >= room.endsAt) { const f = auto; auto = null; f(); }
  }, 150);
  subs.push(fb.watchRoom(code, r => { gone = r === null; room = r; paint(); }, e => { console.error(e); body.innerHTML = wait('😵', 'Couldn’t connect', e.code === 'permission-denied' ? 'The database rules haven’t been published yet.' : 'Check your connection and reload.'); }));
  subs.push(fb.watchPriv(code, v => { priv = v; if (room) paint(); }, console.error));
  fb.syncClock(code).then(o => { off = o; }).catch(e => console.warn('clock', e));
  document.addEventListener('pointerdown', keepAwake, { once: true });
  return () => { clearInterval(iv); subs.forEach(f => f()); };
}
