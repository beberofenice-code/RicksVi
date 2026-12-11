// "Ang Itim na Kanin" staging: who / what is where per frame.
// Two locations: the glowing feast hut interior at the origin (warm golden -> eerie Dalaketnon tint -> vanish)
// and the forest clearing around X0 (moonlit night -> dawn under the balete tree).
import {TOTAL, shotAt, W, cl, ease, type V3} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
export {TOTAL, shotAt};

export const X0 = 60;                                      // forest clearing centre (exterior)
export const DULANG: V3 = [0.0, 0, -1.05];                 // feast table in hut
export const GASERA_L: V3 = [-0.62, 0.4, -1.18];
export const GASERA_R: V3 = [0.62, 0.4, -1.18];
export const PLATE_TABLE: V3 = [0.0, 0.41, -0.92];         // steaming black rice on table
export const PLATE_FLOOR: V3 = [-1.15, 0.0, 0.12];         // dropped plate on floor
export const TOMAS_HUT: V3 = [-1.75, 0, -0.55];
export const ENG1: V3 = [-0.68, 0, -1.72];
export const ENG2: V3 = [0.05, 0, -1.78];
export const ENG3: V3 = [0.78, 0, -1.68];
export const BALETE: V3 = [X0, 0, -3.6];
export const GLOW_HUT: V3 = [X0 + 4.8, 0, -6.5];
export const DIRT_PLATE: V3 = [X0 + 0.25, 0.0, -0.82];

export type Loc = 'hut' | 'forest';
export type Stage = {
  people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number;
  loc: Loc;
  night: number;          // 1 = night, 0 = dawn
  eerie: number;          // 0..1 cold mystical Dalaketnon tint
  vanish: number;         // 0..1 house dissolving / cold wind flash
  flashback: boolean;     // warm memory shot with Lolo
  lamp: number;           // gasera flame brightness
  plate?: {p: V3; rot?: V3; steam: number};
  salt: number;           // 0..1 salt shower progress
  dirtPlate: boolean;     // reveal plate with dirt & worms
};

