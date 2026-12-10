// Full-body turnarounds (front, three-quarter, side, back) for every character.
// Run: node tools/build-turnarounds.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAST, EMOTIONS, headOnly, shade, mix, W, CX, CY, antlers as antlersFn } from './build-characters.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'characters');
const NEUTRAL = EMOTIONS.find((e) => e.id === 'neutral');

// Per-character body parameters. height: fraction of the tallest character.
const BODY = {
  alfie:     { height: 0.86, heads: 3.2, shoulder: 0.62, hip: 0.56, belly: 0.1,  legs: 0.46, tail: 'bushy',    feet: 'paw',    outfit: 'jacket',     pants: '#3c4a6b', shoe: '#2a2a2e' },
  digby:  { height: 1.0,  heads: 3.0, shoulder: 0.98, hip: 0.95, belly: 0.9,  legs: 0.36, tail: 'stub',     feet: 'paw',    outfit: 'apron',      pants: '#5b4a3a', shoe: '#3a2a1e' },
  poppy:      { height: 0.76, heads: 2.8, shoulder: 0.6,  hip: 0.58, belly: 0.2,  legs: 0.44, tail: 'puff',     feet: 'bigpaw', outfit: 'overalls',   pants: '#f0a73b', shoe: null },
  juniper: { height: 0.72, heads: 2.6, shoulder: 0.82, hip: 0.86, belly: 0.6,  legs: 0.3,  tail: 'feathers', feet: 'talon',  outfit: 'cardigan',   pants: '#4a3a66', shoe: null },
  otis:      { height: 0.82, heads: 3.0, shoulder: 0.66, hip: 0.6,  belly: 0.25, legs: 0.42, tail: 'ringed',   feet: 'paw',    outfit: 'hoodie',     pants: '#4a4a52', shoe: '#e9e2d6' },
  saffron:    { height: 0.94, heads: 3.4, shoulder: 0.58, hip: 0.64, belly: 0.05, legs: 0.5,  tail: 'tuft',     feet: 'hoof',   outfit: 'dress',      pants: '#d96b8a', shoe: null },
  ambrose:    { height: 0.97, heads: 3.3, shoulder: 0.84, hip: 0.66, belly: 0.1,  legs: 0.46, tail: 'bushy',    feet: 'boot',   outfit: 'longcoat',   pants: '#2a2f3c', shoe: '#1e2026' },
  barnaby:      { height: 0.68, heads: 2.5, shoulder: 0.76, hip: 0.84, belly: 0.7,  legs: 0.3,  tail: 'none',     feet: 'webbed', outfit: 'waistcoat',  pants: '#4a3b2a', shoe: null },
  marlowe:     { height: 0.82, heads: 3.2, shoulder: 0.6,  hip: 0.62, belly: 0.05, legs: 0.48, tail: 'thin',     feet: 'paw',    outfit: 'turtleneck', pants: '#3b2d6b', shoe: '#1d1b22' },
  oswin:   { height: 0.9,  heads: 2.9, shoulder: 0.98, hip: 1.0,  belly: 0.95, legs: 0.36, tail: 'curly',    feet: 'hoof',   outfit: 'suspenders', pants: '#5a5a4a', shoe: '#3a2a1e' },
};

const VW = 380, VH = 780, GROUND = 710, MAXH = 560; // one view box
const VIEWS = ['front', 'three-quarter', 'side', 'back'];

const el = (tag, attrs, inner = '') => `<${tag}${Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('')}>${inner}</${tag}>`;

function bodyDefs(c, u) {
  const b = BODY[c.id];
  return `<defs>
    <radialGradient id="${u('bfur')}" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="${shade(c.fur, 26)}"/><stop offset="0.7" stop-color="${c.fur}"/><stop offset="1" stop-color="${shade(c.fur, -40)}"/></radialGradient>
    <radialGradient id="${u('bfur2')}" cx="45%" cy="30%" r="80%"><stop offset="0" stop-color="${shade(c.fur2, 8)}"/><stop offset="1" stop-color="${shade(c.fur2, -28)}"/></radialGradient>
    <linearGradient id="${u('cloth')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c.outfit, 18)}"/><stop offset="1" stop-color="${c.outfit2}"/></linearGradient>
    <linearGradient id="${u('pants')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${shade(b.pants, 18)}"/><stop offset="1" stop-color="${shade(b.pants, -26)}"/></linearGradient>
    <linearGradient id="${u('shirt')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf7ef"/><stop offset="1" stop-color="#d9d2c4"/></linearGradient>
    <linearGradient id="${u('rimL')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.45"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="${u('bsh')}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="${c.dark}" flood-opacity="0.32"/></filter>
    <filter id="${u('bsh2')}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="${c.dark}" flood-opacity="0.3"/></filter>
    <filter id="${u('blur')}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
  </defs>`;
}

// Geometry shared by views. All in view coordinates; x0 is the body axis.
function metrics(c) {
  const b0 = BODY[c.id];
  const total = MAXH * b0.height;
  const headH = 2 * c.headRy, headW = 2 * c.headRx;
  const headPx = total / b0.heads;
  const s = headPx / headH;
  const headWpx = headW * s;
  const b = { ...b0, shoulder: headWpx * b0.shoulder, hip: headWpx * b0.hip };
  const bodyH = total - headPx * 0.9;
  const legH = bodyH * b.legs;
  const torsoH = bodyH - legH;
  const top = GROUND - total;
  const neckY = top + headPx * 0.9;
  const hipY = neckY + torsoH;
  return { b, s, headPx, headW: headWpx, bodyH, legH, torsoH, top, neckY, hipY, total };
}

function placeHead(c, m, uid, x0, { mirror = false, hideFace = false, squash = 1, dx = 0 } = {}) {
  const chin = CY + c.headRy;
  // head coordinates -> view: scale s, chin sits at neckY + small overlap
  const s = m.s;
  return `<g transform="translate(${x0 + dx},${m.neckY + 10}) scale(${s * squash},${s}) translate(${-CX},${-chin})">${headOnly(c, NEUTRAL, uid, { mirror, hideFace })}</g>`;
}

