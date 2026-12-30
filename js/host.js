// The TV: runs the engine, draws the 1920 x 1080 stage, plays sounds, and has the menus for whoever holds the controller.
import { Engine, code as clipId } from './engine.js';
import { COUNT } from './content/host.js';
import { GAMES } from './games/index.js';
import { esc, joinLink, capsuleLink, qrSvg, keepAwake, toast } from './util.js';
import { face, big, speed, moved } from './ui.js';
import * as AWARDS from './awards.js';
import { createNav } from './nav.js';
import * as PLAN from './plan.js';
import { OPTS } from './options.js';
import * as FX from './fx.js';
const KEY = 'gn_host2', OPT_KEY = 'gn_opts', qs = new URLSearchParams(location.search), USED_KEY = qs.has('demo') ? 'gn_used_demo' : 'gn_used'; // USED_KEY: which questions this TV has asked, so they don't come back soon
const logo = (t, d) => [...t].map((ch, i) => ch === ' ' ? ' ' : '<span style="--i:' + (i + (d || 0)) + '">' + ch + '</span>').join('');

const opts = { len: 1, pace: 1, pick: 'all', cats: 'all', review: 'normal', theme: 'midnight', text: 'normal', motion: 'full', music: 2, voice: 2, sfx: 2 };
try { const o = JSON.parse(localStorage.getItem(OPT_KEY)) || {}; OPTS.forEach(d => { if (d.id in opts && d.v.some(v => v[0] === o[d.id])) opts[d.id] = o[d.id]; }); } catch (e) {}
function applyLook() {
  document.body.dataset.theme = opts.theme; document.body.classList.toggle('calm', opts.motion === 'calm'); document.body.classList.toggle('large', opts.text === 'large');
  FX.setVolumes(opts.sfx, opts.music, opts.voice); try { localStorage.setItem(OPT_KEY, JSON.stringify(opts)); } catch (e) {}
}

/** The title sequence, about 5 seconds. A click or key skips it. */
function opening(app) {
  return new Promise(res => {
    const skip = () => { if (ok) end(); }, nav = createNav({ layer: () => null, press: skip, back: skip, menu: skip }); let ok = false;
    const by = 'whathappened', icons = ['⏱️', '🕵️', '🎨', '🔔', '🔐'], timers = [];
    app.innerHTML = '<div class="stage opening"><div class="rays"></div><div class="oicons">' + icons.map((x, i) => '<i style="--i:' + i + '">' + x + '</i>').join('') + '</div><h1 class="logo" aria-label="Game Night">' + logo('Game Night') + '</h1><p class="credit">coded by <b></b><u></u></p><canvas></canvas></div>';
    const st = app.firstChild, fit = () => { st.style.transform = 'translate(-50%,-50%) scale(' + Math.min(innerWidth / 1920, innerHeight / 1080) + ')'; }; fit();
    const b = st.querySelector('.credit b'), at = (ms, f) => timers.push(setTimeout(f, ms)), end = () => { timers.forEach(clearTimeout); removeEventListener('pointerdown', end); nav.stop(); res(); };
    FX.initFx(st.querySelector('canvas')); FX.sound('open');
    at(2500, () => { FX.confetti(480, 480); FX.confetti(1440, 480); });
    [...by].forEach((_, i) => at(3000 + i * 85, () => { b.textContent = by.slice(0, i + 1); FX.sound('key'); }));
    at(5900, end); at(400, () => { ok = true; addEventListener('pointerdown', end); });
  });
}


/** Runs one room after another, until the page moves on. */
export async function start(app, fb) {
  let stop = null, over = false;
  const run = async () => { const s = await session(app, fb, () => { if (stop) stop(); if (!over) run(); }); if (over) s(); else stop = s; };
  await run(); return () => { over = true; if (stop) stop(); };
}

