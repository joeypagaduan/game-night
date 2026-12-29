// The TV: runs the engine, draws the 1920 x 1080 stage, plays sounds.
import { Engine } from './engine.js';
import { GAMES } from './games/index.js';
import { esc, joinLink, capsuleLink, qrSvg, keepAwake, toast } from './util.js';
import { face, big } from './ui.js';
import * as FX from './fx.js';
const KEY = 'gn_host', qs = new URLSearchParams(location.search);

/** The title sequence, about 5 seconds. A click or key skips it. */
function opening(app, logo) {
  return new Promise(res => {
    const by = 'whathappened', icons = ['⏱️', '🕵️', '🎨', '🧠', '🔐'], timers = [];
    app.innerHTML = '<div class="stage opening"><div class="rays"></div><div class="oicons">' + icons.map((x, i) => '<i style="--i:' + i + '">' + x + '</i>').join('') + '</div><h1 class="logo" aria-label="Game Night">' + logo('Game Night') + '</h1><p class="credit">coded by <b></b><u></u></p><canvas></canvas></div>';
    const st = app.firstChild, fit = () => { st.style.transform = 'translate(-50%,-50%) scale(' + Math.min(innerWidth / 1920, innerHeight / 1080) + ')'; }; fit();
    const b = st.querySelector('.credit b'), at = (ms, f) => timers.push(setTimeout(f, ms)), end = () => { timers.forEach(clearTimeout); removeEventListener('pointerdown', end); removeEventListener('keydown', end); res(); };
    FX.initFx(st.querySelector('canvas')); FX.sound('open');
    at(2500, () => { FX.confetti(480, 480); FX.confetti(1440, 480); });
    [...by].forEach((_, i) => at(3000 + i * 85, () => { b.textContent = by.slice(0, i + 1); FX.sound('key'); }));
    at(5900, end); at(400, () => { addEventListener('pointerdown', end); addEventListener('keydown', end); });
  });
}

