// "Maria Labo" staging: who / what is where per frame.
// Two locations: the nipa hut interior at the origin (night: dinner table, kids' papag, kitchen dapog + kaldero)
// and the barrio yard around X0 (day / dusk / night: Maria's stilt house, neighbours' fence, the map board, the dark road).
// Violence is never shown: the pot shows only steam, the strike is a white flash, nobody bleeds.
import {TOTAL, shotAt, W, cl, ease, pop, type V3} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
export {TOTAL, shotAt};

export const X0 = 60;                                   // barrio centre (exterior)
// ---- interior (hut at the origin) ----
export const DULANG: V3 = [-0.9, 0, -1.75], GASERA: V3 = [-1.15, 0.4, -1.75], PLATO: V3 = [-0.68, 0.405, -1.68];
export const PAPAG: V3 = [0.5, 0, -1.5], UNAN1: V3 = [0.2, 0.35, -1.5], UNAN2: V3 = [0.82, 0.35, -1.52];
export const DAPOG: V3 = [1.9, 0, -1.25], KALDERO: V3 = [1.9, 0.42, -1.25];
// ---- exterior ----
export const HOUSE: V3 = [X0 - 1.5, 0, -4];             // Maria's stilt house (faces +z)
export const HWIN: V3 = [X0 - 1.0, 1.78, -2.975];       // its lit front window
export const MALETA: V3 = [X0 - 1.45, 0, -1.45];
export const BOARD: V3 = [X0 - 4.0, 0, 1.6];
export const SIGHT: V3 = [X0 + 7.0, 0, 7.0];            // where she is "seen" (by a palm on the dark road)

export type Loc = 'hut' | 'barrio';
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number;
  loc: Loc; night: number;               // 1 = night, 0 = day; 0.5 = dusk (exterior)
  lamp: number;                          // gasera flame 0..1
  fire: number;                          // dapog fire 0..1
  lid: number; steam: number;            // kaldero lid lift 0..1, idle steam 0..1
  rice: number;                          // rice left on Maria's plate (she never eats: stays 1)
  itak?: {holder: string; ang: number};  // bolo in a hand
  ticket: number; maleta: boolean; smoke: number; silh: number; map: number; board: boolean};

