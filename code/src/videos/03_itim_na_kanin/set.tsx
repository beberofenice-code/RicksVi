// "Ang Itim na Kanin" set: feast hut interior (golden gasera -> eerie Dalaketnon -> vanish)
// and forest clearing exterior (moonlit night + glowing house -> dawn under the balete tree).
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {
  HutInterior, Dulang, Banig, Gasera, Sky, Moon, Ground, Grass, StiltHut, Palm,
  BaleteTree, BlackRicePlate, DirtWormsPlate, FeastDishes, SaltShower, type V3,
} from '../../engine/kits/barrio/barrio';
import {
  X0, DULANG, GASERA_L, GASERA_R, TOMAS_HUT, PLATE_FLOOR, BALETE, GLOW_HUT, DIRT_PLATE, type Stage,
} from './stage';

export const AUDIO: {voice: string | null; bed: string | null} = {
  voice: '03_itim_na_kanin/voice.wav',
  bed: '03_itim_na_kanin/sfx.wav',
};
export const useSetData = () => null;
type P = {d: unknown; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t))).getHexString();

const Hut: React.FC<P> = ({f, st, cam}) => {
  const win = st.flashback ? '#261e38' : mix('#121a3a', '#3a5a8a', st.eerie * 0.6 + st.vanish * 0.4);
  const door = st.flashback ? '#1e1830' : mix('#0f1430', '#2a4268', st.vanish);
  const saltFrom: V3 = [TOMAS_HUT[0] + 0.28, 0.72, TOMAS_HUT[2] + 0.08];
  const saltTo: V3 = [PLATE_FLOOR[0], PLATE_FLOOR[1] + 0.06, PLATE_FLOOR[2]];

  return (<group>
    <HutInterior win={win} door={door} moon={1} night={1} cam={cam} />
    <Banig p={[0.0, 0, 0.25]} w={2.2} d={1.4} />
    {!st.flashback && (
      <group>
        <Dulang p={DULANG} w={1.4} d={0.58} />
        <FeastDishes p={[DULANG[0], 0.405, DULANG[2]]} />
      </group>
    )}
    <Gasera p={GASERA_L} k={st.lamp} f={f} cam={cam} />
    {!st.flashback && <Gasera p={GASERA_R} k={st.lamp} f={f} cam={cam} />}
    {st.plate && <BlackRicePlate p={st.plate.p} f={f} rot={st.plate.rot} steam={st.plate.steam} />}
    {st.salt > 0.01 && <SaltShower from={saltFrom} to={saltTo} k={st.salt} />}
  </group>);
};

const FOREST_PALMS: [V3, number, number, number][] = [
  [[X0 - 5.8, 0, -4.8], 6.4, 0.3, 0.5],
  [[X0 - 4.2, 0, -8.5], 6.8, 0.25, 1.7],
  [[X0 + 1.8, 0, -9.2], 6.0, 0.35, 2.4],
  [[X0 + 9.2, 0, -2.8], 6.5, 0.3, 3.8],
  [[X0 - 7.5, 0, 1.5], 5.8, 0.35, 0.9],
  [[X0 + 6.8, 0, 3.2], 6.2, 0.3, 2.9],
  [[X0 - 4.8, 0, 6.2], 5.6, 0.4, 1.2],
  [[X0 + 2.4, 0, 7.5], 6.0, 0.35, 4.1],
];

const Forest: React.FC<P> = ({f, st, cam}) => {
  const night = st.night > 0.5;
  return (<group>
    <Sky night={st.night} at={[cam.x, 0, cam.z]} />
    {night && <Moon p={[X0 - 22, 24, -58]} cam={cam} />}
    <Ground at={[X0, 0, 0]} />
    <Grass p={[X0, 0, -2.5]} w={18} d={14} />
    <Grass p={[X0 - 6, 0, 4]} w={10} d={8} />
    <Grass p={[X0 + 6, 0, 4]} w={10} d={8} />
    <BaleteTree p={BALETE} scale={1.1} />
    {night && <StiltHut p={GLOW_HUT} ry={-0.35} lit={1.0} />}
    {FOREST_PALMS.map(([p, h, lean, ry], i) => <Palm key={i} p={p} h={h} lean={lean} ry={ry} />)}
    {st.dirtPlate && <DirtWormsPlate p={DIRT_PLATE} f={f} scale={1.1} />}
  </group>);
};

export const SetBefore: React.FC<P> = (p) => (p.st.loc === 'hut' ? <Hut {...p} /> : <Forest {...p} />);
export const SetAfter: React.FC<P> = () => null;
