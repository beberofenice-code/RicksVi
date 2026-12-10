// Generates the animal cast: 2.5D layered SVG portraits, one per character per emotion,
// expression sheets, a character bible and the interactive gallery (index.html).
// Run: node tools/build-characters.mjs
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'characters');

// ---------- helpers ----------
const W = 400, H = 480;
const CX = 200, CY = 225; // head centre
const r1 = (n) => Math.round(n * 10) / 10;
const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + amt)));
  return '#' + [f(r), f(g), f(b)].map((c) => c.toString(16).padStart(2, '0')).join('');
};
const mix = (a, b, t) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s) => [(s >> 16) & 255, (s >> 8) & 255, s & 255];
  const [r1_, g1, b1] = ch(pa), [r2, g2, b2] = ch(pb);
  const f = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  return '#' + f(r1_, r2) + f(g1, g2) + f(b1, b2);
};

// ---------- the cast ----------
export const CAST = [
  {
    id: 'alfie', name: 'Alfie', species: 'Fox', age: 27, pronouns: 'he/him',
    role: 'Bicycle courier and fixer. The one everybody calls when a plan goes sideways.',
    personality: 'Quick, charming, allergic to sitting still. Covers worry with jokes. Loyal past the point of sense.',
    human: 'Talks with his hands, taps his foot in queues, chews the end of pens, over-apologises when he is actually hurt.',
    flaw: 'Says yes to everything, then runs out of hours in the day.',
    want: 'To be the person others rely on.', need: 'To let someone rely on him back.',
    voice: 'Light tenor, fast, clipped consonants, laughs mid-sentence.',
    fur: '#d9682a', fur2: '#f6e6cf', dark: '#3a2418', accent: '#2f8a6d', outfit: '#2f8a6d', outfit2: '#1f5e4a',
    ears: 'fox', headRx: 88, headRy: 92, muzzle: 'pointed', nose: 'dog', markings: ['foxCheeks', 'earInner'],
    accessory: 'scarf', eyeColor: '#c98a2b', eyeShape: 'almond', irisScale: 1,
  },
  {
    id: 'digby', name: 'Digby', species: 'Bear', age: 46, pronouns: 'he/him',
    role: 'Runs the corner bakery. Opens at five, hums while kneading, remembers every regular\'s order.',
    personality: 'Slow to speak, impossible to rush, enormous patience with children and dough. Cries at weddings.',
    human: 'Pushes his glasses up with a floury knuckle, sighs before standing up, hugs with one arm because two feels like too much.',
    flaw: 'Avoids conflict until it bursts out of him all at once.',
    want: 'A quiet life.', need: 'To say what he feels before it is too late.',
    voice: 'Deep, warm, unhurried. Long pauses that mean he is thinking, not finished.',
    fur: '#7a4a2a', fur2: '#c9976a', dark: '#2b1a10', accent: '#e9d8b4', outfit: '#e9d8b4', outfit2: '#b8a07a',
    ears: 'round', headRx: 104, headRy: 100, muzzle: 'broad', nose: 'bear', markings: ['earInner'],
    accessory: 'apron', eyeColor: '#4a3220', eyeShape: 'round', irisScale: 0.85,
  },
  {
    id: 'poppy', name: 'Poppy', species: 'Rabbit', age: 19, pronouns: 'she/her',
    role: 'Self-taught inventor. Her workshop is a garage that smells of solder and carrot cake.',
    personality: 'Anxious optimist. Thinks in diagrams, speaks in run-on sentences, apologises to furniture she bumps into.',
    human: 'Bites her lip, pushes her goggles up when excited, bounces on her toes, counts on her fingers while planning.',
    flaw: 'Assumes she is the problem whenever anything breaks.',
    want: 'For one invention to work on the first try.', need: 'To believe she belongs in the room.',
    voice: 'Bright, breathy, speeds up when nervous, cracks on high notes.',
    fur: '#b9aecb', fur2: '#f1ecf5', dark: '#3b3146', accent: '#f0a73b', outfit: '#f0a73b', outfit2: '#c47f1c',
    ears: 'rabbit', headRx: 84, headRy: 90, muzzle: 'small', nose: 'rabbit', markings: ['earInner', 'noseBridge'],
    accessory: 'goggles', eyeColor: '#6f4fa8', eyeShape: 'round', irisScale: 1.1,
  },
  {
    id: 'juniper', name: 'Professor Juniper', species: 'Owl', age: 68, pronouns: 'she/her',
    role: 'Retired professor, now town librarian. Knows where every book and every secret is shelved.',
    personality: 'Dry, precise, secretly sentimental. Treats gossip as primary-source research.',
    human: 'Peers over her spectacles, taps a finger on her beak when deciding, clears her throat before bad news.',
    flaw: 'Believes being right is the same as being kind.',
    want: 'Order.', need: 'To let the young ones make their own mistakes.',
    voice: 'Low alto, measured, every consonant placed. Devastating one-liners delivered flat.',
    fur: '#9a6a3c', fur2: '#ead9b8', dark: '#3a2a18', accent: '#5a3e8a', outfit: '#5a3e8a', outfit2: '#3c2a5e',
    ears: 'owl', headRx: 96, headRy: 92, muzzle: 'owl', nose: 'beak', markings: ['owlDisc', 'owlBrows'],
    accessory: 'spectacles', eyeColor: '#f2b23a', eyeShape: 'round', irisScale: 1.35,
  },
  {
    id: 'otis', name: 'Otis', species: 'Raccoon', age: 24, pronouns: 'he/him',
    role: 'Street musician and part-time locksmith. Nobody is sure which pays the rent.',
    personality: 'Trickster with a soft centre. Flirts with everyone, commits to nobody, feeds the strays.',
    human: 'Spins a coin across his knuckles, grins before he lies, adjusts his beanie when caught out.',
    flaw: 'Would rather be laughed at than seen.',
    want: 'The next thrill.', need: 'A place he is not afraid of being thrown out of.',
    voice: 'Raspy baritone, lazy drawl, sudden bursts of speed when excited.',
    fur: '#8c8d93', fur2: '#dfe0e4', dark: '#26262c', accent: '#d94b5a', outfit: '#d94b5a', outfit2: '#9c2f3b',
    ears: 'raccoon', headRx: 90, headRy: 88, muzzle: 'pointed', nose: 'dog', markings: ['mask', 'earInner'],
    accessory: 'beanie', eyeColor: '#5a8f3c', eyeShape: 'almond', irisScale: 1,
  },
  {
    id: 'saffron', name: 'Saffron', species: 'Deer', age: 31, pronouns: 'she/her',
    role: 'Florist. Arranges bouquets that say what people are too shy to.',
    personality: 'Graceful, romantic, stubborn in velvet gloves. Falls in love with ideas and places as easily as people.',
    human: 'Tucks a flower behind her ear, tilts her head when listening, hums under her breath, hides a smile behind a hand.',
    flaw: 'Imagines the ending before the story has begun.',
    want: 'One great love.', need: 'To love the ordinary days too.',
    voice: 'Soft mezzo, musical, trailing sentences that end in questions.',
    fur: '#c48c58', fur2: '#f3e3cc', dark: '#3f2a18', accent: '#d96b8a', outfit: '#d96b8a', outfit2: '#a94a67',
    ears: 'deer', headRx: 82, headRy: 96, muzzle: 'long', nose: 'deer', markings: ['spots', 'earInner'],
    accessory: 'flower', eyeColor: '#5b3a24', eyeShape: 'almond', irisScale: 1.15, antlers: true,
  },
  {
    id: 'ambrose', name: 'Ambrose', species: 'Wolf', age: 35, pronouns: 'he/him',
    role: 'Night-shift security at the old mill. Reads poetry on the job and would deny it under oath.',
    personality: 'Brooding, principled, fiercely private. Alfie\'s rival and, eventually, his closest friend.',
    human: 'Folds his arms, stares a beat too long, rubs the back of his neck when embarrassed, speaks only after everyone else has.',
    flaw: 'Mistakes solitude for strength.',
    want: 'To be left alone.', need: 'To be known.',
    voice: 'Gravel bass, quiet, every word costs him something.',
    fur: '#5a5f6b', fur2: '#c9ccd4', dark: '#1e2026', accent: '#2e4a7a', outfit: '#2e4a7a', outfit2: '#1c2f52',
    ears: 'wolf', headRx: 94, headRy: 94, muzzle: 'long', nose: 'dog', markings: ['earInner', 'scar'],
    accessory: 'coat', eyeColor: '#d9b545', eyeShape: 'sharp', irisScale: 0.95,
  },
  {
    id: 'barnaby', name: 'Barnaby', species: 'Frog', age: 29, pronouns: 'he/him',
    role: 'Food critic with a ferocious appetite and a three-star palate. Comic relief who is never only comic.',
    personality: 'Theatrical, generous, terrified of silence. Turns every meal into a performance.',
    human: 'Dabs his mouth with a napkin after one bite, kisses his fingers at good food, faints theatrically at bad news.',
    flaw: 'Would rather be entertaining than honest.',
    want: 'Applause.', need: 'To be liked when he is quiet.',
    voice: 'Nasal, elastic, swoops from whisper to bellow in one word.',
    fur: '#5faa4a', fur2: '#d9ec9a', dark: '#1f3a1a', accent: '#f0c23b', outfit: '#f0c23b', outfit2: '#b8891c',
    ears: 'frog', headRx: 100, headRy: 84, muzzle: 'wide', nose: 'frog', markings: ['frogSpots'],
    accessory: 'bowtie', eyeColor: '#f0a93b', eyeShape: 'round', irisScale: 1.3,
  },
  {
    id: 'marlowe', name: 'Marlowe', species: 'Cat', age: 33, pronouns: 'she/her',
    role: 'Fashion designer with a tiny shop and enormous opinions.',
    personality: 'Sassy, exacting, loyal to a very short list. Pretends not to care, cares violently.',
    human: 'Inspects her claws while delivering verdicts, raises one eyebrow, drapes herself over chairs, tuts.',
    flaw: 'Would rather be feared than disappointed.',
    want: 'To be taken seriously.', need: 'To be soft in public.',
    voice: 'Smoky, slow, purrs on vowels, bites off the ends of words she disapproves of.',
    fur: '#c77f3d', fur2: '#f6e8d6', dark: '#3b2412', accent: '#3b2d6b', outfit: '#3b2d6b', outfit2: '#271c4a',
    ears: 'cat', headRx: 86, headRy: 86, muzzle: 'small', nose: 'cat', markings: ['stripes', 'earInner'],
    accessory: 'beret', eyeColor: '#4bb38f', eyeShape: 'sharp', irisScale: 1.05,
  },
  {
    id: 'oswin', name: 'Oswin', species: 'Pig', age: 52, pronouns: 'he/him',
    role: 'Farmer and, by accident, mayor. Nobody else wanted the job and everybody trusts him with it.',
    personality: 'Big-hearted, blunt, allergic to paperwork. Laughs with his whole body. Cannot keep a secret.',
    human: 'Slaps his knee, hooks thumbs in his suspenders, wipes his brow with a handkerchief, points with his whole arm.',
    flaw: 'Says the true thing at the worst time.',
    want: 'Everyone fed and home by dark.', need: 'To let the town carry him once in a while.',
    voice: 'Booming, breathy, rolls his vowels, every sentence sounds like a toast.',
    fur: '#e8a090', fur2: '#f8d7cc', dark: '#5a2d28', accent: '#3f6b3a', outfit: '#3f6b3a', outfit2: '#2a4a26',
    ears: 'pig', headRx: 100, headRy: 92, muzzle: 'snout', nose: 'pig', markings: ['freckles'],
    accessory: 'suspenders', eyeColor: '#3f6bb0', eyeShape: 'round', irisScale: 0.8,
  },
];

