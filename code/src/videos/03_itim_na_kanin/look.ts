// "Ang Itim na Kanin" light story: warm golden engkanto feast -> eerie pale-blue Dalaketnon lore -> cold vanish -> misty dawn under balete.
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import type {StoryLight} from '../../engine/render/Video';
import {stage, GASERA_L, GASERA_R, GLOW_HUT} from './stage';

export const TOD: [number, Tod][] = [[0, 'day']];
export const INTERIOR = {
  shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number],
  cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number],
};
export const MOOD = (_f: number) => 0;

const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t))).getHexString();
const lin = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));

export function LIGHT(f: number, _rt: number): StoryLight {
  const st = stage(f);
  if (st.loc === 'forest') {
    if (st.night > 0.5) {
      return {
        bg: '#080d26', amb: '#5262a0', ambI: 0.45, skyFill: '#3e4e8c', groundFill: '#221c2c', hemiI: 0.85,
        sun: '#a8baff', sunI: 1.5, sunOff: [-6, 10, -8], tint: '#c0caee', shadows: false,
        points: [{p: [GLOW_HUT[0] - 0.5, 1.8, GLOW_HUT[2] + 1.4], col: '#ffb854', I: 9, d: 10}],
      };
    }
    // Misty early dawn under the balete tree
    return {
      bg: '#b8cde6', amb: '#fff2e2', ambI: 0.42, skyFill: '#b4ccee', groundFill: '#9a846a', hemiI: 1.0,
      sun: '#ffd8a8', sunI: 2.5, sunOff: [8, 9, 6], tint: '#f6ede2', shadows: true,
    };
  }

  // Interior hut: golden feast -> eerie Dalaketnon blue-violet -> vanish cold flash
  const e = st.eerie, v = st.vanish, L = st.lamp;
  if (st.flashback) {
    return {
      bg: '#141026', amb: '#7a5c44', ambI: 0.5, skyFill: '#8a684a', groundFill: '#3a2418', hemiI: 0.75,
      sun: '#ffd090', sunI: 0.8, sunOff: [-1, 5, -8], tint: '#f6d8b4', shadows: false,
      points: [
        {p: [GASERA_L[0], GASERA_L[1] + 0.3, GASERA_L[2] + 0.2], col: '#ffae52', I: 8.5, d: 7},
        {p: [0.0, 1.8, 1.5], col: '#ffd2a0', I: 2.4, d: 8},
      ],
    };
  }
  const lampCol = mix('#ffb458', '#8ca8ff', e * 0.55 + v * 0.45);
  const pts: {p: [number, number, number]; col: string; I: number; d: number}[] = [];
  if (L > 0.02) {
    pts.push({p: [GASERA_L[0], GASERA_L[1] + 0.3, GASERA_L[2] + 0.2], col: lampCol, I: 7.5 * L, d: 7});
    pts.push({p: [GASERA_R[0], GASERA_R[1] + 0.3, GASERA_R[2] + 0.2], col: lampCol, I: 7.5 * L, d: 7});
  }
  pts.push({p: [0.0, 1.9, 1.6], col: mix('#ffd4a4', '#b6ccff', e * 0.7 + v * 0.3), I: lin(2.4, 3.2, v), d: 8});

  return {
    bg: mix('#0e1430', '#182448', e),
    amb: mix('#585488', '#6882b8', e),
    ambI: lin(0.5, 0.62, e),
    skyFill: mix('#6a72a8', '#84a4d8', e),
    groundFill: mix('#3a2a20', '#242a3c', e),
    hemiI: 0.75,
    sun: mix('#ffb870', '#a8c4ff', e),
    sunI: lin(0.6, 1.1, v),
    sunOff: [-1.5, 5, -9],
    tint: mix('#f8dcb8', '#d2dff8', e * 0.75 + v * 0.25),
    shadows: false,
    points: pts,
  };
}

/** Pinoy look: per-character skin tones (Tomas brown, Lolo darker brown, Dalaketnon engkantos eerie fair). */
export const SKIN = 'look';
