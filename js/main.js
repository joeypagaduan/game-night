// Which screen to show: nothing = home, #/tv = the TV, #/CODE = a phone joining, #/capsule/ID = saved predictions. Add ?demo to stay offline.
import { esc, defang, toast } from './util.js';
const app = document.getElementById('app'), DEMO = new URLSearchParams(location.search).has('demo');
let stop = null;
const page = h => '<main class="phone"><div class="body">' + h + '</div></main>';
async function route() {
  if (stop) { stop(); stop = null; }
  document.body.className = '';
  const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
  if (!a) return home();
  app.innerHTML = '<p class="loading">Connecting…</p>';
  try {
    const fb = await import(DEMO ? './mockfb.js' : './fb.js'); await fb.ready;
    if (a === 'tv') stop = await (await import('./host.js')).start(app, fb);
    else if (a === 'capsule') capsule(await fb.getCapsule(b));
    else stop = await (await import('./phone.js')).start(app, fb, a.toUpperCase());
  } catch (e) {
    console.error(e);
    app.innerHTML = page('<h1>Couldn’t connect</h1><p>' + (e.code === 'permission-denied' ? 'The database rules haven’t been published yet. See the README.' : esc(e.message)) + '</p><button class="btn" onclick="location.reload()">Try again</button>');
  }
}
function home() {
  app.innerHTML = page('<h1 class="logo">Game Night</h1><p class="credit">coded by <b>whathappened</b></p><form><label>Room code<input name="c" class="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="ABCD"></label><button class="btn">Join</button></form><p class="hint center">The code is on the TV.</p><a class="btn ghost" href="#/tv">This is the TV</a>');
  const f = app.querySelector('form'); f.onsubmit = e => { e.preventDefault(); const c = f.c.value.trim().toUpperCase(); if (c.length === 4) location.hash = '#/' + c; else toast('Codes have 4 letters.'); };
}
function capsule(v) {
  v = defang(v);
  if (!v) { app.innerHTML = page('<h1>Nothing here</h1><p>Check that the link was copied in full.</p>'); return; }
  const d = new Date(v.at), open = new Date(d.getFullYear() + (d.getMonth() > 5 ? 1 : 0), 11, 31), show = () => {
    app.innerHTML = page('<h1>Our predictions</h1><p class="hint">Sealed ' + d.toLocaleDateString(undefined, { dateStyle: 'long' }) + '</p>' + v.list.map(x => '<div class="clue"><small>' + esc(x.name) + ' · ' + esc(x.about) + '</small><br>“' + esc(x.t) + '”<br><small>👍 ' + x.yes + ' &nbsp; 👎 ' + x.no + '</small></div>').join('') + '<button class="btn alt" id="cp">Copy as text</button>');
    document.getElementById('cp').onclick = async () => { const t = v.list.map(x => x.name + ' (' + x.about + '): ' + x.t).join('\n'); try { await navigator.clipboard.writeText(t); toast('Copied'); } catch (e) { prompt('Copy this:', t); } };
  };
  if (Date.now() >= open) return show();
  app.innerHTML = page('<div class="wait"><div class="ic">🔮</div><h2>Sealed until ' + open.toLocaleDateString(undefined, { dateStyle: 'long' }) + '</h2><p>' + v.list.length + ' predictions are waiting. Bookmark this page or send yourself the link.</p></div><button class="btn" id="sh">Share this link</button><button class="btn ghost" id="pk">Peek anyway</button>');
  document.getElementById('sh').onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Our predictions', url: location.href }); else { await navigator.clipboard.writeText(location.href); toast('Link copied'); } } catch (e) {} };
  document.getElementById('pk').onclick = show;
}
addEventListener('hashchange', route); route();