function tail(c, u, m, x0, view) {
  const inner = tailInner(c, u, m, x0, view);
  return inner ? `<g class="part tail" data-px="${view === 'side' ? x0 - 30 : x0 + (view === 'back' ? 0 : 44)}" data-py="${m.hipY - 6}">${inner}</g>` : '';
}
function tailInner(c, u, m, x0, view) {
  const b = m.b;
  const y = m.hipY - 6;
  const fur = `url(#${u('bfur')})`, tip = `url(#${u('bfur2')})`;
  const dir = view === 'side' ? -1 : 1; // side: tail goes left (character faces right)
  const back = view === 'back';
  switch (b.tail) {
    case 'bushy': {
      const x = view === 'side' ? x0 - 30 : x0 + (back ? 0 : 44);
      const len = m.legH * 1.1;
      const path = view === 'side'
        ? `M${x},${y} C${x - 60},${y + 10} ${x - 120},${y + len * 0.4} ${x - 90},${y + len * 0.8} C${x - 80},${y + len * 0.95} ${x - 50},${y + len * 0.95} ${x - 42},${y + len * 0.7} C${x - 10},${y + len * 0.4} ${x - 10},${y + 10} ${x},${y}Z`
        : `M${x},${y} C${x + 40 * dir},${y + 20} ${x + 70 * dir},${y + len * 0.5} ${x + 50 * dir},${y + len * 0.9} C${x + 40 * dir},${y + len} ${x + 10 * dir},${y + len} ${x + 6 * dir},${y + len * 0.7} C${x - 10 * dir},${y + len * 0.4} ${x - 20 * dir},${y + 20} ${x},${y}Z`;
      const tipPath = view === 'side'
        ? `M${x - 60},${y + len * 0.62} C${x - 100},${y + len * 0.6} ${x - 100},${y + len * 0.95} ${x - 60},${y + len * 0.92} C${x - 40},${y + len * 0.9} ${x - 44},${y + len * 0.68} ${x - 60},${y + len * 0.62}Z`
        : `M${x + 30 * dir},${y + len * 0.62} C${x + 70 * dir},${y + len * 0.6} ${x + 66 * dir},${y + len} ${x + 30 * dir},${y + len} C${x + 6 * dir},${y + len * 0.96} ${x + 10 * dir},${y + len * 0.66} ${x + 30 * dir},${y + len * 0.62}Z`;
      return `<g filter="url(#${u('bsh')})"><path d="${path}" fill="${fur}"/><path d="${tipPath}" fill="${tip}"/></g>`;
    }
    case 'ringed': {
      const x = view === 'side' ? x0 - 30 : x0 + (back ? 0 : 44);
      const len = m.legH * 1.05;
      const pts = [];
      for (let i = 0; i <= 5; i++) pts.push([x + (view === 'side' ? -22 * i - 10 : dir * (18 * i + 6)), y + len * (0.15 + i * 0.16)]);
      let s = `<g filter="url(#${u('bsh')})"><path d="M${pts.map((p) => p.join(',')).join(' L')}" stroke="${shade(c.fur, 10)}" stroke-width="40" stroke-linecap="round" fill="none"/>`;
      pts.forEach((p, i) => { if (i % 2 === 1) s += `<ellipse cx="${p[0]}" cy="${p[1]}" rx="21" ry="14" fill="${c.dark}" opacity="0.85" transform="rotate(${view === 'side' ? 35 : -55 * dir},${p[0]},${p[1]})"/>`; });
      return s + '</g>';
    }
    case 'thin': {
      const x = view === 'side' ? x0 - 26 : x0 + (back ? 0 : 40);
      const len = m.legH * 1.2;
      const d = view === 'side'
        ? `M${x},${y} C${x - 70},${y + 30} ${x - 90},${y + len * 0.6} ${x - 50},${y + len * 0.4}`
        : `M${x},${y} C${x + 50 * dir},${y + 30} ${x + 60 * dir},${y + len * 0.7} ${x + 20 * dir},${y + len * 0.55}`;
      return `<g filter="url(#${u('bsh')})"><path d="${d}" stroke="${c.fur}" stroke-width="18" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${shade(c.fur, -50)}" stroke-width="18" stroke-linecap="round" fill="none" stroke-dasharray="10 22" opacity="0.6"/></g>`;
    }
    case 'curly': {
      const x = view === 'side' ? x0 - 56 : x0 + (back ? 0 : 46);
      return `<path d="M${x},${y} c-10,-16 -28,-10 -22,6 c6,16 24,6 14,-6 c-6,-8 -16,0 -8,6" stroke="${c.fur}" stroke-width="9" fill="none" stroke-linecap="round" filter="url(#${u('bsh2')})"/>`;
    }
    case 'puff': {
      const x = view === 'side' ? x0 - 46 : x0 + (back ? 0 : 44);
      return `<circle cx="${x}" cy="${y + 20}" r="22" fill="url(#${u('bfur2')})" filter="url(#${u('bsh')})"/>`;
    }
    case 'tuft': {
      const x = view === 'side' ? x0 - 44 : x0 + (back ? 0 : 42);
      return `<path d="M${x - 12},${y} q-10,30 12,46 q22,-16 12,-46Z" fill="url(#${u('bfur2')})" stroke="${c.fur}" stroke-width="4" filter="url(#${u('bsh2')})"/>`;
    }
    case 'stub': {
      const x = view === 'side' ? x0 - 48 : x0 + (back ? 0 : 50);
      return `<circle cx="${x}" cy="${y + 14}" r="14" fill="url(#${u('bfur')})" filter="url(#${u('bsh2')})"/>`;
    }
    case 'feathers': {
      const x = view === 'side' ? x0 - 40 : x0 + (back ? 0 : 0);
      return `<g fill="${shade(c.fur, -30)}" filter="url(#${u('bsh2')})">` + [-14, 0, 14].map((dx) => `<path d="M${x + dx - 8},${y} q8,40 8,52 q8,-14 8,-52Z"/>`).join('') + '</g>';
    }
  }
  return '';
}

