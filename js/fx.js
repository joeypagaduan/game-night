// Effects for the TV: confetti and fireworks on one canvas, and sounds made on the fly (no files to load).
let cv, cx, W = 1920, H = 1080, bits = [], motes = [], last = 0; const lite = false;
export function initFx(canvas) { cv = canvas; cx = cv.getContext('2d'); cv.width = W; cv.height = H; bits = [];
  motes = Array.from({ length: 26 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 2 + Math.random() * 5, s: 10 + Math.random() * 26, w: Math.random() * 6.3 }));
  requestAnimationFrame(tick);
}

/** Confetti: paper strips bursting from a point (x, y on the 1920 x 1080 stage). */
export function confetti(x, y, n) {
  n = Math.round((n || 140) * (lite ? 0.35 : 1));
  const cols = ['#ff6b5e', '#2fd0b5', '#ffc93c', '#ffffff', '#5aa9ff', '#ff8fd0'];
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2, sp = 300 + Math.random() * 900;
    bits.push({ k: 'tinsel', x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 500, g: 900, life: 2.6 + Math.random() * 1.6, age: 0,
      c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, sz: 7 + Math.random() * 9, drag: 1.6 });
  }
}
/** Confetti cannons firing up and in from both bottom corners. */
export function cannons(n) {
  const cols = ['#ff6b5e', '#2fd0b5', '#ffc93c', '#ffffff', '#5aa9ff', '#ff8fd0'];
  for (let i = 0; i < n; i++) { const left = i % 2, a = (-62 + Math.random() * 26) * Math.PI / 180, sp = 1100 + Math.random() * 1100; bits.push({ k: 'tinsel', x: left ? 0 : W, y: H - 40, vx: Math.cos(a) * sp * (left ? 1 : -1), vy: Math.sin(a) * sp, g: 900, life: 2.4 + Math.random() * 1.4, age: 0, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, sz: 9 + Math.random() * 10, drag: 0.9 }); }
}
/** A firework: a rocket rising from the bottom that bursts at (x, y). */
export function firework(x, y) {
  const hue = Math.floor(Math.random() * 360), n = lite ? 40 : 90;
  setTimeout(() => {
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2, sp = 250 + Math.random() * 260;
      bits.push({ k: 'spark', x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 220, life: 1.4 + Math.random() * 0.8, age: 0, c: 'hsl(' + (hue + Math.random() * 40) + ',95%,65%)', sz: 3.2, drag: 1.2 });
    }
    sound('pop');
  }, 600);
  bits.push({ k: 'rocket', x: x, y: H, vx: 0, vy: -(H - y) / 0.6, g: 0, life: 0.6, age: 0, c: '#fff6c2', sz: 4, drag: 0 });
}
export function fireworksShow(count) {
  for (let i = 0; i < (lite ? Math.ceil(count / 2) : count); i++) setTimeout(() => firework(250 + Math.random() * (W - 500), 150 + Math.random() * 350), i * 650);
}

function tick(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
  if (!cv.isConnected) return;
  cx.clearRect(0, 0, W, H);
  cx.fillStyle = '#ffc93c'; // gold specks drifting up
  motes.forEach(m => { m.y -= m.s * dt; m.w += dt * 0.8; if (m.y < -10) { m.y = H + 10; m.x = Math.random() * W; } cx.globalAlpha = 0.1 + 0.16 * Math.abs(Math.sin(m.w)); cx.beginPath(); cx.arc(m.x + Math.sin(m.w) * 22, m.y, m.r, 0, 6.283); cx.fill(); });
  // confetti, sparks and rockets
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.age += dt;
    if (b.age > b.life) { bits.splice(i, 1); continue; }
    b.vx -= b.vx * b.drag * dt; b.vy -= b.vy * b.drag * dt; b.vy += b.g * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; if (b.vr) b.rot += b.vr * dt;
    cx.globalAlpha = Math.max(0, 1 - Math.max(0, b.age - b.life * 0.6) / (b.life * 0.4));
    cx.fillStyle = b.c;
    if (b.k === 'tinsel') { cx.save(); cx.translate(b.x, b.y); cx.rotate(b.rot); cx.fillRect(-b.sz / 2, -b.sz / 5, b.sz, b.sz / 2.5); cx.restore(); }
    else { cx.beginPath(); cx.arc(b.x, b.y, b.sz, 0, 6.283); cx.fill(); }
  }
  cx.globalAlpha = 1;
  requestAnimationFrame(tick);
}

