// Complete 50s (1,500 frames @ 30fps) story timeline for RicksVi Episode 1: "The Fryscraper"
// London's Walkie-Talkie skyscraper (20 Fenchurch Street, 2013) starring the unique RicksVi animal cast.
import { DialogueBeat, WordTiming } from "../characters/types";
import { ComicStamp } from "../overlays/OverlayLayer";
import { DirectorShot } from "./cameraDirector";

export const WIDTH = 720;
export const HEIGHT = 1280;
export const FPS = 30;
export const TOTAL_FRAMES = 1500; // 50.0s @ 30fps CFR

export const SCRIPT_TEXT = [
  "In 2013, a skyscraper in London melted a car. Not with fire. With sunshine.",
  "Nicknamed the Walkie-Talkie, thirty-seven floors of glass curved inward like a giant spoon.",
  "One afternoon, a driver parked across the street and left for an hour.",
  "When he came back, his wing mirror had melted, and the badge had drooped like a candle.",
  "Next door, the barber's welcome mat had a hole burned right through it.",
  "So locals did the sensible thing. They fried an egg on the pavement. Then toasted a baguette.",
  "Luckily, London is cloudy most of the year. Unluckily, that week, it wasn't.",
  "Here is why. The curved facade worked like a thirty-seven-floor magnifying glass, focusing sunlight onto one spot.",
  "Developers paid nine hundred forty-six pounds, bolted on a sunshade, and London renamed it the Fryscraper.",
  "And the architect? Three years earlier, his Las Vegas hotel had already scorched a swimming pool.",
].join(" ");

/** Generate evenly paced fallback word timings if ElevenLabs words.json isn't loaded yet. */
function buildPacedWords(text: string, startSec = 0.12, endSec = 48.8): WordTiming[] {
  const raw = text.split(/\s+/).filter(Boolean);
  const weights = raw.map((w) => {
    let wt = Math.max(2.5, w.replace(/[^a-zA-Z0-9]/g, "").length * 0.85);
    if (/[.!?]$/.test(w)) wt += 4.2;
    else if (/[,;:—]$/.test(w)) wt += 2.0;
    return wt;
  });
  const totalW = weights.reduce((a, b) => a + b, 0);
  const span = endSec - startSec;
  let cur = startSec;
  return raw.map((w, i) => {
    const dur = (weights[i] / totalW) * span;
    const s = Number(cur.toFixed(3));
    const e = Number((cur + dur * 0.92).toFixed(3));
    cur += dur;
    return { w, s, e, speaker: "narrator" };
  });
}

export const FRYSCRAPER_WORDS: WordTiming[] = buildPacedWords(SCRIPT_TEXT, 0.12, 48.6);

/** White flash frames right after the hook ("With sunshine.") and punchline beats. */
export const FLASH_FRAMES = [132, 1170];

/** Big comic pop-up stamps in Rick's Clips style. */
export const FRYSCRAPER_STAMPS: ComicStamp[] = [
  { text: "37 FLOORS", subtext: "20 FENCHURCH ST, LONDON", startFrame: 155, endFrame: 245, tiltDeg: -3 },
  { text: "£946!", subtext: "MELTED JAGUAR REPAIR", startFrame: 1125, endFrame: 1210, color: "#68E88A", tiltDeg: 4 },
  { text: "FRYSCRAPER!", subtext: "LONDON'S NEW NICKNAME", startFrame: 1245, endFrame: 1325, color: "#FF6B4A", tiltDeg: -5 },
  { text: "LAS VEGAS, 2010", subtext: "SAME ARCHITECT", startFrame: 1345, endFrame: 1475, color: "#FFD23F", tiltDeg: -2 },
];