function legsAndFeet(c, u, m, x0, view) {
  const b = m.b;
  const hipY = m.hipY, legH = m.legH;
  const hw = b.hip / 2;
  const legW = Math.max(22, b.hip * 0.32);
  const pants = `url(#${u('pants')})`;
  const fur = `url(#${u('bfur')})`;
  const skirt = b.outfit === 'dress' || b.outfit === 'cardigan' || b.outfit === 'turtleneck';
  const legFill = b.outfit === 'dress' || b.outfit === 'cardigan' || b.outfit === 'turtleneck' ? fur : pants;
  let s = '';
  const foot = (x, y, dir) => {
    const sh = b.shoe;
    switch (b.feet) {
      case 'paw':
      case 'bigpaw': {
        const r = b.feet === 'bigpaw' ? 1.3 : 1;
        if (sh) {
          const w = legW + 8;
          return `<g filter="url(#${u('bsh2')})"><rect x="${x - w / 2}" y="${y - 16}" width="${w}" height="16" rx="7" fill="${sh}"/><ellipse cx="${x + dir * (w / 2)}" cy="${y - 8}" rx="12" ry="8" fill="${sh}"/><rect x="${x - w / 2}" y="${y - 16}" width="${w}" height="5" rx="2" fill="${shade(sh, 40)}" opacity="0.6"/></g>`;
        }
        return `<g filter="url(#${u('bsh2')})"><ellipse cx="${x + 4 * dir}" cy="${y - 8}" rx="${20 * r}" ry="11" fill="${fur}"/><g fill="${shade(c.fur, 22)}"><circle cx="${x + 12 * dir}" cy="${y - 10}" r="4"/><circle cx="${x + 4 * dir}" cy="${y - 13}" r="4"/><circle cx="${x - 5 * dir}" cy="${y - 11}" r="4"/></g></g>`;
      }
      case 'boot':
        return `<path d="M${x - 18},${y - 36} h34 v24 q14,0 14,10 v4 h-62 v-4 q0,-10 14,-10Z" fill="${sh}" filter="url(#${u('bsh2')})"/><rect x="${x - 18}" y="${y - 36}" width="34" height="8" fill="${shade(sh, 40)}"/>`;
      case 'hoof':
        return `<path d="M${x - 16},${y - 18} h32 v12 q0,8 -8,8 h-16 q-8,0 -8,-8Z" fill="${shade(c.dark, 20)}" filter="url(#${u('bsh2')})"/><path d="M${x},${y - 18} v18" stroke="${shade(c.dark, -20)}" stroke-width="2"/>`;
      case 'talon':
        return `<g stroke="${shade(c.fur, -70)}" stroke-width="6" stroke-linecap="round" fill="none" filter="url(#${u('bsh2')})"><path d="M${x},${y - 14} l-16,12 M${x},${y - 14} l0,14 M${x},${y - 14} l16,12"/></g>`;
      case 'webbed':
        return `<g filter="url(#${u('bsh2')})"><path d="M${x - 30},${y} Q${x - 30},${y - 26} ${x + 4 * dir},${y - 26} Q${x + 34},${y - 26} ${x + 34},${y}Z" fill="${shade(c.fur, 12)}"/><g fill="${shade(c.fur, 30)}"><circle cx="${x - 20}" cy="${y - 4}" r="6"/><circle cx="${x + 2}" cy="${y - 6}" r="6"/><circle cx="${x + 24}" cy="${y - 4}" r="6"/></g></g>`;
    }
    return '';
  };
  const leg = (x, dir, dark = false) => `<g class="part leg ${dir < 0 ? 'legL' : 'legR'}" data-px="${x}" data-py="${hipY - 10}"><path d="M${x - legW / 2},${hipY - 10} h${legW} v${legH - 8} h${-legW}Z" fill="${legFill}" filter="url(#${u('bsh2')})"/>${dark ? `<path d="M${x - legW / 2},${hipY - 10} h${legW} v${legH - 8} h${-legW}Z" fill="${c.dark}" opacity="0.18"/>` : ''}${foot(x, GROUND, dir)}</g>`;
  if (view === 'front' || view === 'back') {
    s += leg(x0 - hw * 0.55, -1) + leg(x0 + hw * 0.55, 1);
  } else if (view === 'three-quarter') {
    s += leg(x0 - hw * 0.35, -1, true) + leg(x0 + hw * 0.45, 1);
  } else {
    s += leg(x0 - 8, 1, true).replace('legR', 'legL') + leg(x0 + 8, 1);
  }
  // skirts for dress/cardigan/turtleneck outfits get drawn in torso
  return s;
}