// ---------- the emotions (human reactions) ----------
// brow: [left, right] each {y, rot, bend}; eye open 0..1; lid: top cover 0..1; pupil scale; gaze dx,dy
export const EMOTIONS = [
  { id: 'neutral', label: 'Neutral', note: 'Resting face. Listening.', brow: [{ y: 0, rot: 0 }, { y: 0, rot: 0 }], open: 1, lid: 0, pupil: 1, gaze: [0, 0], mouth: 'soft', tilt: 0 },
  { id: 'joy', label: 'Joy', note: 'Good news just landed.', brow: [{ y: -6, rot: -4 }, { y: -6, rot: 4 }], open: 0.85, lid: 0, pupil: 1.05, gaze: [0, -1], mouth: 'smile', blush: 0.6, tilt: -3, sparkle: true },
  { id: 'laugh', label: 'Laughing', note: 'Eyes squeezed shut, head back.', brow: [{ y: -8, rot: -6 }, { y: -8, rot: 6 }], open: 0.08, lid: 0, pupil: 1, gaze: [0, 0], mouth: 'laugh', blush: 0.7, tilt: -8, squint: true, tearsJoy: true },
  { id: 'sad', label: 'Sad', note: 'Quiet. Looking down and away.', brow: [{ y: -2, rot: 14 }, { y: -2, rot: -14 }], open: 0.75, lid: 0.25, pupil: 1.1, gaze: [-6, 5], mouth: 'frown', tilt: 5 },
  { id: 'cry', label: 'Crying', note: 'Lip wobble, tears, brows pinched up.', brow: [{ y: -4, rot: 18 }, { y: -4, rot: -18 }], open: 0.55, lid: 0.1, pupil: 1.2, gaze: [0, 4], mouth: 'wobble', tears: 2, blush: 0.4, tilt: 3 },
  { id: 'angry', label: 'Angry', note: 'Brows down and in, jaw set.', brow: [{ y: 10, rot: -16 }, { y: 10, rot: 16 }], open: 0.7, lid: 0.3, pupil: 0.85, gaze: [0, 0], mouth: 'grit', tilt: 0 },
  { id: 'rage', label: 'Furious', note: 'Full shout. Steam optional.', brow: [{ y: 14, rot: -24 }, { y: 14, rot: 24 }], open: 0.9, lid: 0.15, pupil: 0.6, gaze: [0, 0], mouth: 'shout', vein: true, steam: true, blushAngry: true, tilt: -2, hands: 'fists' },
  { id: 'fear', label: 'Afraid', note: 'Eyes wide, pupils tiny, hands up.', brow: [{ y: -10, rot: 10 }, { y: -10, rot: -10 }], open: 1.25, lid: 0, pupil: 0.55, gaze: [0, 0], mouth: 'gasp', sweat: true, pale: true, tilt: 4, hands: 'guard', shake: true },
  { id: 'surprise', label: 'Surprised', note: 'Brows shot up, mouth a perfect O.', brow: [{ y: -16, rot: 0 }, { y: -16, rot: 0 }], open: 1.3, lid: 0, pupil: 0.75, gaze: [0, 0], mouth: 'o', tilt: 0, exclaim: true },
  { id: 'disgust', label: 'Disgusted', note: 'Nose wrinkled, tongue out, leaning away.', brow: [{ y: 4, rot: -8 }, { y: -6, rot: 2 }], open: 0.6, lid: 0.35, pupil: 0.9, gaze: [4, -2], mouth: 'yuck', tilt: 6, wrinkle: true, green: true },
  { id: 'love', label: 'In love', note: 'Heavy lids, floating hearts, hands clasped.', brow: [{ y: -4, rot: 6 }, { y: -4, rot: -6 }], open: 0.7, lid: 0.3, pupil: 1.3, gaze: [0, -2], mouth: 'dreamy', blush: 0.9, hearts: true, tilt: -5, hands: 'clasp' },
  { id: 'embarrassed', label: 'Embarrassed', note: 'Hands on cheeks, eyes dart sideways.', brow: [{ y: -4, rot: 10 }, { y: -4, rot: -10 }], open: 0.8, lid: 0.1, pupil: 1, gaze: [8, 2], mouth: 'pout', blush: 1, sweat: true, tilt: 4, hands: 'cheeks' },
  { id: 'confused', label: 'Confused', note: 'One brow up, one down, hand on chin.', brow: [{ y: -12, rot: -6 }, { y: 4, rot: 4 }], open: 0.9, lid: 0, pupil: 1, gaze: [-5, -4], mouth: 'skew', question: true, tilt: 7, hands: 'chin' },
  { id: 'smug', label: 'Smug', note: 'Half-lidded, one-sided smirk.', brow: [{ y: -8, rot: -10 }, { y: 2, rot: 0 }], open: 0.6, lid: 0.45, pupil: 1, gaze: [3, 1], mouth: 'smirk', tilt: -4 },
  { id: 'bored', label: 'Bored', note: 'Lids at half mast, flat mouth, slumped.', brow: [{ y: 2, rot: 2 }, { y: 2, rot: -2 }], open: 0.5, lid: 0.5, pupil: 1, gaze: [6, 0], mouth: 'flat', tilt: 6, zzz: true },
  { id: 'determined', label: 'Determined', note: 'Brows set, fist up, chin forward.', brow: [{ y: 6, rot: -10 }, { y: 6, rot: 10 }], open: 0.85, lid: 0.15, pupil: 0.95, gaze: [0, -2], mouth: 'setgrin', tilt: -3, hands: 'fist', glint: true },
];

// ---------- drawing ----------
function defs(c, uid) {
  const u = (k) => `${uid}-${k}`;
  return `
  <defs>
    <radialGradient id="${u('fur')}" cx="42%" cy="35%" r="75%">
      <stop offset="0" stop-color="${shade(c.fur, 28)}"/><stop offset="0.65" stop-color="${c.fur}"/><stop offset="1" stop-color="${shade(c.fur, -38)}"/>
    </radialGradient>
    <radialGradient id="${u('fur2')}" cx="45%" cy="30%" r="80%">
      <stop offset="0" stop-color="${shade(c.fur2, 10)}"/><stop offset="1" stop-color="${shade(c.fur2, -30)}"/>
    </radialGradient>
    <linearGradient id="${u('ear')}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(c.fur, 18)}"/><stop offset="1" stop-color="${shade(c.fur, -30)}"/>
    </linearGradient>
    <linearGradient id="${u('earIn')}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f3b9a6"/><stop offset="1" stop-color="#b8695a"/>
    </linearGradient>
    <linearGradient id="${u('outfit')}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(c.outfit, 16)}"/><stop offset="1" stop-color="${c.outfit2}"/>
    </linearGradient>
    <radialGradient id="${u('iris')}" cx="50%" cy="40%" r="60%">
      <stop offset="0" stop-color="${shade(c.eyeColor, 60)}"/><stop offset="0.7" stop-color="${c.eyeColor}"/><stop offset="1" stop-color="${shade(c.eyeColor, -70)}"/>
    </radialGradient>
    <radialGradient id="${u('nose')}" cx="40%" cy="35%" r="70%">
      <stop offset="0" stop-color="${shade(c.dark, 70)}"/><stop offset="1" stop-color="${c.dark}"/>
    </radialGradient>
    <linearGradient id="${u('rim')}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${u('bg')}" cx="50%" cy="40%" r="70%">
      <stop offset="0" stop-color="${mix(c.accent, '#ffffff', 0.7)}"/><stop offset="1" stop-color="${mix(c.accent, '#ffffff', 0.35)}"/>
    </radialGradient>
    <filter id="${u('sh1')}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="${c.dark}" flood-opacity="0.28"/></filter>
    <filter id="${u('sh2')}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="7" stdDeviation="6" flood-color="${c.dark}" flood-opacity="0.35"/></filter>
    <filter id="${u('sh3')}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="${c.dark}" flood-opacity="0.35"/></filter>
    <filter id="${u('soft')}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="${u('soft2')}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>
    <clipPath id="${u('clipHead')}"><ellipse cx="${CX}" cy="${CY}" rx="${c.headRx}" ry="${c.headRy}"/></clipPath>
  </defs>`;
}

// fur silhouette: an ellipse with small tufts on the cheeks/jaw
function headPath(c) {
  const rx = c.headRx, ry = c.headRy;
  // build a closed path with slight tufts at lower left/right
  const pts = [];
  const N = 48;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    let r = 1;
    // tufts around 25..60 degrees and 120..155 degrees (below horizontal: y positive)
    const deg = (a * 180) / Math.PI;
    const tuft = (lo, hi) => deg > lo && deg < hi && Math.floor((deg - lo) / 7) % 2 === 0;
    if (tuft(22, 62) || tuft(118, 158)) r = 1.04;
    pts.push([CX + Math.cos(a) * rx * r, CY + Math.sin(a) * ry * r]);
  }
  return 'M' + pts.map((p) => `${r1(p[0])},${r1(p[1])}`).join('L') + 'Z';
}

function ears(c, u, emo) {
  const rx = c.headRx, ry = c.headRy;
  const inner = c.markings.includes('earInner') ? `url(#${u('earIn')})` : shade(c.fur, -25);
  const droop = emo.id === 'sad' || emo.id === 'cry' || emo.id === 'bored' ? 10 : emo.id === 'fear' || emo.id === 'surprise' ? -8 : 0;
  const ear = (sx) => {
    const x = CX + sx * rx * 0.62, y = CY - ry * 0.72;
    switch (c.ears) {
      case 'fox':
      case 'wolf': {
        const h = c.ears === 'fox' ? 96 : 84, w = c.ears === 'fox' ? 44 : 40;
        return `<g transform="translate(${x},${y}) rotate(${sx * (12 + droop)})">
          <path d="M${-w},${30} Q${-w * 0.6},${-h * 0.6} ${sx * 6},${-h} Q${w * 0.7},${-h * 0.5} ${w},${34} Z" fill="url(#${u('ear')})"/>
          <path d="M${-w * 0.55},${26} Q${-w * 0.3},${-h * 0.45} ${sx * 4},${-h * 0.72} Q${w * 0.45},${-h * 0.4} ${w * 0.55},${28} Z" fill="${inner}" opacity="0.9"/>
          <path d="M${-w * 0.2},${20} q${sx * -6},-18 ${sx * 2},-30" stroke="${shade(c.fur, -45)}" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.5"/>
        </g>`;
      }
      case 'cat':
      case 'raccoon': {
        const h = 70, w = 40;
        return `<g transform="translate(${x},${y + 8}) rotate(${sx * (16 + droop)})">
          <path d="M${-w},${28} Q${-w * 0.5},${-h * 0.7} ${sx * 2},${-h} Q${w * 0.6},${-h * 0.6} ${w},${30} Z" fill="url(#${u('ear')})"/>
          <path d="M${-w * 0.55},${24} Q${-w * 0.25},${-h * 0.5} ${sx},${-h * 0.68} Q${w * 0.4},${-h * 0.45} ${w * 0.55},${26} Z" fill="${inner}" opacity="0.9"/>
        </g>`;
      }
      case 'rabbit': {
        const h = 150, w = 30;
        return `<g transform="translate(${x - sx * 14},${y + 10}) rotate(${sx * (10 + droop * 2)})">
          <path d="M${-w},${20} C${-w * 1.1},${-h * 0.5} ${-w * 0.5},${-h} ${0},${-h} C${w * 0.5},${-h} ${w * 1.1},${-h * 0.5} ${w},${20} Z" fill="url(#${u('ear')})" filter="url(#${u('sh1')})"/>
          <path d="M${-w * 0.5},${10} C${-w * 0.6},${-h * 0.5} ${-w * 0.3},${-h * 0.85} ${0},${-h * 0.86} C${w * 0.3},${-h * 0.85} ${w * 0.6},${-h * 0.5} ${w * 0.5},${10} Z" fill="${inner}" opacity="0.9"/>
        </g>`;
      }
      case 'round': {
        return `<g transform="translate(${x + sx * 6},${y + 14})">
          <circle r="34" fill="url(#${u('ear')})"/>
          <circle r="20" cy="4" fill="${inner}" opacity="0.9"/>
        </g>`;
      }
      case 'deer': {
        return `<g transform="translate(${x + sx * 10},${y + 26}) rotate(${sx * (50 + droop)})">
          <path d="M-22,30 C-32,-10 -18,-60 0,-70 C18,-60 32,-10 22,30 Z" fill="url(#${u('ear')})"/>
          <path d="M-12,24 C-18,-6 -10,-44 0,-52 C10,-44 18,-6 12,24 Z" fill="${inner}" opacity="0.9"/>
        </g>`;
      }
      case 'pig': {
        return `<g transform="translate(${x + sx * 8},${y + 18}) rotate(${sx * (28 + droop)})">
          <path d="M-30,20 C-36,-20 -14,-56 6,-54 C30,-50 36,-8 20,30 Q0,50 -30,20 Z" fill="url(#${u('ear')})"/>
          <path d="M-16,16 C-20,-12 -6,-38 6,-36 C20,-32 22,-4 12,22 Q0,36 -16,16 Z" fill="${inner}" opacity="0.85"/>
        </g>`;
      }
      case 'owl': {
        // feather tufts
        return `<g transform="translate(${x + sx * 10},${y + 10}) rotate(${sx * 20})">
          <path d="M-26,36 C-30,0 -14,-40 ${sx * 8},-62 C8,-30 18,0 20,36 Z" fill="url(#${u('ear')})"/>
          <path d="M-12,30 C-14,6 -6,-20 ${sx * 4},-38" stroke="${shade(c.fur, -40)}" stroke-width="3" fill="none" opacity="0.5" stroke-linecap="round"/>
        </g>`;
      }
      case 'frog': {
        // eye domes instead of ears
        return `<g transform="translate(${x + sx * 4},${y + 40})">
          <circle r="40" fill="url(#${u('fur')})"/>
        </g>`;
      }
    }
    return '';
  };
  return ear(-1) + ear(1);
}

