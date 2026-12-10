# RicksVi — Unique Animal Cast in 3D Rick's Clips-Style Comedy Shorts

Ten original animal characters (`characters/`) brought to life inside **detailed, realistically lit Three.js PBR 3D worlds** rendered with **Remotion** (`720×1280`, `30 fps` CFR, Thin-Lens Bokeh Depth of Field, Selective HDR Bloom, ACES Filmic tone mapping, real 3D cast shadows, `-14.0 LUFS` audio, and Rick's Clips word-highlighted captions & comic stamps).

## Verification Stills (720×1280, Three.js + Remotion)

| London Eastcheap Street (Alfie & Digby) | Science Optics Stage (Juniper & Poppy) | Vegas Vdara Pool (Otis & Barnaby) |
| :---: | :---: | :---: |
| ![London Street](test_renders/01_london_street.jpg) | ![Science Stage](test_renders/02_science_stage.jpg) | ![Vegas Pool](test_renders/03_vegas_pool.jpg) |

## Quick Start (Three.js + Remotion 2D-in-3D Pipeline)

```bash
# 1. Install dependencies, cut all 10 animal SVG rigs into public/cast/, and typecheck
bash env-setup.sh

# 2. Render the 3 canonical 720x1280 3D verification stills into test_renders/
npm run stills:verify

# 3. Export Episode 1 ("The Fryscraper") timeline & master -14.0 LUFS stereo audio mix
npm run timeline:fryscraper
npm run audio:fryscraper

# (Optional) Generate ElevenLabs eleven_v4 voiceover + word timings:
# python3 scripts/gen_voice_v4.py --text shorts/episodes/fryscraper/SCRIPT.md --out-dir voice/fryscraper
# python3 audio/mix.py --timeline out/fryscraper/timeline.json --voice voice/fryscraper/voice.wav --out out/fryscraper/mix.wav

# 4. Render per-shot chunks, stitch 720x1280 30fps CFR MP4, and run automated QA gate
npm run render:fryscraper
npm run qa:fryscraper
```

## Architecture Overview

| Path | Description |
|---|---|
| `characters/` | The unique 10-character animal cast (`alfie`, `digby`, `poppy`, `juniper`, `otis`, `saffron`, `ambrose`, `barnaby`, `marlowe`, `oswin`), 16 SVG reactions each, full-body turnarounds, `cast.json`, and `CHARACTER_BIBLE.md` |
| `scripts/build_cast_rigs.py` | Zero-dependency Python XML builder that cuts all 10 SVG characters into articulated parts (body, arms with shoulder pivots, legs with hip pivots, 16 expression heads with neck pivots) under `public/cast/` |
| `src/characters/` | `AnimalRig2D.ts` (high-DPI `900×1350` 2D canvas billboard in 3D space with real 3D cast shadows & Bokeh depth), `castLoader.ts` (deterministic `delayRender` SVG loader), `poseSolver.ts` (walk cycles, micro-anim, beat reactions) |
| `src/scenes/` | Procedural PBR textures & PMREM (`pbrTextures.ts`), two-pass Thin-Lens Bokeh DOF + Selective HDR Bloom + ACES (`postfx.tsx`), fast-paced Camera Director (`cameraDirector.ts`), 3D PBR worlds (`LondonStreetEnv.ts`, `ScienceStageEnv.ts`, `VegasPoolEnv.ts`), Episode 1 (`FryscraperShort.tsx`, `fryscraperStory.ts`), and `CastShowcase.tsx` |
| `src/overlays/OverlayLayer.tsx` | Rick's Clips bold uppercase `1–3` word `PopCaptions` (yellow `#FFD23F` active word), `StampOverlay`, `FlashOverlay`, and `CameraHUD` |
| `audio/mix.py` | BS.1770-4 (`-14.0 LUFS` / `-1.2 dBTP`) 48 kHz stereo mixer with original 104-BPM plucked score, voice ducking, and frame-synced SFX |
| `scripts/` | `render.mjs`, `export_timeline.mjs`, `gen_voice_v4.py`, `make_review_grid.py`, `short_qa.py` |
| `index.html` & `tools/` | Interactive 2.5D character gallery, portrait/turnaround generators, and legacy Nowhere Tales / Python prototype (`shorts/`) |

## The Cast (`characters/CHARACTER_BIBLE.md`)

- **Alfie** (Fox, 1.63m) — Bicycle courier & fixer
- **Digby** (Bear, 1.90m) — Corner baker
- **Poppy** (Rabbit, 1.44m) — Self-taught inventor
- **Professor Juniper** (Owl, 1.37m) — Retired professor & librarian
- **Otis** (Raccoon, 1.56m) — Street musician & locksmith
- **Saffron** (Deer, 1.79m) — Florist
- **Ambrose** (Wolf, 1.84m) — Night-shift security
- **Barnaby** (Frog, 1.29m) — Theatrical food critic
- **Marlowe** (Cat, 1.56m) — Fashion designer & shopkeeper
- **Oswin** (Pig, 1.71m) — Farmer & accidental mayor