function torso(c, u, m, x0, view) {
  const b = m.b;
  const sw = b.shoulder / 2, hw = b.hip / 2 + b.belly * 10;
  const top = m.neckY, bot = m.hipY + 6;
  const bellyK = 1 + b.belly * 0.35;
  const narrow = view === 'side' ? 0.62 : view === 'three-quarter' ? 0.9 : 1;
  const sx = sw * narrow, hx = hw * narrow;
  const belly = view === 'side' ? b.belly * 36 : 0; // side: belly bulges forward (right)
  const shape = `M${x0 - sx},${top} C${x0 - sx * 1.2 * bellyK - belly * 0.2},${top + (bot - top) * 0.5} ${x0 - hx * bellyK - belly * 0.2},${bot - 20} ${x0 - hx},${bot} L${x0 + hx},${bot} C${x0 + hx * bellyK + belly},${bot - 20} ${x0 + sx * 1.2 * bellyK + belly * 0.5},${top + (bot - top) * 0.5} ${x0 + sx},${top}Z`;
  const cloth = `url(#${u('cloth')})`, shirt = `url(#${u('shirt')})`, fur = `url(#${u('bfur')})`, fur2 = `url(#${u('bfur2')})`;
  let s = '';
  const skirtPath = (flare, len) => `M${x0 - hx},${bot - 10} L${x0 - hx - flare},${bot + len} Q${x0},${bot + len + 14} ${x0 + hx + flare},${bot + len} L${x0 + hx},${bot - 10}Z`;
  switch (b.outfit) {
    case 'jacket':
      s += `<path d="${shape}" fill="${shirt}" filter="url(#${u('bsh')})"/>`;
      s += `<path d="M${x0 - sx},${top} L${x0 - sx * 0.3},${top + 10} L${x0 - 8},${bot} L${x0 - hx},${bot} C${x0 - hx * bellyK},${bot - 20} ${x0 - sx * 1.2},${top + (bot - top) * 0.5} ${x0 - sx},${top}Z M${x0 + sx},${top} L${x0 + sx * 0.3},${top + 10} L${x0 + 8},${bot} L${x0 + hx},${bot} C${x0 + hx * bellyK + belly},${bot - 20} ${x0 + sx * 1.2 + belly * 0.5},${top + (bot - top) * 0.5} ${x0 + sx},${top}Z" fill="${cloth}" filter="url(#${u('bsh2')})"/>`;
      s += `<path d="M${x0 - 40},${top + 2} Q${x0},${top + 30} ${x0 + 40},${top + 2} L${x0 + 46},${top + 24} Q${x0},${top + 52} ${x0 - 46},${top + 24}Z" fill="${shade(c.accent, -10)}" filter="url(#${u('bsh2')})"/>`;
      s += `<path d="M${x0 + 20},${top + 36} L${x0 + 36},${top + 110} L${x0 + 54},${top + 104} L${x0 + 42},${top + 34}Z" fill="${shade(c.accent, -30)}"/>`;
      break;
    case 'apron':
      s += `<path d="${shape}" fill="${shirt}" filter="url(#${u('bsh')})"/>`;
      s += `<path d="M${x0 - sx * 0.55},${top + 30} L${x0 + sx * 0.55},${top + 30} L${x0 + hx * 0.9},${bot + 40} L${x0 - hx * 0.9},${bot + 40}Z" fill="${cloth}" filter="url(#${u('bsh2')})"/>`;
      s += `<path d="M${x0 - sx * 0.55},${top + 30} L${x0 - sx * 0.3},${top} M${x0 + sx * 0.55},${top + 30} L${x0 + sx * 0.3},${top}" stroke="${shade(c.outfit, -30)}" stroke-width="8"/>`;
      s += `<rect x="${x0 - 30}" y="${bot - 30}" width="60" height="40" rx="6" fill="${shade(c.outfit, -14)}"/>`;
      break;
    case 'overalls':
      s += `<path d="${shape}" fill="${shirt}" filter="url(#${u('bsh')})"/>`;
      s += `<path d="M${x0 - sx * 0.5},${top + 40} L${x0 + sx * 0.5},${top + 40} L${x0 + hx},${bot + 10} L${x0 - hx},${bot + 10}Z" fill="${cloth}" filter="url(#${u('bsh2')})"/>`;
      s += `<path d="M${x0 - sx * 0.45},${top + 44} L${x0 - sx * 0.3},${top - 4} M${x0 + sx * 0.45},${top + 44} L${x0 + sx * 0.3},${top - 4}" stroke="${shade(c.outfit, -30)}" stroke-width="9"/>`;
      s += `<rect x="${x0 - 22}" y="${top + 60}" width="44" height="30" rx="4" fill="${shade(c.outfit, -18)}"/><circle cx="${x0 - sx * 0.42}" cy="${top + 46}" r="4" fill="#c9a24a"/><circle cx="${x0 + sx * 0.42}" cy="${top + 46}" r="4" fill="#c9a24a"/>`;
      break;
    case 'cardigan':
      s += `<path d="${skirtPath(20, 60)}" fill="url(#${u('pants')})" filter="url(#${u('bsh')})"/>`;
      s += `<path d="${shape}" fill="${cloth}" filter="url(#${u('bsh')})"/>`;
      s += `<path d="M${x0 - 18},${top} L${x0 - 10},${bot} M${x0 + 18},${top} L${x0 + 10},${bot}" stroke="${shade(c.outfit, -30)}" stroke-width="3" opacity="0.6"/>`;
      s += `<g fill="${shade(c.outfit, 70)}"><circle cx="${x0}" cy="${top + 40}" r="4"/><circle cx="${x0}" cy="${top + 70}" r="4"/><circle cx="${x0}" cy="${top + 100}" r="4"/></g>`;
      s += `<ellipse cx="${x0}" cy="${top + 8}" rx="24" ry="10" fill="${fur2}"/>`;
      break;
    case 'hoodie':
      s += `<path d="${shape}" fill="${cloth}" filter="url(#${u('bsh')})"/>`;
      s += `<path d="M${x0 - sx * 0.7},${top - 6} Q${x0},${top + 34} ${x0 + sx * 0.7},${top - 6} Q${x0},${top + 12} ${x0 - sx * 0.7},${top - 6}Z" fill="${shade(c.outfit, -36)}"/>`;
      s += `<path d="M${x0 - 36},${bot - 50} h72 v40 h-72Z" fill="${shade(c.outfit, -20)}" rx="8"/><path d="M${x0 - 10},${top + 30} v40 M${x0 + 10},${top + 30} v40" stroke="#fff" stroke-width="3" opacity="0.6"/>`;
      break;
    case 'dress':
      s += `<path d="${skirtPath(46, m.legH * 0.7)}" fill="${cloth}" filter="url(#${u('bsh')})"/>`;
      s += `<path d="${shape}" fill="${cloth}" filter="url(#${u('bsh2')})"/>`;
      s += `<path d="M${x0 - 26},${top} Q${x0},${top + 40} ${x0 + 26},${top}Z" fill="${fur2}"/>`;
      s += `<path d="M${x0 - hx - 4},${bot - 8} Q${x0},${bot + 8} ${x0 + hx + 4},${bot - 8}" stroke="${shade(c.outfit, -40)}" stroke-width="6" fill="none"/>`;
      break;
    case 'longcoat':
      s += `<path d="M${x0 - hx - 10},${bot - 10} L${x0 - hx - 20},${bot + m.legH * 0.75} L${x0 + hx + 20},${bot + m.legH * 0.75} L${x0 + hx + 10},${bot - 10}Z" fill="${cloth}" filter="url(#${u('bsh')})"/>`;
      s += `<path d="${shape}" fill="${cloth}" filter="url(#${u('bsh2')})"/>`;
      s += `<path d="M${x0 - sx},${top} L${x0 - 6},${top + 60} L${x0 - sx * 0.6},${top + 20}Z M${x0 + sx},${top} L${x0 + 6},${top + 60} L${x0 + sx * 0.6},${top + 20}Z" fill="${shade(c.outfit, -36)}"/>`;
      s += `<path d="M${x0},${top + 60} L${x0},${bot + m.legH * 0.7}" stroke="${shade(c.outfit, -40)}" stroke-width="3" opacity="0.7"/>`;
      s += `<g fill="${shade(c.outfit, 70)}"><circle cx="${x0 - 14}" cy="${top + 90}" r="4"/><circle cx="${x0 - 14}" cy="${top + 130}" r="4"/><circle cx="${x0 + 14}" cy="${top + 90}" r="4"/><circle cx="${x0 + 14}" cy="${top + 130}" r="4"/></g>`;
      break;
    case 'waistcoat':
      s += `<path d="${shape}" fill="${shirt}" filter="url(#${u('bsh')})"/>`;
      s += `<path d="M${x0 - sx * 0.95},${top + 10} L${x0 - 14},${top + 36} L${x0 - 10},${bot} L${x0 - hx},${bot} C${x0 - hx * bellyK},${bot - 20} ${x0 - sx * 1.2 * bellyK},${top + (bot - top) * 0.5} ${x0 - sx * 0.95},${top + 10}Z M${x0 + sx * 0.95},${top + 10} L${x0 + 14},${top + 36} L${x0 + 10},${bot} L${x0 + hx},${bot} C${x0 + hx * bellyK + belly},${bot - 20} ${x0 + sx * 1.2 * bellyK + belly * 0.5},${top + (bot - top) * 0.5} ${x0 + sx * 0.95},${top + 10}Z" fill="${cloth}" filter="url(#${u('bsh2')})"/>`;
      s += `<g transform="translate(${x0},${top + 18})"><path d="M-22,-10 L0,-2 L-22,8Z M22,-10 L0,-2 L22,8Z" fill="${shade(c.outfit, -20)}"/><rect x="-5" y="-8" width="10" height="12" rx="3" fill="${shade(c.outfit, -40)}"/></g>`;
      break;
    case 'turtleneck':
      s += `<path d="${skirtPath(6, m.legH * 0.55)}" fill="url(#${u('pants')})" filter="url(#${u('bsh')})"/>`;
      s += `<path d="${shape}" fill="${cloth}" filter="url(#${u('bsh2')})"/>`;
      s += `<rect x="${x0 - 30}" y="${top - 14}" width="60" height="26" rx="10" fill="${shade(c.outfit, -20)}"/>`;
      s += `<path d="M${x0 - hx},${bot - 12} h${hx * 2}" stroke="#c9a24a" stroke-width="4"/>`;
      break;
    case 'suspenders':
      s += `<path d="${shape}" fill="${shirt}" filter="url(#${u('bsh')})"/>`;
      s += `<path d="M${x0 - sx * 0.45},${top} L${x0 - hx * 0.5},${bot + 4} M${x0 + sx * 0.45},${top} L${x0 + hx * 0.5},${bot + 4}" stroke="${cloth}" stroke-width="12"/>`;
      s += `<circle cx="${x0 - hx * 0.5}" cy="${bot}" r="5" fill="#c9a24a"/><circle cx="${x0 + hx * 0.5}" cy="${bot}" r="5" fill="#c9a24a"/>`;
      s += `<path d="M${x0 - hx - 4},${bot} h${hx * 2 + 8}" stroke="${shade(b.pants, -40)}" stroke-width="8"/>`;
      break;
  }
  // rim light
  s += `<path d="${shape}" fill="url(#${u('rimL')})" opacity="0.5"/>`;
  return s;
}