const P = (who: PersonP['who'], p: V3, o: Partial<PersonP> = {}): PersonP => ({who, p, act: 'idle', expr: 'neutral', ...o});
const lerpV = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const talkIn = (lf: number, a: number, b = 1e9) => lf >= a && lf < b;
/** walk a -> b between local frames f0..f1 (linear speed, pose 'walk' while moving) */
const walk = (lf: number, a: V3, b: V3, f0: number, f1: number) => { const u = cl((lf - f0) / (f1 - f0)); return {p: lerpV(a, b, u), moving: u > 0 && u < 1}; };

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, n = s.name, Pp: PersonP[] = [];
  const st: Stage = {people: Pp, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 0, nStoryCars: 0,
    loc: 'barrio', night: 1, lamp: 0.9, fire: 0.8, lid: 0, steam: 0.5, rice: 1, ticket: 0, maleta: false, smoke: 0, silh: 0, map: 0, board: false};
  switch (n) {
    case 'hook': { st.silh = 1; st.smoke = 0.4; break; }                       // night: the lit window with her shape
    case 'abroad': {                                                          // day: goodbye in the yard
      st.night = 0; st.maleta = true;
      const ab = W('abroad', 'nagabroad'), an = W('abroad', 'anak');
      st.ticket = pop((lf - ab + 2) / 10) * (1 - cl((lf - an - 12) / 8));
      Pp.push(P('maria', [X0 - 0.9, 0, -1.3], {...seq(lf, [[0, 'idle', 'sad'], [ab, 'present', 'neutral'], [an - 6, 'wave', 'sad']]), gaze: 'cam'}));
      Pp.push(P('anak1', [X0 - 0.3, 0, -0.95], {...seq(lf, [[0, 'idle', 'sad'], [an - 4, 'wave', 'sad']], 6), gaze: [X0 - 0.9, 1, -1.3]}));
      Pp.push(P('anak2', [X0 + 0.25, 0, -1.25], {...seq(lf, [[0, 'idle', 'worried'], [an, 'wave', 'sad']], 6), gaze: [X0 - 0.9, 1, -1.3], seed: 4}));
      Pp.push(P('mang', [X0 + 0.95, 0, -1.6], {act: 'idle', expr: 'sad', gaze: [X0 - 0.9, 1, -1.3]}));
      break; }
    case 'return': {                                                          // dusk: she walks back in, smiling wrong
      st.night = 0.5; st.maleta = false;
      const um = W('return', 'umuwi'), ib = W('return', 'iba');
      const w = walk(lf, [X0 + 3.2, 0, 1.4], [X0 - 0.6, 0, -0.9], 0, Math.max(30, um + 10));
      Pp.push(P('maria', w.p, {...(w.moving ? {act: 'walk' as const, expr: 'neutral' as const, lf} : seq(lf, [[0, 'idle', 'happy'], [ib - 2, 'idle', 'fake']])), gaze: lf >= ib - 2 ? 'cam' : undefined}));
      Pp.push(P('anak1', [X0 - 1.35, 0, -1.25], {...seq(lf, [[0, 'cheer', 'grin'], [ib, 'idle', 'worried']]), gaze: [w.p[0], 1, w.p[2]]}));
      Pp.push(P('anak2', [X0 - 1.95, 0, -0.85], {...seq(lf, [[0, 'bounce', 'happy'], [ib + 4, 'idle', 'worried']]), gaze: [w.p[0], 1, w.p[2]], seed: 4}));
      break; }
    case 'change': {                                                          // hut, night: rice untouched, eyes open, lamp out
      st.loc = 'hut'; st.fire = 0;
      const gi = W('change', 'gising'), ay = W('change', 'ayaw'), li = W('change', 'liwanag');
      st.lamp = 0.9 * (1 - ease((lf - li - 2) / 6));
      Pp.push(P('mariah', [-1.0, 0, -1.2], {...seq(lf, [[0, 'idle', 'neutral'], [gi, 'idle', 'surprised'], [ay, 'reach', 'angry']]),
        gaze: lf < gi ? [PLATO[0], 0.4, PLATO[2]] : lf < ay ? 'cam' : [GASERA[0], 0.5, GASERA[2]]}));
      break; }
    case 'neighbors': {                                                       // day: two neighbours at the fence wave it off
      st.night = 0;
      const pa = W('neighbors', 'pagod'), je = W('neighbors', 'jet');
      Pp.push(P('aling', [X0 + 4.1, 0, 1.2], {...seq(lf, [[0, 'idle', 'smirk'], [pa, 'shrug', 'smug'], [je + 8, 'laugh', 'grin']]), talk: talkIn(lf, pa, je - 2), gaze: [X0 + 5.0, 1, 1.35]}));
      Pp.push(P('lolo', [X0 + 5.0, 0, 1.35], {...seq(lf, [[0, 'idle', 'neutral'], [je, 'shrug', 'smirk'], [je + 14, 'laugh', 'grin']]), talk: talkIn(lf, je), gaze: [X0 + 4.1, 1, 1.2]}));
      break; }
    case 'night': {                                                           // night: he comes home, smoke from the kitchen
      st.smoke = 1;
      const w = walk(lf, [X0 + 4.2, 0, 3.0], [X0 - 0.7, 0, -1.3], 0, Math.max(40, s.len - 30));
      Pp.push(P('mang', w.p, {...(w.moving ? {act: 'walk' as const, expr: 'tired' as const, lf} : {act: 'idle' as const, expr: 'worried' as const}), gaze: w.moving ? undefined : [HOUSE[0], 3.2, HOUSE[2]]}));
      break; }
    case 'smell': {                                                           // hut: steaming pot, the house is silent
      st.loc = 'hut'; st.lamp = 0.5; st.steam = 1;
      const pe = W('smell', 'pero');
      const w = walk(lf, [-1.95, 0, 0.35], [-1.1, 0, 0.45], 0, 30);
      Pp.push(P('mang', w.p, {...(w.moving ? {act: 'walk' as const, expr: 'happy' as const, lf} : seq(lf, [[0, 'idle', 'happy'], [pe, 'lookSide', 'worried']])), gaze: lf < pe ? [KALDERO[0], 0.6, KALDERO[2]] : [PAPAG[0], 0.6, PAPAG[2]]}));
      break; }
    case 'kids': {                                                            // he calls; the kids' pillows are empty
      st.loc = 'hut'; st.lamp = 0.5; st.steam = 1;
      const ti = W('kids', 'tinawag'), wa = W('kids', 'walang');
      Pp.push(P('mang', [-0.55, 0, -0.5], {...seq(lf, [[0, 'idle', 'worried'], [ti, 'talk', 'worried'], [wa, 'idle', 'sad']]), talk: talkIn(lf, ti, wa), gaze: [PAPAG[0], 0.4, PAPAG[2]]}));
      break; }
    case 'pot': {                                                             // the lid lifts: only steam
      st.loc = 'hut'; st.lamp = 0.5; st.steam = 1;
      const ka = W('pot', 'kaldero'), na = W('pot', 'naintindihan');
      st.lid = ease((lf - ka + 6) / 14);
      Pp.push(P('mang', [1.35, 0, -0.5], {...seq(lf, [[0, 'reach', 'worried'], [ka + 10, 'idle', 'surprised'], [na - 4, 'idle', 'shock']]), gaze: lf < na - 4 ? [KALDERO[0], 0.5, KALDERO[2]] : 'cam'}));
      break; }
    case 'bolo': {                                                            // she is behind him; he grabs the bolo; flash; she is scarred
      st.loc = 'hut'; st.lamp = 0.5; st.steam = 0.8; st.lid = 1;
      const ki = W('bolo', 'kinuha'), it = W('bolo', 'itak'), ti = W('bolo', 'tinaga');
      const hit = lf >= ti + 3;
      Pp.push(P('mang', [1.35, 0, -0.5], {...seq(lf, [[0, 'idle', 'shock'], [ki, 'reach', 'angry'], [it + 2, 'point', 'rage']]), pointUp: lf >= it + 2 && lf < ti + 3, gaze: [0.1, 1, 0.35]}));
      if (lf >= it + 2) st.itak = {holder: 'mang', ang: lf < ti + 3 ? 1.9 : -0.6};
      Pp.push(P(hit ? 'marias' : 'mariah', [0.1, 0, 0.35], {...(hit ? seq(lf, [[ti + 3, 'slump', 'rage']]) : seq(lf, [[0, 'idle', 'smirk'], [it, 'idle', 'rage']])), gaze: [1.35, 1, -0.5]}));
      break; }
    case 'flee': {                                                            // night yard: she has jumped, runs into the dark
      st.smoke = 0.6;
      const a: V3 = [X0 - 0.4, 0, -2.4], b: V3 = [X0 - 7.5, 0, 3.6], w = walk(lf, a, b, 10, s.len - 10);
      Pp.push(P('marias', w.p, {...(lf < 10 ? {act: 'slump' as const, expr: 'rage' as const} : {act: 'walk' as const, expr: 'rage' as const, lf, pace: 1.6})}));
      break; }
    case 'name': {                                                            // moonlit close-up of the scar
      Pp.push(P('marias', [X0 - 7.5, 0, 3.6], {...seq(lf, [[0, 'idle', 'angry'], [W('name', 'taga') - 2, 'idle', 'rage']]), gaze: 'cam'}));
      break; }
    case 'sightings': {                                                       // far away by a palm on the dark road
      const pe = W('sightings', 'peklat');
      Pp.push(P('marias', SIGHT, {...seq(lf, [[0, 'idle', 'neutral'], [pe - 4, 'idle', 'smirk']]), gaze: lf >= pe - 6 ? 'cam' : [X0 + 9, 1, 3]}));
      break; }
    case 'twist': {                                                           // day: the map board; everyone points somewhere else
      st.night = 0; st.board = true;
      const c1 = W('twist', 'tagacapiz'), c2 = W('twist', 'tagadavao'), il = W('twist', 'iloilo');
      st.map = lf < c1 - 2 ? 0 : lf < c2 - 2 ? 1 : 2;
      Pp.push(P('aling', [BOARD[0] - 0.95, 0, BOARD[2] + 0.55], {...seq(lf, [[0, 'idle', 'neutral'], [il, 'point', 'smug'], [c2, 'shrug', 'neutral']]), talk: talkIn(lf, il, c2), gaze: [BOARD[0], 1.2, BOARD[2]]}));
      Pp.push(P('lolo', [BOARD[0] + 0.95, 0, BOARD[2] + 0.55], {...seq(lf, [[0, 'idle', 'neutral'], [c1 + 10, 'point', 'smirk'], [c2 + 12, 'shrug', 'neutral']]), talk: talkIn(lf, c2 - 6), gaze: [BOARD[0], 1.2, BOARD[2]]}));
      break; }
    case 'end': {                                                             // night: back to the window. She is there again.
      st.board = false; st.map = 3; st.smoke = 0.4;
      st.silh = pop((lf - W('end', 'nakakatakot') + 2) / 8);
      break; }
  }
  autoGaze(Pp, []);
  return st;
}
