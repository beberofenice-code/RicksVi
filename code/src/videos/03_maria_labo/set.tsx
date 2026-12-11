// "Maria Labo" set: nipa hut interior (dinner table, kids' papag, kitchen dapog + kaldero) or the barrio yard
// (Maria's stilt house with its lit window, neighbours' huts, fence, map board, dark road) + story props from the stage.
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {HutInterior, Papag, Dulang, Banig, Gasera, Card, Sky, Moon, Ground, Grass, StiltHut, Palm, Fence, Clothesline,
  Steam, Dapog, Kaldero, Itak, Maleta, Plato, Unan, Board, type V3} from '../../engine/kits/barrio/barrio';
import * as PT from '../../engine/kits/barrio/paint';
import {charPts} from '../../engine/camera/camera';
import {X0, DULANG, GASERA, PLATO, PAPAG, UNAN1, UNAN2, DAPOG, KALDERO, HOUSE, HWIN, MALETA, BOARD, type Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '03_maria_labo/voice.wav', bed: '03_maria_labo/sfx.wav'};   // '03_maria_labo/voice.wav' / 'sfx.wav' after references/09
export const useSetData = () => null;
type P = {d: unknown; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

const Hut: React.FC<P> = ({f, st, cam, vel}) => {
  let itakAt: V3 | null = null;
  if (st.itak) { const i = st.people.findIndex((p) => p.who === st.itak!.holder); if (i >= 0) { const q = charPts(st.people[i], f, cam, vel[i]).handR; itakAt = [q.x, q.y, q.z]; } }
  return (<group>
    <HutInterior win="#141a38" door="#0d1128" moon={1} night={1} cam={cam} />
    <Banig p={[0.5, 0, -0.6]} w={1.8} d={1.1} />
    <Dulang p={DULANG} />
    <Gasera p={GASERA} k={st.lamp} f={f} cam={cam} />
    <Plato p={PLATO} k={st.rice} />
    <Papag p={PAPAG} w={1.3} d={0.62} />
    <Unan p={UNAN1} ry={0.1} /><Unan p={UNAN2} ry={-0.15} tone="#f2e3c0" />
    <Dapog p={DAPOG} fire={st.fire} f={f} cam={cam} />
    <Kaldero p={KALDERO} lid={st.lid} steam={st.steam} f={f} cam={cam} />
    {itakAt && <Itak p={itakAt} cam={cam} ang={st.itak!.ang} />}
  </group>);
};

const HUTS: [V3, number, number][] = [[[X0 - 7.5, 0, -5.0], 0.35, 0.5], [[X0 + 3.6, 0, -7.0], -0.2, 0.4], [[X0 + 8.5, 0, -2.5], -0.7, 0.6], [[X0 - 11, 0, -1.0], 0.6, 0.3]];
const PALMS: [V3, number, number, number][] = [[[X0 - 4.0, 0, -7.5], 6.2, 0.3, 0.4], [[X0 + 6.5, 0, -9], 5.4, 0.4, 2.4], [[X0 + 1.5, 0, -6.2], 5.8, 0.35, 1.2], [[X0 + 11, 0, -6], 6.5, 0.25, 3.6],
  [[X0 + 7.8, 0, 6.3], 5.6, 0.4, 3.0], [[X0 - 6.0, 0, 6.0], 6.0, 0.35, 0.2], [[X0 - 12, 0, 3], 5.2, 0.3, 1.0], [[X0 + 3.5, 0, 12.5], 5.8, 0.4, 2.0]];
const SILH_G = new THREE.PlaneGeometry(0.6, 0.5);
const Barrio: React.FC<P> = ({f, st, cam}) => {
  const night = st.night > 0.75, lit = st.night > 0.4 ? 1 : 0;
  const silhM = React.useMemo(() => new THREE.MeshBasicMaterial({map: PT.silhouetteTex(), toneMapped: false}), []);
  return (<group>
    <Sky night={night ? 1 : 0} at={[cam.x, 0, cam.z]} />
    {night && <Moon p={[X0 - 25, 26, -60]} cam={cam} />}
    <Ground at={[X0, 0, 0]} />
    <Grass p={[X0 - 6, 0, 1]} w={6} d={5} /><Grass p={[X0 + 7, 0, 3]} w={5} d={8} /><Grass p={[X0, 0, -10]} w={24} d={5} />
    <StiltHut p={HOUSE} lit={lit} />
    {st.silh > 0.01 && <mesh geometry={SILH_G} material={silhM} position={[HWIN[0], HWIN[1] - 0.25 * (1 - st.silh), HWIN[2] + 0.008]} scale={[1, Math.max(0.01, st.silh), 1]} />}
    <Steam p={[HOUSE[0] + 0.6, 3.6, HOUSE[2]]} k={st.smoke} f={f} cam={cam} h={2.2} s={0.9} grey />
    {HUTS.map(([p, ry, l], i) => <StiltHut key={i} p={p} ry={ry} lit={night ? l : 0} />)}
    {PALMS.map(([p, h, lean, ry], i) => <Palm key={i} p={p} h={h} lean={lean} ry={ry} />)}
    <Fence a={[X0 + 3.3, 0, 0.6]} b={[X0 + 6.0, 0, 0.6]} n={10} /><Fence a={[X0 - 3.0, 0, -1.9]} b={[X0 - 3.0, 0, 0.4]} n={8} />
    <Clothesline a={[X0 + 1.6, 1.45, -3.2]} b={[X0 + 4.6, 1.45, -2.4]} f={f} />
    {st.maleta && <Maleta p={MALETA} ry={0.3} />}
    {st.ticket > 0.01 && <Card p={[X0 - 0.9, 1.72, -1.1]} w={0.78} h={0.37} t={PT.ticketTex()} cam={cam} k={st.ticket} />}
    {st.board && <Board p={BOARD} t={PT.mapTex(st.map)} w={0.8} h={1.0} />}
  </group>);
};

export const SetBefore: React.FC<P> = (p) => (p.st.loc === 'hut' ? <Hut {...p} /> : <Barrio {...p} />);
export const SetAfter: React.FC<P> = () => null;