function arm(c, u, m, x, y, angle, len, sleeve, dir) {
  // upper arm from shoulder (x,y) at angle (deg, 0 = straight down), paw at end
  const b = m.b;
  const w = Math.max(18, b.shoulder * 0.24);
  const sleeveCol = sleeve === 'shirt' ? `url(#${u('shirt')})` : sleeve === 'cloth' ? `url(#${u('cloth')})` : `url(#${u('bfur')})`;
  const paw = `<g transform="translate(0,${len})"><ellipse rx="${w * 0.7}" ry="${w * 0.8}" fill="url(#${u('bfur')})"/><g fill="${shade(c.fur, 22)}"><circle cx="-8" cy="${w * 0.5}" r="4"/><circle cx="0" cy="${w * 0.6}" r="4"/><circle cx="8" cy="${w * 0.5}" r="4"/></g></g>`;
  return `<g class="part arm ${dir < 0 ? 'armL' : 'armR'}" data-px="${x}" data-py="${y}" data-rot="${angle * dir}" transform="translate(${x},${y}) rotate(${angle * dir})" filter="url(#${u('bsh2')})">
    <path d="M${-w / 2},0 h${w} v${len - 10} q0,${w / 2} ${-w / 2},${w / 2} q${-w / 2},0 ${-w / 2},${-w / 2}Z" fill="${sleeveCol}"/>
    ${sleeve === 'none' ? '' : `<rect x="${-w / 2}" y="${len - 26}" width="${w}" height="10" fill="${shade(c.fur, 0)}"/>`}
    ${paw}</g>`;
}