function antlers(c, u) {
  if (!c.antlers) return '';
  const col = shade(c.fur2, -60);
  const one = (sx) => `<g transform="translate(${CX + sx * 44},${CY - c.headRy + 6}) scale(${sx},1)">
    <path d="M0,0 C4,-30 10,-60 30,-84 M14,-44 C26,-56 36,-62 52,-66 M8,-24 C2,-40 -8,-52 -22,-60" stroke="${col}" stroke-width="12" stroke-linecap="round" fill="none"/>
    <path d="M0,0 C4,-30 10,-60 30,-84 M14,-44 C26,-56 36,-62 52,-66 M8,-24 C2,-40 -8,-52 -22,-60" stroke="${shade(col, 40)}" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.6" transform="translate(-2,-2)"/>
  </g>`;
  return `<g filter="url(#${u('sh1')})">${one(-1)}${one(1)}</g>`;
}

function markings(c, u) {
  const rx = c.headRx, ry = c.headRy;
  let s = '';
  for (const m of c.markings) {
    switch (m) {
      case 'foxCheeks':
        s += `<path d="M${CX - rx * 0.98},${CY + 10} Q${CX - rx * 0.5},${CY + 20} ${CX - 30},${CY + 70} Q${CX - rx * 0.7},${CY + ry * 0.9} ${CX - rx * 0.98},${CY + 40}Z" fill="url(#${u('fur2')})"/>
              <path d="M${CX + rx * 0.98},${CY + 10} Q${CX + rx * 0.5},${CY + 20} ${CX + 30},${CY + 70} Q${CX + rx * 0.7},${CY + ry * 0.9} ${CX + rx * 0.98},${CY + 40}Z" fill="url(#${u('fur2')})"/>`;
        break;
      case 'mask':
        s += `<path d="M${CX - rx * 0.92},${CY - 30} Q${CX - 40},${CY - 44} ${CX},${CY - 16} Q${CX + 40},${CY - 44} ${CX + rx * 0.92},${CY - 30} Q${CX + rx * 0.8},${CY + 24} ${CX + 28},${CY + 20} Q${CX},${CY + 6} ${CX - 28},${CY + 20} Q${CX - rx * 0.8},${CY + 24} ${CX - rx * 0.92},${CY - 30}Z" fill="${c.dark}" opacity="0.85"/>
              <path d="M${CX - 26},${CY - 60} Q${CX},${CY - 72} ${CX + 26},${CY - 60} L${CX + 10},${CY - 28} L${CX - 10},${CY - 28}Z" fill="${c.fur2}" opacity="0.9"/>`;
        break;
      case 'stripes': {
        const st = shade(c.fur, -50);
        s += `<g fill="${st}" opacity="0.75">
          <path d="M${CX},${CY - ry + 4} q-8,26 0,44 q8,-18 0,-44Z"/>
          <path d="M${CX - 26},${CY - ry + 10} q-10,22 -4,40 q10,-16 4,-40Z"/>
          <path d="M${CX + 26},${CY - ry + 10} q10,22 4,40 q-10,-16 -4,-40Z"/>
          <path d="M${CX - rx + 2},${CY + 10} q22,4 30,16 q-20,0 -30,-16Z"/>
          <path d="M${CX + rx - 2},${CY + 10} q-22,4 -30,16 q20,0 30,-16Z"/>
          <path d="M${CX - rx + 6},${CY + 36} q20,2 26,14 q-18,0 -26,-14Z"/>
          <path d="M${CX + rx - 6},${CY + 36} q-20,2 -26,14 q18,0 26,-14Z"/>
        </g>`;
        break;
      }
      case 'spots':
        s += `<g fill="${c.fur2}" opacity="0.8">` +
          [[-54, -40], [-66, -14], [58, -36], [68, -10], [-44, -66], [48, -64]].map(([dx, dy]) => `<circle cx="${CX + dx}" cy="${CY + dy}" r="5"/>`).join('') + `</g>`;
        break;
      case 'owlDisc':
        s += `<path d="M${CX - 70},${CY - 30} Q${CX - 76},${CY + 60} ${CX},${CY + 74} Q${CX + 76},${CY + 60} ${CX + 70},${CY - 30} Q${CX + 30},${CY - 2} ${CX},${CY + 10} Q${CX - 30},${CY - 2} ${CX - 70},${CY - 30}Z" fill="url(#${u('fur2')})"/>
              <g stroke="${shade(c.fur2, -50)}" stroke-width="2" fill="none" opacity="0.4">` +
          [-56, -40, -24, 24, 40, 56].map((dx) => `<path d="M${CX + dx},${CY + 20} q${dx > 0 ? -3 : 3},18 0,34"/>`).join('') + `</g>`;
        break;
      case 'owlBrows':
        s += `<path d="M${CX - 84},${CY - 30} Q${CX - 44},${CY - 92} ${CX - 4},${CY - 56} L${CX},${CY - 40} L${CX - 60},${CY - 20}Z" fill="${shade(c.fur, -30)}" opacity="0.7"/>
              <path d="M${CX + 84},${CY - 30} Q${CX + 44},${CY - 92} ${CX + 4},${CY - 56} L${CX},${CY - 40} L${CX + 60},${CY - 20}Z" fill="${shade(c.fur, -30)}" opacity="0.7"/>`;
        break;
      case 'frogSpots':
        s += `<g fill="${shade(c.fur, -35)}" opacity="0.55">` +
          [[-60, -20, 8], [-72, 10, 5], [66, -14, 7], [74, 16, 4], [0, -70, 6], [-30, 50, 5], [34, 54, 4]].map(([dx, dy, r]) => `<circle cx="${CX + dx}" cy="${CY + dy}" r="${r}"/>`).join('') + `</g>`;
        break;
      case 'freckles':
        s += `<g fill="${shade(c.fur, -60)}" opacity="0.6">` +
          [[-58, 20], [-66, 30], [-50, 32], [58, 20], [66, 30], [50, 32]].map(([dx, dy]) => `<circle cx="${CX + dx}" cy="${CY + dy}" r="2.4"/>`).join('') + `</g>`;
        break;
      case 'noseBridge':
        s += `<path d="M${CX},${CY - ry + 8} q-14,60 0,100 q14,-40 0,-100Z" fill="url(#${u('fur2')})" opacity="0.8"/>`;
        break;
      case 'scar':
        s += `<path d="M${CX + 46},${CY - 62} l10,34 M${CX + 44},${CY - 50} l14,-4 M${CX + 50},${CY - 36} l12,-4" stroke="${shade(c.fur2, -10)}" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.8"/>`;
        break;
    }
  }
  return s;
}

function muzzleAndNose(c, u, emo) {
  const ry = c.headRy;
  let s = '';
  const my = CY + 36; // muzzle centre y
  const wrinkle = emo.wrinkle;
  switch (c.muzzle) {
    case 'pointed':
      s += `<path d="M${CX - 52},${my - 8} Q${CX},${my - 26} ${CX + 52},${my - 8} Q${CX + 44},${my + 56} ${CX},${my + 62} Q${CX - 44},${my + 56} ${CX - 52},${my - 8}Z" fill="url(#${u('fur2')})" filter="url(#${u('sh3')})"/>`;
      break;
    case 'long':
      s += `<path d="M${CX - 50},${my - 14} Q${CX},${my - 34} ${CX + 50},${my - 14} Q${CX + 48},${my + 60} ${CX},${my + 68} Q${CX - 48},${my + 60} ${CX - 50},${my - 14}Z" fill="url(#${u('fur2')})" filter="url(#${u('sh3')})"/>`;
      break;
    case 'broad':
      s += `<ellipse cx="${CX}" cy="${my + 14}" rx="58" ry="42" fill="url(#${u('fur2')})" filter="url(#${u('sh3')})"/>`;
      break;
    case 'small':
      s += `<ellipse cx="${CX}" cy="${my + 18}" rx="40" ry="30" fill="url(#${u('fur2')})" filter="url(#${u('sh3')})"/>`;
      break;
    case 'wide':
      s += `<path d="M${CX - 84},${my - 4} Q${CX},${my + 4} ${CX + 84},${my - 4} Q${CX + 70},${my + 52} ${CX},${my + 56} Q${CX - 70},${my + 52} ${CX - 84},${my - 4}Z" fill="url(#${u('fur2')})" opacity="0.9"/>`;
      break;
    case 'snout':
      s += `<ellipse cx="${CX}" cy="${my + 16}" rx="60" ry="44" fill="url(#${u('fur2')})" filter="url(#${u('sh3')})"/>`;
      break;
    case 'owl':
      break;
  }
  if (wrinkle) {
    s += `<g stroke="${shade(c.fur, -70)}" stroke-width="2.5" fill="none" opacity="0.6" stroke-linecap="round"><path d="M${CX - 14},${my - 24} q6,6 0,12"/><path d="M${CX + 14},${my - 24} q-6,6 0,12"/><path d="M${CX},${my - 28} q-2,6 0,10"/></g>`;
  }
  // nose
  const ny = c.muzzle === 'broad' || c.muzzle === 'snout' ? my - 2 : my - 8;
  switch (c.nose) {
    case 'dog':
      s += `<path d="M${CX - 16},${ny - 6} Q${CX},${ny - 14} ${CX + 16},${ny - 6} Q${CX + 12},${ny + 12} ${CX},${ny + 16} Q${CX - 12},${ny + 12} ${CX - 16},${ny - 6}Z" fill="url(#${u('nose')})" filter="url(#${u('sh3')})"/>
            <ellipse cx="${CX - 6}" cy="${ny - 4}" rx="4" ry="2.5" fill="#fff" opacity="0.5"/>
            <path d="M${CX},${ny + 14} v12" stroke="${c.dark}" stroke-width="2.5" opacity="0.6"/>`;
      break;
    case 'bear':
      s += `<path d="M${CX - 24},${ny - 10} Q${CX},${ny - 22} ${CX + 24},${ny - 10} Q${CX + 18},${ny + 14} ${CX},${ny + 20} Q${CX - 18},${ny + 14} ${CX - 24},${ny - 10}Z" fill="url(#${u('nose')})" filter="url(#${u('sh3')})"/>
            <ellipse cx="${CX - 9}" cy="${ny - 8}" rx="6" ry="3.5" fill="#fff" opacity="0.45"/>
            <path d="M${CX},${ny + 18} v14" stroke="${c.dark}" stroke-width="2.5" opacity="0.6"/>`;
      break;
    case 'rabbit':
      s += `<path d="M${CX - 9},${ny + 4} Q${CX},${ny - 2} ${CX + 9},${ny + 4} L${CX},${ny + 12}Z" fill="#d98a8a"/>
            <path d="M${CX},${ny + 12} v10 M${CX},${ny + 22} q-10,8 -18,4 M${CX},${ny + 22} q10,8 18,4" stroke="${c.dark}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.7"/>`;
      break;
    case 'cat':
      s += `<path d="M${CX - 10},${ny + 2} Q${CX},${ny - 4} ${CX + 10},${ny + 2} L${CX},${ny + 11}Z" fill="#d97d7d"/>
            <path d="M${CX},${ny + 11} v8 M${CX},${ny + 19} q-9,8 -16,3 M${CX},${ny + 19} q9,8 16,3" stroke="${c.dark}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.7"/>`;
      break;
    case 'deer':
      s += `<path d="M${CX - 18},${ny - 2} Q${CX},${ny - 12} ${CX + 18},${ny - 2} Q${CX + 14},${ny + 16} ${CX},${ny + 20} Q${CX - 14},${ny + 16} ${CX - 18},${ny - 2}Z" fill="url(#${u('nose')})" filter="url(#${u('sh3')})"/>
            <ellipse cx="${CX - 7}" cy="${ny - 1}" rx="5" ry="2.5" fill="#fff" opacity="0.5"/>`;
      break;
    case 'pig':
      s += `<ellipse cx="${CX}" cy="${ny + 10}" rx="34" ry="24" fill="${shade(c.fur, -30)}" filter="url(#${u('sh3')})"/>
            <ellipse cx="${CX}" cy="${ny + 8}" rx="30" ry="20" fill="${mix(c.fur, '#ffffff', 0.15)}"/>
            <ellipse cx="${CX - 11}" cy="${ny + 10}" rx="6" ry="8" fill="${shade(c.fur, -80)}"/>
            <ellipse cx="${CX + 11}" cy="${ny + 10}" rx="6" ry="8" fill="${shade(c.fur, -80)}"/>`;
      break;
    case 'beak':
      s += `<path d="M${CX - 14},${ny - 10} Q${CX},${ny - 20} ${CX + 14},${ny - 10} L${CX},${ny + 30}Z" fill="${shade(c.fur, -40)}" filter="url(#${u('sh3')})"/>
            <path d="M${CX - 8},${ny - 8} Q${CX},${ny - 14} ${CX + 4},${ny - 8} L${CX},${ny + 6}Z" fill="#fff" opacity="0.25"/>`;
      break;
    case 'frog':
      s += `<circle cx="${CX - 14}" cy="${ny - 4}" r="3" fill="${c.dark}" opacity="0.6"/><circle cx="${CX + 14}" cy="${ny - 4}" r="3" fill="${c.dark}" opacity="0.6"/>`;
      break;
  }
  return s;
}

