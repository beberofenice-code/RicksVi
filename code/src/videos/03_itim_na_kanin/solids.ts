// "Ang Itim na Kanin" solids for the checkers (camera must not enter, people must not walk through) + gate waivers.
import {X0, DULANG, BALETE, GLOW_HUT} from './stage';
type Box = [number, number, number, number, number, number, string];
const HUT: Box[] = [
  [-2.7, 2.7, 0, 2.1, -2.3, -2.16, 'hut back wall'],
  [-2.7, -2.56, 0, 2.1, -2.2, 2.2, 'hut left wall'],
  [2.56, 2.7, 0, 2.1, -2.2, 2.2, 'hut right wall'],
  [DULANG[0] - 0.72, DULANG[0] + 0.72, 0, 0.42, DULANG[2] - 0.31, DULANG[2] + 0.31, 'feast dulang'],
  [-2.7, 2.7, 2.3, 3.4, -2.5, 2.5, 'hut roof'],
];
const EXT: Box[] = [
  [BALETE[0] - 0.75, BALETE[0] + 0.75, 0, 4.0, BALETE[2] - 0.75, BALETE[2] + 0.75, 'balete trunk'],
  [GLOW_HUT[0] - 1.4, GLOW_HUT[0] + 1.4, 0, 3.5, GLOW_HUT[2] - 1.3, GLOW_HUT[2] + 1.3, 'glowing hut'],
  [X0 - 6.5, X0 - 5.1, 0, 4.5, -5.5, -4.1, 'forest tree L'],
  [X0 + 8.5, X0 + 9.9, 0, 4.5, -3.5, -2.1, 'forest tree R'],
];
export const SOLIDS: Box[] = [...HUT, ...EXT];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0);
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