function sleeveFor(outfit) {
  return { jacket: 'cloth', apron: 'shirt', overalls: 'shirt', cardigan: 'cloth', hoodie: 'cloth', dress: 'none', longcoat: 'cloth', waistcoat: 'shirt', turtleneck: 'cloth', suspenders: 'shirt' }[outfit];
}

function view(c, kind, uid) {
  const m = metrics(c);
  const b = m.b;
  const u = (k) => `${uid}-${k}`;
  const x0 = VW / 2;
  const sw = b.shoulder / 2;
  const armLen = m.torsoH * 0.88;
  const sleeve = sleeveFor(b.outfit);
  const shadow = `<ellipse cx="${x0}" cy="${GROUND + 6}" rx="${b.hip * 1.1}" ry="14" fill="${c.dark}" opacity="0.25" filter="url(#${u('blur')})"/>`;
  let layers = '';
  const L = (depth, inner) => { layers += `<g class="layer" data-depth="${depth}">${inner}</g>`; };
  switch (kind) {
    case 'front':
      L(1, shadow + tail(c, u, m, x0, 'front'));
      L(2, legsAndFeet(c, u, m, x0, 'front'));
      L(3, torso(c, u, m, x0, 'front'));
      L(5, arm(c, u, m, x0 - sw * 1.02, m.neckY + 14, 7, armLen, sleeve, -1) + arm(c, u, m, x0 + sw * 1.02, m.neckY + 14, 7, armLen, sleeve, 1));
      L(6, placeHead(c, m, uid + '-h', x0));
      break;
    case 'three-quarter':
      L(1, shadow + tail(c, u, m, x0, 'three-quarter'));
      L(2, arm(c, u, m, x0 - sw * 0.9, m.neckY + 14, 6, armLen, sleeve, -1));
      L(3, legsAndFeet(c, u, m, x0, 'three-quarter'));
      L(4, torso(c, u, m, x0 + 6, 'three-quarter'));
      L(5, arm(c, u, m, x0 + sw * 0.75, m.neckY + 12, 12, armLen, sleeve, 1));
      L(6, placeHead(c, m, uid + '-h', x0, { squash: 0.9, dx: 10 }));
      break;
    case 'side':
      L(1, shadow + tail(c, u, m, x0, 'side'));
      L(2, legsAndFeet(c, u, m, x0, 'side'));
      L(3, torso(c, u, m, x0, 'side'));
      L(4, arm(c, u, m, x0 + 2, m.neckY + 14, 4, armLen, sleeve, 1));
      L(6, profileHead(c, m, uid + '-h', x0));
      break;
    case 'back':
      L(1, shadow);
      L(2, legsAndFeet(c, u, m, x0, 'back'));
      L(3, torso(c, u, m, x0, 'back') + tail(c, u, m, x0, 'back'));
      L(5, arm(c, u, m, x0 - sw * 1.02, m.neckY + 14, 7, armLen, sleeve, -1) + arm(c, u, m, x0 + sw * 1.02, m.neckY + 14, 7, armLen, sleeve, 1));
      L(6, placeHead(c, m, uid + '-h', x0, { hideFace: true }));
      break;
  }
  return `<g>${bodyDefs(c, u)}${layers}</g>`;
}

