// Orchestrates one or more episodes: narration (ElevenLabs), timeline, stage, frames, audio mix, MP4.
// Usage: node tools/animate/build.mjs [episodeId ...] [--fps 30] [--preview]
import { mkdirSync, writeFileSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { SERIES, EPISODES } from './episodes.mjs';
import { BACKGROUNDS, PROPS } from './scenery.mjs';
import { stageHtml } from './stage.mjs';
import { wav, musicBed, wind, stinger, sfx } from './audio.mjs';
import { CAST, EMOTIONS, portrait } from '../build-characters.mjs';
import { turnaroundViews, actorRig } from '../build-turnarounds.mjs';
import pw from '/opt/node-tools/node_modules/playwright/index.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const BUILD = join(ROOT, 'build');
const OUTDIR = join(ROOT, 'episodes');
const args = process.argv.slice(2);
const FPS = +(args.find((a, i) => args[i - 1] === '--fps') || 30);
const PREVIEW = args.includes('--preview');
const wanted = args.filter((a) => !a.startsWith('--') && !/^\d+$/.test(a));
const episodes = wanted.length ? EPISODES.filter((e) => wanted.includes(e.id)) : EPISODES;

const sh = (cmd, a, opts = {}) => execFileSync(cmd, a, { stdio: ['ignore', 'pipe', 'inherit'], ...opts }).toString();
const dur = (f) => +sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).trim();

async function tts(text, file) {
  if (existsSync(file + '.json')) return JSON.parse(readFileSync(file + '.json', 'utf8'));
  const body = JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35 } });
  writeFileSync(file + '.req.json', body);
  const raw = sh('curl', ['-s', '-X', 'POST', `https://api.elevenlabs.io/v1/text-to-speech/${SERIES.narratorVoice}/with-timestamps?output_format=mp3_44100_128`, '-H', 'Content-Type: application/json', '--data-binary', '@' + file + '.req.json'], { maxBuffer: 64 * 1024 * 1024 });
  const j = JSON.parse(raw);
  if (!j.audio_base64) throw new Error('TTS failed: ' + raw.slice(0, 300));
  writeFileSync(file, Buffer.from(j.audio_base64, 'base64'));
  // words from character alignment
  const a = j.alignment, words = []; let cur = null;
  a.characters.forEach((ch, i) => {
    if (ch === ' ') { if (cur) { words.push(cur); cur = null; } return; }
    if (!cur) cur = { w: '', t0: a.character_start_times_seconds[i], t1: 0 };
    cur.w += ch; cur.t1 = a.character_end_times_seconds[i];
  });
  if (cur) words.push(cur);
  const info = { words, duration: dur(file) };
  writeFileSync(file + '.json', JSON.stringify(info));
  return info;
}

const BGCACHE = join(BUILD, 'bgcache');
async function rasterBackgrounds(ids) {
  mkdirSync(BGCACHE, { recursive: true });
  const out = {};
  let browser = null, page = null;
  for (const id of ids) {
    const svg = BACKGROUNDS[id]; const depths = [...svg.matchAll(/class="bgl" data-depth="(\d)"/g)].map((m) => +m[1]);
    out[id] = [];
    for (const d of depths) {
      const f = join(BGCACHE, `${id}-${d}.png`);
      if (!existsSync(f)) {
        if (!browser) { browser = await pw.chromium.launch(); page = await browser.newPage({ viewport: { width: 1080, height: 1920 } }); }
        const html = `<body style="margin:0;background:transparent"><style>.bgl{visibility:hidden}.bgl[data-depth="${d}"]{visibility:visible}</style>${svg}</body>`;
        writeFileSync(join(BGCACHE, 'tmp.html'), html); await page.goto('file://' + join(BGCACHE, 'tmp.html'));
        await page.screenshot({ path: f, omitBackground: true });
      }
      out[id].push({ depth: d, src: 'data:image/png;base64,' + readFileSync(f).toString('base64') });
    }
  }
  if (browser) await browser.close();
  return out;
}

function artFor(charId) {
  const c = CAST.find((x) => x.id === charId);
  const bust = {}; for (const e of EMOTIONS) bust[e.id] = portrait(c, e, { background: false, uid: `st-${c.id}` });
  return { bust, body: turnaroundViews(c)['front'] };
}

