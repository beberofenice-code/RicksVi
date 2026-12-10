// Core types for the RicksVi 10-character animal cast inside Three.js 3D worlds.

export type CastId =
  | "alfie"
  | "digby"
  | "poppy"
  | "juniper"
  | "otis"
  | "saffron"
  | "ambrose"
  | "barnaby"
  | "marlowe"
  | "oswin";

export type AnimalView = "front" | "tq" | "side";

export type AnimalExpression =
  | "neutral"
  | "joy"
  | "laugh"
  | "sad"
  | "angry"
  | "rage"
  | "fear"
  | "surprise"
  | "disgust"
  | "embarrassed"
  | "confused"
  | "smug"
  | "bored"
  | "determined"
  | "love"
  | "cry";

export interface RigPartMeta {
  name: string;
  file: string;
  depth: number;
  kind: "body" | "arm" | "leg";
  pivot: [number, number]; // SVG viewBox (380x780) coordinates
}

export interface RigViewMeta {
  neck: [number, number];
  headTransform: string;
  parts: RigPartMeta[];
  heads: Record<string, string>;
}

export interface CharacterRigMeta {
  id: CastId;
  viewBox: [number, number];
  feet: [number, number];
  heightMeters: number;
  views: Record<AnimalView, RigViewMeta>;
}

export interface SceneLightInfo {
  /** Warmth/tint color overlaid gently on the character (e.g. "#ffd99a" sunny, "#9bb4d8" overcast). */
  tintColor?: string;
  /** Tint blend opacity 0..0.35 (default 0.08). */
  tintStrength?: number;
  /** Directional rim highlight color (e.g. "#fff0c2" sun rim, "#88d4ff" cool rim). */
  rimColor?: string;
  /** Rim highlight side: -1 = left edge, 1 = right edge, 0 = top. */
  rimSide?: -1 | 0 | 1;
  /** Rim highlight intensity 0..0.6 (default 0.22). */
  rimStrength?: number;
  /** Overall brightness multiplier on the 3D card (keep <= 1.08 so faces never bloom). */
  brightness?: number;
}

export interface AnimalFrameState {
  view?: AnimalView;
  expression?: AnimalExpression;
  /** Mirror horizontally (e.g. facing left vs right). */
  flip?: boolean;
  /** Left/right arm rotation deltas in degrees. */
  armsDeg?: [number, number];
  /** Left/right leg rotation deltas in degrees. */
  legsDeg?: [number, number];
  /** Head tilt in degrees around neck pivot. */
  headTiltDeg?: number;
  /** Whole-body lean in degrees around feet pivot. */
  leanDeg?: number;
  /** Vertical breathing/walk bob in SVG design units (positive = down, negative = up). */
  bobPx?: number;
  /** Vertical jump/hop height in meters. */
  hopMeters?: number;
  /** Squash & stretch vertical scale (1.0 = normal, <1 = squash, >1 = stretch). */
  squashY?: number;
  /** Optional small held 2D prop drawn near the character's hand. */
  heldProp?:
    | "none"
    | "frying_pan"
    | "baguette"
    | "pointer"
    | "cash_stack"
    | "sunglasses_cup"
    | "mirror_chunk"
    | "resume"
    | "coffee_mug"
    | "ceo_trophy"
    | "laser_pointer";
  /** Scene lighting tint & rim matching the 3D world. */
  light?: SceneLightInfo;
}

export interface WordTiming {
  w: string;
  s: number;
  e: number;
  speaker?: string;
}

export interface DialogueBeat {
  /** Frame when beat lands. */
  frame: number;
  /** Snappy head tilt impulse in degrees. */
  headTiltDeg?: number;
  /** Torso lean impulse in degrees. */
  leanDeg?: number;
  /** Optional expression swap on this beat. */
  expression?: AnimalExpression;
  /** Optional hop impulse in meters. */
  hopMeters?: number;
}

export const RIG_CANVAS = {
  WIDTH: 900,
  HEIGHT: 1350,
  SVG_W: 380,
  SVG_H: 780,
  FEET_X: 190,
  FEET_Y: 716,
  /** Scale from 380x780 SVG coordinates into 900x1350 high-DPI canvas with generous arm/jump padding. */
  SCALE: 1.56,
  /** Where SVG feet (190, 716) land on the 900x1350 canvas. */
  ANCHOR_X: 450,
  ANCHOR_Y: 1215,
} as const;
