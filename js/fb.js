// Firebase: anonymous sign-in and the room's data. Values are stored as JSON strings (Firestore has no nested arrays).
//   rooms/{code}               what everyone sees; written only by the TV
//   rooms/{code}/players/{uid} one per phone, written by that phone, read only by it and the TV
//   rooms/{code}/priv/{uid}    private prompts and clues for one phone, written by the TV
//   capsules/{id}              saved predictions
import { FB_VERSION, firebaseConfig } from './config.js';
const base = 'https://www.gstatic.com/firebasejs/' + FB_VERSION + '/';
const [{ initializeApp }, { getAuth, signInAnonymously, onAuthStateChanged }, F] = await Promise.all(
  ['app', 'auth', 'firestore'].map(m => import(base + 'firebase-' + m + '.js')));
const app = initializeApp(firebaseConfig), auth = getAuth(app), db = F.getFirestore(app);

export const ready = new Promise((resolve, reject) => {
  const off = onAuthStateChanged(auth, u => {
    if (u) { off(); resolve(u.uid); } else signInAnonymously(auth).catch(reject);
  });
});
export const uid = () => auth.currentUser.uid;
const CH = 'ABCDEFGHJKMNPQRSTUVWXYZ', rand = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => CH[x % CH.length]).join('');
const room = code => F.doc(db, 'rooms', code), sub = (code, s, id) => F.doc(db, 'rooms', code, s, id);
const parse = s => (s && s.exists() && s.data().j ? JSON.parse(s.data().j) : null);

export async function createRoom() {
  for (let i = 0; i < 6; i++) {
    const code = rand(4);
    try { await F.setDoc(room(code), { host: uid(), t: F.serverTimestamp(), j: '{}' }); return code; }
    catch (e) { if (e.code !== 'permission-denied' || i === 5) throw e; } // taken by another TV: try another code
  }
}
export const watchRoom = (code, cb, err) => F.onSnapshot(room(code), s => cb(parse(s)), err);
export const setRoom = (code, v) => F.updateDoc(room(code), { j: JSON.stringify(v) });
export const setPriv = (code, pid, v) => F.setDoc(sub(code, 'priv', pid), { j: JSON.stringify(v) });
export const watchPriv = (code, cb, err) => F.onSnapshot(sub(code, 'priv', uid()), s => cb(parse(s)), err);
/** The TV's view of every phone: [{ id, name, emoji, act, cmd }] */
export const watchPlayers = (code, cb, err) => F.onSnapshot(F.collection(db, 'rooms', code, 'players'),
  s => cb(s.docs.map(d => unpack(d.id, d.data()))), err);
const unpack = (id, d) => { const o = { id }; for (const k in d) o[k] = JSON.parse(d[k]); return o; };
export const setMe = (code, part) => {
  const o = {}; for (const k in part) o[k] = JSON.stringify(part[k]);
  return F.setDoc(sub(code, 'players', uid()), o, { merge: true });
};
export async function getMe(code) { const s = await F.getDoc(sub(code, 'players', uid())); return s.exists() ? unpack(uid(), s.data()) : null; }
export const removePlayer = (code, pid) => F.deleteDoc(sub(code, 'players', pid));

export async function saveCapsule(v) { const id = rand(12); await F.setDoc(F.doc(db, 'capsules', id), { by: uid(), t: F.serverTimestamp(), j: JSON.stringify(v) }); return id; }
export const getCapsule = async id => parse(await F.getDoc(F.doc(db, 'capsules', id)));

/** How far this device's clock is from the server's, in ms. Uses the quickest of a few round trips. */
export async function syncClock(code) {
  let best = { rtt: 1e9, off: 0 };
  const ref = sub(code, 'clock', uid());
  for (let i = 0; i < 5; i++) {
    const a = Date.now(); await F.setDoc(ref, { t: F.serverTimestamp() }); const b = Date.now();
    const t = (await F.getDocFromServer(ref)).data().t.toMillis();
    if (b - a < best.rtt) best = { rtt: b - a, off: t - (a + b) / 2 };
  }
  return best.off;
}
