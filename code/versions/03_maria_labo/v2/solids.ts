// "Maria Labo" solids for the checkers (camera must not enter, people must not walk through) + gate waivers.
import {X0, PAPAG, DAPOG, HOUSE, BOARD} from './stage';
type Box = [number, number, number, number, number, number, string];
const HUT: Box[] = [
  [-2.7, 2.7, 0, 2.1, -2.3, -2.16, 'hut back wall'], [-2.7, -2.56, 0, 2.1, -2.2, 2.2, 'hut left wall'], [2.56, 2.7, 0, 2.1, -2.2, 2.2, 'hut right wall'],
  [PAPAG[0] - 0.65, PAPAG[0] + 0.65, 0, 0.36, PAPAG[2] - 0.31, PAPAG[2] + 0.31, 'papag'], [-1.35, -0.45, 0, 0.41, -2.0, -1.5, 'dulang'],
  [DAPOG[0] - 0.31, DAPOG[0] + 0.31, 0, 0.45, DAPOG[2] - 0.25, DAPOG[2] + 0.25, 'dapog'], [-2.7, 2.7, 2.3, 3.4, -2.5, 2.5, 'hut roof'],
];
const hut = (x: number, z: number, n: string): Box => [x - 1.35, x + 1.35, 0, 3.5, z - 1.15, z + 1.15, n];
const EXT: Box[] = [
  hut(HOUSE[0], HOUSE[2], 'Maria house'), hut(X0 - 7.5, -5.0, 'hut A'), hut(X0 + 3.6, -7.0, 'hut B'), hut(X0 + 8.5, -2.5, 'hut C'), hut(X0 - 11, -1.0, 'hut D'),
  [BOARD[0] - 0.5, BOARD[0] + 0.5, 0, 1.7, BOARD[2] - 0.08, BOARD[2] + 0.04, 'map board'],
];
export const SOLIDS: Box[] = [...HUT, ...EXT];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0);
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
