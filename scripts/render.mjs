#!/usr/bin/env node
// Fast single-bundle, per-shot resumable Three.js + Remotion renderer for RicksVi (720x1280, 30fps CFR).
// Modes:
//   bundle         [--rebundle]
//   verify-stills  [--rebundle]
//   stills         --comp <Comp> --timeline out/<slug>/timeline.json [--out out/<slug>/stills] [--frames 10,200]
//   render-shots   --comp <Comp> --timeline out/<slug>/timeline.json [--audio out/<slug>/mix.wav] [--out out/<slug>/<slug>-720p.mp4]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";

const args = process.argv.slice(2);
const mode = args[0] || "help";
const getArg = (flag, def) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const entry = getArg("--entry", "src/index.ts");
const compId = getArg("--comp", mode === "verify-stills" ? "CastShowcase" : "FryscraperShort");
const bundleDir = path.resolve(getArg("--bundle-dir", ".remotion-bundle"));
const timelinePath = getArg("--timeline", "out/fryscraper/timeline.json");
const slugDir = path.dirname(timelinePath);
const audioPath = getArg("--audio", fs.existsSync(path.join(slugDir, "mix.wav")) ? path.join(slugDir, "mix.wav") : "");
const outPath = getArg("--out", path.join(slugDir, `${path.basename(slugDir)}-720p.mp4`));
const scale = Number(getArg("--scale", "1"));
const framesArg = getArg("--frames", "");
const shotsArg = getArg("--shots", "");

function ensureCastBuilt() {
  const manifest = path.resolve("public/cast/manifest.json");
  if (!fs.existsSync(manifest)) {
    console.log("[render] Building public/cast SVG rigs via scripts/build_cast_rigs.py ...");
    execFileSync("python3", [path.resolve("scripts/build_cast_rigs.py")], { stdio: "inherit" });
  }
}

function detectEnv() {
  const candidates = [
    process.env.BROWSER_EXECUTABLE,
    process.env.CHROME_EXECUTABLE,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  const browserExecutable = candidates.find((p) => fs.existsSync(p)) || undefined;
  const gl = getArg("--gl", process.env.REMOTION_GL || (process.platform === "linux" ? "swangle" : "angle"));
  const concurrency = Number(
    getArg("--concurrency", gl === "swangle" ? "2" : String(Math.max(1, Math.min(4, os.cpus().length >> 1))))
  );
  return { browserExecutable, gl, concurrency };
}

async function ensureBundle(force = false) {
  ensureCastBuilt();
  if (!force && fs.existsSync(path.join(bundleDir, "index.html"))) {
    console.log(`[render] Reusing cached bundle at ${bundleDir}`);
    return bundleDir;
  }
  console.log(`[render] Bundling ${entry} -> ${bundleDir} ...`);
  return await bundle({
    entryPoint: path.resolve(entry),
    publicDir: path.resolve("public"),
    outDir: bundleDir,
  });
}

function stitchChunksCFR(chunkFiles, audioFile, destPath, fps = 30) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const listPath = path.join(path.dirname(destPath), "concat_list.txt");
  const lines = chunkFiles.map((f) => `file '${path.resolve(f).replace(/'/g, "'\\''")}'`).join("\n");
  fs.writeFileSync(listPath, lines + "\n", "utf8");

  const tmpOut = destPath + ".tmp.mp4";
  const ffArgs = ["-y", "-f", "concat", "-safe", "0", "-i", listPath];
  if (audioFile && fs.existsSync(audioFile)) {
    ffArgs.push("-i", path.resolve(audioFile));
  }
  ffArgs.push(
    "-map", "0:v:0",
    ...(audioFile && fs.existsSync(audioFile) ? ["-map", "1:a:0"] : []),
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "16",
    "-pix_fmt", "yuv420p",
    "-r", String(fps),
    "-fps_mode", "cfr",
    ...(audioFile && fs.existsSync(audioFile) ? ["-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest"] : []),
    "-movflags", "+faststart",
    tmpOut
  );

  console.log(`[render] Stitching ${chunkFiles.length} shots -> ${destPath} (30fps CFR)...`);
  const res = spawnSync("ffmpeg", ffArgs, { stdio: "inherit" });
  if (res.status !== 0) {
    throw new Error(`ffmpeg stitch failed with exit code ${res.status}`);
  }
  fs.renameSync(tmpOut, destPath);
  console.log(`[render] Master ready: ${destPath}`);
}