async function session(app, fb, again) {
  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (saved && (Date.now() - saved.t > 12 * 3600e3 || saved.me !== fb.uid())) saved = null;
  document.body.className = 'tvmode'; applyLook();
  let pad = '', plan = null; const festive = () => { const d = new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() < 4); };
  const resume = await new Promise(res => {
    let ed = null, padText = 'No controller seen yet. Press any button on it.', fit = null;
    const first = () => { ed = null; const n = PLAN.load().length; app.innerHTML = '<div class="tvstart" data-layer="start"><div class="rays"></div><h1 class="logo live" aria-label="Game Night">' + logo('Game Night') + '</h1><p class="credit">coded by <b>whathappened</b></p><button class="btn" data-nav="go" data-first data-a="' + (saved ? 1 : 0) + '">' + (saved ? 'Back to room ' + saved.code : 'Start the show') + '</button>' + (saved ? '<button class="btn ghost" data-nav="new" data-a="0">New room</button>' : '') + '<button class="btn ghost" data-nav="plan">🗓️ ' + (n ? 'Your game night (' + n + (n === 1 ? ' game)' : ' games)') : 'Plan a game night') + '</button><p class="hint" id="pad">' + esc(padText) + '</p></div>'; };
    const planner = () => { app.innerHTML = '<div class="stage planner" data-layer="plan"><div class="rays"></div><h1>Plan a game night</h1>' + PLAN.html(ed, { nye: festive(), buttons: [['go', '▶ Start the game night', ed.list.length ? '' : ' disabled'], ['back', 'Save and go back']] }) + '</div>'; fit(); };
    fit = () => { const s = app.querySelector('.planner'); if (s) s.style.transform = 'translate(-50%,-50%) scale(' + Math.min(innerWidth / 1920, innerHeight / 1080) + ')'; }; addEventListener('resize', fit);
    const leave = () => { PLAN.save(PLAN.ids(ed)); first(); nav.focus('start', 'plan'); nav.paint(); FX.sound('back'); };
    first();
    const nav = createNav({ layer: () => app.querySelector('.tvstart, .planner'), adjust() {}, back() { if (ed) leave(); }, menu() {}, moved: () => FX.sound('move'), seen: (k, v) => { const el = document.getElementById('pad'); if (k === 'pad') pad = v.replace(/ \(.*/, ''); padText = (pad ? '🎮 ' + pad + ' connected' : 'Keyboard connected') + (k === 'pad' ? '. Move with the D-pad, choose with the bottom button.' : ' · last pressed: ' + (k === 'key' ? v + ' key' : 'button ' + v)); if (el) el.textContent = padText; }, press: id => {
      FX.unlockSound(); if (id === 'plan') { ed = PLAN.make(PLAN.load()); planner(); nav.paint(); FX.sound('ok'); return; }
      if (id === 'pl:back') return leave();
      if (id !== 'pl:go' && id.startsWith('pl:')) { FX.sound('ok'); PLAN.slide(app, () => { nav.focus('plan', PLAN.act(ed, id)); planner(); nav.paint(); }); return; }
      if (id === 'pl:go') { plan = PLAN.ids(ed); PLAN.save(plan); }
      nav.stop(); removeEventListener('resize', fit); if (document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); res(!!saved && id === 'go'); } });
    nav.paint();
  });
  if (!resume) saved = null;
  const [[code, off]] = await Promise.all([(async () => { const c = saved ? saved.code : await fb.createRoom(); return [c, await fb.syncClock(c).catch(e => { console.warn(e); return 0; })]; })(), saved ? 0 : opening(app)]), now = () => Date.now() + off;
  // midnight by this device's clock, on New Year's Eve only (?midnight=30 pretends it's 30 seconds away)
  const d = new Date(), eve = d.getMonth() === 11 && d.getDate() === 31;
  const midnight = qs.has('midnight') ? now() + qs.get('midnight') * 1000 : eve ? new Date(d.getFullYear() + 1, 0, 1).getTime() + off : 0;
  const year = qs.has('midnight') || d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();

  app.innerHTML = '<div class="stage"><div class="rays"></div><header><span class="mini"></span><span class="ttl"></span><span class="timer"></span></header><main data-layer="main"></main><footer></footer><div class="news"></div><div class="wipe"></div><div class="over"></div><div class="menu" data-layer="menu"></div><canvas id="fx"></canvas></div><nav class="tvbar"><button data-bar="menu">☰ Menu</button><button data-bar="full">Full screen</button></nav>';
  const stage = app.querySelector('.stage'), main = stage.querySelector('main'), over = stage.querySelector('.over'), timer = stage.querySelector('.timer'), menuEl = stage.querySelector('.menu'), news = stage.querySelector('.news');
  const fit = () => { stage.style.transform = 'translate(-50%,-50%) scale(' + Math.min(innerWidth / 1920, innerHeight / 1080) + ')'; }; fit(); addEventListener('resize', fit);
  FX.initFx(stage.querySelector('canvas')); keepAwake();
  const url = joinLink(code), qr = qrSvg(url); let mounted = false, bad = 0, closed = false, page = null, confirm = null, who = null;
  const fail = e => { console.error(e); if (Date.now() - bad > 8000) { bad = Date.now(); toast('Trouble reaching the internet: ' + (e.code || e.message)); } };
  const WORDS = { away: ['💤', 'dropped out'], back: ['👋', 'is back'], left: ['🚪', 'left the game'], removed: ['✂️', 'was removed'] };
  let used = null, usedWas = ''; try { used = JSON.parse(localStorage.getItem(USED_KEY)); } catch (e) {}
  const io = {
    used, now, midnight, opts, speed: +qs.get('fast') || 1,
    room: v => { if (!closed) fb.setRoom(code, v).catch(fail); }, priv: (id, v) => fb.setPriv(code, id, v).catch(fail), kick: id => fb.removePlayer(code, id).catch(fail),
    capsule: (v, cb) => fb.saveCapsule(v).then(cb).catch(fail),
    save: S => { if (closed) return; try { localStorage.setItem(KEY, JSON.stringify({ code, S, me: fb.uid(), t: Date.now() })); const u = JSON.stringify(S.used); if (u !== usedWas) { localStorage.setItem(USED_KEY, u); usedWas = u; } } catch (e) { console.warn(e); } },
    event: (type, p) => { // someone dropped out or came back: say so on the TV, whatever's on
      const el = document.createElement('div'); el.className = 'item ' + type; el.innerHTML = '<i>' + WORDS[type][0] + '</i><span class="face" style="--c:' + p.color + '"><i>' + esc(p.emoji) + '</i>' + esc(p.name) + '</span> ' + WORDS[type][1]; news.append(el); setTimeout(() => el.remove(), 6500); while (news.children.length > 4) news.firstChild.remove();
      FX.sound(type === 'back' ? 'join' : 'drop');
    },
    setOpt: (id, v) => { const o = OPTS.find(x => x.id === id); if (o && !o.tv && o.v.some(x => x[0] === v)) { opts[id] = v; applyLook(); FX.sound('ok'); last = ''; eng.rescale(); eng.dirty = true; if (id === 'review' && eng.isReview()) nav.focus('main', 'r-' + v); } }, exit: () => exit(),
    sfx: (n, opt) => { FX.sound(n, opt); if (n === 'reveal' && !opt) setTimeout(() => { const w = Object.keys((S.g || {}).win || {}).length, all = S.g && S.game !== 'quiz' && w >= eng.ps().length - (S.game === 'know' ? 1 : 0); FX.cannons(70 + 30 * Math.min(w, 5)); if (all && w > 1) FX.fireworksShow(3); }, 800); if (n === 'strike') main.animate([0, -22, 18, -12, 7, 0].map(x => ({ transform: 'translateX(' + x + 'px)' })), 420); if (n === 'fanfare') { FX.confetti(480, 420); FX.confetti(1440, 420); if (S.phase === 'crown') { FX.fireworksShow(34); FX.cannons(200); [2500, 5000, 8000].forEach(x => setTimeout(() => { if (S.phase === 'crown') FX.cannons(110); }, x)); } } if (n === 'medal') setTimeout(() => FX.cannons(80), 450); if (n === 'trophy') setTimeout(() => FX.confetti(960, 330, 40), 450); if (n === 'verdict') setTimeout(() => main.animate([0, -20, 16, -10, 6, 0].map(x => ({ transform: 'translateX(' + x + 'px)' })), 380), 600); if (n === 'yay') { FX.confetti(960, 380, 60); FX.cannons(90); } if (n === 'midnight') { FX.fireworksShow(50); FX.confetti(960, 300, 260); } },
    say: (id, k, started) => FX.voicePlay(id, k, started), soon: ids => FX.voiceSoon(ids), call: (id, k) => FX.voiceCall(id, k),
    draw: () => { if (mounted) { FX.voiceSync(S.k, !!S.frozen); draw(); } }
  };
  const eng = new Engine(GAMES, io, saved && saved.S), S = eng.S;
  if (!saved) S.nye = eve || d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() < 4);
  if (plan) eng.cmd({ do: 'plan', list: plan }, 'tv');
  const title = G => S.nye ? G.nyeName : G.name, playing = () => S.game && S.phase !== 'intro' && S.phase !== 'over';
  const btn = (id, label, cls, extra) => '<button data-nav="' + id + '" class="tbtn ' + (cls || '') + '" ' + (extra || '') + '>' + label + '</button>';

  /* ----- screens ----- */
  function lineup(few) {
    const next = eng.nextUp(), L = S.plan.list;
    return '<div class="trail2' + (L.length > 8 ? ' many' : '') + '">' + L.map((x, i) => { const g = eng.games[x.g], w = x.win.filter(id => S.players[id]); return '<div class="stop' + (x.done ? ' done' : x === next ? ' next' : '') + '"><em>' + (i + 1) + '</em><i>' + g.icon + '</i><span><b>' + esc(title(g)) + '</b><small>' + (x.done ? w.length ? '🏆 ' + w.slice(0, 2).map(id => esc(eng.name(id))).join(', ') : 'Played ✓' : x === next ? 'Up next' : '') + '</small></span></div>'; }).join('') + '</div><div class="acts">' +
      (next ? btn('g-' + next.g, '▶ Start ' + esc(title(eng.games[next.g])), 'go', 'data-first' + (few ? ' disabled' : '')) : btn('crown', '👑 Crown the champion', 'go', 'data-first' + (few ? ' disabled' : ''))) + btn('plan', '🗓️ Edit the line-up') + btn('options', '⚙️ Options') + btn('menu', '☰ Menu') + '</div></section></div>';
  }
  function lobby() {
    const ids = eng.ids().sort((a, b) => (S.stars[b] || 0) - (S.stars[a] || 0)), few = ids.length < 2;
    return '<div class="lobby"><section class="join">' + qr + '<p>Scan to join, or go to<br><b>' + esc(url.replace(/^https?:\/\//, '').replace(/#.*/, '')) + '</b></p><p class="code">' + code + '</p></section><section class="who"><h1 class="logo live">' + (S.nye ? logo('New Year’s Game Night') : logo('Game Night')) + '</h1>' + (S.nye && midnight ? '<p class="mid" data-mid></p>' : '') +
      '<div class="faces' + (ids.length > 6 ? ' many' : '') + '">' + ids.map(id => '<div>' + face(eng, id) + (id === S.host ? '<b class="star">👑 Host</b>' : '') + (S.plays ? '<b class="star">★ ' + (S.stars[id] || 0) + '</b>' : '') + '</div>').join('') + '</div><p class="sub">' + (few ? 'Waiting for ' + (ids.length ? 'one more player' : 'players') + '…' : S.plan ? eng.nextUp() ? 'Game ' + (S.plan.list.indexOf(eng.nextUp()) + 1) + ' of ' + S.plan.list.length : 'That was the last game!' : opts.pick === 'host' ? esc(eng.name(S.host)) + ' picks the game' : 'Pick a game, here or on any phone!') + '</p>' +
      (S.plan ? lineup(few) : '<div class="tiles four">' + GAMES.map((g, i) => '<button data-nav="g-' + g.id + '" ' + (i ? '' : 'data-first') + (few ? ' disabled' : '') + '><i>' + g.icon + '</i><b>' + esc(title(g)) + '</b><small>' + esc(g.blurb) + '</small></button>').join('') + '</div><div class="acts">' + btn('options', '⚙️ Options') + btn('menu', '☰ Menu') + btn('plan', '🗓️ Plan a game night') + (S.plays ? btn('crown', '👑 Crown the champion') : '') + '</div></section></div>');
  }
  function results() {
    const res = S.result, r = res.rows, link = res.link && res.link.trim();
    return big(S.tie ? 'Tie-breaker' : res.coop ? 'Team result' : 'Winner', res.title ? esc(res.title) : r[0] ? r.filter(x => x.place === 1).slice(0, 3).map(x => face(eng, x.id)).join(' ') : '', esc(res.note)) +
      '<div class="resrow">' + (link ? qrSvg(capsuleLink(link)) : '') + '<div class="rows' + (res.coop ? '' : ' ranked') + '">' + r.slice(0, 8).map((x, i) => '<div class="rw" data-was="' + x.was + '" data-mv="' + (res.first ? 0 : x.from - x.place) + '" style="--i:' + i + '"><div>' + face(eng, x.id) + (res.coop ? '' : moved(x, res.first)) + '</div><span>' + (res.coop ? '' : '<i data-p="' + x.id + '" data-from="' + x.was + '">' + x.pts + '</i> points') + '</span><b>+' + x.stars + ' ★</b></div>').join('') + '</div></div><div class="acts">' + btn('go', S.tie || (S.plan && !eng.nextUp()) ? '👑 On to the awards' : 'See the standings', '', 'data-first') + (S.plan ? '' : btn('replay', 'Play again')) + '</div>';
  }
  /** Who got it right, leaping along the bottom of a review. */
  function cheer() {
    const w = S.g.win || {}, ids = Object.keys(w).filter(id => S.players[id]), n = ids.length, all = n >= eng.ps().length - (S.game === 'know' ? 1 : 0);
    if (!n) return ['reveal', 'answer', 'solved'].includes(S.phase) && S.g.opts ? '<div class="cheer none"><b>' + (S.game === 'know' && !S.g.two ? 'Nobody spotted it!' : 'Nobody got that one!') + '</b></div>' : '';
    const own = eng.games[S.game].cheer, word = own ? own(eng) : S.game === 'quiz' ? (S.g.typed ? 'Double points!' : 'Correct!') : S.game === 'countdown' ? 'Nailed it!' : S.phase === 'best' ? 'Take a bow!' : S.game === 'doodle' ? 'Got it!' : n === 1 && eng.ps().length > 2 ? 'Only one got it!' : all && n > 1 ? 'Everybody got it!' : 'Correct!';
    return '<div class="cheer"><b>' + [...word].map((ch, i) => ch === ' ' ? ' ' : '<span style="--i:' + i + '">' + ch + '</span>').join('') + '</b><div>' + ids.slice(0, 8).map((id, i) => '<div class="leap" style="--i:' + i + '">' + face(eng, id) + (w[id] ? '<em>+' + w[id] + '</em>' : '') + '</div>').join('') + '</div></div>';
  }
  function board() {
    const st = S.phase === 'stand', B = st ? S.stand : S.g.board, { rows } = B, next = eng.nextUp(), max = Math.max(1, ...rows.map(r => r.pts)), h = Math.min(104, Math.floor(700 / rows.length));
    return '<h2 class="btitle">' + (!st ? 'Leaderboard' : B.of ? 'After game ' + B.n + ' of ' + B.of : 'Tonight’s standings') + '</h2><div class="board" style="--h:' + h + 'px;height:' + h * rows.length + 'px">' + rows.map((r, i) => '<span class="slot" style="--y:' + i + '">' + r.place + '</span>').join('') + rows.map((r, i) =>
      '<div class="br' + (r.place === 1 && r.pts > 0 ? ' top' : '') + '" data-was="' + r.was + '" data-mv="' + (B.first ? 0 : r.from - r.place) + '" data-w0="' + Math.min(1, Math.max(0, r.was / max)).toFixed(3) + '" style="--y:' + i + ';--w:' + Math.max(0, r.pts / max).toFixed(3) + ';--c:' + ((S.players[r.id] || {}).color || '#fff') + '"><div class="bar"></div>' + face(eng, r.id) + (r.place === 1 && r.pts > 0 ? '<i class="crown">👑</i>' : '') + moved(r, B.first) + '<em class="gain' + (r.pts < r.was ? ' loss' : '') + '">' + (r.pts > r.was ? '+' + (r.pts - r.was) : r.pts < r.was ? '−' + (r.was - r.pts) : '') + '</em><b data-p="' + r.id + '" data-from="' + r.was + '">' + r.pts + '</b>' + (st ? '<u>★</u>' : '') + '</div>'
    ).join('') + '</div>' + (st ? '<div class="acts">' + btn('go', next ? 'Next: ' + esc(title(eng.games[next.g])) : 'Back to the games', '', 'data-first') + '</div>' : '');
  }
  /** Scores are drawn in their new order. Starts everyone where they were, lets the points land, then moves them. */
  function settle() {
    const box = main.querySelector('.board, .rows.ranked, .scorerow'); if (!box) return;
    const els = [...box.querySelectorAll('[data-was]')], old = els.slice().sort((a, b) => b.dataset.was - a.dataset.was), at = () => new Map(els.map(e => [e, [e.offsetLeft, e.offsetTop]])), calm = opts.motion === 'calm', wait = 1100, ms = 900; let from, to;
    if (box.matches('.board')) { const h = parseFloat(box.style.getPropertyValue('--h')); from = new Map(old.map((e, i) => [e, [0, i * h]])); to = new Map(els.map((e, i) => [e, [0, i * h]])); }
    else { box.append(...old); from = at(); box.append(...els); to = at(); }
    els.forEach(e => {
      const [x, y] = from.get(e), [X, Y] = to.get(e), mv = +e.dataset.mv, bar = e.querySelector('.bar'), w = e.style.getPropertyValue('--w');
      if (bar) bar.animate([{ transform: 'scaleX(' + e.dataset.w0 + ')' }, { transform: 'scaleX(' + w + ')' }], { duration: 700, delay: 500, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' });
      if (x !== X || y !== Y) e.animate([{ translate: x - X + 'px ' + (y - Y) + 'px' }, { translate: '0px 0px' }], { duration: ms, delay: wait, easing: 'cubic-bezier(.45,.05,.25,1.12)', fill: 'backwards' });
      if (mv && !calm) { const s = mv > 0 ? 1.07 : 0.93, on = { scale: s, zIndex: mv > 0 ? 5 : 1, boxShadow: '0 0 0 6px ' + (mv > 0 ? '#2fd0b5, 0 20px 60px rgba(47,208,181,.6)' : '#ff6b5e, 0 0 30px rgba(255,107,94,.4)') }, off = { scale: 1, zIndex: mv > 0 ? 5 : 1, boxShadow: '0 0 0 0 transparent, 0 0 0 transparent' }; e.animate([off, { ...on, offset: 0.2 }, { ...on, offset: 0.75 }, off], { duration: ms + 350, delay: wait - 150 }); }
    });
    if (els.some(e => +e.dataset.mv)) FX.sound('slide');
    const lead = els[0]; if (lead && +lead.dataset.mv > 0 && !calm) setTimeout(() => { if (!lead.isConnected) return; const a = lead.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = 1080 / s.height; FX.confetti((a.left + a.width / 2 - s.left) * k, (a.top - s.top) * k, 50); }, wait + ms); // a new leader
  }
  /* ----- menus ----- */
  const optVal = o => o.id === 'mode' ? (S.nye ? 'nye' : 'any') : opts[o.id];
  const PAGES = {
    main: () => ['Menu', (S.game ? btn('m-close', S.why.pause ? 'Resume' : 'Keep playing', '', 'data-first') + (S.phase === 'over' ? '' : btn('m-skip', 'Skip ahead')) + btn('m-end', 'End this game') : btn('m-close', 'Close the menu', '', 'data-first')) + btn('m-options', 'Options') + btn('m-players', 'Players', '', eng.ids().length ? '' : 'disabled') + btn('m-reset', 'Reset the night') + btn('m-exit', 'Close the room and exit', 'red')],
    options: () => ['Options', '<div class="optlist">' + OPTS.map(o => o.h ? '<h3>' + o.h + '</h3>' : '<button class="orow" data-nav="o-' + o.id + '" data-opt><span>' + o.l + '</span><b><i>◀</i>' + o.v.find(v => v[0] === optVal(o))[1] + '<i>▶</i></b></button>').join('') + '</div>' + (S.game ? '<p class="hint">Game settings start with the next game.</p>' : '') + btn('m-back', 'Done', '', 'data-first')],
    players: () => ['Players', '<p class="hint">Choose someone to make them the host or remove them.</p><div class="plist">' + eng.ids().map(id => btn('p-' + id, face(eng, id) + (id === S.host ? ' 👑' : '') + (S.away[id] ? ' away' : ''))).join('') + '</div>' + btn('m-back', 'Back', '', 'data-first')],
    plan: () => ['Tonight’s line-up', PLAN.html(ed, { nye: S.nye, done: played(), buttons: [['go', S.plan ? '✓ Save the line-up' : '▶ Use this line-up', ed.list.length || played().length ? '' : ' disabled'], ['back', 'Cancel'], ...(S.plan ? [['off', 'Switch to free play']] : [])] }) + (!S.plan && S.plays ? '<p class="hint">A new line-up starts everyone at 0 ★.</p>' : '')],
    player: () => [S.players[who] ? face(eng, who) : 'Gone', (S.players[who] && who !== S.host ? btn('h-host', '👑 Make them the host') : '') + (S.players[who] ? btn('h-kick', 'Remove from the room', 'red') : '') + btn('m-back', 'Back', '', 'data-first')],
    confirm: () => [confirm.t, '<p class="ctext">' + confirm.s + '</p>' + btn('c-no', 'Cancel', '', 'data-first') + btn('c-yes', confirm.y, 'red')]
  };
  let lastMenu = '', ed = null; const played = () => S.plan ? S.plan.list.filter(x => x.done).map(x => x.g) : [];
  function drawMenu() {
    let h = ''; if (page === 'plan' && S.phase !== 'lobby') page = null; // someone started the next game
    if (S.mid) h = '';
    else if (S.ask) { const a = S.ask, asker = face(eng, a.pid) || 'Someone'; h = '<div class="dialog" data-page="ask"><h2>' + (a.do === 'end' ? asker + ' wants to end this game' : asker + ' wants to remove ' + face(eng, a.who)) + '</h2><p class="ctext">The game is paused. Decide here or on ' + (S.host ? esc(eng.name(S.host)) + '’s' : 'the host’s') + ' phone.</p>' + btn('a-no', a.do === 'end' ? 'Keep playing' : 'No', '', 'data-first') + btn('a-yes', a.do === 'end' ? 'End the game' : 'Remove them', 'red') + '</div>'; }
    else if (page) { const [t, b] = PAGES[page](); h = '<div class="dialog" data-page="' + page + '"><h2>' + t + '</h2>' + b + '</div>'; }
    if (h !== lastMenu) { const pg = (h.match(/data-page="(\w+)"/) || [])[1], old = menuEl.firstChild && menuEl.firstChild.dataset.page; if (pg && pg === old) { const t = menuEl.cloneNode(false); t.innerHTML = h; morph(menuEl, t); } else menuEl.innerHTML = h; lastMenu = h; menuEl.classList.toggle('on', !!h); menuEl.dataset.layer = 'menu-' + pg; }
  }
  function open(p) { if (S.mid) return; if (!page && S.game) eng.cmd({ do: 'menu', on: true }, 'tv'); page = p; nav.focus('menu-' + p, null); eng.dirty = true; eng.flush(); }
  function close() { page = confirm = null; if (S.why.menu) eng.cmd({ do: 'menu', on: false }, 'tv'); eng.dirty = true; eng.flush(); }
  const sure = (t, s, y, f) => { confirm = { t, s, y, f, from: page }; open('confirm'); };
  const tv = m => { eng.cmd({ ...m, k: S.k }, 'tv'); eng.flush(); };
  async function exit() {
    if (closed) return;
    closed = true; clearInterval(iv); page = null; FX.voiceStop(); FX.setMusic(null);
    try { localStorage.removeItem(KEY); } catch (e) {}
    menuEl.className = 'menu on'; menuEl.innerHTML = '<div class="dialog"><h2>Thanks for playing!</h2></div>';
    await Promise.race([fb.setRoom(code, { closed: true, theme: opts.theme, players: eng.ids().map(id => ({ id, name: S.players[id].name, emoji: S.players[id].emoji, stars: S.stars[id] || 0 })) }).catch(fail), new Promise(r => setTimeout(r, 5000))]);
    setTimeout(again, 1500);
  }
  function press(id) {
    if (closed) return; FX.unlockSound(); FX.sound(/-no$|back|close/.test(id) ? 'back' : 'ok');
    const [a, b] = [id.slice(0, 2), id.slice(2)];
    if (id === 'plan') { ed = PLAN.make(S.plan ? S.plan.list.filter(x => !x.done).map(x => x.g) : PLAN.load()); return open('plan'); }
    if (id.startsWith('pl:')) {
      if (id === 'pl:go') { const l = PLAN.ids(ed); if (!played().length) PLAN.save(l); tv({ do: 'plan', list: l }); nav.focus('main', null); return close(); }
      if (id === 'pl:back') return close();
      if (id === 'pl:off') return sure('Switch to free play?', 'The line-up goes away and anyone can pick any game. Stars are kept.', 'Free play', () => { close(); tv({ do: 'unplan' }); });
      return PLAN.slide(menuEl, () => { nav.focus('menu-plan', PLAN.act(ed, id, played().length)); eng.dirty = true; eng.flush(); });
    }
    if (id === 'cats') return adjust('o-cats', 1);
    if (a === 'r-') { io.setOpt('review', b); eng.dirty = true; eng.flush(); }
    else if (a === 'g-') tv({ do: 'start', game: b });
    else if (id === 'options') open('options'); else if (id === 'menu') open('main');
    else if (id === 'crown') tv({ do: 'crown' }); else if (id === 'go') tv({ do: 'go' });
    else if (id === 'replay') { const g = S.game; tv({ do: 'go' }); tv({ do: 'start', game: g }); }
    else if (id === 'm-close') { if (S.why.pause) eng.cmd({ do: 'resume' }, 'tv'); close(); }
    else if (id === 'm-skip') { close(); eng.unfreeze('pause'); tv({ do: 'skip' }); }
    else if (id === 'm-end') sure('End this game?', 'The points so far count toward the night.', 'End the game', () => { close(); tv({ do: 'end' }); });
    else if (id === 'm-options') open('options'); else if (id === 'm-players') open('players');
    else if (id === 'm-reset') sure('Reset the night?', 'Stops any game and sets everyone’s stars back to zero. Players stay in the room.', 'Reset', () => { close(); tv({ do: 'reset' }); });
    else if (id === 'm-exit') sure('Close the room?', 'The night ends for everyone, and every phone is told. Scores are lost.', 'Close and exit', exit);
    else if (id === 'm-back') back(); else if (id === 'c-no') back(); else if (id === 'c-yes') { const f = confirm.f; confirm = null; f(); }
    else if (a === 'p-') { who = b; open('player'); }
    else if (id === 'h-host') { eng.cmd({ do: 'host', pid: who }, 'tv'); open('players'); }
    else if (id === 'h-kick') { const p = S.players[who]; if (p) sure('Remove ' + esc(p.name) + '?', 'They can scan the code to join again.', 'Remove', () => { page = 'main'; confirm = null; tv({ do: 'kick', pid: who }); }); }
    else if (a === 'a-') tv({ do: 'answer', yes: b === 'yes' });
  }
  function adjust(id, dir) {
    const o = OPTS.find(x => 'o-' + x.id === id); if (!o) return; const i = o.v.findIndex(v => v[0] === optVal(o)), v = o.v[(i + dir + o.v.length) % o.v.length][0];
    if (o.id === 'mode') eng.cmd({ do: 'nye', on: v === 'nye' }, 'tv'); else opts[o.id] = v;
    applyLook(); eng.rescale(); FX.sound('ok'); last = ''; eng.dirty = true; eng.flush();
  }
  let optFrom = null;
  function back() { if (closed || S.mid) return; if (S.ask) { if (S.ask) tv({ do: 'answer', yes: false }); return; } if (page === 'confirm') { const f = confirm && confirm.from; confirm = null; if (f && f !== 'confirm') open(f); else close(); } else if (page === 'main' || page === 'plan' || (page === 'options' && !S.game && optFrom === 'lobby')) close(); else if (page === 'player') open('players'); else if (page) open('main'); else open('main'); }
  const nav = createNav({ layer: () => S.mid || closed ? null : menuEl.firstChild ? menuEl : main, press: id => { if (id === 'options') optFrom = 'lobby'; if (id === 'm-options') optFrom = null; press(id); }, adjust, back: () => { if (page || S.ask) FX.sound('back'); back(); }, menu: () => { if (closed || S.mid || S.ask) return; FX.sound('ok'); if (page) close(); else open('main'); }, moved: () => FX.sound('move') });

  /* ----- drawing ----- */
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
      const to = +el.textContent, id = el.dataset.p, from = el.dataset.from ? +el.dataset.from : pts[id] || 0; pts[id] = to; if (from === to) return;
      const wait = S.phase === 'reveal' || S.phase === 'answer' || S.phase === 'solved' || ((eng.games[S.game] || {}).late || []).includes(S.phase) ? 1300 : 500, t0 = performance.now() + wait; el.textContent = from;
      const go = t => { if (!el.isConnected) return; const x = Math.max(0, Math.min(1, (t - t0) / 700)); el.textContent = Math.round(from + (to - from) * (1 - (1 - x) ** 3)); if (x < 1) requestAnimationFrame(go); else el.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], 260); };
      requestAnimationFrame(go);
    });
  }
  function wipe(icon) { const w = stage.querySelector('.wipe'); w.innerHTML = '<i></i><i></i><i></i><i></i><i></i><b>' + icon + '</b>'; setTimeout(() => { w.innerHTML = ''; }, 1500); }
  /** Big groups or long answers: make everything smaller until it fits. */
  function shrink() {
    const ks = [...main.children].filter(k => !k.matches('.speed, .cheer')); if (getComputedStyle(main).flexDirection === 'row') return;
    const gaps = (parseFloat(getComputedStyle(main).rowGap) || 0) * (ks.length - 1), px = stage.getBoundingClientRect().height / 1080;
    for (let z = 1, i = 0; i < 6; i++) {
      const tall = ks.reduce((a, k) => a + k.offsetHeight * (k.style.zoom && !('currentCSSZoom' in k) ? +k.style.zoom : 1), 0) + gaps, seen = ks.reduce((a, k) => a + k.getBoundingClientRect().height, 0) / px + gaps, h = Math.min(tall, seen) || seen;
      if (h <= main.clientHeight) return; z *= Math.max(0.7, main.clientHeight / h) * 0.98; ks.forEach(k => { k.style.zoom = z; });
    }
  }
  let last = '', few = true, lastK = -1, lastOver = '', ballAt = '';
  function draw() {
    const G = S.game && eng.games[S.game]; let h;
    if (S.phase === 'lobby') h = lobby();
    else if (S.phase === 'crown') h = AWARDS.stage(S.cer, id => face(eng, id), S.final) + '<div class="acts">' + btn('go', S.cer.n < S.cer.rows.length ? 'Skip to the end' : 'Back to the games', '', 'data-first') + '</div>';
    else if (S.phase === 'stand') h = board();
    else if (S.phase === 'intro' && S.tie) h = '<div class="intro"><div class="ic">⚔️</div><h1>Sudden death!</h1><ol><li>' + S.tie.map(id => face(eng, id)).join(' ') + '</li><li>All level on ' + (S.stars[S.tie[0]] || 0) + ' ★. One last Countdown decides the night.</li></ol></div><div class="acts">' + btn('go', 'Start now', '', 'data-first') + '</div>';
    else if (S.phase === 'intro') { const own = G.drafts && opts.cats === 'all', how = (own ? ['First, everyone adds a category to the pool, in the order you joined.'] : []).concat(S.g.ps.length === 2 && G.how2 ? G.how2 : G.how); h = '<div class="intro"><div class="ic">' + G.icon + '</div><h1>' + esc(title(G)) + '</h1><ol>' + how.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></div><div class="acts">' + btn('go', 'Start now', '', 'data-first') + (G.drafts ? btn('cats', '🗳️ Categories: ' + (own ? 'players choose' : 'random')) : '') + '</div>'; }
    else if (S.phase === 'over') h = results();
    else if (S.phase === 'board') h = board();
    else h = G.tv(eng);
    const rev = eng.isReview(); if (rev) h += (S.phase === 'board' ? '' : cheer()) + speed(opts.review, 'data-nav');
    if (lastK !== S.k) { // a new screen
      if (S.phase === 'intro' && lastK !== -1) wipe(G.icon);
      if (S.phase === 'intro' || S.phase === 'lobby') pts = {};
      const wasRev = main.classList.contains('review'); lastK = S.k; last = h; main.innerHTML = h; main.className = 'enter p-' + S.phase + ' g-' + (S.game || 'none') + (rev ? ' review' + (wasRev ? ' still' : '') : ''); shrink(); countUp(); settle(); if (rev && !wasRev) nav.focus('main', 'r-' + opts.review);
      if (S.phase === 'over' || S.phase === 'stand' || S.phase === 'crown' || S.phase === 'intro') nav.focus('main', 'go'); else if (S.phase === 'lobby') nav.focus('main', null);
      const ball = main.querySelector('.ball'); if (ball) { const to = ball.style.bottom; if (ballAt) { ball.style.bottom = ballAt; ball.getBoundingClientRect(); ball.style.bottom = to; } ballAt = to; } else ballAt = '';
    } else if (h !== last) { last = h; const t = main.cloneNode(false); t.innerHTML = h; morph(main, t); shrink(); }
    const away = eng.ids().filter(id => S.away[id]);
    const mini = S.phase === 'lobby' ? '' : 'Join: ' + code + (away.length ? ' · 💤 ' + away.map(id => eng.name(id)).join(', ') : ''), mi = stage.querySelector('.mini'); if (mi.textContent !== mini) mi.textContent = mini;
    stage.querySelector('.ttl').textContent = G ? G.icon + ' ' + title(G) : '';
    const o = S.mid ? '<div class="midnight"><h1 data-ny></h1><p>' + (S.mid === 'party' ? 'Happy New Year!' : 'Get ready…') + '</p></div>' : S.why.pause && !page && !S.ask ? '<div class="midnight paused"><h1>Paused</h1><p>The host can resume, or press OPTIONS</p></div>' : '';
    if (o !== lastOver) { over.innerHTML = o; lastOver = o; lastN = ''; }
    if (S.phase === 'lobby' && few !== eng.ids().length < 2) { few = !few; if (!few) nav.focus('main', null); } // the games just became available
    drawMenu(); nav.paint();
    const foot = menuEl.firstChild ? '✕ Choose   ○ Back' + (page === 'options' ? '   ◀ ▶ Change' : '') : eng.isReview() ? '◀ ▶ ✕ Review speed   OPTIONS Menu' : playing() ? 'OPTIONS Menu' : '✕ Choose   OPTIONS Menu', f = stage.querySelector('footer'); if (f.textContent !== foot) f.textContent = foot;
    FX.setMusic(S.phase === 'crown' && S.cer.n < S.cer.rows.length ? null : S.mid || closed || S.why.pause ? null : !playing() ? 'lobby' : S.game === 'countdown' || (G && G.quiet) ? null : S.game === 'heist' || (S.game === 'quiz' && !eng.isReview() && S.phase !== 'said') || eng.waiting() ? 'think' : null); // quiet during reveals, so they land
  }
  let lastN = '', lastLeft = '', counted = 0;
  function frame() {
    if (!stage.isConnected) return; requestAnimationFrame(frame);
    const G = S.game && eng.games[S.game], t = S.frozen || now(), left = Math.max(0, Math.ceil((S.endsAt - t) / 1000));
    const txt = !S.endsAt || S.early || S.phase === 'read' || S.phase === 'crown' || (S.game === 'countdown' && S.phase === 'run') ? '' : left > 99 ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : String(left);
    if (timer.textContent !== txt) { timer.textContent = txt; const hot = left <= 5 && playing() && eng.waiting(); timer.classList.toggle('hot', !!hot); if (hot && left && !S.frozen) { FX.sound('tick'); timer.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], 300); } }
    if (left <= 3 && !S.frozen && playing() && txt !== '' && lastLeft !== S.k + '.' + left) { lastLeft = S.k + '.' + left; if (opts.voice && (left ? eng.waiting() : counted === S.k)) { counted = S.k; FX.voiceCall(clipId(COUNT[left])); } } // "Three, two, one, time's up!" while someone still hasn't answered
    if (G && G.frame && !S.frozen) G.frame(eng, main);
    const m = main.querySelector('[data-mid]');
    if (m) { const s = Math.max(0, Math.ceil((midnight - now()) / 1000)), x = s ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') + ' to ' + year : 'Happy ' + year + '!'; if (m.textContent !== x) m.textContent = x; }
    const ny = over.querySelector('[data-ny]');
    if (ny) { const s = Math.ceil((midnight - now()) / 1000), x = s > 0 ? String(s) : String(year); if (x !== lastN) { ny.textContent = lastN = x; ny.animate([{ transform: 'scale(' + (s > 0 ? 1.4 : 0.2) + ')', opacity: 0.3 }, { transform: 'scale(1)', opacity: 1 }], { duration: s > 0 ? 350 : 900, easing: 'cubic-bezier(.2,.9,.3,1.35)' }); if (s > 0) FX.sound('tick'); } }
  }
  mounted = true; eng.dirty = true; eng.flush(); requestAnimationFrame(frame);
  const iv = setInterval(() => { try { eng.tick(); } catch (e) { console.error(e); } }, 150);
  const un = fb.watchPlayers(code, l => { if (closed) return; try { eng.onPlayers(l); } catch (e) { console.error(e); } }, fail);
  app.querySelector('[data-bar=menu]').onclick = () => { if (!closed && !S.ask) { if (page) close(); else open('main'); } };
  app.querySelector('[data-bar=full]').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
  let idle; const move = () => { document.body.classList.add('awake'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.remove('awake'), 3000); }; addEventListener('pointermove', move); addEventListener('pointerdown', move);
  if (qs.has('demo')) window.__eng = eng;
  return () => { closed = true; clearInterval(iv); un(); nav.stop(); FX.voiceStop(); FX.setMusic(null); removeEventListener('resize', fit); removeEventListener('pointermove', move); removeEventListener('pointerdown', move); };
}