function eyes(c, u, emo) {
  const isFrog = c.ears === 'frog';
  const ex = isFrog ? 62 : c.ears === 'owl' ? 40 : 38;
  const ey = isFrog ? CY - c.headRy * 0.72 + 40 : CY - 12;
  const baseR = c.headRx * (isFrog ? 0.21 : c.ears === 'owl' ? 0.26 : 0.235);
  const open = emo.open;
  const sharp = c.eyeShape === 'sharp', almond = c.eyeShape === 'almond';
  let s = '';
  const [gx, gy] = emo.gaze;
  const pale = emo.pale;
  const whiteCol = pale ? '#eef2ff' : '#fbfaf6';
  for (const sx of [-1, 1]) {
    const x = CX + sx * ex, y = ey;
    const rx = baseR * (sharp ? 1.05 : 1);
    const ry = Math.max(2.5, baseR * open * (almond ? 0.9 : 1.05) * (isFrog ? 1.1 : 1));
    const cid = u(`eye${sx > 0 ? 'R' : 'L'}`);
    // eye shape path: almond or sharp use skewed path; round is ellipse
    let shapePath;
    if (sharp) {
      shapePath = `M${x - rx},${y + ry * 0.2} Q${x - rx * 0.4},${y - ry * 1.15} ${x + rx * 0.9},${y - ry * 0.95} Q${x + rx * 1.05},${y - ry * 0.2} ${x + rx * 0.8},${y + ry * 0.6} Q${x},${y + ry * 1.1} ${x - rx},${y + ry * 0.2}Z`;
      if (sx < 0) shapePath = `M${x + rx},${y + ry * 0.2} Q${x + rx * 0.4},${y - ry * 1.15} ${x - rx * 0.9},${y - ry * 0.95} Q${x - rx * 1.05},${y - ry * 0.2} ${x - rx * 0.8},${y + ry * 0.6} Q${x},${y + ry * 1.1} ${x + rx},${y + ry * 0.2}Z`;
    } else if (almond) {
      shapePath = `M${x - rx},${y + ry * 0.1} Q${x - rx * 0.5},${y - ry * 1.2} ${x + sx * rx * 0.1},${y - ry * 1.05} Q${x + rx * 0.7},${y - ry * 0.9} ${x + rx},${y + ry * 0.05} Q${x + rx * 0.5},${y + ry * 1.1} ${x},${y + ry * 1.05} Q${x - rx * 0.5},${y + ry * 1.1} ${x - rx},${y + ry * 0.1}Z`;
    } else {
      shapePath = `M${x - rx},${y} A${rx},${ry} 0 1 1 ${x + rx},${y} A${rx},${ry} 0 1 1 ${x - rx},${y}Z`;
    }
    const irisR = baseR * 0.66 * c.irisScale;
    const pupilR = irisR * 0.5 * emo.pupil;
    const px = x + gx + sx * 1, py = y + gy + 1;
    if (!emo.squint) s += `<g class="eye">
      <clipPath id="${cid}"><path d="${shapePath}"/></clipPath>
      <path d="${shapePath}" fill="${whiteCol}" filter="url(#${u('sh3')})"/>
      <g clip-path="url(#${cid})">
        <circle cx="${px}" cy="${py}" r="${irisR}" fill="url(#${u('iris')})"/>
        <circle cx="${px}" cy="${py}" r="${irisR}" fill="none" stroke="${shade(c.eyeColor, -80)}" stroke-width="1.5" opacity="0.6"/>
        <circle cx="${px}" cy="${py}" r="${pupilR}" fill="#120c0a"/>
        ${emo.hearts ? `<path d="M${px},${py + pupilR * 0.9} C${px - pupilR * 1.6},${py - pupilR * 0.6} ${px - pupilR * 0.4},${py - pupilR * 1.8} ${px},${py - pupilR * 0.5} C${px + pupilR * 0.4},${py - pupilR * 1.8} ${px + pupilR * 1.6},${py - pupilR * 0.6} ${px},${py + pupilR * 0.9}Z" fill="#e8476b" opacity="0.9"/>` : ''}
        <circle cx="${px - irisR * 0.35}" cy="${py - irisR * 0.4}" r="${irisR * 0.28}" fill="#fff" opacity="0.9"/>
        <circle cx="${px + irisR * 0.3}" cy="${py + irisR * 0.35}" r="${irisR * 0.12}" fill="#fff" opacity="0.6"/>
        <!-- upper shadow from lid -->
        <path d="${shapePath}" fill="url(#${u('lidShade')})" opacity="0.35"/>
        <!-- lid -->
        ${emo.lid > 0 ? `<rect x="${x - rx - 4}" y="${y - ry - 6}" width="${rx * 2 + 8}" height="${ry * 2 * emo.lid + 6}" fill="url(#${u('fur')})" />` : ''}
      </g>
      <path d="${shapePath}" fill="none" stroke="${c.dark}" stroke-width="${sharp || almond ? 2.4 : 1.8}" opacity="0.85"/>
      ${c.eyeShape !== 'round' || c.ears === 'cat' ? `<path d="M${x + sx * rx * 0.9},${y - ry * 0.9} q${sx * 10},-4 ${sx * 14},-1" stroke="${c.dark}" stroke-width="2.6" stroke-linecap="round" fill="none"/>` : ''}
    </g>`;
    if (emo.squint) {
      // closed laughing eye: replace with happy arc drawn over
      s += `<path d="M${x - rx},${y + 2} Q${x},${y - ry * 2.2 - 10} ${x + rx},${y + 2}" stroke="${c.dark}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    }
  }
  // extra lid gradient def (added inline here for simplicity)
  s = `<defs><linearGradient id="${u('lidShade')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.dark}" stop-opacity="0.6"/><stop offset="0.35" stop-color="${c.dark}" stop-opacity="0"/></linearGradient></defs>` + s;
  return { svg: s, ex, ey, baseR };
}

function brows(c, u, emo, ex, ey) {
  const bw = c.ears === 'owl' ? 34 : 30;
  const by = ey - (c.ears === 'frog' ? 30 : 34);
  let s = '';
  emo.brow.forEach((b, i) => {
    const sx = i === 0 ? -1 : 1;
    const x = CX + sx * ex;
    const col = c.ears === 'owl' ? shade(c.fur, -45) : c.dark;
    s += `<path d="M${x - bw / 2},${by + 4} Q${x},${by - 6} ${x + bw / 2},${by + 2}" transform="translate(0,${b.y}) rotate(${-b.rot},${x},${by})" stroke="${col}" stroke-width="${c.ears === 'owl' ? 9 : 7}" stroke-linecap="round" fill="none" opacity="0.92"/>`;
  });
  return s;
}

function mouth(c, u, emo) {
  const my = CY + (c.muzzle === 'small' ? 70 : c.muzzle === 'owl' ? 68 : c.muzzle === 'wide' ? 72 : c.muzzle === 'snout' ? 82 : 78);
  const red = '#7a2a30', tongue = '#e2797f', teeth = '#fff';
  const lip = c.dark;
  const w = c.muzzle === 'wide' ? 70 : c.muzzle === 'broad' || c.muzzle === 'snout' ? 36 : 30;
  switch (emo.mouth) {
    case 'soft':
      return `<path d="M${CX - w * 0.6},${my - 2} Q${CX},${my + 8} ${CX + w * 0.6},${my - 2}" stroke="${lip}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    case 'smile':
      return `<path d="M${CX - w},${my - 6} Q${CX},${my + 26} ${CX + w},${my - 6} Q${CX},${my + 12} ${CX - w},${my - 6}Z" fill="${red}" stroke="${lip}" stroke-width="3" stroke-linejoin="round"/>
              <path d="M${CX - w * 0.8},${my - 2} Q${CX},${my + 12} ${CX + w * 0.8},${my - 2} L${CX + w * 0.8},${my + 2} Q${CX},${my + 6} ${CX - w * 0.8},${my + 2}Z" fill="${teeth}"/>`;
    case 'laugh':
      return `<path d="M${CX - w * 1.1},${my - 10} Q${CX},${my - 2} ${CX + w * 1.1},${my - 10} Q${CX + w},${my + 44} ${CX},${my + 46} Q${CX - w},${my + 44} ${CX - w * 1.1},${my - 10}Z" fill="${red}" stroke="${lip}" stroke-width="3" stroke-linejoin="round"/>
              <path d="M${CX - w * 0.95},${my - 6} Q${CX},${my + 2} ${CX + w * 0.95},${my - 6} L${CX + w * 0.9},${my + 2} Q${CX},${my + 10} ${CX - w * 0.9},${my + 2}Z" fill="${teeth}"/>
              <ellipse cx="${CX}" cy="${my + 36}" rx="${w * 0.6}" ry="12" fill="${tongue}"/>`;
    case 'frown':
      return `<path d="M${CX - w * 0.7},${my + 8} Q${CX},${my - 8} ${CX + w * 0.7},${my + 8}" stroke="${lip}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    case 'wobble':
      return `<path d="M${CX - w * 0.8},${my + 6} q${w * 0.27},-12 ${w * 0.53},0 q${w * 0.27},12 ${w * 0.53},0 q${w * 0.27},-12 ${w * 0.53},0" stroke="${lip}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
              <path d="M${CX - w * 0.6},${my + 8} Q${CX},${my + 24} ${CX + w * 0.6},${my + 8}" fill="${red}" opacity="0.8"/>`;
    case 'grit':
      return `<path d="M${CX - w},${my - 2} Q${CX},${my - 10} ${CX + w},${my - 2} Q${CX},${my + 12} ${CX - w},${my - 2}Z" fill="${teeth}" stroke="${lip}" stroke-width="3" stroke-linejoin="round"/>
              <path d="M${CX - w * 0.5},${my - 6} v12 M${CX},${my - 7} v14 M${CX + w * 0.5},${my - 6} v12 M${CX - w},${my - 2} Q${CX},${my + 1} ${CX + w},${my - 2}" stroke="${lip}" stroke-width="1.6" fill="none" opacity="0.7"/>`;
    case 'shout':
      return `<path d="M${CX - w * 1.05},${my - 14} Q${CX},${my - 24} ${CX + w * 1.05},${my - 14} Q${CX + w * 0.9},${my + 50} ${CX},${my + 54} Q${CX - w * 0.9},${my + 50} ${CX - w * 1.05},${my - 14}Z" fill="${red}" stroke="${lip}" stroke-width="3" stroke-linejoin="round"/>
              <path d="M${CX - w * 0.9},${my - 10} Q${CX},${my - 18} ${CX + w * 0.9},${my - 10} L${CX + w * 0.7},${my - 2} L${CX + w * 0.45},${my + 6} L${CX + w * 0.2},${my - 2} L${CX - w * 0.1},${my + 6} L${CX - w * 0.4},${my - 2} L${CX - w * 0.7},${my + 4}Z" fill="${teeth}"/>
              <path d="M${CX - w * 0.5},${my + 40} Q${CX},${my + 24} ${CX + w * 0.5},${my + 40} Q${CX},${my + 50} ${CX - w * 0.5},${my + 40}Z" fill="${tongue}"/>`;
    case 'gasp':
      return `<path d="M${CX - w * 0.7},${my - 4} Q${CX},${my - 14} ${CX + w * 0.7},${my - 4} Q${CX + w * 0.8},${my + 28} ${CX},${my + 34} Q${CX - w * 0.8},${my + 28} ${CX - w * 0.7},${my - 4}Z" fill="${red}" stroke="${lip}" stroke-width="3" stroke-linejoin="round"/>
              <path d="M${CX - w * 0.6},${my - 1} Q${CX},${my - 9} ${CX + w * 0.6},${my - 1} L${CX + w * 0.55},${my + 5} Q${CX},${my + 1} ${CX - w * 0.55},${my + 5}Z" fill="${teeth}"/>`;
    case 'o':
      return `<ellipse cx="${CX}" cy="${my + 8}" rx="${w * 0.45}" ry="${w * 0.55}" fill="${red}" stroke="${lip}" stroke-width="3"/>
              <ellipse cx="${CX}" cy="${my + 18}" rx="${w * 0.3}" ry="${w * 0.2}" fill="${tongue}" opacity="0.9"/>`;
    case 'yuck':
      return `<path d="M${CX - w * 0.9},${my - 2} q${w * 0.3},10 ${w * 0.6},0 q${w * 0.3},-10 ${w * 0.6},0 q${w * 0.3},10 ${w * 0.6},0" stroke="${lip}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
              <path d="M${CX - 12},${my + 2} Q${CX - 16},${my + 30} ${CX},${my + 34} Q${CX + 16},${my + 30} ${CX + 12},${my + 2}Z" fill="${tongue}" stroke="${lip}" stroke-width="2.5"/>
              <path d="M${CX},${my + 8} v18" stroke="${shade(tongue, -60)}" stroke-width="2" opacity="0.6"/>`;
    case 'dreamy':
      return `<path d="M${CX - w * 0.7},${my - 2} Q${CX},${my + 16} ${CX + w * 0.7},${my - 2}" stroke="${lip}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    case 'pout':
      return `<path d="M${CX - w * 0.35},${my + 4} Q${CX},${my - 2} ${CX + w * 0.35},${my + 4}" stroke="${lip}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
              <ellipse cx="${CX}" cy="${my + 9}" rx="${w * 0.3}" ry="4" fill="${lip}" opacity="0.5"/>`;
    case 'skew':
      return `<path d="M${CX - w * 0.6},${my + 6} Q${CX - w * 0.1},${my - 2} ${CX + w * 0.6},${my + 4}" stroke="${lip}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    case 'smirk':
      return `<path d="M${CX - w * 0.6},${my + 4} Q${CX + w * 0.2},${my + 10} ${CX + w * 0.8},${my - 10}" stroke="${lip}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
              <path d="M${CX + w * 0.5},${my - 2} Q${CX + w * 0.8},${my - 6} ${CX + w * 0.95},${my - 14}" stroke="${lip}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.6"/>`;
    case 'flat':
      return `<path d="M${CX - w * 0.6},${my + 2} L${CX + w * 0.6},${my + 2}" stroke="${lip}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    case 'setgrin':
      return `<path d="M${CX - w * 0.9},${my - 2} Q${CX},${my + 18} ${CX + w * 0.9},${my - 8} Q${CX},${my + 6} ${CX - w * 0.9},${my - 2}Z" fill="${teeth}" stroke="${lip}" stroke-width="3" stroke-linejoin="round"/>
              <path d="M${CX - w * 0.4},${my + 2} v6 M${CX},${my + 3} v7 M${CX + w * 0.4},${my + 1} v6" stroke="${lip}" stroke-width="1.5" opacity="0.6"/>`;
  }
  return '';
}

function accessory(c, u, emo, where) {
  const rx = c.headRx, ry = c.headRy;
  const top = CY - ry;
  switch (c.accessory) {
    case 'spectacles':
      if (where !== 'face') return '';
      return `<g stroke="${shade(c.accent, 20)}" stroke-width="4" fill="none" filter="url(#${u('sh3')})">
        <circle cx="${CX - 40}" cy="${CY - 12}" r="30"/><circle cx="${CX + 40}" cy="${CY - 12}" r="30"/>
        <path d="M${CX - 10},${CY - 14} q10,-6 20,0"/>
        <path d="M${CX - 70},${CY - 16} l-22,-10 M${CX + 70},${CY - 16} l22,-10"/>
        </g><g fill="#fff" opacity="0.18"><circle cx="${CX - 40}" cy="${CY - 12}" r="28"/><circle cx="${CX + 40}" cy="${CY - 12}" r="28"/></g>`;
    case 'goggles':
      if (where !== 'head') return '';
      return `<g transform="translate(0,${top + 22})" filter="url(#${u('sh1')})">
        <path d="M${CX - rx * 0.9},10 Q${CX},-16 ${CX + rx * 0.9},10" stroke="${shade(c.dark, 20)}" stroke-width="12" fill="none"/>
        <g fill="${shade(c.dark, 30)}" stroke="${shade(c.dark, 60)}" stroke-width="3">
          <rect x="${CX - 60}" y="-18" width="52" height="38" rx="14"/><rect x="${CX + 8}" y="-18" width="52" height="38" rx="14"/></g>
        <g fill="#8fd3ff" opacity="0.85"><rect x="${CX - 54}" y="-12" width="40" height="26" rx="10"/><rect x="${CX + 14}" y="-12" width="40" height="26" rx="10"/></g>
        <g fill="#fff" opacity="0.5"><rect x="${CX - 50}" y="-9" width="14" height="6" rx="3"/><rect x="${CX + 18}" y="-9" width="14" height="6" rx="3"/></g>
      </g>`;
    case 'beanie':
      if (where !== 'head') return '';
      return `<g filter="url(#${u('sh1')})">
        <path d="M${CX - rx * 0.98},${top + 36} Q${CX - rx},${top - 30} ${CX},${top - 44} Q${CX + rx},${top - 30} ${CX + rx * 0.98},${top + 36} Q${CX},${top + 10} ${CX - rx * 0.98},${top + 36}Z" fill="url(#${u('outfit')})"/>
        <path d="M${CX - rx * 1.02},${top + 44} Q${CX},${top + 14} ${CX + rx * 1.02},${top + 44} L${CX + rx * 0.98},${top + 24} Q${CX},${top - 4} ${CX - rx * 0.98},${top + 24}Z" fill="${shade(c.outfit, -30)}"/>
        <g stroke="${shade(c.outfit, -55)}" stroke-width="2" opacity="0.4">` + [-60, -40, -20, 0, 20, 40, 60].map((dx) => `<path d="M${CX + dx},${top + 10} q${dx / 10},-30 ${dx / 8},-40"/>`).join('') + `</g>
        <circle cx="${CX}" cy="${top - 44}" r="12" fill="${c.fur2}"/>
      </g>`;
    case 'beret':
      if (where !== 'head') return '';
      return `<g transform="rotate(-8,${CX},${top})" filter="url(#${u('sh1')})">
        <path d="M${CX - rx * 0.95},${top + 30} Q${CX - rx * 1.1},${top - 36} ${CX + 10},${top - 42} Q${CX + rx * 1.1},${top - 30} ${CX + rx * 0.9},${top + 26} Q${CX},${top + 4} ${CX - rx * 0.95},${top + 30}Z" fill="url(#${u('outfit')})"/>
        <path d="M${CX - rx * 0.95},${top + 30} Q${CX},${top + 4} ${CX + rx * 0.9},${top + 26} Q${CX},${top + 14} ${CX - rx * 0.95},${top + 30}Z" fill="${shade(c.outfit, -40)}"/>
        <circle cx="${CX + 14}" cy="${top - 40}" r="5" fill="${shade(c.outfit, -30)}"/>
      </g>`;
    case 'flower':
      if (where !== 'head') return '';
      return `<g transform="translate(${CX + rx * 0.72},${CY - ry * 0.6})" filter="url(#${u('sh1')})">` +
        [0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-14" rx="8" ry="14" fill="${mix(c.accent, '#ffffff', 0.2)}" transform="rotate(${a})"/>`).join('') +
        `<circle r="7" fill="#f6d35b"/></g>`;
    case 'scarf':
      if (where !== 'body') return '';
      return `<g filter="url(#${u('sh1')})">
        <path d="M${CX - 92},${CY + ry - 12} Q${CX},${CY + ry + 46} ${CX + 92},${CY + ry - 12} L${CX + 96},${CY + ry + 24} Q${CX},${CY + ry + 76} ${CX - 96},${CY + ry + 24}Z" fill="url(#${u('outfit')})"/>
        <path d="M${CX + 40},${CY + ry + 40} L${CX + 80},${CY + ry + 120} L${CX + 110},${CY + ry + 104} L${CX + 84},${CY + ry + 36}Z" fill="${shade(c.outfit, -20)}"/>
        <g stroke="${shade(c.outfit, -50)}" stroke-width="2" opacity="0.35"><path d="M${CX - 80},${CY + ry + 10} Q${CX},${CY + ry + 60} ${CX + 80},${CY + ry + 10}"/><path d="M${CX - 70},${CY + ry + 24} Q${CX},${CY + ry + 70} ${CX + 70},${CY + ry + 24}"/></g>
      </g>`;
    case 'apron':
      if (where !== 'body') return '';
      return `<g>
        <path d="M${CX - 70},${CY + ry + 60} L${CX - 60},${CY + ry - 20} L${CX + 60},${CY + ry - 20} L${CX + 70},${CY + ry + 60}Z" fill="url(#${u('outfit')})" filter="url(#${u('sh1')})"/>
        <path d="M${CX - 60},${CY + ry - 20} L${CX - 100},${CY + ry + 40} M${CX + 60},${CY + ry - 20} L${CX + 100},${CY + ry + 40}" stroke="${shade(c.outfit, -30)}" stroke-width="10" fill="none"/>
        <g fill="${shade(c.outfit, -60)}" opacity="0.5"><circle cx="${CX - 30}" cy="${CY + ry + 20}" r="2"/><circle cx="${CX + 10}" cy="${CY + ry + 36}" r="2.5"/><circle cx="${CX + 40}" cy="${CY + ry + 12}" r="1.8"/></g>
      </g>`;
    case 'coat':
      if (where !== 'body') return '';
      return `<g filter="url(#${u('sh1')})">
        <path d="M${CX - 120},${CY + ry + 14} L${CX - 60},${CY + ry - 46} L${CX - 10},${CY + ry + 20} L${CX},${CY + ry + 90} L${CX + 10},${CY + ry + 20} L${CX + 60},${CY + ry - 46} L${CX + 120},${CY + ry + 14} Z" fill="url(#${u('outfit')})"/>
        <path d="M${CX - 60},${CY + ry - 46} L${CX - 10},${CY + ry + 20} L${CX - 30},${CY + ry + 60} L${CX - 90},${CY + ry + 10}Z M${CX + 60},${CY + ry - 46} L${CX + 10},${CY + ry + 20} L${CX + 30},${CY + ry + 60} L${CX + 90},${CY + ry + 10}Z" fill="${shade(c.outfit, -36)}"/>
        <circle cx="${CX - 36}" cy="${CY + ry + 70}" r="4" fill="${shade(c.outfit, 60)}"/><circle cx="${CX + 36}" cy="${CY + ry + 70}" r="4" fill="${shade(c.outfit, 60)}"/>
      </g>`;
    case 'bowtie':
      if (where !== 'body') return '';
      return `<g transform="translate(${CX},${CY + ry + 22})" filter="url(#${u('sh1')})">
        <path d="M-34,-16 L0,-2 L-34,16 Z M34,-16 L0,-2 L34,16 Z" fill="url(#${u('outfit')})" stroke="${shade(c.outfit, -50)}" stroke-width="2"/>
        <rect x="-8" y="-11" width="16" height="18" rx="4" fill="${shade(c.outfit, -30)}"/>
        <g fill="${shade(c.outfit, -70)}" opacity="0.6"><circle cx="-20" cy="-4" r="2"/><circle cx="20" cy="4" r="2"/><circle cx="-24" cy="8" r="1.6"/><circle cx="24" cy="-8" r="1.6"/></g>
      </g>`;
    case 'suspenders':
      if (where !== 'body') return '';
      return `<g filter="url(#${u('sh1')})">
        <path d="M${CX - 50},${CY + ry - 24} L${CX - 60},${H + 10} M${CX + 50},${CY + ry - 24} L${CX + 60},${H + 10}" stroke="url(#${u('outfit')})" stroke-width="18" fill="none"/>
        <circle cx="${CX - 56}" cy="${CY + ry + 60}" r="5" fill="#c9a24a"/><circle cx="${CX + 56}" cy="${CY + ry + 60}" r="5" fill="#c9a24a"/>
      </g>`;
  }
  return '';
}

function body(c, u) {
  const ry = c.headRy;
  const shirt = c.accessory === 'apron' || c.accessory === 'suspenders' ? '#f3ecdf' : c.accessory === 'coat' ? shade(c.outfit, -10) : c.accessory === 'bowtie' ? '#f6f1e6' : mix(c.accent, '#ffffff', 0.12);
  // shoulders + neck
  return `<g>
    <path d="M${CX - 132},${H + 20} C${CX - 132},${CY + ry + 16} ${CX - 70},${CY + ry - 26} ${CX},${CY + ry - 26} C${CX + 70},${CY + ry - 26} ${CX + 132},${CY + ry + 16} ${CX + 132},${H + 20}Z" fill="${shirt}" filter="url(#${u('sh2')})"/>
    <path d="M${CX - 132},${H + 20} C${CX - 132},${CY + ry + 16} ${CX - 70},${CY + ry - 26} ${CX},${CY + ry - 26} C${CX + 70},${CY + ry - 26} ${CX + 132},${CY + ry + 16} ${CX + 132},${H + 20}Z" fill="url(#${u('rim')})" opacity="0.5"/>
    <path d="M${CX - 46},${CY + ry - 30} Q${CX},${CY + ry + 30} ${CX + 46},${CY + ry - 30}" fill="url(#${u('fur')})"/>
  </g>`;
}

function hands(c, u, emo) {
  if (!emo.hands) return '';
  const paw = (x, y, rot = 0, scale = 1) => `<g transform="translate(${x},${y}) rotate(${rot}) scale(${scale})" filter="url(#${u('sh1')})">
    <ellipse rx="26" ry="30" fill="url(#${u('fur')})"/>
    <g fill="${shade(c.fur, 22)}"><circle cx="-14" cy="-20" r="8"/><circle cx="0" cy="-26" r="8"/><circle cx="14" cy="-20" r="8"/><circle cx="24" cy="-4" r="7"/></g>
    <g fill="${shade(c.fur, -12)}" opacity="0.5"><ellipse cx="0" cy="4" rx="12" ry="9"/></g>
  </g>`;
  const fist = (x, y, rot = 0) => `<g transform="translate(${x},${y}) rotate(${rot})" filter="url(#${u('sh1')})">
    <rect x="-24" y="-26" width="48" height="52" rx="18" fill="url(#${u('fur')})"/>
    <g stroke="${shade(c.fur, -45)}" stroke-width="2.5" fill="none" opacity="0.6"><path d="M-14,-10 q6,-6 12,0 M-2,-10 q6,-6 12,0 M-8,4 q6,-6 12,0"/></g>
  </g>`;
  const ry = c.headRy, rx = c.headRx;
  switch (emo.hands) {
    case 'cheeks': return paw(CX - rx * 0.78, CY + 40, 14, 0.95) + paw(CX + rx * 0.78, CY + 40, -14, 0.95);
    case 'chin': return paw(CX + 36, CY + ry + 2, -30, 1);
    case 'clasp': return paw(CX - 18, CY + ry + 48, 12, 0.9) + paw(CX + 18, CY + ry + 48, -12, 0.9);
    case 'guard': return paw(CX - rx - 24, CY + 30, -20, 1) + paw(CX + rx + 24, CY + 30, 20, 1);
    case 'fist': return fist(CX + rx + 30, CY + 20, 12);
    case 'fists': return fist(CX - rx - 30, CY + 40, -14) + fist(CX + rx + 30, CY + 40, 14);
  }
  return '';
}

function effects(c, u, emo, ex, ey, baseR) {
  let s = '';
  const rx = c.headRx, ry = c.headRy;
  if (emo.blush) {
    s += `<g opacity="${0.55 * emo.blush}" filter="url(#${u('soft')})"><ellipse cx="${CX - ex - 8}" cy="${ey + 38}" rx="26" ry="12" fill="#f06a7a"/><ellipse cx="${CX + ex + 8}" cy="${ey + 38}" rx="26" ry="12" fill="#f06a7a"/></g>`;
    if (emo.blush >= 0.9) s += `<g stroke="#c84a5a" stroke-width="2" opacity="0.5"><path d="M${CX - ex - 20},${ey + 32} l6,10 M${CX - ex - 10},${ey + 30} l6,10 M${CX - ex},${ey + 32} l6,10 M${CX + ex + 20},${ey + 32} l-6,10 M${CX + ex + 10},${ey + 30} l-6,10 M${CX + ex},${ey + 32} l-6,10"/></g>`;
  }
  if (emo.blushAngry) s += `<g opacity="0.5" filter="url(#${u('soft')})"><ellipse cx="${CX}" cy="${CY}" rx="${rx * 0.9}" ry="${ry * 0.6}" fill="#e23b3b"/></g>`;
  if (emo.green) s += `<g opacity="0.35" filter="url(#${u('soft')})"><ellipse cx="${CX}" cy="${CY - 10}" rx="${rx * 0.7}" ry="${ry * 0.5}" fill="#6fcf7a"/></g>`;
  if (emo.pale) s += `<g opacity="0.3" filter="url(#${u('soft')})"><ellipse cx="${CX}" cy="${CY - 30}" rx="${rx * 0.8}" ry="${ry * 0.5}" fill="#8fa7e8"/></g>
    <g stroke="#3d4f8a" stroke-width="2.5" opacity="0.5" stroke-linecap="round">` + [-40, -24, -8, 8, 24, 40].map((dx) => `<path d="M${CX + dx},${CY - ry + 10} v${22 + Math.abs(dx) / 4}"/>`).join('') + `</g>`;
  if (emo.tears) {
    for (const sx of [-1, 1]) {
      const x = CX + sx * ex, y = ey + baseR * 0.8;
      s += `<g fill="#7fc4ff" stroke="#3d8fd6" stroke-width="1.5" opacity="0.9">
        <path d="M${x - 5},${y + 4} Q${x},${y + 48} ${x + 5},${y + 4} Q${x},${y - 2} ${x - 5},${y + 4}Z"/>
        <path d="M${x + sx * 12 - 3},${y + 20} Q${x + sx * 12},${y + 42} ${x + sx * 12 + 3},${y + 20} Q${x + sx * 12},${y + 14} ${x + sx * 12 - 3},${y + 20}Z" opacity="0.8"/>
        <path d="M${x},${y + 36} q${sx * 4},26 ${sx * 6},60" stroke="#7fc4ff" stroke-width="4" fill="none" opacity="0.6" stroke-linecap="round"/>
      </g>`;
    }
  }
  if (emo.tearsJoy) {
    for (const sx of [-1, 1]) {
      const x = CX + sx * (ex + baseR), y = ey + 6;
      s += `<path d="M${x - 4},${y} Q${x + sx * 2},${y + 22} ${x + 4},${y} Q${x},${y - 6} ${x - 4},${y}Z" fill="#7fc4ff" stroke="#3d8fd6" stroke-width="1.5" opacity="0.9"/>`;
    }
  }
  if (emo.sweat) {
    const x = CX + rx * 0.72, y = CY - ry * 0.74;
    s += `<g fill="#7fc4ff" stroke="#3d8fd6" stroke-width="1.5"><path d="M${x - 7},${y + 10} Q${x},${y - 18} ${x + 7},${y + 10} Q${x},${y + 22} ${x - 7},${y + 10}Z"/><path d="M${x + 16},${y + 24} Q${x + 20},${y + 6} ${x + 24},${y + 24} Q${x + 20},${y + 32} ${x + 16},${y + 24}Z" opacity="0.8"/></g>
      <ellipse cx="${x - 2}" cy="${y + 4}" rx="2" ry="4" fill="#fff" opacity="0.7"/>`;
  }
  if (emo.vein) {
    const x = CX - rx * 0.5, y = CY - ry * 0.58;
    s += `<g stroke="#b3202a" stroke-width="4" stroke-linecap="round" fill="none"><path d="M${x - 12},${y} h24 M${x},${y - 12} v24 M${x + 14},${y + 10} h16 M${x + 22},${y + 2} v16"/></g>`;
  }
  if (emo.steam) {
    for (const sx of [-1, 1]) {
      const x = CX + sx * (rx + 10), y = CY - ry * 0.3;
      s += `<g fill="#fff" opacity="0.8" filter="url(#${u('soft2')})"><circle cx="${x}" cy="${y}" r="12"/><circle cx="${x + sx * 14}" cy="${y - 14}" r="9"/><circle cx="${x + sx * 24}" cy="${y - 30}" r="6"/></g>`;
    }
  }
  if (emo.hearts) {
    const heart = (x, y, sc, op) => `<path transform="translate(${x},${y}) scale(${sc})" d="M0,10 C-14,-4 -8,-16 0,-8 C8,-16 14,-4 0,10Z" fill="#e8476b" opacity="${op}" filter="url(#${u('sh3')})"/>`;
    s += heart(CX + rx + 10, CY - ry * 0.6, 1.6, 0.95) + heart(CX + rx + 44, CY - ry * 0.95, 1.0, 0.8) + heart(CX - rx - 18, CY - ry * 0.8, 1.2, 0.85) + heart(CX + rx - 10, CY - ry - 20, 0.8, 0.7);
  }
  if (emo.question) {
    s += `<text x="${CX + rx + 22}" y="${CY - ry * 0.7}" font-family="Baloo 2, Arial Rounded MT Bold, Arial, sans-serif" font-weight="800" font-size="64" fill="${c.accent}" stroke="#fff" stroke-width="4" paint-order="stroke" transform="rotate(12,${CX + rx + 22},${CY - ry * 0.7})">?</text>`;
  }
  if (emo.exclaim) {
    s += `<text x="${CX + rx + 16}" y="${CY - ry * 0.6}" font-family="Baloo 2, Arial Rounded MT Bold, Arial, sans-serif" font-weight="800" font-size="72" fill="#f5c542" stroke="#fff" stroke-width="4" paint-order="stroke" transform="rotate(-8,${CX + rx + 16},${CY - ry * 0.6})">!</text>
      <g stroke="${c.dark}" stroke-width="3" stroke-linecap="round" opacity="0.6">` + [-150, -120, -90, -60, -30].map((a) => { const r = (a * Math.PI) / 180; const x1 = CX + Math.cos(r) * (rx + 22), y1 = CY - 20 + Math.sin(r) * (ry + 26); return `<path d="M${x1},${y1} l${Math.cos(r) * 14},${Math.sin(r) * 14}"/>`; }).join('') + `</g>`;
  }
  if (emo.sparkle) {
    const star = (x, y, sc) => `<path transform="translate(${x},${y}) scale(${sc})" d="M0,-12 Q2,-2 12,0 Q2,2 0,12 Q-2,2 -12,0 Q-2,-2 0,-12Z" fill="#ffe27a" stroke="#f0b429" stroke-width="1"/>`;
    s += star(CX - rx - 20, CY - ry * 0.5, 1) + star(CX + rx + 26, CY - ry * 0.9, 0.8) + star(CX + rx + 8, CY - ry - 24, 0.6);
  }
  if (emo.glint) {
    s += `<path transform="translate(${CX + ex + 10},${ey - 18})" d="M0,-10 Q1,-1 10,0 Q1,1 0,10 Q-1,1 -10,0 Q-1,-1 0,-10Z" fill="#fff" opacity="0.95"/>`;
  }
  if (emo.zzz) {
    s += `<text x="${CX + rx + 10}" y="${CY - ry * 0.5}" font-family="Baloo 2, Arial Rounded MT Bold, Arial, sans-serif" font-weight="800" font-size="30" fill="${c.accent}" opacity="0.7">z</text><text x="${CX + rx + 30}" y="${CY - ry * 0.8}" font-family="Baloo 2, Arial Rounded MT Bold, Arial, sans-serif" font-weight="800" font-size="40" fill="${c.accent}" opacity="0.6">z</text>`;
  }
  if (emo.shake) {
    s += `<g stroke="${c.dark}" stroke-width="2.5" stroke-linecap="round" opacity="0.45"><path d="M${CX - rx - 30},${CY} q-6,10 0,20 M${CX - rx - 40},${CY - 20} q-6,10 0,20 M${CX + rx + 30},${CY} q6,10 0,20 M${CX + rx + 40},${CY - 20} q6,10 0,20"/></g>`;
  }
  return s;
}

// Assemble one portrait. layers carry data-depth for parallax in the gallery.
export function headOnly(c, emo, uid, { mirror = false, hideFace = false } = {}) {
  const u = (k) => `${uid}-${k}`;
  const e = eyes(c, u, emo);
  const face = hideFace ? '' : `${muzzleAndNose(c, u, emo)}${e.svg}${brows(c, u, emo, e.ex, e.ey)}${mouth(c, u, emo)}${accessory(c, u, emo, 'face')}`;
  let earsSvg = ears(c, u, emo);
  if (hideFace) earsSvg = earsSvg.replace(/fill="url\(#[^"]*-earIn\)"/g, `fill="${shade(c.fur, -22)}"`);
  return `<g transform="${mirror ? `translate(${W},0) scale(-1,1)` : ''}">${defs(c, uid)}
    ${antlers(c, u)}${earsSvg}
    <path d="${headPath(c)}" fill="url(#${u('fur')})" filter="url(#${u('sh2')})"/>
    <g clip-path="url(#${u('clipHead')})">${hideFace ? '' : markings(c, u)}<path d="${headPath(c)}" fill="url(#${u('rim')})" opacity="0.5"/></g>
    ${c.ears === 'frog' ? earsSvg : ''}
    ${face}
    ${accessory(c, u, emo, 'head')}
  </g>`;
}
export { ears, accessory, antlers, shade, mix, W, H, CX, CY };

export function portrait(c, emo, { background = true, uid } = {}) {
  const u = (k) => `${uid || c.id}-${emo.id}-${k}`;
  const uidFull = `${uid || c.id}-${emo.id}`;
  const e = eyes(c, u, emo);
  const tilt = emo.tilt || 0;
  const headTransform = `rotate(${tilt},${CX},${CY + c.headRy})`;
  const bg = background ? `<rect width="${W}" height="${H}" fill="url(#${u('bg')})"/>
    <ellipse cx="${CX}" cy="${CY + 30}" rx="150" ry="170" fill="${mix(c.accent, '#ffffff', 0.55)}" opacity="0.6"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${c.name} the ${c.species}, ${emo.label.toLowerCase()}">
  <title>${c.name} the ${c.species}: ${emo.label}</title>
  ${defs(c, uidFull)}
  <g class="layer" data-depth="0">${bg}</g>
  <g class="layer" data-depth="1">${body(c, u)}${accessory(c, u, emo, 'body')}</g>
  <g class="layer" data-depth="2"><g transform="${headTransform}">${antlers(c, u)}${ears(c, u, emo)}</g></g>
  <g class="layer" data-depth="3"><g transform="${headTransform}">
    <path d="${headPath(c)}" fill="url(#${u('fur')})" filter="url(#${u('sh2')})"/>
    <g clip-path="url(#${u('clipHead')})">${markings(c, u)}
      <path d="${headPath(c)}" fill="url(#${u('rim')})" opacity="0.5"/>
    </g>
    ${c.ears === 'frog' ? ears(c, u, emo) : ''}
  </g></g>
  <g class="layer" data-depth="4"><g transform="${headTransform}">${muzzleAndNose(c, u, emo)}${effects(c, u, emo, e.ex, e.ey, e.baseR)}</g></g>
  <g class="layer" data-depth="5"><g transform="${headTransform}">${e.svg}${brows(c, u, emo, e.ex, e.ey)}${mouth(c, u, emo)}${accessory(c, u, emo, 'face')}</g></g>
  <g class="layer" data-depth="6"><g transform="${headTransform}">${accessory(c, u, emo, 'head')}</g></g>
  <g class="layer" data-depth="7">${hands(c, u, emo)}</g>
</svg>`;
}

// ---------- expression sheet (grid) ----------
function sheet(c) {
  const cols = 4, cell = 300, pad = 20, labelH = 40;
  const rows = Math.ceil(EMOTIONS.length / cols);
  const sw = cols * cell + pad * (cols + 1), shh = rows * (cell * (H / W) + labelH) + pad * (rows + 1) + 90;
  let inner = '';
  EMOTIONS.forEach((emo, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = pad + col * (cell + pad), y = 90 + pad + row * (cell * (H / W) + labelH + pad);
    const svg = portrait(c, emo, { uid: `${c.id}-sheet` }).replace(/<svg[^>]*>/, '').replace('</svg>', '');
    inner += `<g transform="translate(${x},${y})"><rect width="${cell}" height="${cell * (H / W)}" rx="18" fill="#fff"/><svg x="0" y="0" width="${cell}" height="${cell * (H / W)}" viewBox="0 0 ${W} ${H}">${svg}</svg>
      <text x="${cell / 2}" y="${cell * (H / W) + 28}" text-anchor="middle" font-family="Baloo 2, Arial Rounded MT Bold, Arial, sans-serif" font-weight="700" font-size="22" fill="#2b2a33">${emo.label}</text></g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sw} ${shh}" width="${sw}" height="${shh}">
  <rect width="${sw}" height="${shh}" fill="#efe9dd"/>
  <text x="${pad}" y="52" font-family="Baloo 2, Arial Rounded MT Bold, Arial, sans-serif" font-weight="800" font-size="40" fill="#2b2a33">${c.name} · ${c.species}</text>
  <text x="${pad}" y="78" font-family="Nunito, Arial, sans-serif" font-size="18" fill="#5b586a">Expression sheet · 16 human reactions · 2.5D layered rig</text>
  ${inner}</svg>`;
}

// ---------- character bible ----------
function bible() {
  let md = `# The Cast\n\nTen animal characters who are the people of this animation. Each is built on the same 2.5D layered rig (background, body, ears, head, muzzle, face, headwear, hands) so they cut together in one world, and each carries the full set of sixteen human reactions.\n\n`;
  md += `## Style rules\n\n- **2.5D paper-depth look.** Every portrait is eight stacked layers with drop shadows between them. In the gallery the layers parallax on mouse move. In production, keep the same layer order so rigs are interchangeable.\n- **Cartoon-realistic proportions.** Big expressive eyes with gradient irises and two catchlights, real species anatomy (a fox muzzle is a fox muzzle), soft gradient fur with a rim light from top left.\n- **Human reactions, animal bodies.** Emotions are shown the way people show them: brows, lids, pupil size, mouth shape, blush, sweat, tears, hands. Species traits (ear droop, tail, etc.) support but never replace the human read.\n- **Palette.** Each character owns one accent colour that appears in their outfit and nowhere else in the cast. Fur colours are desaturated so the accents pop.\n\n`;
  md += `## The sixteen reactions\n\n| Reaction | How it reads |\n|---|---|\n` + EMOTIONS.map((e) => `| ${e.label} | ${e.note} |`).join('\n') + '\n\n';
  for (const c of CAST) {
    md += `## ${c.name} the ${c.species}\n\n`;
    md += `![${c.name} neutral](./${c.id}/neutral.svg)\n\n`;
    md += `- **Age / pronouns:** ${c.age}, ${c.pronouns}\n- **Role:** ${c.role}\n- **Personality:** ${c.personality}\n- **Human habits:** ${c.human}\n- **Flaw:** ${c.flaw}\n- **Wants:** ${c.want}\n- **Needs:** ${c.need}\n- **Voice:** ${c.voice}\n- **Palette:** fur ${c.fur}, light fur ${c.fur2}, dark ${c.dark}, accent ${c.accent}\n- **Files:** [expression sheet](./${c.id}/sheet.svg), [full-body turnaround](./${c.id}/turnaround.svg), one SVG per reaction and per body view in \`characters/${c.id}/\`\n\n![${c.name} turnaround](./${c.id}/turnaround.svg)\n\n`;
  }
  md += `## Full bodies\n\nEvery character also has a four-view turnaround (front, three-quarter, side, back) in a neutral standing pose, drawn with the same head rig scaled onto a chibi body of roughly three heads. Heights are relative to Digby, the tallest: see [lineup.svg](./lineup.svg). Body builds, outfits, tails and feet are set per character in \`tools/build-turnarounds.mjs\`.\n\n![Cast lineup](./lineup.svg)\n\n`;
  md += `## Relationships\n\n- **Alfie and Ambrose** start as rivals (courier vs. the guard who keeps catching him cutting through the mill yard) and become the closest friendship in the show.\n- **Digby** is the town's quiet father figure. Poppy rents his garage; he pretends not to notice when she blows the fuses.\n- **Juniper** taught half the cast at school and still grades their decisions.\n- **Otis and Marlowe** bicker like siblings. Marlowe made his beanie. He will never admit it.\n- **Saffron** is in love with the idea of Ambrose. Ambrose has not noticed. Everyone else has.\n- **Barnaby** reviews Digby's bakery every single week and has never given it fewer than three stars.\n- **Oswin** runs the town meetings nobody attends and the harvest festival everybody does.\n`;
  return md;
}

// ---------- gallery ----------
function gallery(data) {
  const safeJson = JSON.stringify(data).split('</').join('<\\/');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The cast</title>
<meta name="claude:search" content="A character gallery for an animated series: ten cartoon-realistic animal characters built as 2.5D layered portraits. Pick a character, then pick one of sixteen human emotions to see their face change; move the mouse over the portrait to see the paper-cutout depth parallax. Includes each character's role, personality, human habits and voice notes, an expression sheet, full-body turnarounds (front, three-quarter, side, back) and a cast height lineup. Also called a character bible, model sheet or cast lineup.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;700;800&family=Nunito:wght@400;600;700&display=swap" rel="stylesheet">
<style>
:root{
  /* layout: cast strip on top, big stage left with emotion grid right, sheet below. Studio dark slate with warm paper cards. */
  --bg:#1f2430; --panel:#2a3040; --paper:#f4efe6; --ink:#1d1b22; --ink-soft:#5f5b6b; --text:#eae6dd; --muted:#a9a4b4; --accent:#f2a93b; --line:#3b4256;
  --display:'Baloo 2','Arial Rounded MT Bold',Arial,sans-serif; --body:'Nunito',system-ui,sans-serif;
  color-scheme:dark;
}
*{box-sizing:border-box}
html,body{margin:0;background:var(--bg);color:var(--text);font-family:var(--body);line-height:1.5}
a{color:var(--accent)}
header{padding:28px 24px 8px;display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 20px}
h1{font-family:var(--display);font-weight:800;font-size:clamp(28px,4vw,44px);margin:0;letter-spacing:.3px;text-wrap:balance}
header p{margin:0;color:var(--muted);max-width:60ch}
.cast{display:flex;gap:10px;overflow-x:auto;padding:12px 24px 18px;scroll-snap-type:x proximity}
.cast button{flex:0 0 auto;scroll-snap-align:start;background:var(--panel);border:2px solid transparent;border-radius:16px;padding:6px 6px 8px;cursor:pointer;color:var(--text);font-family:var(--display);font-weight:700;font-size:14px;width:96px;display:flex;flex-direction:column;align-items:center;gap:4px;transition:transform .15s,border-color .15s}
.cast button svg{width:80px;height:96px;border-radius:12px;display:block}
.cast button:hover{transform:translateY(-3px)}
.cast button[aria-pressed="true"]{border-color:var(--accent)}
.cast button:focus-visible,.emos button:focus-visible,.view button:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
main{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:24px;padding:0 24px 24px}
@media (max-width:900px){main{grid-template-columns:1fr}}
.stage{background:var(--paper);border-radius:24px;padding:18px;color:var(--ink);box-shadow:0 20px 50px rgba(0,0,0,.35)}
.stage .frame{position:relative;aspect-ratio:400/480;border-radius:18px;overflow:hidden;background:#fff;perspective:900px;touch-action:none}
.stage .frame svg{width:100%;height:100%;display:block}
.stage .frame .layer{transition:transform .08s linear;transform-box:view-box}
.caption{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-top:12px;flex-wrap:wrap}
.caption .who{font-family:var(--display);font-weight:800;font-size:26px}
.caption .emo{font-family:var(--display);font-weight:700;color:var(--ink-soft);font-size:18px}
.hint{color:var(--ink-soft);font-size:13px;margin:4px 0 0}
.side{display:flex;flex-direction:column;gap:18px;min-width:0}
.card{background:var(--panel);border-radius:20px;padding:18px 20px}
.card h2{font-family:var(--display);font-size:18px;margin:0 0 10px;color:var(--accent);font-weight:700;letter-spacing:.3px}
.emos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
@media (max-width:480px){.emos{grid-template-columns:repeat(2,minmax(0,1fr))}}
.emos button{background:#1f2430;border:2px solid var(--line);color:var(--text);border-radius:12px;padding:8px 4px;cursor:pointer;font-family:var(--display);font-weight:700;font-size:14px;transition:border-color .15s,background .15s}
.emos button:hover{border-color:var(--muted)}
.emos button[aria-pressed="true"]{border-color:var(--accent);background:#3a3322}
dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 14px;margin:0}
dt{color:var(--muted);font-weight:600}
dd{margin:0}
.sheet{padding:0 24px 40px}
.sheet h2{font-family:var(--display);font-size:22px;margin:8px 0 12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px}
.grid figure{margin:0;background:var(--paper);border-radius:14px;padding:6px;color:var(--ink);cursor:pointer;border:2px solid transparent}
.grid figure:hover{border-color:var(--accent)}
.grid svg{width:100%;height:auto;display:block;border-radius:10px}
.grid figcaption{font-family:var(--display);font-weight:700;font-size:13px;text-align:center;padding:4px 0 2px}
.turn{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
@media (max-width:700px){.turn{grid-template-columns:repeat(2,minmax(0,1fr))}}
.turn figure{margin:0;background:var(--paper);border-radius:14px;padding:6px;color:var(--ink)}
.turn svg{width:100%;height:auto;display:block}
.turn figcaption{font-family:var(--display);font-weight:700;font-size:14px;text-align:center;padding:4px 0 2px}
.lineup{background:var(--paper);border-radius:14px;padding:8px;overflow-x:auto}
.lineup svg{min-width:1100px;width:100%;height:auto;display:block}
.view{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}
.view button{background:transparent;border:2px solid var(--line);color:var(--text);border-radius:999px;padding:6px 14px;cursor:pointer;font-family:var(--display);font-weight:700}
.view button[aria-pressed="true"]{border-color:var(--accent);color:var(--accent)}
footer{padding:0 24px 40px;color:var(--muted);font-size:14px;max-width:70ch}
@media (prefers-reduced-motion:reduce){.stage .frame .layer{transition:none}.cast button{transition:none}}
</style>
</head>
<body>
<header>
  <h1>The cast</h1>
  <p>Ten animals who are the people of the show. One shared 2.5D rig, sixteen human reactions each. Move over the portrait to see the depth.</p>
</header>
<nav class="cast" id="cast" aria-label="Characters"></nav>
<main>
  <section class="stage">
    <div class="frame" id="frame"></div>
    <div class="caption"><span class="who" id="who"></span><span class="emo" id="emoLabel"></span></div>
    <p class="hint" id="emoNote"></p>
  </section>
  <aside class="side">
    <div class="card"><h2>Reaction</h2><div class="emos" id="emos"></div></div>
    <div class="card" id="bio"></div>
  </aside>
</main>
<section class="sheet" id="turn">
  <h2>Full-body turnaround</h2>
  <div class="turn" id="turnGrid"></div>
</section>
<section class="sheet">
  <div class="view" role="group" aria-label="Sheet view">
    <button id="viewChar" aria-pressed="true">All reactions of this character</button>
    <button id="viewEmo" aria-pressed="false">This reaction across the cast</button>
  </div>
  <h2 id="sheetTitle"></h2>
  <div class="grid" id="grid"></div>
</section>
<section class="sheet" id="lineupWrap"><h2>Cast height lineup</h2><div class="lineup" id="lineup"></div></section>
<footer>Every portrait is eight stacked layers: background, body and collar, ears, head and markings, muzzle and effects, eyes brows and mouth, headwear, hands. The same order is kept for every character so rigs cut together.</footer>
<script id="data" type="application/json">${safeJson}</script>
<script>
(function(){
  const DATA = JSON.parse(document.getElementById('data').textContent);
  const CAST = DATA.cast, EMOS = DATA.emotions, ART = DATA.art; // art[charId][emoId] = svg
  let charId = CAST[0].id, emoId = 'neutral', view = 'char';
  const $ = (id) => document.getElementById(id);

  // cast strip
  const castEl = $('cast');
  CAST.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.id = c.id;
    b.innerHTML = ART[c.id].neutral + '<span>' + c.name.replace('Professor ','Prof. ') + '</span>';
    b.addEventListener('click', () => { charId = c.id; render(); });
    castEl.appendChild(b);
  });
  // emotions grid
  const emosEl = $('emos');
  EMOS.forEach(e => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.id = e.id; b.textContent = e.label;
    b.addEventListener('click', () => { emoId = e.id; render(); });
    emosEl.appendChild(b);
  });
  $('viewChar').addEventListener('click', () => { view = 'char'; render(); });
  $('viewEmo').addEventListener('click', () => { view = 'emo'; render(); });

  function render(){
    const c = CAST.find(x => x.id === charId), e = EMOS.find(x => x.id === emoId);
    castEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === charId)));
    emosEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === emoId)));
    $('frame').innerHTML = ART[charId][emoId];
    $('who').textContent = c.name + ' the ' + c.species;
    $('emoLabel').textContent = e.label;
    $('emoNote').textContent = e.note;
    $('bio').innerHTML = '<h2>' + c.name + '</h2><dl>' +
      ['Age', c.age + ', ' + c.pronouns, 'Role', c.role, 'Personality', c.personality, 'Human habits', c.human, 'Flaw', c.flaw, 'Wants', c.want, 'Needs', c.need, 'Voice', c.voice]
      .map((v,i) => i % 2 ? '<dd>' + v + '</dd>' : '<dt>' + v + '</dt>').join('') + '</dl>';
    const tg = $('turnGrid'); tg.innerHTML = '';
    const body = DATA.body && DATA.body[charId];
    if (body) ['front','three-quarter','side','back'].forEach(v => { const f = document.createElement('figure'); f.innerHTML = body[v] + '<figcaption>' + v.charAt(0).toUpperCase() + v.slice(1) + '</figcaption>'; tg.appendChild(f); });
    $('turn').style.display = body ? '' : 'none';
    $('viewChar').setAttribute('aria-pressed', String(view === 'char'));
    $('viewEmo').setAttribute('aria-pressed', String(view === 'emo'));
    const grid = $('grid'); grid.innerHTML = '';
    if (view === 'char') {
      $('sheetTitle').textContent = c.name + ': all sixteen reactions';
      EMOS.forEach(em => {
        const f = document.createElement('figure');
        f.innerHTML = ART[charId][em.id] + '<figcaption>' + em.label + '</figcaption>';
        f.addEventListener('click', () => { emoId = em.id; render(); window.scrollTo({top:0, behavior:'smooth'}); });
        grid.appendChild(f);
      });
    } else {
      $('sheetTitle').textContent = e.label + ': the whole cast';
      CAST.forEach(ch => {
        const f = document.createElement('figure');
        f.innerHTML = ART[ch.id][emoId] + '<figcaption>' + ch.name.replace('Professor ','Prof. ') + '</figcaption>';
        f.addEventListener('click', () => { charId = ch.id; render(); window.scrollTo({top:0, behavior:'smooth'}); });
        grid.appendChild(f);
      });
    }
    resetParallax();
  }

  // parallax on the stage: each layer moves by its depth
  const frame = $('frame');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function applyParallax(nx, ny){
    if (reduce) return;
    frame.querySelectorAll('.layer').forEach(l => {
      const d = +l.dataset.depth || 0;
      const k = (d - 2.5) * 3.2;
      l.style.transform = 'translate(' + (nx * k) + 'px,' + (ny * k) + 'px)';
    });
    frame.style.transform = 'rotateY(' + (nx * 4) + 'deg) rotateX(' + (-ny * 4) + 'deg)';
  }
  function resetParallax(){ applyParallax(0,0); }
  frame.addEventListener('pointermove', ev => {
    const r = frame.getBoundingClientRect();
    const nx = ((ev.clientX - r.left) / r.width - 0.5) * 2, ny = ((ev.clientY - r.top) / r.height - 0.5) * 2;
    applyParallax(nx, ny);
  });
  frame.addEventListener('pointerleave', resetParallax);
  if (DATA.lineup) $('lineup').innerHTML = DATA.lineup; else $('lineupWrap').style.display = 'none';
  render();
})();
</script>
</body>
</html>`;
}

// ---------- write everything ----------
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
mkdirSync(OUT, { recursive: true });
const art = {};
for (const c of CAST) {
  const dir = join(OUT, c.id);
  mkdirSync(dir, { recursive: true });
  art[c.id] = {};
  for (const emo of EMOTIONS) {
    const svg = portrait(c, emo);
    writeFileSync(join(dir, `${emo.id}.svg`), svg);
    art[c.id][emo.id] = svg;
  }
  writeFileSync(join(dir, 'sheet.svg'), sheet(c));
}
writeFileSync(join(OUT, 'CHARACTER_BIBLE.md'), bible());
writeFileSync(join(OUT, 'cast.json'), JSON.stringify({ cast: CAST, emotions: EMOTIONS }, null, 2));
const slim = CAST.map(({ id, name, species, age, pronouns, role, personality, human, flaw, want, need, voice, accent }) => ({ id, name, species, age, pronouns, role, personality, human, flaw, want, need, voice, accent }));
const body = {};
for (const c of CAST) {
  const views = {};
  for (const v of ['front', 'three-quarter', 'side', 'back']) { const f = join(OUT, c.id, `body-${v}.svg`); if (existsSync(f)) views[v] = readFileSync(f, 'utf8'); }
  if (Object.keys(views).length === 4) body[c.id] = views;
}
const lineupFile = join(OUT, 'lineup.svg');
const lineup = existsSync(lineupFile) ? readFileSync(lineupFile, 'utf8') : null;
writeFileSync(join(ROOT, 'index.html'), gallery({ cast: slim, emotions: EMOTIONS.map(({ id, label, note }) => ({ id, label, note })), art, body: Object.keys(body).length ? body : null, lineup }));
console.log(`wrote ${CAST.length} characters × ${EMOTIONS.length} emotions`);
}