// Profile head, built in the portrait's coordinate space so ears and headwear are reused.
function profileHead(c, m, uid, x0) {
  const u = (k) => `${uid}-${k}`;
  const rx = c.headRx, ry = c.headRy;
  const fur = `url(#${u('fur')})`, fur2 = `url(#${u('fur2')})`;
  const mLen = { pointed: 0.62, long: 0.72, broad: 0.5, small: 0.36, wide: 0.52, snout: 0.5, owl: 0.18 }[c.muzzle] * rx;
  const cran = `<ellipse cx="${CX - rx * 0.1}" cy="${CY}" rx="${rx * 0.92}" ry="${ry}"/>`;
  const mx = CX + rx * 0.45, my = CY + ry * 0.32;
  const muzzleShape = `<ellipse cx="${mx}" cy="${my}" rx="${mLen}" ry="${ry * 0.42}"/>`;
  const tipX = mx + mLen;
  // eye: single, forward
  const ex = CX + rx * 0.42, ey = CY - 12, er = rx * 0.2;
  const irisR = er * 0.66 * c.irisScale;
  const eye = `<g><ellipse cx="${ex}" cy="${ey}" rx="${er * 0.8}" ry="${er}" fill="#fbfaf6" filter="url(#${u('sh3')})"/>
    <clipPath id="${u('peye')}"><ellipse cx="${ex}" cy="${ey}" rx="${er * 0.8}" ry="${er}"/></clipPath>
    <g clip-path="url(#${u('peye')})"><circle cx="${ex + 4}" cy="${ey + 1}" r="${irisR}" fill="url(#${u('iris')})"/><circle cx="${ex + 4}" cy="${ey + 1}" r="${irisR * 0.5}" fill="#120c0a"/><circle cx="${ex + 1}" cy="${ey - irisR * 0.4}" r="${irisR * 0.28}" fill="#fff" opacity="0.9"/></g>
    <ellipse cx="${ex}" cy="${ey}" rx="${er * 0.8}" ry="${er}" fill="none" stroke="${c.dark}" stroke-width="2.2" opacity="0.85"/>
    <path d="M${ex - er * 0.9},${ey - er - 18} Q${ex},${ey - er - 28} ${ex + er * 0.9},${ey - er - 16}" stroke="${c.ears === 'owl' ? shade(c.fur, -45) : c.dark}" stroke-width="7" stroke-linecap="round" fill="none" opacity="0.92"/></g>`;
  let nose = '';
  switch (c.nose) {
    case 'dog': case 'bear': case 'deer': nose = `<ellipse cx="${tipX - 4}" cy="${my - ry * 0.22}" rx="${c.nose === 'bear' ? 16 : 12}" ry="${c.nose === 'bear' ? 12 : 9}" fill="url(#${u('nose')})" filter="url(#${u('sh3')})"/><ellipse cx="${tipX - 8}" cy="${my - ry * 0.26}" rx="4" ry="2" fill="#fff" opacity="0.5"/>`; break;
    case 'rabbit': case 'cat': nose = `<path d="M${tipX - 10},${my - ry * 0.2} q8,-4 10,4 q-2,6 -10,2Z" fill="#d98a8a"/>`; break;
    case 'pig': nose = `<ellipse cx="${tipX - 2}" cy="${my - 4}" rx="12" ry="22" fill="${shade(c.fur, -30)}" filter="url(#${u('sh3')})"/><ellipse cx="${tipX}" cy="${my - 10}" rx="4" ry="6" fill="${shade(c.fur, -80)}"/>`; break;
    case 'beak': nose = `<path d="M${CX + rx * 0.5},${CY + 4} Q${CX + rx * 1.05},${CY + 10} ${CX + rx * 0.7},${CY + 46} Q${CX + rx * 0.55},${CY + 30} ${CX + rx * 0.5},${CY + 4}Z" fill="${shade(c.fur, -40)}" filter="url(#${u('sh3')})"/>`; break;
    case 'frog': nose = `<circle cx="${tipX - 14}" cy="${my - 10}" r="3" fill="${c.dark}" opacity="0.6"/>`; break;
  }
  const mouth = c.muzzle === 'owl' ? '' : `<path d="M${tipX - 10},${my + ry * 0.12} Q${tipX - 30},${my + ry * 0.3} ${mx - mLen * 0.4},${my + ry * 0.18}" stroke="${c.dark}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  let marks = '';
  if (c.markings.includes('mask')) marks = `<path d="M${CX - rx * 0.5},${CY - 30} Q${CX + rx * 0.3},${CY - 44} ${CX + rx * 0.9},${CY - 20} Q${CX + rx * 0.7},${CY + 24} ${CX + rx * 0.1},${CY + 10} Q${CX - rx * 0.4},${CY + 10} ${CX - rx * 0.5},${CY - 30}Z" fill="${c.dark}" opacity="0.85"/>`;
  if (c.markings.includes('stripes')) marks = `<g fill="${shade(c.fur, -50)}" opacity="0.75"><path d="M${CX - 20},${CY - ry + 4} q-8,26 0,44 q8,-18 0,-44Z"/><path d="M${CX + 10},${CY - ry + 8} q-8,26 0,44 q8,-18 0,-44Z"/><path d="M${CX - rx * 0.9},${CY + 10} q22,4 30,16 q-20,0 -30,-16Z"/></g>`;
  if (c.markings.includes('owlDisc')) marks = `<path d="M${CX + rx * 0.1},${CY - 40} Q${CX + rx * 0.95},${CY - 20} ${CX + rx * 0.6},${CY + 60} Q${CX + rx * 0.2},${CY + 50} ${CX + rx * 0.1},${CY - 40}Z" fill="${fur2}"/>`;
  if (c.markings.includes('spots')) marks = `<g fill="${c.fur2}" opacity="0.8"><circle cx="${CX - 40}" cy="${CY - 40}" r="5"/><circle cx="${CX - 60}" cy="${CY - 10}" r="5"/><circle cx="${CX - 30}" cy="${CY - 66}" r="5"/></g>`;
  const inner = `${defsFor(c, uid)}
    <g transform="translate(${CX - rx * 0.22},0) scale(0.85,1) translate(${-CX},0)">${antlersFn(c, u)}${earsOf(c, u)}</g>
    <g filter="url(#${u('sh2')})"><g fill="${fur}">${cran}${muzzleShape}</g></g>
    <g fill="${fur2}" opacity="0.95"><ellipse cx="${mx + 6}" cy="${my + ry * 0.1}" rx="${mLen * 0.9}" ry="${ry * 0.3}"/></g>
    ${c.muzzle === 'owl' ? `<ellipse cx="${mx}" cy="${my}" rx="${mLen}" ry="${ry * 0.42}" fill="${fur}"/>` : ''}
    ${marks}${nose}${mouth}${eye}
    ${headwearProfile(c, u)}`;
  const chin = CY + ry;
  return `<g transform="translate(${x0 + 4},${m.neckY + 10}) scale(${m.s}) translate(${-CX},${-chin})">${inner}</g>`;
}

// Reuse the portrait's defs and ears by rendering a head-only group and pulling pieces out.
import { ears as earsFn, accessory as accFn } from './build-characters.mjs';
function defsFor(c, uid) {
  const full = headOnly(c, NEUTRAL, uid);
  const m = full.match(/<defs>[\s\S]*?<\/defs>/);
  return m ? m[0] : '';
}
function earsOf(c, u) { return earsFn(c, u, NEUTRAL); }
function headwearProfile(c, u) {
  if (c.accessory === 'spectacles') return `<g stroke="${shade(c.accent, 20)}" stroke-width="4" fill="none"><circle cx="${CX + c.headRx * 0.42}" cy="${CY - 12}" r="28"/><path d="M${CX + c.headRx * 0.42 - 28},${CY - 14} L${CX - c.headRx * 0.6},${CY - 30}"/></g>`;
  if (c.accessory === 'flower') return '';
  return accFn(c, u, NEUTRAL, 'head');
}

function turnaround(c) {
  const m = metrics(c);
  const labels = ['Front', 'Three-quarter', 'Side', 'Back'];
  const pad = 20, titleH = 100;
  const sw = VIEWS.length * VW + pad * (VIEWS.length + 1), sh = titleH + VH + pad;
  let body = '';
  VIEWS.forEach((v, i) => {
    const x = pad + i * (VW + pad);
    body += `<g transform="translate(${x},${titleH})"><rect width="${VW}" height="${VH}" rx="18" fill="#fff"/>
      <line x1="0" y1="${GROUND}" x2="${VW}" y2="${GROUND}" stroke="#d8d2c6" stroke-width="2"/>
      <line x1="0" y1="${m.top}" x2="${VW}" y2="${m.top}" stroke="#d8d2c6" stroke-width="1" stroke-dasharray="6 6"/>
      <line x1="0" y1="${m.neckY}" x2="${VW}" y2="${m.neckY}" stroke="#e5e0d6" stroke-width="1" stroke-dasharray="4 6"/>
      <line x1="0" y1="${m.hipY}" x2="${VW}" y2="${m.hipY}" stroke="#e5e0d6" stroke-width="1" stroke-dasharray="4 6"/>
      <svg x="0" y="0" width="${VW}" height="${VH}" viewBox="0 0 ${VW} ${VH}">${view(c, v, `${c.id}-${v}`)}</svg>
      <text x="${VW / 2}" y="${VH - 22}" text-anchor="middle" font-family="Baloo 2, Arial Rounded MT Bold, Arial, sans-serif" font-weight="700" font-size="22" fill="#2b2a33">${labels[i]}</text></g>`;
  });
  const heads = (m.total / m.headPx).toFixed(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sw} ${sh}" width="${sw}" height="${sh}">
  <rect width="${sw}" height="${sh}" fill="#efe9dd"/>
  <text x="${pad}" y="52" font-family="Baloo 2, Arial Rounded MT Bold, Arial, sans-serif" font-weight="800" font-size="40" fill="#2b2a33">${c.name} · ${c.species}</text>
  <text x="${pad}" y="78" font-family="Nunito, Arial, sans-serif" font-size="18" fill="#5b586a">Full-body turnaround · ${heads} heads tall · ${Math.round(m.b.height * 100)}% of Digby's height · neutral pose</text>
  ${body}</svg>`;
}