export async function start(app, fb) {
  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (saved && (Date.now() - saved.t > 12 * 3600e3 || saved.me !== fb.uid())) saved = null;
  document.body.className = 'tvmode'; const logo = (t, d) => [...t].map((ch, i) => ch === ' ' ? ' ' : '<span style="--i:' + (i + (d || 0)) + '">' + ch + '</span>').join('');
  const resume = await new Promise(res => {
    app.innerHTML = '<div class="tvstart"><div class="rays"></div><h1 class="logo live" aria-label="Game Night">' + logo('Game Night') + '</h1><p class="credit">coded by <b>whathappened</b></p><button class="btn" data-a="' + (saved ? 1 : 0) + '">' + (saved ? 'Back to room ' + saved.code : 'Start the show') + '</button>' + (saved ? '<button class="btn ghost" data-a="0">New room</button>' : '') + '<p>Turn the TV’s sound up.</p></div>'; app.querySelector('[data-a]').focus();
    app.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { FX.unlockSound(); if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); res(b.dataset.a === '1'); }; });
  });
  if (!resume) saved = null;
  const [[code, off]] = await Promise.all([(async () => { const c = saved ? saved.code : await fb.createRoom(); return [c, await fb.syncClock(c).catch(e => { console.warn(e); return 0; })]; })(), saved ? 0 : opening(app, logo)]), now = () => Date.now() + off;
  // midnight by this device's clock, on New Year's Eve only (?midnight=30 pretends it's 30 seconds away)
  const d = new Date(), eve = d.getMonth() === 11 && d.getDate() === 31;
  const midnight = qs.has('midnight') ? now() + qs.get('midnight') * 1000 : eve ? new Date(d.getFullYear() + 1, 0, 1).getTime() + off : 0;
  const year = qs.has('midnight') || d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();

  app.innerHTML = '<div class="stage"><div class="rays"></div><header><span class="mini"></span><span class="ttl"></span><span class="timer"></span></header><main></main><div class="wipe"></div><div class="over"></div><canvas id="fx"></canvas></div><nav class="tvbar"><button data-do="skip">Next ▸</button><button data-do="pause">Pause</button><button data-do="end">Menu</button><button data-snd>Sound</button><button data-full>Full screen</button></nav>';
  const stage = app.querySelector('.stage'), main = stage.querySelector('main'), over = stage.querySelector('.over'), timer = stage.querySelector('.timer');
  const fit = () => { stage.style.transform = 'translate(-50%,-50%) scale(' + Math.min(innerWidth / 1920, innerHeight / 1080) + ')'; }; fit(); addEventListener('resize', fit);
  FX.initFx(stage.querySelector('canvas')); keepAwake();
  const url = joinLink(code), qr = qrSvg(url); let mounted = false, bad = 0;
  const fail = e => { console.error(e); if (Date.now() - bad > 8000) { bad = Date.now(); toast('Trouble reaching the internet: ' + (e.code || e.message)); } };
  const io = {
    now, midnight, speed: +qs.get('fast') || 1,
    room: v => fb.setRoom(code, v).catch(fail), priv: (id, v) => fb.setPriv(code, id, v).catch(fail), kick: id => fb.removePlayer(code, id).catch(fail),
    capsule: (v, cb) => fb.saveCapsule(v).then(cb).catch(fail),
    save: S => { try { localStorage.setItem(KEY, JSON.stringify({ code, S, me: fb.uid(), t: Date.now() })); } catch (e) { console.warn(e); } },
    sfx: (n, opt) => { FX.sound(n, opt); if (n === 'reveal' && !opt) setTimeout(() => FX.confetti(960, 380, 70), 800); if (n === 'strike') main.animate([0, -22, 18, -12, 7, 0].map(x => ({ transform: 'translateX(' + x + 'px)' })), 420); if (n === 'fanfare') { FX.confetti(480, 420); FX.confetti(1440, 420); } if (n === 'yay') FX.confetti(960, 380, 60); if (n === 'midnight') { FX.fireworksShow(50); FX.confetti(960, 300, 260); } },
    draw: () => { if (mounted) draw(); }
  };
  const eng = new Engine(GAMES, io, saved && saved.S); const S = eng.S;
  const title = G => S.nye ? G.nyeName : G.name;

  function lobby() {
    const ids = eng.ids().sort((a, b) => (S.stars[b] || 0) - (S.stars[a] || 0));
    return '<div class="lobby"><section class="join">' + qr + '<p>Scan to join, or go to<br><b>' + esc(url.replace(/^https?:\/\//, '').replace(/#.*/, '')) + '</b></p><p class="code">' + code + '</p></section><section class="who"><h1 class="logo live">' + (S.nye ? logo('New Year’s') + '<br>' + logo('Game Night', 5) : logo('Game Night')) + '</h1>' + (S.nye && midnight ? '<p class="mid" data-mid></p>' : '') +
      '<div class="faces">' + ids.map(id => face(eng, id) + (S.plays ? '<b class="star">★ ' + (S.stars[id] || 0) + '</b>' : '')).map(x => '<div>' + x + '</div>').join('') + '</div><p class="sub">' + (ids.length < 2 ? 'Waiting for ' + (ids.length ? 'one more player' : 'players') + '…' : 'Pick a game on any phone!') + '</p></section></div>';
  }
  function results(crown) {
    const r = crown ? eng.ids().map(id => ({ id, stars: S.stars[id] || 0 })).sort((a, b) => b.stars - a.stars) : S.result.rows;
    const res = S.result || {}, link = !crown && res.link && res.link.trim();
    return (crown ? big('Tonight’s champion', r[0] ? face(eng, r[0].id) : '') : big(res.coop ? 'Team result' : 'Winner', res.title ? esc(res.title) : r[0] ? r.filter(x => x.place === 1).slice(0, 3).map(x => face(eng, x.id)).join(' ') : '', esc(res.note))) +
      '<div class="resrow">' + (link ? qrSvg(capsuleLink(link)) : '') + '<div class="rows">' + r.slice(0, 8).map((x, i) => '<div class="rw" style="--i:' + i + '">' + face(eng, x.id) + '<span>' + (crown || res.coop ? '' : x.pts + ' points') + '</span><b>' + (crown ? '★ ' + x.stars : '+' + x.stars + ' ★') + '</b></div>').join('') + '</div></div>';
  }
  /** Big groups or long answers: make everything smaller until it fits. */
  function shrink() {
    const ks = [...main.children]; if (getComputedStyle(main).flexDirection === 'row') return;
    const gaps = (parseFloat(getComputedStyle(main).rowGap) || 0) * (ks.length - 1), px = stage.getBoundingClientRect().height / 1080;
    for (let z = 1, i = 0; i < 6; i++) {
      const tall = ks.reduce((a, k) => a + k.getBoundingClientRect().height, 0) / px + gaps; if (tall <= main.clientHeight) return;
      z *= Math.max(0.7, main.clientHeight / tall) * 0.98; ks.forEach(k => { k.style.zoom = z; });
    }
  }
  /** Updates the page in place, so things already on screen keep moving instead of starting over. */
  function morph(a, b) {
    const A = [...a.childNodes], B = [...b.childNodes];
    B.forEach((n, i) => {
      const o = A[i]; if (!o) return a.append(n);
      if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) return o.replaceWith(n);
      if (n.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
      if (o.matches('[data-live],[data-mid]')) return;
      for (const t of [...o.attributes]) if (!n.hasAttribute(t.name)) o.removeAttribute(t.name);
      for (const t of n.attributes) if (o.getAttribute(t.name) !== t.value) o.setAttribute(t.name, t.value);
      morph(o, n);
    });
    A.slice(B.length).forEach(n => n.remove());
  }
  /** Scores count up from what they were. */
  let pts = {};
  function countUp() {
    main.querySelectorAll('[data-p]').forEach(el => {
      const to = +el.textContent, id = el.dataset.p, from = Math.min(pts[id] || 0, to); pts[id] = to; if (from === to) return;
      const wait = S.phase === 'reveal' || S.phase === 'answer' ? 1300 : 500, t0 = performance.now() + wait; el.textContent = from;
      const go = t => { if (!el.isConnected) return; const x = Math.max(0, Math.min(1, (t - t0) / 700)); el.textContent = Math.round(from + (to - from) * (1 - (1 - x) ** 3)); if (x < 1) requestAnimationFrame(go); else el.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], 260); };
      requestAnimationFrame(go);
    });
  }
  function wipe(icon) { const w = stage.querySelector('.wipe'); w.innerHTML = '<i></i><i></i><i></i><i></i><i></i><b>' + icon + '</b>'; setTimeout(() => { w.innerHTML = ''; }, 1500); }
  let last = '', lastK = -1, lastOver = '', ballAt = '';
  function draw() {
    const G = S.game && eng.games[S.game]; let h;
    if (S.phase === 'lobby') h = lobby();
    else if (S.phase === 'crown') h = results(true);
    else if (S.phase === 'intro') { const how = S.g.ps.length === 2 && G.how2 ? G.how2 : G.how; h = '<div class="intro"><div class="ic">' + G.icon + '</div><h1>' + esc(title(G)) + '</h1><ol>' + how.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></div>'; }
    else if (S.phase === 'over') h = results();
    else h = G.tv(eng);
    if (lastK !== S.k) { // a new screen
      if (S.phase === 'intro' && lastK !== -1) wipe(G.icon);
      if (S.phase === 'intro' || S.phase === 'lobby') pts = {};
      lastK = S.k; last = h; main.innerHTML = h; main.className = 'enter p-' + S.phase + ' g-' + (S.game || 'none'); shrink(); countUp();
      const ball = main.querySelector('.ball'); if (ball) { const to = ball.style.bottom; if (ballAt && S.g.i > 0 || S.phase === 'open') { ball.style.bottom = ballAt || to; ball.getBoundingClientRect(); ball.style.bottom = to; } ballAt = to; } else ballAt = '';
    } else if (h !== last) { last = h; const t = main.cloneNode(false); t.innerHTML = h; morph(main, t); shrink(); }
    stage.querySelector('.mini').textContent = S.phase === 'lobby' ? '' : 'Join: ' + code;
    stage.querySelector('.ttl').textContent = G ? G.icon + ' ' + title(G) : '';
    const o = S.mid ? '<div class="midnight"><h1 data-ny></h1><p>' + (S.mid === 'party' ? 'Happy New Year!' : 'Get ready…') + '</p></div>' : S.frozen ? '<div class="midnight"><h1>Paused</h1><p>Resume from any phone</p></div>' : '';
    if (o !== lastOver) { over.innerHTML = o; lastOver = o; }
    app.querySelector('[data-do=pause]').textContent = S.frozen ? 'Resume' : 'Pause';
  }
  let lastN = '';
  function frame() {
    if (!stage.isConnected) return; requestAnimationFrame(frame);
    const G = S.game && eng.games[S.game], t = S.frozen || now(), left = Math.max(0, Math.ceil((S.endsAt - t) / 1000));
    const txt = !S.endsAt || S.early || (S.game === 'countdown' && S.phase === 'run') ? '' : left > 99 ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : String(left);
    if (timer.textContent !== txt) { timer.textContent = txt; const hot = left <= 5 && eng.waiting(); timer.classList.toggle('hot', !!hot); if (hot && left && !S.frozen) { FX.sound('tick'); timer.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], 300); } }
    if (G && G.frame && !S.frozen) G.frame(eng, main);
    const m = main.querySelector('[data-mid]');
    if (m) { const s = Math.max(0, Math.ceil((midnight - now()) / 1000)), x = s ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') + ' to ' + year : 'Happy ' + year + '!'; if (m.textContent !== x) m.textContent = x; }
    const ny = over.querySelector('[data-ny]');
    if (ny) { const s = Math.ceil((midnight - now()) / 1000), x = s > 0 ? String(s) : String(year); if (x !== lastN) { ny.textContent = lastN = x; ny.animate([{ transform: 'scale(' + (s > 0 ? 1.4 : 0.2) + ')', opacity: 0.3 }, { transform: 'scale(1)', opacity: 1 }], { duration: s > 0 ? 350 : 900, easing: 'cubic-bezier(.2,.9,.3,1.35)' }); if (s > 0) FX.sound('tick'); } }
  }
  mounted = true; eng.dirty = true; eng.flush(); requestAnimationFrame(frame);
  const iv = setInterval(() => { try { eng.tick(); } catch (e) { console.error(e); } }, 150);
  const un = fb.watchPlayers(code, l => { try { eng.onPlayers(l); } catch (e) { console.error(e); } }, fail);
  const tv = m => { eng.cmd({ ...m, k: S.k }, 'tv'); eng.flush(); };
  app.querySelectorAll('[data-do]').forEach(b => { b.onclick = () => { tv({ do: b.dataset.do === 'pause' && S.frozen ? 'resume' : b.dataset.do }); b.blur(); }; });
  let snd = true; app.querySelector('[data-snd]').onclick = e => { snd = !snd; FX.setSound(snd); FX.unlockSound(); e.target.textContent = snd ? 'Sound' : 'Muted'; };
  app.querySelector('[data-full]').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
  let idle; const move = () => { document.body.classList.add('awake'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.remove('awake'), 3000); }; addEventListener('pointermove', move); addEventListener('pointerdown', move);
  if (qs.has('demo')) window.__eng = eng;
  return () => { clearInterval(iv); un(); removeEventListener('resize', fit); removeEventListener('pointermove', move); removeEventListener('pointerdown', move); };
}