/* ----- sound: small synthesized instruments, all in C major so sounds that overlap still fit together ----- */
let A = null, soundOn = true;
/** Instruments on an audio context: everything goes through a soft limiter, with a little room echo. */
export function rig(ac) {
  const out = ac.createGain(), lim = ac.createDynamicsCompressor(), verb = ac.createConvolver(), back = ac.createGain();
  out.gain.value = 0.9; lim.threshold.value = -14; lim.ratio.value = 5; lim.attack.value = 0.004; lim.release.value = 0.2; back.gain.value = 0.55;
  const n = Math.floor(ac.sampleRate * 1.7), ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * Math.pow(1 - i / n, 3); } }
  verb.buffer = ir; out.connect(lim); verb.connect(back).connect(lim); lim.connect(ac.destination);
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const env = (t, v, a, d, wet) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w).connect(verb); } return g; };
  const osc = (type, f, t, d, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(t + d + 0.1); return o; };
  const noise = (t, d, type, f, q, to) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; s.connect(b).connect(to); s.start(t, Math.random()); s.stop(t + d + 0.1); return b; };
  return {
    ac, out,
    marimba(f, t, v = 0.3) { osc('sine', f, t, 0.6, env(t, v, 0.003, 0.5, 0.35)); osc('sine', f * 4, t, 0.12, env(t, v * 0.28, 0.002, 0.08, 0.2)); },
    bell(f, t, v = 0.12, d = 1.6) { const g = env(t, v, 0.003, d, 0.7), o = osc('sine', f, t, d, g), m = ac.createGain(); m.gain.setValueAtTime(f * 1.6, t); m.gain.exponentialRampToValueAtTime(1, t + d * 0.5); osc('sine', f * 3.5, t, d, m); m.connect(o.frequency); },
    chord(fs, t, d, v = 0.1) { const g = ac.createGain(), b = ac.createBiquadFilter(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.setTargetAtTime(v * 0.6, t + 0.08, 0.2); g.gain.setTargetAtTime(0.0001, t + d, 0.12); b.type = 'lowpass'; b.Q.value = 0.6; b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(3200, t + 0.07); b.frequency.setTargetAtTime(1300, t + 0.1, 0.25); b.connect(g); g.connect(out); const w = ac.createGain(); w.gain.value = 0.5; g.connect(w).connect(verb); fs.forEach(f => [-5, 5].forEach(c => { osc('sawtooth', f, t, d + 0.8, b).detune.value = c; })); },
    bass(f, t, d = 0.35, v = 0.35, to) { const o = osc('triangle', f, t, d, env(t, v, 0.008, d, 0.1)); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); },
    kick(t, v = 0.6) { osc('sine', 130, t, 0.3, env(t, v, 0.002, 0.26)).frequency.exponentialRampToValueAtTime(44, t + 0.12); },
    clap(t, v = 0.2) { [0, 0.012, 0.026].forEach(x => noise(t + x, 0.12, 'bandpass', 1500, 0.9, env(t + x, v, 0.001, 0.1, 0.4))); },
    shake(t, v = 0.06) { noise(t, 0.06, 'bandpass', 7500, 0.8, env(t, v, 0.004, 0.05, 0.1)); },
    crash(t, v = 0.13, d = 1.3) { noise(t, d, 'highpass', 5200, 0.5, env(t, v, 0.003, d, 0.3)); },
    swoosh(t, d = 0.45, v = 0.22, a = 350, b = 2600) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + d * 0.65); g.gain.linearRampToValueAtTime(0.0001, t + d); g.connect(out); noise(t, d, 'bandpass', a, 1.1, g).frequency.exponentialRampToValueAtTime(b, t + d * 0.8); },
    wood(t, f = 1050, v = 0.2) { osc('sine', f, t, 0.08, env(t, v, 0.001, 0.05, 0.2)).frequency.exponentialRampToValueAtTime(f * 0.75, t + 0.05); }
  };
}
const N = { G2: 98, C3: 130.8, F3: 174.6, G3: 196, A3: 220, Bb3: 233.1, C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, Bb4: 466.2, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784, A5: 880, C6: 1046.5, E6: 1318.5, G6: 1568 };
const STEPS = [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6, N.D5 * 2, N.E6];
let step = 0;
export const SOUNDS = {
  tick: (r, t) => r.wood(t, 1050, 0.75),
  key: (r, t) => r.wood(t, 1500 + Math.random() * 400, 0.4),
  move: (r, t) => r.marimba(N.E5, t, 0.06), // every D-pad press, so barely there
  ok: (r, t) => { r.marimba(N.G5, t, 0.15); r.marimba(N.C6, t + 0.06, 0.15); },
  back: (r, t) => { r.marimba(N.E5, t, 0.12); r.marimba(N.C5, t + 0.06, 0.12); },
  ask: (r, t) => { [0, 0.32].forEach(x => { r.bell(N.A5, t + x, 0.14, 0.9); r.bell(N.E6, t + x + 0.12, 0.12, 0.9); }); },
  drop: (r, t) => { [N.G4, N.E4, N.D4].forEach((f, i) => r.marimba(f, t + i * 0.11, 0.28)); },
  join: (r, t) => { [N.G4, N.C5, N.E5, N.G5].forEach((f, i) => r.marimba(f, t + i * 0.07, 0.26)); r.bell(N.C6, t + 0.28, 0.07); },
  ding: (r, t) => { r.marimba(STEPS[step++ % STEPS.length], t, 0.6); }, // each answer in steps up the scale
  phase: (r, t) => { r.swoosh(t, 0.32, 0.1); r.marimba(N.G4, t + 0.12, 0.16); r.marimba(N.C5, t + 0.22, 0.18); },
  whoosh: (r, t) => { r.swoosh(t, 0.65, 0.3, 250, 3800); r.kick(t + 0.55); r.crash(t + 0.55, 0.08, 0.9); r.chord([N.C4, N.G4, N.C5], t + 0.55, 0.5, 0.07); },
  yay: (r, t) => { [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => r.marimba(f, t + i * 0.075, 0.28)); r.bell(N.E6, t + 0.3, 0.07); r.clap(t + 0.3, 0.1); },
  reveal: (r, t, bad) => { // a quick build-up, then the answer lands at 0.8 seconds (the options change color then too)
    r.swoosh(t, 0.8, 0.2, 300, 3200); for (let i = 0; i < 9; i++) r.shake(t + 0.8 * (1 - Math.pow(1 - i / 9, 1.7)), 0.03 + i * 0.008);
    if (bad) SOUNDS.womp(r, t + 0.8); else { r.kick(t + 0.8); r.chord([N.C4, N.E4, N.G4, N.C5], t + 0.8, 0.45, 0.07); [N.G5, N.C6, N.E6].forEach((f, i) => r.bell(f, t + 0.8 + i * 0.07, 0.08)); }
  },
  board: (r, t) => { // the scores climb, then settle
    r.swoosh(t, 0.4, 0.1); for (let i = 0; i < 8; i++) { r.marimba(STEPS[i % 5] * (i > 4 ? 2 : 1) / 2, t + 0.45 + i * 0.075, 0.13 + i * 0.012); r.shake(t + 0.45 + i * 0.075, 0.04); } r.bell(N.C6, t + 1.08, 0.06);
  },
  slide: (r, t) => { r.swoosh(t + 1.05, 0.9, 0.2, 300, 2600); [N.C4, N.E4, N.G4, N.C5].forEach((f, i) => r.marimba(f, t + 1.15 + i * 0.17, 0.24)); r.kick(t + 1.95, 0.45); r.chord([N.C5, N.E5], t + 1.95, 0.3, 0.06); }, // names change places from 1.1 to 2 seconds
  womp: (r, t) => { r.bass(N.G3, t, 0.3, 0.32, N.F3); r.bass(N.E4 / 2, t + 0.26, 0.65, 0.36, N.C3); r.marimba(N.G4, t, 0.12); r.marimba(N.E4, t + 0.26, 0.12); },
  strike: (r, t) => { r.kick(t, 0.9); r.bass(N.G2, t, 0.45, 0.7, 72); r.marimba(N.G3, t, 0.35); r.marimba(N.G3 * 1.06, t, 0.3); r.clap(t, 0.3); },
  go: (r, t) => { r.bell(N.G5, t, 0.12, 0.7); r.bell(N.C6, t + 0.09, 0.12, 0.9); r.kick(t + 0.09, 0.35); }, // buzzers unlocked
  buzz: (r, t) => { [0, 0.11].forEach(x => { r.chord([N.G3, N.D4, N.G4], t + x, 0.07, 0.13); r.marimba(N.G4, t + x, 0.35); }); r.bell(N.G5, t + 0.24, 0.12, 1.1); r.kick(t, 0.5); },
  verdict: (r, t) => { r.swoosh(t, 0.5, 0.14, 300, 1800); [0, 0.12, 0.24, 0.36].forEach(x => r.wood(t + x, 700, 0.25)); r.kick(t + 0.6, 0.8); r.clap(t + 0.6, 0.25); SOUNDS.womp(r, t + 0.62); }, // the stamp lands at 0.6 seconds
  drum: (r, t) => { for (let i = 0; i < 58; i++) { const x = i * 0.05; r.shake(t + x, 0.04 + i * 0.0026); if (i % 2) r.kick(t + x, 0.08 + i * 0.006); } r.swoosh(t + 1.6, 1.3, 0.2, 250, 3600); },
  trophy: (r, t) => { [[N.G4, 0], [N.G4, 0.13], [N.C5, 0.26], [N.E5, 0.5]].forEach(([f, x]) => { r.marimba(f, t + x, 0.34); r.chord([f / 2, f], t + x, 0.1, 0.06); }); r.kick(t + 0.5, 0.5); r.bell(N.G5, t + 0.62, 0.1); r.clap(t + 0.8, 0.14); r.clap(t + 0.95, 0.12); },
  medal: (r, t) => { [N.C4, N.E4, N.G4, N.C5, N.E5].forEach((f, i) => r.marimba(f, t + i * 0.08, 0.3)); r.chord([N.C4, N.G4, N.C5, N.E5], t + 0.45, 0.8, 0.09); r.kick(t + 0.45, 0.6); r.crash(t + 0.45, 0.1); [N.E6, N.G6].forEach((f, i) => r.bell(f, t + 0.55 + i * 0.12, 0.09)); [0.9, 1.05, 1.2, 1.35].forEach(x => r.clap(t + x, 0.1)); },
  pop: (r, t) => { r.kick(t, 0.22); r.crash(t + 0.02, 0.05, 0.7); },
  fanfare: (r, t) => {
    const C = [N.C4, N.E4, N.G4, N.C5], F = [N.F3, N.C4, N.F4, N.A4], G = [N.G3, N.D4, N.G4, N.D5];
    [[C, 0, 0.12], [C, 0.18, 0.12], [F, 0.36, 0.2], [G, 0.63, 0.2], [C, 0.9, 1.1]].forEach(([c, x, d]) => { r.chord(c, t + x, d, 0.085); r.kick(t + x, 0.45); });
    r.clap(t + 0.9, 0.2); r.crash(t + 0.9); [N.C5, N.E5, N.G5, N.C6, N.E6, N.G6].forEach((f, i) => r.bell(f, t + 0.95 + i * 0.09, 0.07));
  },
  open: (r, t) => { // the title sequence: five icons, the logo, the credit
    [N.C5, N.E5, N.G5, N.A5, N.C6].forEach((f, i) => { r.marimba(f, t + 0.3 + i * 0.2, 0.3); r.bass([N.C3, N.C3, N.F3, N.F3, N.G3][i], t + 0.3 + i * 0.2, 0.2, 0.22); r.shake(t + 0.4 + i * 0.2); });
    r.swoosh(t + 1.0, 0.6, 0.22); SOUNDS.fanfare(r, t + 1.6); r.bell(N.C6, t + 4.3, 0.08, 2);
  },
  midnight: (r, t) => { // Auld Lang Syne
    r.crash(t, 0.2, 2); r.kick(t, 0.7); const b = 0.56, tune = 'C4 1 F4 1.5 F4 .5 F4 1 A4 1 G4 1.5 F4 .5 G4 1 A4 1 F4 1.5 F4 .5 A4 1 C5 1 D5 3 D5 1 C5 1.5 A4 .5 A4 1 F4 1 G4 1.5 F4 .5 G4 1 A4 1 F4 1.5 D4 .5 D4 1 C4 1 F4 3'.split(' ');
    let x = t + 0.6; for (let i = 0; i < tune.length; i += 2) { const f = N[tune[i]]; r.marimba(f, x, 0.3); r.bell(f * 2, x, 0.06, 1.2); x += tune[i + 1] * b; }
    const F = [N.F3, N.A3, N.C4], C = [N.G3, N.Bb3, N.E4], B = [N.F3, N.Bb3, N.D4], t1 = t + 0.6 + b;
    [F, C, F, B, F, C].forEach((c, i) => { r.chord(c, t1 + i * 4 * b, 3.6 * b, 0.05); r.bass(c[0] / 2, t1 + i * 4 * b, 0.9, 0.3); r.bass(c[0] / 2, t1 + (i * 4 + 2) * b, 0.7, 0.22); });
    r.chord(B, t1 + 24 * b, 1.8 * b, 0.05); r.chord(C, t1 + 26 * b, 1.7 * b, 0.05); r.chord([...F, N.F4], t1 + 28 * b, 3 * b, 0.06); r.crash(t1 + 28 * b, 0.14, 2);
  }
};
/* ----- the voice: recorded clips in voice/, one for each line ----- */
const clips = new Map(); let V = null, talk = null;
const clip = id => { if (!clips.has(id)) { if (clips.size > 60) clips.delete(clips.keys().next().value); clips.set(id, fetch('voice/' + id + '.ogg').then(r => { if (!r.ok) throw new Error('No clip ' + id); return r.arrayBuffer(); }).then(b => A.decodeAudioData(b)).catch(e => { clips.delete(id); throw e; })); } return clips.get(id); };
export function voiceSoon(ids) { if (A) ids.forEach(id => clip(id).catch(e => console.warn(e))); }
/** Plays a clip. `k` says what it belongs to (see voiceSync). Calls started(ms left) as it starts, or started(0) if it can't be played. */
/** An announcement: skipped if a question is being read. With no `k` it's a very short one, played right away and never cut off by the next screen. */
export function voiceCall(id, k) { if (!soundReady() || (talk && !talk.call)) return; voicePlay(id, k, () => true, k === undefined ? 0 : 350); talk.call = true; }
export function voicePlay(id, k, started, gap = 350) {
  voiceStop(); if (!soundReady()) return started(0);
  const me = talk = { k, at: 0, held: false, src: null, started }, t0 = performance.now();
  clip(id).then(buf => { me.buf = buf; setTimeout(() => { if (talk === me && !me.held) run(me); }, Math.max(0, gap - (performance.now() - t0))); }).catch(e => { console.warn(e); if (talk === me) { talk = null; started(0); } }); // a moment for the screen to change first
}
function run(me) {
  if (!me.buf || me.src) return; const s = me.src = A.createBufferSource(); s.buffer = me.buf; s.connect(V); s.onended = () => { if (talk === me && me.src === s) { talk = null; levels(); } };
  if (me.started) { const f = me.started; me.started = null; if (!f(Math.round((me.buf.duration + Math.min(0.5, A.outputLatency || 0)) * 1000))) { talk = null; return; } }
  me.t = A.currentTime; s.start(0, me.at); levels();
}
export function voiceStop() { const me = talk; talk = null; if (me && me.src) { try { me.src.stop(); } catch (e) {} } levels(); }
/** Keeps the voice in step with the game: it stops when the game has moved on from `k`, and holds its place while the game is paused. */
export function voiceSync(k, paused) {
  const me = talk; if (!me) return; if (me.k !== undefined && me.k !== k) return voiceStop(); if (paused === me.held) return; me.held = paused;
  if (!paused) return run(me); if (me.src) { const s = me.src; me.src = null; me.at += A.currentTime - me.t; s.stop(); levels(); }
}
export const soundReady = () => !!A && A.state === 'running';
let R = null, M = null, vol = { sfx: 2, music: 2, voice: 2 };
const VOL = [0, 0.35, 0.9, 1.5], MVOL = [0, 0.16, 0.34, 0.6], VVOL = [0, 0.4, 0.85, 1.3];
/** Volumes from 0 (off) to 3 (loud). */
export function setVolumes(sfx, music, voice) { vol = { sfx, music, voice }; soundOn = sfx > 0; levels(); }
function levels() { if (!A) return; R.out.gain.value = VOL[vol.sfx]; V.gain.value = VVOL[vol.voice]; M.out.gain.setTargetAtTime(tune ? MVOL[vol.music] * (talk && talk.src ? 0.3 : 1) : 0, A.currentTime, 0.25); }
/** Browsers only allow sound after a tap or click on the page. */
export function unlockSound() { try { if (!A) { A = new (window.AudioContext || window.webkitAudioContext)(); R = rig(A); M = rig(A); V = A.createGain(); const lim = A.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 8; V.connect(lim).connect(A.destination); levels(); } A.resume(); } catch (e) { A = null; } }
// One moment in a game can ask for several sounds. Play only the most important, and no small ones right on top of a big one.
const RANK = { ding: 1, phase: 1, pop: 0, join: 2, drop: 2, ask: 5, board: 4, go: 3, buzz: 4, verdict: 5, drum: 5, trophy: 5, medal: 5, womp: 3, strike: 4, yay: 4, reveal: 5, whoosh: 5, open: 6, fanfare: 6, midnight: 9 };
let next = null, quiet = 0, qRank = 0;
export function sound(kind, opt) {
  if (!soundOn || !A) return;
  if (['tick', 'key', 'pop', 'move', 'slide', 'ok', 'back'].includes(kind)) { if (soundReady()) SOUNDS[kind](R, A.currentTime + 0.005); return; }
  if (kind === 'phase') step = 0;
  if (performance.now() < quiet && RANK[kind] < qRank) return;
  if (next) { if (RANK[kind] > RANK[next.kind]) next = { kind, opt }; return; }
  next = { kind, opt };
  setTimeout(() => { const n = next; next = null; if (!soundReady()) return; SOUNDS[n.kind](R, A.currentTime + 0.01, n.opt); if (RANK[n.kind] > 2) { quiet = performance.now() + (n.kind === 'midnight' ? 20000 : n.kind === 'reveal' ? 1300 : 600); qRank = RANK[n.kind]; } }, 25);
}

