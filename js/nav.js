// Moving around the TV with a game controller or a keyboard. Works on whatever has data-nav in the current layer.
// Steam may pass the controller through as a gamepad, or turn it into arrow keys and Enter; both work.
export function createNav({ layer, press, adjust, back, menu, moved, seen = () => {} }) {
  let cur = '', gone = false, lastDo = {}, held = {}, raf = 0, padId = '', lastBtn = -1; const memory = {};
  const items = l => [...l.querySelectorAll('[data-nav]')].filter(e => !e.disabled && e.offsetParent);
  function paint() {
    const l = layer(); document.querySelectorAll('.sel').forEach(e => { if (!l || !l.contains(e)) e.classList.remove('sel'); }); if (!l) return null;
    const key = l.dataset.layer || 'main', list = items(l), want = memory[key];
    const el = list.find(e => e.dataset.nav === want) || list.find(e => 'first' in e.dataset) || list[0];
    list.forEach(e => e.classList.toggle('sel', e === el)); cur = el ? el.dataset.nav : ''; if (el) memory[key] = cur; return el;
  }
  function move(dx, dy) {
    const l = layer(), el = paint(); if (!el) return;
    if (dx && 'opt' in el.dataset) return adjust(el.dataset.nav, dx);
    const c = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = c(el); let best = null, score = 1e9;
    const row = el.closest('.acts'); // left and right never wander into the row of buttons at the bottom
    items(l).forEach(e => { if (e === el || (dx && !row && e.closest('.acts'))) return; const [a, b] = c(e), main = dx ? (a - x) * dx : (b - y) * dy, side = Math.abs(dx ? b - y : a - x); if (main < 4) return; const s = main + side * 2.2; if (s < score) { score = s; best = e; } });
    if (best) { memory[l.dataset.layer || 'main'] = best.dataset.nav; paint(); best.scrollIntoView({ block: 'nearest' }); moved(); }
  }
  let src = '', srcT = -1e4;
  function act(a, from) {
    const t = performance.now(); if (src !== from && t - srcT < 700) return; src = from; srcT = t; // Steam can send keys while Chrome also sees the controller: listen to one at a time
    if (t - (lastDo[a] || -1e3) < 70) return; lastDo[a] = t; // the same press can arrive as both a button and a key
    if (a === 'up') move(0, -1); else if (a === 'down') move(0, 1); else if (a === 'left') move(-1, 0); else if (a === 'right') move(1, 0);
    else if (a === 'ok') { const e = paint(); if (e) press(e.dataset.nav); } else if (a === 'back') back(); else if (a === 'menu') menu();
  }
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', m: 'menu', Tab: 'menu', w: 'up', a: 'left', s: 'down', d: 'right', W: 'up', A: 'left', S: 'down', D: 'right', NumpadEnter: 'ok', PageUp: 'left', PageDown: 'right' };
  const onKey = e => { const a = KEYS[e.key]; seen('key', e.key === ' ' ? 'Space' : e.key); if (!a || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); if (e.repeat && (a === 'ok' || a === 'back' || a === 'menu')) return; act(a, 'key'); };
  const onClick = e => { const el = e.target.closest('[data-nav]'), l = layer(); if (!el || !l || !l.contains(el) || el.disabled) return; memory[l.dataset.layer || 'main'] = el.dataset.nav; paint(); if ('opt' in el.dataset) adjust(el.dataset.nav, 1); else press(el.dataset.nav); };
  const onOver = e => { if (!e.movementX && !e.movementY) return; const el = e.target.closest('[data-nav]'), l = layer(); if (el && l && l.contains(el) && !el.disabled) { memory[l.dataset.layer || 'main'] = el.dataset.nav; paint(); } };
  function poll() {
    if (gone) return; raf = requestAnimationFrame(poll);
    const now = performance.now(), down = {};
    for (const p of navigator.getGamepads ? navigator.getGamepads() : []) {
      if (!p || !p.connected) continue; const b = i => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5), x = p.axes[0] || 0, y = p.axes[1] || 0, std = p.mapping === 'standard', hx = std ? 0 : p.axes[6] || 0, hy = std ? 0 : p.axes[7] || 0;
      if (b(12) || y < -0.6 || hy < -0.6) down.up = 1; if (b(13) || y > 0.6 || hy > 0.6) down.down = 1; if (b(14) || x < -0.6 || hx < -0.6) down.left = 1; if (b(15) || x > 0.6 || hx > 0.6) down.right = 1;
      if (b(0)) down.ok = 1; if (b(1)) down.back = 1; if (b(9) || (!std && b(7))) down.menu = 1;
      const n = p.buttons.findIndex((_, i) => b(i)); const nm = String(p.id || 'Controller'); if (padId !== nm) { padId = nm; seen('pad', nm); } if (n >= 0 && n !== lastBtn) seen('button', n); lastBtn = n;
    }
    for (const a of ['up', 'down', 'left', 'right', 'ok', 'back', 'menu']) {
      if (!down[a]) { held[a] = 0; continue; }
      const rep = a === 'up' || a === 'down' || a === 'left' || a === 'right';
      if (!held[a]) { held[a] = now + 420; act(a, 'pad'); } else if (rep && now > held[a]) { held[a] = now + 130; act(a, 'pad'); }
    }
  }
  // a button already held when a screen opens doesn't count as a new press
  ['up', 'down', 'left', 'right', 'ok', 'back', 'menu'].forEach(a => { held[a] = Infinity; });
  addEventListener('keydown', onKey); document.addEventListener('click', onClick); document.addEventListener('pointermove', onOver); poll();
  return { paint, focus(l, id) { memory[l] = id; }, stop() { gone = true; cancelAnimationFrame(raf); removeEventListener('keydown', onKey); document.removeEventListener('click', onClick); document.removeEventListener('pointermove', onOver); } };
}