function lineup() {
  const pad = 20, titleH = 100, scale = 0.6;
  const sw = CAST.length * (VW * scale) + pad * 2, sh = titleH + VH * scale + pad;
  let body = '';
  CAST.forEach((c, i) => {
    body += `<g transform="translate(${pad + i * VW * scale},${titleH}) scale(${scale})"><svg width="${VW}" height="${VH}" viewBox="0 0 ${VW} ${VH}">${view(c, 'front', `${c.id}-lineup`)}</svg>
      <text x="${VW / 2}" y="${VH - 22}" text-anchor="middle" font-family="Baloo 2, Arial Rounded MT Bold, Arial, sans-serif" font-weight="700" font-size="28" fill="#2b2a33">${c.name.replace('Professor ', 'Prof. ')}</text></g>`;
  });
  const m0 = metrics(CAST[1]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sw} ${sh}" width="${sw}" height="${sh}">
  <rect width="${sw}" height="${sh}" fill="#efe9dd"/>
  <line x1="${pad}" y1="${titleH + GROUND * scale}" x2="${sw - pad}" y2="${titleH + GROUND * scale}" stroke="#c9c2b4" stroke-width="2"/>
  <text x="${pad}" y="52" font-family="Baloo 2, Arial Rounded MT Bold, Arial, sans-serif" font-weight="800" font-size="40" fill="#2b2a33">Cast height lineup</text>
  <text x="${pad}" y="78" font-family="Nunito, Arial, sans-serif" font-size="18" fill="#5b586a">Front views to scale. Digby sets the ceiling; Barnaby is the shortest.</text>
  ${body}</svg>`;
}

export function actorRig(c) {
  const m = metrics(c);
  const x0 = VW / 2;
  const views = {};
  for (const v of VIEWS) {
    let svg = view(c, v, `${c.id}-act-${v}`);
    // strip the baked head (depth 6 layer) and leave a slot with the placement transform
    svg = svg.replace(/<g class="layer" data-depth="6">[\s\S]*?<\/g><\/g><\/g>/, '');
    svg = svg.replace(/<g class="layer" data-depth="6">[\s\S]*$/, '');
    views[v] = svg;
  }
  const chin = CY + c.headRy;
  const head = { x: x0, y: m.neckY + 10, s: m.s, chin, cx: CX, threeQuarter: { squash: 0.9, dx: 10 } };
  const heads = { front: {}, side: profileHead(c, m, `${c.id}-ah-side`, x0).replace(/^<g transform="[^"]*">/, '<g>'), back: headOnly(c, NEUTRAL, `${c.id}-ah-back`, { hideFace: true }) };
  for (const e of EMOTIONS) heads.front[e.id] = headOnly(c, e, `${c.id}-ah-${e.id}`);
  return { views, head, heads, metrics: { top: m.top, neckY: m.neckY, hipY: m.hipY, ground: GROUND, vw: VW, vh: VH, total: m.total } };
}

export function turnaroundViews(c) {
  return Object.fromEntries(VIEWS.map((v) => [v, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" width="${VW}" height="${VH}">${view(c, v, `${c.id}-${v}`)}</svg>`]));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const c of CAST) {
    const dir = join(OUT, c.id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'turnaround.svg'), turnaround(c));
    const vs = turnaroundViews(c);
    for (const [v, svg] of Object.entries(vs)) writeFileSync(join(dir, `body-${v}.svg`), svg);
  }
  writeFileSync(join(OUT, 'lineup.svg'), lineup());
  console.log(`wrote turnarounds for ${CAST.length} characters`);
}
