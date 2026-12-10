// Synthesised sound: an eerie music bed, wind ambience, and stingers. Writes 16-bit mono WAV.
import { writeFileSync } from 'node:fs';
const SR = 44100;
export function wav(path, samples) {
  const n = samples.length, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  writeFileSync(path, buf);
}
const note = (semi) => 110 * Math.pow(2, semi / 12);
// Minor-key theremin melody over a slow drone, with a wobble. Seeded so each episode differs.
export function musicBed(seconds, seed = 1) {
  const n = Math.floor(seconds * SR), out = new Float32Array(n);
  let s = seed; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const scale = [0, 2, 3, 5, 7, 8, 11, 12, 14, 15]; // harmonic minor flavour
  const melody = []; let t = 0; while (t < seconds) { const d = 0.8 + Math.floor(r() * 3) * 0.6; melody.push({ t, d, semi: scale[Math.floor(r() * scale.length)] + 12, rest: r() < 0.25 }); t += d; }
  let mi = 0, ph = 0, phd = 0, phd2 = 0;
  for (let i = 0; i < n; i++) {
    const tt = i / SR;
    while (mi < melody.length - 1 && tt >= melody[mi].t + melody[mi].d) mi++;
    const m = melody[mi]; const lt = tt - m.t; const env = m.rest ? 0 : Math.min(1, lt / 0.12) * Math.max(0, 1 - Math.max(0, lt - m.d + 0.3) / 0.3);
    const f = note(m.semi) * (1 + Math.sin(tt * 6.2) * 0.006);
    ph += (2 * Math.PI * f) / SR; phd += (2 * Math.PI * note(-12)) / SR; phd2 += (2 * Math.PI * note(-5)) / SR;
    const ther = Math.sin(ph) * 0.9 + Math.sin(ph * 2) * 0.12;
    const drone = (Math.sin(phd) + Math.sin(phd2) * 0.5) * (0.5 + 0.2 * Math.sin(tt * 0.7));
    out[i] = ther * env * 0.16 + drone * 0.12;
  }
  return out;
}
export function wind(seconds, seed = 3) {
  const n = Math.floor(seconds * SR), out = new Float32Array(n);
  let s = seed; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  let lp = 0, lp2 = 0;
  for (let i = 0; i < n; i++) { const w = r() * 2 - 1; lp += (w - lp) * 0.02; lp2 += (lp - lp2) * 0.02; const g = 0.5 + 0.5 * Math.sin(i / SR * 0.4 + Math.sin(i / SR * 0.13) * 2); out[i] = lp2 * 6 * g * 0.25; }
  return out;
}
export function stinger(kind) {
  const d = kind === 'flash' ? 1.4 : 1.1, n = Math.floor(d * SR), out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / SR; const p = t / d;
    if (kind === 'flash') { ph += (2 * Math.PI * (880 + 1200 * p)) / SR; out[i] = (Math.sin(ph) + Math.sin(ph * 1.5) * 0.5) * Math.exp(-t * 2.2) * 0.35; }
    else { const f = 70 * Math.exp(-t * 3) + 38; ph += (2 * Math.PI * f) / SR; out[i] = (Math.sin(ph) + Math.sin(ph * 2.01) * 0.4 + (Math.random() * 2 - 1) * Math.exp(-t * 18) * 0.5) * Math.exp(-t * 2.6) * 0.8; } }
  return out;
}

export function sfx(kind) {
  const d = { scream: 1.1, yelp: 0.35, whoosh: 0.5, thud: 0.4, boing: 0.5 }[kind] || 0.5, n = Math.floor(d * SR), out = new Float32Array(n);
  let ph = 0, lp = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, p = t / d; let v = 0;
    if (kind === 'scream') { const f = 520 + 380 * Math.sin(p * Math.PI) + Math.sin(t * 55) * 40; ph += (2 * Math.PI * f) / SR; v = (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.3 * Math.sin(3 * ph) + 0.2 * Math.sin(5 * ph)) * Math.min(1, t / 0.05) * (1 - p) * 0.5; }
    else if (kind === 'yelp') { const f = 900 - 500 * p; ph += (2 * Math.PI * f) / SR; v = (Math.sin(ph) + 0.4 * Math.sin(2 * ph)) * Math.min(1, t / 0.02) * (1 - p) * 0.5; }
    else if (kind === 'whoosh') { const w = Math.random() * 2 - 1; lp += (w - lp) * (0.05 + 0.3 * Math.sin(p * Math.PI)); v = lp * 3 * Math.sin(p * Math.PI) * 0.5; }
    else if (kind === 'thud') { const f = 90 * Math.exp(-t * 12) + 40; ph += (2 * Math.PI * f) / SR; v = (Math.sin(ph) + (Math.random() * 2 - 1) * Math.exp(-t * 30) * 0.6) * Math.exp(-t * 7) * 0.9; }
    else if (kind === 'boing') { const f = 220 + 180 * Math.exp(-t * 6) * Math.cos(t * 60); ph += (2 * Math.PI * f) / SR; v = Math.sin(ph) * Math.exp(-t * 5) * 0.5; }
    out[i] = v; }
  return out;
}