for (const ep of episodes) {
  const dir = join(BUILD, ep.id); mkdirSync(join(dir, 'audio'), { recursive: true }); mkdirSync(OUTDIR, { recursive: true });
  console.log(`\n== ${ep.id}: ${ep.title}`);
  // 1. narration per scene
  const timeline = []; let t = 0;
  for (let i = 0; i < ep.scenes.length; i++) {
    const s = ep.scenes[i]; const f = join(dir, 'audio', `s${String(i).padStart(2, '0')}.mp3`);
    const info = await tts(s.text, f);
    const lead = s.type === 'title' ? 1.2 : 0.3, tail = s.type === 'end' ? 2.2 : s.type === 'title' ? 0.8 : 0.55;
    const start = t, audioAt = t + lead, end = audioAt + info.duration + tail;
    timeline.push({ ...s, char: s.char || ep.char, start, end, audioAt, audio: f, words: info.words.map((w) => ({ w: w.w, t0: audioAt + w.t0, t1: audioAt + w.t1 })) });
    t = end;
  }
  const total = t;
  console.log(`  ${timeline.length} scenes, ${total.toFixed(1)}s`);
  // 2. stage
  const chars = [...new Set(timeline.map((s) => s.char || ep.char))];
  const art = {}, rigs = {}; for (const c of chars) { art[c] = artFor(c); rigs[c] = actorRig(CAST.find((x) => x.id === c)); }
  const cast = Object.fromEntries(CAST.map((c) => [c.id, { name: c.name, species: c.species }]));
  const bgIds = [...new Set(timeline.filter((s) => s.bg).map((s) => s.bg))];
  const backgrounds = await rasterBackgrounds(bgIds);
  console.log(`  ${bgIds.length} backgrounds rasterised`);
  const html = stageHtml({ series: SERIES, episode: ep, timeline: timeline.map(({ audio, ...s }) => s), art, backgrounds, props: PROPS, cast, rigs });
  writeFileSync(join(dir, 'stage.html'), html);
  // 3. frames
  const frames = join(dir, 'frames'); rmSync(frames, { recursive: true, force: true }); mkdirSync(frames);
  const browser = await pw.chromium.launch(); const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('page error', e.message));
  await page.goto('file://' + join(dir, 'stage.html')); await page.evaluate(() => document.fonts.ready);
  const times = PREVIEW ? timeline.map((s) => s.start + (s.end - s.start) * 0.55) : Array.from({ length: Math.ceil(total * FPS) }, (_, i) => i / FPS);
  const t0 = Date.now();
  for (let i = 0; i < times.length; i++) {
    await page.evaluate((tt) => window.seek(tt), times[i]);
    await page.screenshot({ path: join(frames, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
    if (i % 300 === 0 && i) console.log(`  frame ${i}/${times.length} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  await browser.close();
  if (PREVIEW) { console.log(`  preview frames in ${frames}`); continue; }
  // 4. audio mix
  const bedF = join(dir, 'audio', 'bed.wav'), windF = join(dir, 'audio', 'wind.wav'), hitF = join(dir, 'audio', 'hit.wav'), shimF = join(dir, 'audio', 'shimmer.wav');
  wav(bedF, musicBed(total + 1, ep.number * 17 + 3)); wav(windF, wind(total + 1, ep.number)); wav(hitF, stinger('hit')); wav(shimF, stinger('flash'));
  const inputs = ['-i', bedF, '-i', windF]; const chains = ['[0:a]volume=0.9[bed]', '[1:a]volume=0.7[wind]']; const mixIn = ['[bed]', '[wind]']; let k = 2;
  for (const s of timeline) { inputs.push('-i', s.audio); chains.push(`[${k}:a]adelay=${Math.round(s.audioAt * 1000)}|${Math.round(s.audioAt * 1000)},volume=1.6[n${k}]`); mixIn.push(`[n${k}]`); k++; }
  for (const s of timeline) { if (!s.fx || s.fx === 'dark') continue; const f = s.fx === 'flash' ? shimF : hitF; inputs.push('-i', f); chains.push(`[${k}:a]adelay=${Math.round(s.start * 1000)}|${Math.round(s.start * 1000)},volume=${s.fx === 'punch' ? 0.9 : 0.7}[x${k}]`); mixIn.push(`[x${k}]`); k++; }
  for (const kind of ['scream', 'yelp', 'whoosh', 'thud', 'boing']) wav(join(dir, 'audio', `sfx-${kind}.wav`), sfx(kind));
  for (const s of timeline) for (const a of (s.actions || [])) {
    const kind = a.sfx || (a.do === 'scream' ? 'scream' : a.do === 'jump' ? 'boing' : a.do === 'move' && a.gait === 'run' ? 'whoosh' : null);
    if (!kind) continue; const at = Math.round((s.start + a.at * (s.end - s.start)) * 1000);
    inputs.push('-i', join(dir, 'audio', `sfx-${kind}.wav`)); chains.push(`[${k}:a]adelay=${at}|${at},volume=0.8[s${k}]`); mixIn.push(`[s${k}]`); k++;
  }
  const mixF = join(dir, 'audio', 'mix.wav');
  sh('ffmpeg', ['-y', ...inputs, '-filter_complex', `${chains.join(';')};${mixIn.join('')}amix=inputs=${mixIn.length}:normalize=0:dropout_transition=0,loudnorm=I=-16:TP=-1.5:LRA=11[out]`, '-map', '[out]', '-t', String(total), '-ar', '44100', mixF]);
  // 5. video
  const out = join(OUTDIR, `${ep.id}.mp4`);
  sh('ffmpeg', ['-y', '-framerate', String(FPS), '-i', join(frames, '%05d.jpg'), '-i', mixF, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out]);
  console.log(`  -> ${out} (${dur(out).toFixed(1)}s)`);
}
