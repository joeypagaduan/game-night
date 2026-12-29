// Effects for the TV: confetti and fireworks on one canvas, and sounds made on the fly (no files to load).
let cv, cx, W = 1920, H = 1080, bits = [], last = 0; const lite = false;
export function initFx(canvas) { cv = canvas; cx = cv.getContext('2d'); cv.width = W; cv.height = H; bits = []; requestAnimationFrame(tick); }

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

/* ----- sound: made on the fly, so there are no files to load ----- */
let ac = null, soundOn = true;
export function setSound(on) { soundOn = !!on; }
export function soundReady() { return !!ac && ac.state === 'running'; }
/** Browsers only allow sound after a tap or click on the page. */
export function unlockSound() {
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { ac = null; }
  return soundReady();
}
function tone(freq, start, dur, type, vol) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(vol || 0.2, start + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(ac.destination); o.start(start); o.stop(start + dur + 0.05);
}
function noise(start, dur, vol, hp) {
  const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = 'highpass'; f.frequency.value = hp || 6000; g.gain.value = vol || 0.15;
  s.connect(f).connect(g).connect(ac.destination); s.start(start);
}
export function sound(kind) {
  if (!soundOn || !soundReady()) return;
  const t = ac.currentTime;
  if (kind === 'tick') tone(880, t, 0.09, 'square', 0.06);
  else if (kind === 'join') { tone(660, t, 0.15, 'triangle', 0.15); tone(990, t + 0.1, 0.25, 'triangle', 0.15); }
  else if (kind === 'phase') { tone(440, t, 0.12, 'triangle', 0.08); tone(587, t + 0.08, 0.16, 'triangle', 0.08); }
  else if (kind === 'whoosh') { noise(t, 0.5, 0.12, 900); tone(330, t + 0.1, 0.5, 'triangle', 0.1); }
  else if (kind === 'yay') [659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.3, 'triangle', 0.12));
  else if (kind === 'fanfare' || kind === 'midnight') { // up a major arpeggio, then a held chord
    [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.14, 0.3, 'square', 0.07));
    [523, 659, 784, 1047].forEach(f => tone(f, t + 0.6, 1.4, 'sawtooth', 0.045));
  } else if (kind === 'drumroll') {
    for (let i = 0; i < 36; i++) noise(t + i * 0.07, 0.08, 0.05 + i * 0.004, 900);
  } else if (kind === 'ding') {
    tone(1318, t, 0.6, 'sine', 0.15); tone(1976, t + 0.08, 0.7, 'sine', 0.08);
  } else if (kind === 'pop') {
    noise(t, 0.35, 0.18, 300);
  } else if (kind === 'womp') { // a penalty
    [392, 370, 349, 330].forEach((f, i) => tone(f, t + i * 0.22, 0.32, 'triangle', 0.1));
  }
}
