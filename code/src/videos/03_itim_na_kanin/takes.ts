// "Ang Itim na Kanin" camera takes: continuous camera moves, pushes land on narration nouns/verbs,
// cuts only on location/time shifts or flashback/punchline.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {X0, PLATE_TABLE, PLATE_FLOOR, BALETE, GLOW_HUT, DIRT_PLATE} from './stage';

export const PROPS: Props = {
  plateTable: [[PLATE_TABLE[0], PLATE_TABLE[1] + 0.08, PLATE_TABLE[2]], [0.24, 0.14, 0.24]],
  plateFloor: [[PLATE_FLOOR[0], PLATE_FLOOR[1] + 0.08, PLATE_FLOOR[2]], [0.24, 0.14, 0.24]],
  feast: [[0.0, 0.55, -1.05], [0.8, 0.35, 0.35]],
  glowhut: [[GLOW_HUT[0] - 0.5, 1.7, GLOW_HUT[2] + 1.5], [1.6, 1.4, 0.3]],
  balete: [[BALETE[0], 2.2, BALETE[2] + 1.0], [2.4, 2.2, 0.5]],
  dirtPlate: [[DIRT_PLATE[0], DIRT_PLATE[1] + 0.07, DIRT_PLATE[2]], [0.24, 0.12, 0.24]],
  clearing: [[X0, 1.4, -2.0], [2.5, 1.4, 1.2]],
};

export const TAKES: Take[] = [
  {name: 'hook', why: 'MCU on Tomas throwing the plate -> push-in onto the black rice hitting the floor', keys: [
    K(R.hook, ['tomas', 'prop:plateFloor'], 'MS', 14, 10, 38, {push: 1.05}),
    K(T('hook', 'kanin'), 'prop:plateFloor', 'MCU', 12, 34, 34, {move: 'arc', dur: 0.8, push: 1.08})]},
  {name: 'lost', why: 'cut: dark forest at night, slow push-in on Tomas lost among the trees', keys: [
    K(R.lost, 'tomas', 'WS', 12, 10, 40, {push: 1.08}),
    K(T('lost', 'walang'), 'tomas', 'MS', -14, 6, 38, {move: 'arc', dur: 1.0, push: 1.06})]},
  {name: 'house', why: 'travel from Tomas to reveal the glowing feast house among the trees', keys: [
    K(R.house, ['tomas', 'prop:glowhut'], 'WS', -10, 10, 42, {push: 1.05}),
    K(T('house', 'bahay'), 'prop:glowhut', 'MS', 12, 8, 38, {move: 'arc', dur: 1.0, push: 1.08})]},
  {name: 'hosts', why: 'cut: inside the glowing house, slow arc across the three pale smiling Dalaketnon hosts', keys: [
    K(R.hosts, ['engkanto1', 'engkanto2', 'engkanto3'], 'FS', 8, 8, 40),
    K(T('hosts', 'mapuputi'), ['engkanto1', 'engkanto2', 'engkanto3'], 'MS', 18, 6, 38, {move: 'arc', dur: 1.2, push: 1.05})]},
  {name: 'rice', why: 'push-in to the steaming black rice plate -> swing up to Tomas shocked face', keys: [
    K(R.rice, 'prop:plateTable', 'MCU', 10, 32, 34, {push: 1.08}),
    K(T('rice', 'itim'), 'prop:plateTable', 'CU', -8, 36, 32, {move: 'arc', dur: 0.7, push: 1.08}),
    K(T('rice', 'butil'), 'tomas', 'MCU', 18, 4, 36, {move: 'arc', dur: 0.7})]},
  {name: 'tease', why: 'travel smoothly from host to host on each line without cutting', keys: [
    K(R.tease, 'engkanto1', 'MCU', 16, 4, 36),
    K(T('tease', 'gutom'), 'engkanto2', 'MCU', 10, 4, 36, {move: 'arc', dur: 0.6}),
    K(T('tease', 'isang'), 'engkanto3', 'MCU', 6, 4, 36, {move: 'arc', dur: 0.6})]},
  {name: 'warning', why: 'cut: warm flashback close-up on Lolo warning Tomas', keys: [
    K(R.warning, 'lolo', 'MS', 10, 6, 36, {push: 1.06}),
    K(T('warning', 'huwag'), 'lolo', 'MCU', -8, 4, 34, {move: 'arc', dur: 0.8, push: 1.08})]},
  {name: 'lore', why: 'cut: eerie slow orbit around the feast table and black rice during Dalaketnon lore', keys: [
    K(R.lore, ['engkanto1', 'engkanto2', 'engkanto3', 'prop:feast'], 'FS', 12, 12, 40),
    K(T('lore', 'walang'), 'prop:plateTable', 'MCU', 14, 34, 34, {move: 'arc', dur: 1.1, push: 1.06}),
    K(T('lore', 'habambuhay'), ['tomas', 'prop:plateTable'], 'MS', 12, 12, 38, {move: 'arc', dur: 1.0, push: 1.05})]},
  {name: 'drop', why: 'push-in on Tomas dropping the plate -> tilt down as white salt scatters onto the rice', keys: [
    K(R.drop, 'tomas', 'MCU', 18, 6, 36, {push: 1.06}),
    K(T('drop', 'ibinagsak'), ['tomas', 'prop:plateFloor'], 'MS', 14, 14, 38, {move: 'arc', dur: 0.7}),
    K(T('drop', 'asin'), 'prop:plateFloor', 'MCU', 8, 34, 34, {move: 'arc', dur: 0.7, push: 1.08})]},
  {name: 'vanish', why: 'whip pull-back as the house and hosts dissolve into cold wind', keys: [
    K(R.vanish, ['tomas', 'prop:feast'], 'MS', 10, 8, 40),
    K(T('vanish', 'naglaho'), 'tomas', 'FS', 18, 12, 42, {move: 'arc', dur: 1.0, push: 0.92})]},
  {name: 'dawn', why: 'cut: dawn light under the massive balete tree, slow pull-back revealing Tomas sitting alone', keys: [
    K(R.dawn, 'tomas', 'MS', 14, 8, 38),
    K(T('dawn', 'balete'), ['tomas', 'prop:balete'], 'WS', -8, 10, 42, {move: 'arc', dur: 1.1})]},
  {name: 'ending', why: 'tilt down and tight push-in onto the dropped plate: black dirt and wriggling worms', keys: [
    K(R.ending, ['tomas', 'prop:dirtPlate'], 'MS', 10, 18, 38),
    K(T('ending', 'itim'), 'prop:dirtPlate', 'CU', 6, 40, 32, {move: 'arc', dur: 0.7, push: 1.12})]},
];

export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