const P = (who: PersonP['who'], p: V3, o: Partial<PersonP> = {}): PersonP => ({who, p, act: 'idle', expr: 'neutral', ...o});
const lerpV = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const talkIn = (lf: number, a: number, b = 1e9) => lf >= a && lf < b;

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, n = s.name, Pp: PersonP[] = [];
  const st: Stage = {
    people: Pp, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 0, nStoryCars: 0,
    loc: 'hut', night: 1, eerie: 0, vanish: 0, flashback: false, lamp: 1, salt: 0, dirtPlate: false,
  };

  switch (n) {
    case 'hook': {
      // Flash-forward: Tomas throws the steaming plate of black rice onto the floor
      const kDrop = W('hook', 'lupa'), u = ease((lf - kDrop) / 14);
      const startP: V3 = [TOMAS_HUT[0] + 0.35, 0.65, TOMAS_HUT[2] + 0.1];
      const p = lerpV(startP, PLATE_FLOOR, u);
      p[1] += 0.14 * Math.sin(Math.PI * u);
      st.plate = {p, rot: [u * 0.2, u * 0.8, -u * 0.18], steam: 1 - u * 0.4};
      Pp.push(P('tomas', TOMAS_HUT, {...seq(lf, [[0, 'idle', 'worried'], [Math.max(0, kDrop - 4), 'reach', 'angry'], [kDrop + 12, 'idle', 'shock']]), gaze: p}));
      Pp.push(P('engkanto1', ENG1, {act: 'idle', expr: 'smirk', gaze: TOMAS_HUT}));
      Pp.push(P('engkanto2', ENG2, {act: 'idle', expr: 'happy', gaze: TOMAS_HUT}));
      Pp.push(P('engkanto3', ENG3, {act: 'idle', expr: 'smirk', gaze: TOMAS_HUT}));
      break;
    }
    case 'lost': {
      st.loc = 'forest'; st.night = 1;
      const u = ease(lf / 120);
      const tp: V3 = lerpV([X0 - 2.2, 0, 2.8], [X0 - 0.6, 0, 1.6], u);
      Pp.push(P('tomas', tp, {act: u < 0.85 ? 'walk' : 'idle', expr: 'worried', gaze: [X0 + 1.5, 1.0, -2.0]}));
      break;
    }
    case 'house': {
      st.loc = 'forest'; st.night = 1;
      const u = ease(lf / 90);
      const tp: V3 = lerpV([X0 - 0.6, 0, 1.6], [X0 + 0.5, 0, 0.6], u);
      Pp.push(P('tomas', tp, {...seq(lf, [[0, 'idle', 'surprised'], [20, 'walk', 'surprised'], [92, 'idle', 'happy']]), gaze: GLOW_HUT}));
      break;
    }
    case 'hosts': {
      st.loc = 'hut'; st.night = 1; st.lamp = 1.1;
      st.plate = {p: PLATE_TABLE, steam: 0.8};
      Pp.push(P('tomas', TOMAS_HUT, {act: 'idle', expr: 'surprised', gaze: ENG2}));
      Pp.push(P('engkanto1', ENG1, {act: 'present', expr: 'happy', gaze: TOMAS_HUT}));
      Pp.push(P('engkanto2', ENG2, {act: 'idle', expr: 'happy', gaze: TOMAS_HUT}));
      Pp.push(P('engkanto3', ENG3, {act: 'present', expr: 'happy', gaze: TOMAS_HUT}));
      break;
    }
    case 'rice': {
      st.loc = 'hut'; st.night = 1; st.lamp = 1.0;
      const kItim = W('rice', 'itim');
      st.eerie = ease((lf - kItim) / 18) * 0.45;
      st.plate = {p: PLATE_TABLE, steam: 1.0};
      Pp.push(P('tomas', TOMAS_HUT, {...seq(lf, [[0, 'reach', 'neutral'], [kItim - 4, 'idle', 'shock']]), gaze: PLATE_TABLE}));
      Pp.push(P('engkanto1', ENG1, {act: 'idle', expr: 'happy', gaze: TOMAS_HUT}));
      Pp.push(P('engkanto2', ENG2, {act: 'idle', expr: 'smirk', gaze: TOMAS_HUT}));
      Pp.push(P('engkanto3', ENG3, {act: 'present', expr: 'happy', gaze: PLATE_TABLE}));
      break;
    }
    case 'tease': {
      st.loc = 'hut'; st.night = 1; st.eerie = 0.45; st.lamp = 0.95;
      const a = W('tease', 'bakit'), b = W('tease', 'gutom'), c = W('tease', 'isang');
      st.plate = {p: PLATE_TABLE, steam: 1.0};
      Pp.push(P('tomas', TOMAS_HUT, {act: 'idle', expr: 'worried', gaze: ENG2}));
      Pp.push(P('engkanto1', ENG1, {...seq(lf, [[0, 'idle', 'smirk'], [a, 'present', 'grin']]), talk: talkIn(lf, a, b - 2), gaze: TOMAS_HUT}));
      Pp.push(P('engkanto2', ENG2, {...seq(lf, [[0, 'idle', 'happy'], [b, 'reach', 'grin']]), talk: talkIn(lf, b, c - 2), gaze: TOMAS_HUT}));
      Pp.push(P('engkanto3', ENG3, {...seq(lf, [[0, 'idle', 'smirk'], [c, 'present', 'grin']]), talk: talkIn(lf, c), gaze: TOMAS_HUT}));
      break;
    }
    case 'warning': {
      st.loc = 'hut'; st.night = 1; st.flashback = true; st.lamp = 0.9;
      const kHuwag = W('warning', 'huwag');
      Pp.push(P('lolo', [0.0, 0, -0.25], {...seq(lf, [[0, 'idle', 'worried'], [kHuwag - 4, 'point', 'angry']]), talk: talkIn(lf, kHuwag), gaze: 'cam'}));
      break;
    }
    case 'lore': {
      st.loc = 'hut'; st.night = 1; st.eerie = 0.85; st.lamp = 0.7;
      st.plate = {p: PLATE_TABLE, steam: 1.0};
      Pp.push(P('tomas', TOMAS_HUT, {act: 'idle', expr: 'worried', gaze: PLATE_TABLE}));
      Pp.push(P('engkanto1', ENG1, {act: 'idle', expr: 'smirk', gaze: TOMAS_HUT}));
      Pp.push(P('engkanto2', ENG2, {act: 'idle', expr: 'smirk', gaze: TOMAS_HUT}));
      Pp.push(P('engkanto3', ENG3, {act: 'idle', expr: 'smirk', gaze: TOMAS_HUT}));
      break;
    }
    case 'drop': {
      st.loc = 'hut'; st.night = 1; st.eerie = 0.6; st.lamp = 0.85;
      const kBagsak = W('drop', 'ibinagsak'), kAsin = W('drop', 'asin');
      const uDrop = ease((lf - kBagsak) / 14);
      const uSalt = cl((lf - kAsin + 4) / 28);
      const p = lerpV(PLATE_TABLE, PLATE_FLOOR, uDrop);
      p[1] += 0.18 * Math.sin(Math.PI * uDrop);
      st.plate = {p, rot: [uDrop * 0.15, uDrop * 0.9, -uDrop * 0.14], steam: Math.max(0, 1 - uSalt * 1.2)};
      st.salt = uSalt;
      Pp.push(P('tomas', TOMAS_HUT, {...seq(lf, [[0, 'idle', 'angry'], [kBagsak - 4, 'reach', 'angry'], [kAsin - 4, 'point', 'proud']]), gaze: p}));
      Pp.push(P('engkanto1', ENG1, {...seq(lf, [[0, 'idle', 'smirk'], [kBagsak + 4, 'idle', 'shock']]), gaze: p}));
      Pp.push(P('engkanto2', ENG2, {...seq(lf, [[0, 'idle', 'smirk'], [kBagsak + 6, 'idle', 'shock']]), gaze: p}));
      Pp.push(P('engkanto3', ENG3, {...seq(lf, [[0, 'idle', 'smirk'], [kBagsak + 8, 'idle', 'shock']]), gaze: p}));
      break;
    }
    case 'vanish': {
      st.loc = 'hut'; st.night = 1;
      const u = ease(lf / 95);
      st.vanish = u;
      st.eerie = 1.0;
      st.lamp = Math.max(0, 0.85 * (1 - u * 1.4));
      st.plate = {p: PLATE_FLOOR, rot: [0.15, 0.9, -0.14], steam: 0};
      Pp.push(P('tomas', TOMAS_HUT, {act: 'idle', expr: 'shock', gaze: ENG2}));
      if (u < 0.65) {
        Pp.push(P('engkanto1', ENG1, {act: 'idle', expr: 'shock', gaze: TOMAS_HUT}));
        Pp.push(P('engkanto2', ENG2, {act: 'idle', expr: 'shock', gaze: TOMAS_HUT}));
        Pp.push(P('engkanto3', ENG3, {act: 'idle', expr: 'shock', gaze: TOMAS_HUT}));
      }
      break;
    }
    case 'dawn': {
      st.loc = 'forest'; st.night = 0; st.dirtPlate = true;
      Pp.push(P('tomas', [X0 - 0.65, 0, -1.15], {act: 'slump', expr: 'shock', gaze: DIRT_PLATE}));
      break;
    }
    case 'ending': {
      st.loc = 'forest'; st.night = 0; st.dirtPlate = true;
      Pp.push(P('tomas', [X0 - 0.65, 0, -1.15], {act: 'slump', expr: 'shock', gaze: DIRT_PLATE}));
      break;
    }
  }
  autoGaze(Pp, []);
  return st;
}