async function run() {
  if (mode === "help") {
    console.log(
      "Usage:\n" +
        "  node scripts/render.mjs bundle [--rebundle]\n" +
        "  node scripts/render.mjs verify-stills [--rebundle]\n" +
        "  node scripts/render.mjs stills --comp FryscraperShort --timeline out/fryscraper/timeline.json\n" +
        "  node scripts/render.mjs render-shots --comp FryscraperShort --timeline out/fryscraper/timeline.json --audio out/fryscraper/mix.wav --out out/fryscraper/fryscraper-720p.mp4"
    );
    return;
  }

  const env = detectEnv();
  console.log(`[render] mode=${mode} | comp=${compId} | GL=${env.gl} | concurrency=${env.concurrency} | chrome=${env.browserExecutable}`);
  const serveUrl = await ensureBundle(mode === "bundle" || args.includes("--rebundle"));
  if (mode === "bundle") return;

  const chromiumOptions = { gl: env.gl };
  const composition = await selectComposition({
    serveUrl,
    id: compId,
    browserExecutable: env.browserExecutable,
    chromiumOptions,
    timeoutInMilliseconds: 180000,
  });

  if (mode === "verify-stills") {
    const outDir = path.resolve(getArg("--out", "test_renders"));
    fs.mkdirSync(outDir, { recursive: true });
    const targets = [
      { frame: 0, file: "01_london_street.jpg" },
      { frame: 1, file: "02_science_stage.jpg" },
      { frame: 2, file: "03_vegas_pool.jpg" },
    ];
    for (const item of targets) {
      const t0 = Date.now();
      const dest = path.join(outDir, item.file);
      await renderStill({
        composition,
        serveUrl,
        frame: item.frame,
        scale: 1,
        imageFormat: "jpeg",
        jpegQuality: 93,
        output: dest,
        browserExecutable: env.browserExecutable,
        chromiumOptions,
        timeoutInMilliseconds: 180000,
      });
      console.log(`[verify-stills] f=${item.frame} -> ${dest} (${((Date.now() - t0) / 1000).toFixed(2)}s)`);
    }
    return;
  }

  const tl = fs.existsSync(timelinePath) ? JSON.parse(fs.readFileSync(timelinePath, "utf8")) : null;
  if (!tl && !(mode === "stills" && framesArg)) {
    throw new Error(`Timeline not found at ${timelinePath}. Run export_timeline.mjs first.`);
  }

  if (mode === "stills") {
    const stillsOut = getArg("--out", path.join(slugDir, "stills"));
    fs.mkdirSync(stillsOut, { recursive: true });
    const list = framesArg
      ? framesArg.split(",").map((s) => ({ id: 0, f: Number(s.trim()), hasShot: false }))
      : tl.shots.map((s) => ({ id: s.id, f: Math.floor((s.a + s.b) / 2), hasShot: true }));

    for (const item of list) {
      const file = path.join(
        stillsOut,
        item.hasShot
          ? `shot_${String(item.id).padStart(2, "0")}_f${String(item.f).padStart(4, "0")}.jpg`
          : `frame_${String(item.f).padStart(4, "0")}.jpg`
      );
      await renderStill({
        composition,
        serveUrl,
        frame: item.f,
        scale,
        imageFormat: "jpeg",
        jpegQuality: 92,
        output: file,
        browserExecutable: env.browserExecutable,
        chromiumOptions,
        timeoutInMilliseconds: 180000,
      });
      console.log(`[stills] f=${item.f} -> ${file}`);
    }
    return;
  }

  if (mode === "render-shots") {
    const chunksDir = path.join(path.dirname(outPath), "chunks");
    fs.mkdirSync(chunksDir, { recursive: true });
    const onlyShots = shotsArg ? new Set(shotsArg.split(",").map((x) => Number(x.trim()))) : null;
    const chunkFiles = [];

    for (const s of tl.shots) {
      const startFrame = s.a;
      const endFrame = Math.min(tl.total_frames - 1, s.b - 1);
      const chunkFile = path.join(chunksDir, `shot_${String(s.id).padStart(2, "0")}.mp4`);
      chunkFiles.push(chunkFile);

      if (onlyShots && !onlyShots.has(s.id)) continue;
      if (fs.existsSync(chunkFile) && !args.includes("--force")) {
        console.log(`[render-shots] Cached Shot ${s.id} (${chunkFile})`);
        continue;
      }

      const t0 = Date.now();
      const totalF = endFrame - startFrame + 1;
      console.log(`[render-shots] Rendering Shot ${s.id} (${s.label ?? s.scene}): frames ${startFrame}..${endFrame} (${totalF}f)`);
      const tmpChunk = chunkFile + ".tmp.mp4";
      await renderMedia({
        composition,
        serveUrl,
        codec: "h264",
        crf: 16,
        scale,
        imageFormat: "jpeg",
        jpegQuality: 95,
        frameRange: [startFrame, endFrame],
        concurrency: env.concurrency,
        outputLocation: tmpChunk,
        browserExecutable: env.browserExecutable,
        chromiumOptions,
        timeoutInMilliseconds: 180000,
      });
      fs.renameSync(tmpChunk, chunkFile);
      console.log(`[render-shots] Shot ${s.id} done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    }

    if (!args.includes("--no-stitch") && (!onlyShots || args.includes("--stitch"))) {
      stitchChunksCFR(chunkFiles, audioPath, outPath, tl.fps ?? 30);
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
