// "Maria Labo" light story: warm day goodbye -> orange dusk return -> blue moonlit nights; inside, the gasera and the
// dapog fire are the only warm light, and when she puts the lamp out the room goes moon-blue.
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import type {StoryLight} from '../../engine/render/Video';
import {stage, GASERA, DAPOG, HWIN, X0} from './stage';
export const TOD: [number, Tod][] = [[0, 'day']];
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
export const MOOD = (_f: number) => 0;
const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t))).getHexString();

export function LIGHT(f: number, _rt: number): StoryLight {
  const st = stage(f);
  if (st.loc === 'barrio') {
    if (st.night > 0.75) return {bg: '#070b22', amb: '#4a5a98', ambI: 0.42, skyFill: '#3a4a88', groundFill: '#1e1828', hemiI: 0.85, sun: '#a8b8ff', sunI: 1.5, sunOff: [-6, 10, -8],
      tint: '#b8c2e8', shadows: false, points: [{p: [HWIN[0], HWIN[1], HWIN[2] + 0.6], col: '#ffa850', I: 5, d: 5}, {p: [X0 + 8.6, 1.6, -1.4], col: '#ffb054', I: 3, d: 5}]};
    if (st.night > 0.25) return {bg: '#e88a5a', amb: '#ffc8a0', ambI: 0.35, skyFill: '#d89aa0', groundFill: '#8a6048', hemiI: 0.9, sun: '#ffb070', sunI: 2.6, sunOff: [10, 4, 6], tint: '#ffe2c8'};
    return {bg: '#8fc0ec', amb: '#ffffff', ambI: 0.3, skyFill: '#a9c4ee', groundFill: '#c9a983', hemiI: 1.0, sun: '#fff1da', sunI: 3.3, sunOff: [6, 10, 8], tint: '#ffffff'};
  }
  const L = st.lamp, F = st.fire;
  const lampPt = {p: [GASERA[0], GASERA[1] + 0.3, GASERA[2] + 0.2] as [number, number, number], col: '#ffae52', I: 6 * L, d: 4.5};
  const firePt = {p: [DAPOG[0], 0.6, DAPOG[2] + 0.35] as [number, number, number], col: '#ff8a3a', I: 4 * F, d: 3.5};
  const moon = {p: [-0.2, 1.4, -1.6] as [number, number, number], col: '#7a90ff', I: 3.0, d: 6};
  const warm = Math.min(1, L + F * 0.6);
  return {bg: '#0a0f28', amb: mix('#1e2450', '#3e3450', warm), ambI: 0.18, skyFill: '#3a4a88', groundFill: '#1a1424', hemiI: 0.3,
    sun: '#8a9cff', sunI: 0.5, sunOff: [-1.5, 5, -9], tint: mix('#9aa4d4', '#e0bc98', warm * 0.75), shadows: false,
    points: [...(L > 0.02 ? [lampPt] : []), ...(F > 0.02 ? [firePt] : []), moon]};
}
/** Pinoy look: each character's own skin tone (references/08). */
export const SKIN = 'look';
