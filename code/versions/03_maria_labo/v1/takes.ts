// "Maria Labo" camera: one continuous take per beat; pushes land on the noun / verb; cuts only at location / time changes.
// Horror grammar: slow creeping push-ins, low angles on Maria, the reveal of the pot is steam + his face, the strike is a flash.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {X0, HWIN, HOUSE, KALDERO, UNAN1, UNAN2, PAPAG, GASERA, PLATO, BOARD, MALETA} from './stage';
export const PROPS: Props = {
  window: [HWIN, [0.34, 0.3, 0.05]], house: [[HOUSE[0], 2.0, HOUSE[2] + 1.0], [1.5, 1.9, 0.3]], smoke: [[HOUSE[0] + 0.6, 4.6, HOUSE[2] + 0.4], [0.9, 0.8, 0.3]],
  ticket: [[X0 - 0.9, 1.72, -1.1], [0.4, 0.2, 0.05]], maleta: [[MALETA[0], 0.22, MALETA[2]], [0.28, 0.22, 0.1]],
  plato: [[PLATO[0] - 0.2, 0.5, PLATO[2]], [0.3, 0.15, 0.12]], gasera: [[GASERA[0], 0.6, GASERA[2]], [0.12, 0.2, 0.1]],
  kaldero: [[KALDERO[0], KALDERO[1] + 0.2, KALDERO[2]], [0.22, 0.22, 0.2]], steam: [[KALDERO[0], KALDERO[1] + 0.5, KALDERO[2]], [0.3, 0.4, 0.2]],
  papag: [[PAPAG[0], 0.42, PAPAG[2]], [0.68, 0.1, 0.32]], unan1: [[UNAN1[0], 0.42, UNAN1[2]], [0.18, 0.08, 0.12]], unan2: [[UNAN2[0], 0.42, UNAN2[2]], [0.18, 0.08, 0.12]],
  board: [[BOARD[0], 1.05, BOARD[2]], [0.42, 0.52, 0.05]], kitchen: [[1.3, 0.6, -0.9], [0.9, 0.6, 0.5]],
};
export const TAKES: Take[] = [
  {name: 'hook', why: 'night: slow creep from the dark yard into the lit window with her shape in it', keys: [
    K(R.hook, 'prop:house', 'WS', 8, 6, 40, {push: 1.04}),
    K(T('hook', 'kwento'), 'prop:window', 'MCU', 4, 4, 34, {move: 'dolly', dur: 1.6, push: 1.1})]},
  {name: 'abroad', why: 'cut: day goodbye; push to the ticket on "nag-abroad", pull back to the kids on "anak"', keys: [
    K(R.abroad, ['maria', 'anak1', 'anak2', 'mang'], 'FS', 10, 8, 40),
    K(T('abroad', 'nagabroad'), ['maria', 'prop:ticket'], 'MS', 6, 6, 36, {move: 'dolly', dur: 0.7}),
    K(T('abroad', 'anak'), ['maria', 'anak1', 'anak2'], 'FS', -12, 8, 40, {move: 'arc', dur: 0.8})]},
  {name: 'return', why: 'cut: dusk; she walks in, the kids cheer; push in on her wrong smile on "iba"', keys: [
    K(R.return, ['maria', 'anak1', 'anak2'], 'FS', -10, 8, 42),
    K(T('return', 'iba'), 'maria', 'MCU', 5, -6, 34, {move: 'dolly', dur: 0.9, push: 1.12})]},
  {name: 'change', why: 'cut: hut night; the untouched rice, her open eyes, her hand to the lamp', keys: [
    K(R.change, ['mariah', 'prop:plato'], 'MS', 15, 14, 38),
    K(T('change', 'gising'), 'mariah', 'MCU', 0, -4, 34, {move: 'dolly', dur: 0.8, push: 1.08}),
    K(T('change', 'ayaw'), ['mariah', 'prop:gasera'], 'MS', -20, 6, 36, {move: 'arc', dur: 0.8})]},
  {name: 'neighbors', why: 'cut: bright day at the fence, travel from speaker to speaker', keys: [
    K(R.neighbors, ['aling', 'lolo'], 'MS', 10, 6, 38),
    K(T('neighbors', 'pagod'), 'aling', 'MCU', 18, 4, 36, {move: 'arc', dur: 0.6}),
    K(T('neighbors', 'jet'), 'lolo', 'MCU', -10, 4, 36, {move: 'arc', dur: 0.6})]},
  {name: 'night', why: 'cut: night; he walks home; tilt up to the smoke rising from the house', keys: [
    K(R.night, ['mang', 'prop:house'], 'WS', 20, 8, 42),
    K(T('night', 'galing'), ['mang', 'prop:smoke'], 'WS', 5, -4, 42, {move: 'arc', dur: 1.0})]},
  {name: 'smell', why: 'cut: inside; the steaming pot, then he turns to the silent room', keys: [
    K(R.smell, ['mang', 'prop:kitchen'], 'MS', 10, 10, 40),
    K(T('smell', 'kusina'), 'prop:kaldero', 'MCU', 10, 18, 36, {move: 'arc', dur: 0.8, push: 1.06}),
    K(T('smell', 'tahimik'), 'mang', 'MCU', -10, 4, 36, {move: 'arc', dur: 0.8})]},
  {name: 'kids', why: 'he calls; the camera visits the empty pillows on "isa" / "dalawa"', keys: [
    K(R.kids, ['mang', 'prop:papag'], 'MS', 10, 10, 38),
    K(T('kids', 'isa'), 'prop:unan1', 'MCU', 10, 22, 34, {move: 'arc', dur: 0.5}),
    K(T('kids', 'dalawa'), 'prop:unan2', 'MCU', -10, 22, 34, {move: 'pan', dur: 0.4}),
    K(T('kids', 'walang'), 'mang', 'MCU', 0, 2, 36, {move: 'arc', dur: 0.7})]},
  {name: 'pot', why: 'slow push on the pot; the lid lifts, only steam; cut to his face on "naintindihan"', keys: [
    K(R.pot, ['mang', 'prop:kaldero'], 'MS', -25, 12, 38),
    K(T('pot', 'kaldero'), 'prop:steam', 'MCU', 15, 14, 34, {move: 'dolly', dur: 0.8, push: 1.1}),
    K(T('pot', 'naintindihan'), 'mang', 'CU', 5, 0, 34, {move: 'whip', dur: 0.3})]},
  {name: 'bolo', why: 'she is behind him; whip to her; the bolo up; white flash on "tinaga"', keys: [
    K(R.bolo, ['mang', 'mariah'], 'MS', -20, 6, 40),
    K(T('bolo', 'itak'), ['mang', 'pos:0.1,1.0,0.35,0.3'], 'MS', 5, 6, 38, {move: 'arc', dur: 0.6}),
    K(T('bolo', 'mukha'), 'marias', 'MCU', -10, -4, 36, {move: 'whip', dur: 0.3})]},
  {name: 'flee', why: 'cut: night yard; she lands and runs; pull back as the dark takes her', keys: [
    K(R.flee, ['marias', 'prop:house'], 'WS', 25, 8, 42),
    K(T('flee', 'naglaho'), 'marias', 'WS', 40, 18, 44, {move: 'arc', dur: 1.2})]},
  {name: 'name', why: 'moonlit close-up; creep in on the scar', keys: [
    K(R.name, 'marias', 'MCU', -15, -4, 34, {push: 1.04}),
    K(T('name', 'ilonggo'), 'marias', 'CU', -10, -2, 32, {move: 'dolly', dur: 1.0, push: 1.06})]},
  {name: 'sightings', why: 'far away by the palm; slow push until she looks at us on "peklat"', keys: [
    K(R.sightings, 'marias', 'WS', 5, 6, 38, {push: 1.04}),
    K(T('sightings', 'babaeng'), 'marias', 'MCU', 0, 0, 34, {move: 'dolly', dur: 1.2, push: 1.06})]},
  {name: 'twist', why: 'cut: day; the map board; push to the map while the arrows appear, then to the two pointers', keys: [
    K(R.twist, ['aling', 'lolo', 'prop:board'], 'FS', 5, 8, 40),
    K(T('twist', 'iloilo'), 'prop:board', 'MCU', 0, 4, 34, {move: 'dolly', dur: 0.7}),
    K(T('twist', 'tagadavao'), ['aling', 'lolo', 'prop:board'], 'MS', 8, 6, 38, {move: 'arc', dur: 0.6})]},
  {name: 'end', why: 'cut: night; the same window as the hook; creep in; her shape is back on "nakakatakot"', keys: [
    K(R.end, 'prop:house', 'WS', -8, 6, 40, {push: 1.04}),
    K(T('end', 'labo'), 'prop:window', 'MCU', -4, 4, 34, {move: 'dolly', dur: 1.4, push: 1.1})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [{t: T('bolo', 'tinaga') + 0.08, a: 1}];
