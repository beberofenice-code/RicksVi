#!/usr/bin/env node
// Export timeline.json (shots, SFX cues, words, total_frames, fps) from a story module.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const getArg = (flag, def) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const storyPath = path.resolve(getArg("--story", "src/scenes/fryscraperStory.ts"));
const outPath = path.resolve(getArg("--out", "out/fryscraper/timeline.json"));
const src = fs.readFileSync(storyPath, "utf8");

function extractNumber(name, fallback) {
  const m = src.match(new RegExp(`export\\s+const\\s+${name}\\s*=\\s*([\\d.]+)`));
  return m ? Number(m[1]) : fallback;
}

const fps = extractNumber("FPS", 30);
const totalFrames = extractNumber("TOTAL_FRAMES", 1500);

// Parse DirectorShot entries cleanly from TS source
const shots = [];
const shotBlockRe = /\{\s*id:\s*(\d+),[\s\S]*?label:\s*"([^"]+)"[\s\S]*?\}/g;
let m;
while ((m = shotBlockRe.exec(src)) !== null) {
  const block = m[0];
  const getNum = (k, def = 0) => {
    const mm = block.match(new RegExp(`${k}:\\s*(-?[\\d.]+)`));
    return mm ? Number(mm[1]) : def;
  };
  const getStr = (k, def = "") => {
    const mm = block.match(new RegExp(`${k}:\\s*"([^"]+)"`));
    return mm ? mm[1] : def;
  };
  const shakeMatch = block.match(/shakeFrames:\s*\[([^\]]*)\]/);
  const shakeFrames = shakeMatch
    ? shakeMatch[1]
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n))
    : [];

  shots.push({
    id: getNum("id"),
    a: getNum("a"),
    b: getNum("b"),
    scene: getStr("scene"),
    angleType: getStr("angleType"),
    shakeFrames,
    label: getStr("label"),
  });
}

// Derive frame-synced SFX events from shot cuts & shakes
const sfxEvents = [];
for (let i = 1; i < shots.length; i++) {
  sfxEvents.push({ frame: Math.max(0, shots[i].a - 4), type: "whoosh", gain: 0.55 });
}
for (const s of shots) {
  for (const sf of s.shakeFrames) {
    sfxEvents.push({ frame: sf, type: "thump", gain: 0.9 });
  }
  if (s.label.includes("melted") || s.label.includes("egg") || s.label.includes("death_ray")) {
    sfxEvents.push({ frame: s.a + 8, type: "sizzle", dur: Math.min(2.2, (s.b - s.a) / fps), gain: 0.65 });
  }
  if (s.label.includes("cloudy")) {
    sfxEvents.push({ frame: s.a, type: "rain", dur: (s.b - s.a) / fps, gain: 0.85 });
  }
  if (s.label.includes("946") || s.label.includes("coins")) {
    sfxEvents.push({ frame: s.a + 12, type: "coins", gain: 0.95 });
    sfxEvents.push({ frame: s.a + 15, type: "pop", gain: 0.9 });
  }
  if (s.label.includes("stamp") || s.label.includes("reveal")) {
    sfxEvents.push({ frame: s.a + 15, type: "pop", gain: 0.85 });
  }
  if (s.label.includes("shock") || s.label.includes("baguette")) {
    sfxEvents.push({ frame: s.a + 18, type: "boing", gain: 0.8 });
  }
}

const timeline = {
  fps,
  total_frames: totalFrames,
  duration_s: Number((totalFrames / fps).toFixed(3)),
  shots,
  sfx_events: sfxEvents.sort((a, b) => a.frame - b.frame),
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(timeline, null, 2) + "\n", "utf8");
console.log(`[export_timeline] Wrote ${shots.length} shots (${timeline.duration_s}s) + ${sfxEvents.length} SFX cues -> ${outPath}`);