/** 18 fast-paced shots (avg 2.78s, 1.8–3.3s each) rotating all 6 canonical angles. */
export const FRYSCRAPER_SHOTS: DirectorShot[] = [
  // Act 1: Hook & Walkie-Talkie Tower (0 - 8.5s)
  {
    id: 1,
    a: 0,
    b: 75,
    scene: "london",
    angleType: "low_dutch",
    posFrom: [-1.4, 1.05, 4.6],
    posTo: [-0.9, 1.35, 3.6],
    lookFrom: [1.4, 6.2, -9.5],
    lookTo: [1.9, 8.8, -11.5],
    fov: 42,
    dutchDeg: 6.0,
    bokehStrength: 4.5,
    focusPoint: [1.8, 7.0, -10.0],
    label: "hook_tower_dutch",
  },
  {
    id: 2,
    a: 75,
    b: 145,
    scene: "london",
    angleType: "closeup_reaction",
    posFrom: [-0.95, 1.25, 2.25],
    posTo: [-0.55, 1.15, 1.45],
    lookFrom: [0.35, 0.95, 0.35],
    lookTo: [0.22, 0.92, 0.45],
    fov: 35,
    dutchDeg: -2.0,
    shakeFrames: [96, 132],
    shakeAmp: 0.075,
    bokehStrength: 10.5,
    focusPoint: [0.25, 0.95, 0.4],
    label: "hook_melted_jaguar",
  },
  {
    id: 3,
    a: 145,
    b: 255,
    scene: "london",
    angleType: "wide_establish",
    posFrom: [-2.8, 2.1, 6.8],
    posTo: [-1.8, 2.5, 5.3],
    lookFrom: [0.6, 3.6, -5.5],
    lookTo: [1.1, 4.4, -7.0],
    fov: 44,
    dutchDeg: 0,
    bokehStrength: 6.0,
    focusPoint: [0.8, 2.8, -5.0],
    label: "walkie_talkie_spoon",
  },

  // Act 2: Alfie parks & returns to melted Jaguar (8.5 - 19.5s)
  {
    id: 4,
    a: 255,
    b: 345,
    scene: "london",
    angleType: "medium_action",
    posFrom: [-2.9, 1.32, 3.3],
    posTo: [-2.2, 1.28, 2.6],
    lookFrom: [-1.2, 1.1, 0.6],
    lookTo: [-0.8, 1.1, 0.4],
    fov: 36,
    bokehStrength: 10.0,
    focusPoint: [-1.1, 1.1, 0.55],
    label: "alfie_parks_happy",
  },
  {
    id: 5,
    a: 345,
    b: 425,
    scene: "london",
    angleType: "foreground_ots",
    posFrom: [-2.4, 1.35, 2.9],
    posTo: [-2.0, 1.3, 2.3],
    lookFrom: [-0.4, 1.1, 0.3],
    lookTo: [0.1, 1.0, 0.25],
    fov: 35,
    shakeFrames: [388],
    bokehStrength: 12.0,
    focusPoint: [-1.05, 1.15, 0.55],
    label: "alfie_returns_shock",
  },
  {
    id: 6,
    a: 425,
    b: 510,
    scene: "london",
    angleType: "closeup_reaction",
    posFrom: [-1.85, 1.28, 2.05],
    posTo: [-1.55, 1.3, 1.62],
    lookFrom: [-1.12, 1.24, 0.55],
    lookTo: [-1.1, 1.25, 0.55],
    fov: 33,
    dutchDeg: -4.0,
    shakeFrames: [452],
    bokehStrength: 13.5,
    focusPoint: [-1.1, 1.24, 0.55],
    label: "alfie_mirror_horror",
  },

  // Act 3: Marlowe's scorched barber mat + Locals frying egg & baguette (19.5 - 31.0s)
  {
    id: 7,
    a: 510,
    b: 600,
    scene: "london",
    angleType: "low_dutch",
    posFrom: [-1.2, 0.92, 3.8],
    posTo: [-1.5, 1.05, 3.1],
    lookFrom: [-2.65, 0.95, 1.75],
    lookTo: [-2.75, 0.85, 1.75],
    fov: 37,
    dutchDeg: 5.5,
    shakeFrames: [555],
    bokehStrength: 10.0,
    focusPoint: [-2.65, 1.0, 1.75],
    label: "marlowe_scorched_mat",
  },
  {
    id: 8,
    a: 600,
    b: 695,
    scene: "london",
    angleType: "two_shot",
    posFrom: [-1.5, 1.32, 4.15],
    posTo: [-1.35, 1.28, 3.35],
    lookFrom: [-1.55, 1.12, 1.15],
    lookTo: [-1.55, 1.08, 1.15],
    fov: 37,
    bokehStrength: 10.5,
    focusPoint: [-1.55, 1.1, 1.15],
    label: "digby_fries_egg",
  },
  {
    id: 9,
    a: 695,
    b: 785,
    scene: "london",
    angleType: "closeup_reaction",
    posFrom: [-0.9, 1.15, 3.05],
    posTo: [-1.1, 1.18, 2.45],
    lookFrom: [-2.15, 0.98, 1.25],
    lookTo: [-2.15, 1.0, 1.25],
    fov: 34,
    dutchDeg: -3.5,
    shakeFrames: [730],
    bokehStrength: 12.5,
    focusPoint: [-2.15, 1.0, 1.25],
    label: "barnaby_toasts_baguette",
  },

  // Act 4: Deadpan Weather Double (Overcast vs Blazing Sun) (26.2 - 31.5s)
  {
    id: 10,
    a: 785,
    b: 860,
    scene: "london_overcast",
    angleType: "medium_action",
    posFrom: [-2.5, 1.35, 3.8],
    posTo: [-2.2, 1.35, 3.2],
    lookFrom: [-1.1, 1.2, 0.6],
    lookTo: [-1.1, 1.2, 0.6],
    fov: 38,
    bokehStrength: 8.5,
    focusPoint: [-1.1, 1.2, 0.6],
    label: "luckily_cloudy",
  },
  {
    id: 11,
    a: 860,
    b: 935,
    scene: "london",
    angleType: "low_dutch",
    posFrom: [-1.9, 1.0, 3.0],
    posTo: [-1.5, 1.15, 2.3],
    lookFrom: [-1.05, 1.25, 0.55],
    lookTo: [-1.05, 1.35, 0.55],
    fov: 35,
    dutchDeg: 6.5,
    shakeFrames: [872],
    bokehStrength: 11.0,
    focusPoint: [-1.05, 1.25, 0.55],
    label: "unluckily_sunny",
  },

  // Act 5: Professor Juniper's Science Stage Explanation (31.2 - 37.5s)
  {
    id: 12,
    a: 935,
    b: 1030,
    scene: "science",
    angleType: "foreground_ots",
    posFrom: [1.55, 1.48, 3.65],
    posTo: [1.15, 1.42, 2.95],
    lookFrom: [-0.2, 1.22, -0.35],
    lookTo: [-0.1, 1.22, -0.35],
    fov: 37,
    bokehStrength: 12.5,
    focusPoint: [0.05, 1.2, -0.2],
    label: "juniper_concave_dish",
  },
  {
    id: 13,
    a: 1030,
    b: 1115,
    scene: "science",
    angleType: "two_shot",
    posFrom: [0.15, 1.32, 3.25],
    posTo: [0.35, 1.28, 2.55],
    lookFrom: [0.15, 1.18, -0.15],
    lookTo: [0.3, 1.18, 0.05],
    fov: 35,
    dutchDeg: -3.0,
    shakeFrames: [1072],
    bokehStrength: 11.5,
    focusPoint: [0.25, 1.18, 0.0],
    label: "juniper_focal_hotspot",
  },

  // Act 6: Consequence — Oswin pays £946 & Permanent Sunshade (37.2 - 44.5s)
  {
    id: 14,
    a: 1115,
    b: 1215,
    scene: "london_fixed",
    angleType: "two_shot",
    posFrom: [-1.6, 1.35, 3.8],
    posTo: [-1.45, 1.32, 3.1],
    lookFrom: [-1.55, 1.18, 0.8],
    lookTo: [-1.55, 1.18, 0.8],
    fov: 36,
    shakeFrames: [1132],
    bokehStrength: 10.0,
    focusPoint: [-1.55, 1.18, 0.8],
    label: "oswin_pays_946",
  },
  {
    id: 15,
    a: 1215,
    b: 1330,
    scene: "london_fixed",
    angleType: "wide_establish",
    posFrom: [-1.9, 1.6, 5.8],
    posTo: [-1.2, 2.1, 4.6],
    lookFrom: [1.2, 4.8, -8.5],
    lookTo: [1.6, 6.2, -10.5],
    fov: 42,
    dutchDeg: 3.5,
    shakeFrames: [1252],
    bokehStrength: 6.5,
    focusPoint: [1.2, 4.5, -8.0],
    label: "sunshade_fryscraper_stamp",
  },

  // Act 7: Callback Twist — Las Vegas Vdara Hotel Pool (2010) (44.3 - 50.0s)
  {
    id: 16,
    a: 1330,
    b: 1420,
    scene: "vegas",
    angleType: "low_dutch",
    posFrom: [-2.4, 1.25, 4.4],
    posTo: [-1.8, 1.35, 3.5],
    lookFrom: [-0.1, 1.6, -2.5],
    lookTo: [0.1, 2.4, -4.0],
    fov: 40,
    dutchDeg: -5.5,
    bokehStrength: 8.5,
    focusPoint: [-0.45, 1.1, 0.65],
    label: "vegas_vdara_reveal",
  },
  {
    id: 17,
    a: 1420,
    b: 1500,
    scene: "vegas",
    angleType: "closeup_reaction",
    posFrom: [-1.35, 1.22, 2.65],
    posTo: [-1.0, 1.2, 1.95],
    lookFrom: [-0.45, 1.12, 0.65],
    lookTo: [-0.45, 1.12, 0.65],
    fov: 34,
    dutchDeg: 4.0,
    shakeFrames: [1448],
    shakeAmp: 0.08,
    bokehStrength: 13.0,
    focusPoint: [-0.45, 1.12, 0.65],
    label: "otis_vegas_death_ray",
  },
];

