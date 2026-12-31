// Demo mode (?demo): the same functions as fb.js, but everything stays in this browser. Each tab is its own player.
const T = 'gnd:', L = new Set();
let me = new URLSearchParams(location.search).get('as') || sessionStorage.getItem('gnd_me');
if (!me) { me = 'u' + Math.random().toString(36).slice(2, 8); sessionStorage.setItem('gnd_me', me); }
export const ready = Promise.resolve(me);
export const uid = () => me;
const get = k => JSON.parse(localStorage.getItem(T + k));
const put = (k, v) => { if (v === null) localStorage.removeItem(T + k); else localStorage.setItem(T + k, JSON.stringify(v)); queueMicrotask(() => L.forEach(f => f(T + k))); };
addEventListener('storage', e => { if (e.key) L.forEach(f => f(e.key)); });
const watch = (pre, read, cb) => { const f = k => { if (k.startsWith(T + pre)) cb(read()); }; L.add(f); setTimeout(() => cb(read()), 0); return () => L.delete(f); };
export async function createRoom() { const c = 'DEM' + 'ABCDEFGH'[Math.floor(Math.random() * 8)]; Object.keys(localStorage).filter(k => k.startsWith(T + c)).forEach(k => localStorage.removeItem(k)); put(c + '/room', {}); return c; }
// ?stuck pretends the live connection holds each update back until the next one arrives, as some phones do.
const stuck = new URLSearchParams(location.search).has('stuck'); let heldBack;
export const watchRoom = (c, cb) => watch(c + '/room', () => get(c + '/room'), stuck ? v => { const old = heldBack; heldBack = v; if (old !== undefined) cb(old); else if (!v || !v.k || v.phase === 'lobby') cb(v); } : cb);
export const peek = async (c, secret) => ({ room: get(c + '/room'), priv: secret ? get(c + '/priv/' + me) : undefined });
export const setRoom = async (c, v) => put(c + '/room', v);
export const setPriv = async (c, p, v) => put(c + '/priv/' + p, v);
export const watchPriv = (c, cb) => watch(c + '/priv/' + me, () => get(c + '/priv/' + me), cb);
export const watchPlayers = (c, cb) => watch(c + '/players/', () => Object.keys(localStorage).filter(k => k.startsWith(T + c + '/players/')).sort().map(k => ({ ...JSON.parse(localStorage.getItem(k)), id: k.split('/').pop() })), cb);
export const setMe = async (c, part) => put(c + '/players/' + me, { ...(get(c + '/players/' + me) || {}), ...part });
export const getMe = async c => { const v = get(c + '/players/' + me); return v && { ...v, id: me }; };
export const removePlayer = async (c, p) => put(c + '/players/' + p, null);
export async function saveCapsule(v) { const id = 'DEMOCAPSULE' + 'ABCDEFGH'[Math.floor(Math.random() * 8)]; put('cap/' + id, v); return id; }
export const getCapsule = async id => get('cap/' + id);
export const syncClock = async () => 0;