/* ----- music: a gentle loop made up as it goes, so it never quite repeats ----- */
let tune = null, bar = 0, nextBar = 0;
const PROG = { // chords as bass note + notes for the melody
  lobby: { bpm: 104, bars: [['C3', 'C4 E4 G4 C5 E5'], ['A3', 'C4 E4 A4 C5 E5'], ['F3', 'C4 F4 A4 C5 F5'], ['G3', 'D4 G4 B D5 G5']] },
  think: { bpm: 84, bars: [['A3', 'A4 C5 E5'], ['F3', 'A4 C5 F5'], ['C3', 'G4 C5 E5'], ['G3', 'G4 D5 G5']] }
};
const hz = n => N[n] || 493.9; // B4
export function playBar(r, kind, i, t) {
  const P = PROG[kind], b = 60 / P.bpm, [root, mel] = P.bars[i % 4], notes = mel.split(' ').map(hz), low = hz(root) > 200 ? hz(root) / 2 : hz(root);
  if (kind === 'lobby') {
    r.bass(low, t, 0.32, 0.4); r.bass(low, t + 1.5 * b, 0.2, 0.28); r.bass(low * 1.5, t + 2.5 * b, 0.25, 0.3); r.kick(t, 0.35); r.kick(t + 2 * b, 0.3); r.clap(t + b, 0.05); r.clap(t + 3 * b, 0.06);
    for (let k = 0; k < 8; k++) { r.shake(t + k * b / 2, k % 2 ? 0.07 : 0.035); if (k === 0 || Math.random() < 0.62) r.marimba(notes[Math.floor(Math.random() * notes.length)], t + k * b / 2, 0.2); }
    r.chord(notes.slice(0, 3), t + b / 2, 0.12, 0.03); r.chord(notes.slice(0, 3), t + 2.5 * b, 0.12, 0.03);
  } else {
    r.bass(low, t, 0.7, 0.3); r.chord(notes.map(f => f / 2), t, 3.4 * b, 0.022); [0, 1, 2, 3].forEach(k => r.wood(t + k * b, k % 2 ? 780 : 620, 0.1));
    for (let k = 1; k < 8; k++) if (Math.random() < 0.33) r.marimba(notes[Math.floor(Math.random() * notes.length)], t + k * b / 2, 0.15);
  }
  return 4 * b;
}
/** 'lobby', 'think' or null for silence. Fades between them. */
export function setMusic(kind) { if (kind === tune) return; tune = kind; bar = 0; nextBar = 0; levels(); }
setInterval(() => { if (!A || !tune || !vol.music || A.state !== 'running') { nextBar = 0; return; } if (nextBar < A.currentTime) nextBar = A.currentTime + 0.15; while (nextBar < A.currentTime + 0.7) nextBar += playBar(M, tune, bar++, nextBar); }, 200);
