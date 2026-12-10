# AGENTS.md — RicksVi 2D-in-3D Comedy Shorts Pipeline

## Environment Bootstrap
1. Run `bash env-setup.sh` (installs Node/Remotion/Three.js packages, builds articulated SVG rigs for all 10 animal cast members into `public/cast/`, verifies Python `numpy`/`scipy`/`pillow`, and runs `npm run typecheck`).
2. Render the 3 canonical `720×1280` verification stills anytime with `npm run stills:verify`.

## Locked Default Delivery Specs (`pipeline.config.json`)
- **Renderer:** Fast **Three.js + Remotion** (`@remotion/three`, `@react-three/fiber`, `@react-three/postprocessing`, `postprocessing`)
- **Resolution:** `720×1280` (9:16 vertical)
- **Frame Rate:** `30 FPS` constant frame rate (`CFR`, enforced via FFmpeg `-fps_mode cfr`)
- **Post-Processing:** Two-pass Thin-Lens Bokeh Depth of Field + Selective HDR Bloom (`threshold >= 1.16`) + ACES Filmic tone mapping + vignette
- **Audio:** `-14.0 LUFS` integrated / `-1.2 dBTP` true peak (`48 kHz` stereo -> `256 kbps` AAC), mixing ElevenLabs `eleven_v4` voiceover + 104-BPM plucked score (ducked) + frame-synced SFX (`audio/mix.py`)
- **Captions & Stamps:** Rick's Clips bold uppercase `1–3` word captions with active yellow (`#FFD23F`) highlight, comic pop-up stamps, and white impact flashes (`src/overlays/OverlayLayer.tsx`)

## Mandatory Architectural Guardrails
1. **Unique Animal Cast Only (`characters/` + `src/characters/AnimalRig2D.ts`):** Always use RicksVi's 10-character animal cast (`alfie`, `digby`, `poppy`, `juniper`, `otis`, `saffron`, `ambrose`, `barnaby`, `marlowe`, `oswin`) with their 16 SVG expressions and 3 body views (`front`, `tq`, `side`). Never replace them with generic stick figures or low-poly 3D primitives.
2. **Strict Visual Split (`src/scenes/`):** 3D PBR environments (streets, cars, glass skyscrapers, science stages, pools) must **NEVER** have black cartoon outlines. Keep detailed PBR albedo/roughness/normal maps, PMREM reflections, real 3D cast shadows, and Thin-Lens Bokeh DOF so the crisp 2D animal cast pops cleanly against the blurred 3D world.
3. **Fast-Paced Camera Director (`src/scenes/cameraDirector.ts`):** Cut every `1.5–4.0s` rotating `low_dutch`, `foreground_ots`, `two_shot`, `closeup_reaction`, `medium_action`, and `wide_establish` with continuous push-ins, organic handheld drift, and flip-shake impact beats (zero frozen frames).
4. **Security & Git Hygiene:** Never log or echo API keys (`ELEVEN_API_KEY`, `ELEVENLABS_API_KEY`); never commit `node_modules/`, `.remotion-bundle/`, `public/cast/`, `out/`, or `voice/`.