export const CHARACTER_BEATS: Record<string, DialogueBeat[]> = {
  alfie: [
    { frame: 260, expression: "joy", headTiltDeg: 6 },
    { frame: 382, expression: "surprise", headTiltDeg: -12, hopMeters: 0.24 },
    { frame: 448, expression: "fear", headTiltDeg: -8, leanDeg: -5 },
    { frame: 800, expression: "bored", headTiltDeg: 4 },
    { frame: 870, expression: "rage", headTiltDeg: -10, hopMeters: 0.18 },
    { frame: 1130, expression: "smug", headTiltDeg: 7 },
  ],
  marlowe: [
    { frame: 515, expression: "confused", headTiltDeg: 6 },
    { frame: 552, expression: "disgust", headTiltDeg: -11, hopMeters: 0.16 },
  ],
  digby: [
    { frame: 605, expression: "joy", headTiltDeg: 5 },
    { frame: 645, expression: "laugh", headTiltDeg: 10, hopMeters: 0.12 },
  ],
  barnaby: [
    { frame: 698, expression: "love", headTiltDeg: 9, hopMeters: 0.2 },
    { frame: 745, expression: "laugh", headTiltDeg: -8 },
  ],
  juniper: [
    { frame: 940, expression: "determined", headTiltDeg: 4 },
    { frame: 1035, expression: "smug", headTiltDeg: -7 },
  ],
  oswin: [
    { frame: 1120, expression: "embarrassed", headTiltDeg: -6 },
    { frame: 1155, expression: "sad", headTiltDeg: 5 },
  ],
  otis: [
    { frame: 1335, expression: "smug", headTiltDeg: 6 },
    { frame: 1445, expression: "fear", headTiltDeg: -14, hopMeters: 0.28 },
  ],
};
