// Makes the clips the TV plays to read trivia questions aloud: voice/<id>.ogg, one per question. Only makes the ones that are missing, so run it again after adding or changing questions.
// It needs ffmpeg and the kokoro-js package (Kokoro-82M, a free voice that runs on this computer). In any scratch folder:
//   npm i kokoro-js && node ~/projects/game-night/tools/voice.mjs            (add "2 4" to do the second quarter only, "clean" to delete clips no question uses)
import { createRequire } from 'module'; import { pathToFileURL } from 'url'; import { spawnSync } from 'child_process'; import { existsSync, mkdirSync, readdirSync, unlinkSync } from 'fs';
import { CATS } from '../js/content/trivia.js'; import { TOPICS } from '../js/content/quiz.js'; import { code } from '../js/engine.js'; import { spoken } from './spoken.mjs';
const VOICE = 'af_heart', dir = new URL('../voice/', import.meta.url).pathname, [a, b] = process.argv.slice(2), part = +a || 1, of = +b || 1; mkdirSync(dir, { recursive: true });
const all = [...new Set([...CATS.flatMap(c => c.qs), ...TOPICS.flatMap(t => t.levels.flat())].map(x => x.q))];
if (a === 'clean') { const ok = new Set(all.map(q => code(q) + '.ogg')); readdirSync(dir).filter(f => !ok.has(f)).forEach(f => { unlinkSync(dir + f); console.log('deleted', f); }); process.exit(); }
const todo = all.filter((q, i) => i % of === part - 1 && !existsSync(dir + code(q) + '.ogg')); console.log(todo.length, 'clips to make'); if (!todo.length) process.exit();
const { KokoroTTS } = await import(pathToFileURL(createRequire(process.cwd() + '/').resolve('kokoro-js'))), tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
for (const [n, q] of todo.entries()) {
  const { audio, sampling_rate: hz } = await tts.generate(spoken(q), { voice: VOICE }); let from = 0, to = audio.length - 1, top = 0;
  while (from < to && Math.abs(audio[from]) < 0.006) from++; while (to > from && Math.abs(audio[to]) < 0.006) to--; // no silence at the end: the buzzers open when the clip is over
  const cut = audio.slice(Math.max(0, from - hz * 0.04), Math.min(audio.length, to + hz * 0.1)); for (const x of cut) top = Math.max(top, Math.abs(x)); for (let i = 0; i < cut.length; i++) cut[i] *= 0.85 / top;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(hz), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '28k', dir + code(q) + '.ogg'], { input: Buffer.from(cut.buffer) }); if (r.status) throw new Error(String(r.stderr));
  if (n % 50 === 49) console.log(n + 1);
}
console.log('done');
