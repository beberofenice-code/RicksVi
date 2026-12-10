// Builds the stage HTML: a deterministic player. window.seek(t) draws the frame at time t seconds.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SW, SH } from './scenery.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const font = (f) => `data:font/woff2;base64,${readFileSync(join(here, 'fonts', f)).toString('base64')}`;

export function stageHtml({ series, episode, timeline, art, backgrounds, props, cast }) {
  const data = JSON.stringify({ series, episode: { id: episode.id, number: episode.number, title: episode.title, char: episode.char }, timeline, art, backgrounds, props, cast }).split('</').join('<\\/');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${episode.id}</title>
<style>
@font-face{font-family:'Baloo 2';font-weight:800;src:url(${font('baloo2-800.woff2')}) format('woff2')}
@font-face{font-family:'Nunito';font-weight:700;src:url(${font('nunito-700.woff2')}) format('woff2')}
html,body{margin:0;background:#000;width:${SW}px;height:${SH}px;overflow:hidden}
#root{position:relative;width:${SW}px;height:${SH}px;overflow:hidden;background:#07060c}
#cam{position:absolute;inset:0;transform-origin:50% 55%;will-change:transform}
.full{position:absolute;inset:0}
.full svg{width:${SW}px;height:${SH}px;display:block}
#bg .bgl{transform-box:view-box}
#char{position:absolute;left:0;top:0;transform-origin:50% 100%}
#char svg{display:block}
#char .eye{transform-box:fill-box;transform-origin:50% 50%}
#char.blink .eye{transform:scaleY(0.08)}
.prop{position:absolute;inset:0;transform-origin:50% 60%}
.prop svg{width:${SW}px;height:${SH}px}
.prop .peye{transform-box:fill-box;transform-origin:50% 50%}
.prop.blink .peye{transform:scaleY(0.06)}
#vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 45%,rgba(0,0,0,.55) 100%);pointer-events:none}
#dark{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 25%,rgba(5,3,10,.85) 80%);opacity:0}
#flash{position:absolute;inset:0;background:#fff;opacity:0}
#fade{position:absolute;inset:0;background:#07060c;opacity:0}
#cap{position:absolute;left:70px;right:70px;top:1440px;text-align:center;font-family:'Baloo 2',sans-serif;font-weight:800;font-size:58px;line-height:1.18;color:#fff;text-shadow:0 4px 0 #1a1420,0 0 18px rgba(0,0,0,.9);-webkit-text-stroke:0}
#cap span{display:inline-block;margin:0 7px;opacity:.55;transition:none}
#cap span.on{opacity:1;color:#ffe27a;transform:scale(1.06)}
#cap span.done{opacity:.95}
#card{position:absolute;inset:0;background:#0d0b16;display:none;flex-direction:column;align-items:center;justify-content:center;gap:28px;color:#f3efe6;text-align:center}
#card .series{font-family:'Baloo 2';font-weight:800;font-size:92px;letter-spacing:6px;color:#f2a93b;text-shadow:0 6px 0 #4a2a10}
#card .ep{font-family:'Nunito';font-weight:700;font-size:40px;color:#a9a4b4;letter-spacing:4px;text-transform:uppercase}
#card .ttl{font-family:'Baloo 2';font-weight:800;font-size:72px;line-height:1.1;padding:0 90px;text-wrap:balance}
#card .who{width:520px;height:624px}
#card .who svg{width:100%;height:100%}
#card .tag{font-family:'Nunito';font-weight:700;font-size:34px;color:#a9a4b4;padding:0 80px}
#card.show{display:flex}
#wm{position:absolute;right:40px;top:40px;font-family:'Baloo 2';font-weight:800;font-size:30px;letter-spacing:3px;color:rgba(255,255,255,.55)}
</style></head><body>
<div id="root">
  <div id="cam">
    <div id="bg" class="full"></div>
    <div id="pback" class="prop"></div>
    <div id="char"></div>
    <div id="pfront" class="prop"></div>
    <div id="dark"></div>
  </div>
  <div id="vig"></div>
  <div id="flash"></div>
  <div id="card"></div>
  <div id="fade"></div>
  <div id="cap"></div>
  <div id="wm"></div>
</div>
<script id="data" type="application/json">${data}</script>
<script>
(function(){
  const D = JSON.parse(document.getElementById('data').textContent);
  const TL = D.timeline, $ = (id) => document.getElementById(id);
  const ease = (p) => p < .5 ? 2*p*p : -1 + (4 - 2*p)*p;
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
  const rnd = (seed) => { let x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); };
  let cur = { bg: null, char: null, pb: null, pf: null, card: null };
  $('wm').textContent = D.series.title;

  function setBg(id){ if (cur.bg === id) return; cur.bg = id; $('bg').innerHTML = D.backgrounds[id] || ''; }
  function setChar(key){ if (cur.char === key) return; cur.char = key; const [c, mode, expr] = key.split('|'); const svg = mode === 'body' ? D.art[c].body : D.art[c].bust[expr]; $('char').innerHTML = svg || ''; }
  function setProp(slot, id){ const el = $(slot); const k = slot + ':' + (id||''); if (cur[slot] === k) return; cur[slot] = k; el.innerHTML = id ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920">' + D.props[id].svg + '</svg>' : ''; el.dataset.anim = id ? D.props[id].anim : 'none'; }
  function setCard(s, p, t){
    const card = $('card');
    if (!s) { card.className = ''; cur.card = null; return; }
    card.className = 'show';
    const key = s.type + s.text;
    if (cur.card !== key) { cur.card = key; const ch = D.cast[s.char || D.episode.char];
      if (s.type === 'title') card.innerHTML = '<div class="series">' + D.series.title + '</div><div class="ep">Episode ' + D.episode.number + '</div><div class="who">' + D.art[D.episode.char].bust.neutral + '</div><div class="ttl">' + D.episode.title + '</div><div class="tag">' + ch.name + ' the ' + ch.species + '</div>';
      else card.innerHTML = '<div class="who">' + D.art[D.episode.char].bust.smug + '</div><div class="series">' + D.series.title + '</div><div class="tag">' + D.series.tagline + '</div>'; }
    const who = card.querySelector('.who'); const pop = clamp(t / 0.6, 0, 1); const e = 1 + Math.sin(pop * Math.PI) * 0.08;
    who.style.transform = 'scale(' + (0.6 + 0.4 * ease(pop)) * e + ') translateY(' + Math.sin(t * 2.2) * 6 + 'px)';
    who.style.opacity = pop;
  }

  window.seek = function(t){
    let s = TL[TL.length - 1];
    for (const sc of TL) if (t >= sc.start && t < sc.end) { s = sc; break; }
    const lt = t - s.start, p = clamp(lt / (s.end - s.start), 0, 1);
    if (s.type === 'title' || s.type === 'end') { setCard(s, p, lt); $('cam').style.transform = ''; $('char').style.display = 'none'; }
    else {
      setCard(null);
      $('char').style.display = 'block';
      setBg(s.bg); setChar(s.char + '|' + s.mode + '|' + s.expr);
      setProp('pback', s.prop && D.props[s.prop].layer === 'back' ? s.prop : null);
      setProp('pfront', s.prop && D.props[s.prop].layer === 'front' ? s.prop : null);
      // camera
      const c = s.cam || {}; const z = (c.z0 ?? 1) + ((c.z1 ?? c.z0 ?? 1) - (c.z0 ?? 1)) * ease(p);
      let cx = (c.x0 ?? 0) + ((c.x1 ?? c.x0 ?? 0) - (c.x0 ?? 0)) * ease(p), cy = (c.y0 ?? 0) + ((c.y1 ?? c.y0 ?? 0) - (c.y0 ?? 0)) * ease(p);
      let punch = 0; if (s.fx === 'punch') punch = Math.max(0, 1 - lt / 0.35) * 0.12;
      let sx = 0, sy = 0; if (s.fx === 'shake') { const a = 16 * (1 - p * 0.6); const f = Math.floor(t * 30); sx = (rnd(f) - .5) * 2 * a; sy = (rnd(f + 999) - .5) * 2 * a; }
      $('cam').style.transform = 'translate(' + (cx + sx) + 'px,' + (cy + sy) + 'px) scale(' + (z + punch) + ')';
      // parallax drift on background layers
      const drift = Math.sin(t * 0.35) * 10 + cx * 0.05;
      $('bg').querySelectorAll('.bgl').forEach(l => { const d = +l.dataset.depth; l.style.transform = 'translate(' + (drift * (d - 2) * 0.6) + 'px,' + (Math.cos(t * 0.3) * 4 * (d - 2)) + 'px)'; });
      // character placement + idle
      const ch = $('char'); const isBody = s.mode === 'body';
      const hasBack = !!(s.prop && D.props[s.prop].layer === 'back');
      const w = isBody ? (hasBack ? 620 : 760) : (hasBack ? 640 : 980), h = isBody ? w * 780 / 380 : w * 480 / 400;
      const x = hasBack ? (isBody ? 30 : 20) : (1080 - w) / 2, y = isBody ? 1700 - h : (hasBack ? 1420 : 1500) - h;
      const bob = Math.sin(t * 2.2) * (isBody ? 6 : 9), tilt = Math.sin(t * 1.3) * 1.2;
      let react = ''; if (s.fx === 'shake') react = ' translate(' + ((rnd(Math.floor(t*30)+5)-.5)*8) + 'px,0)';
      if (s.fx === 'punch') { const k = Math.max(0, 1 - lt / 0.4); react += ' scale(' + (1 + k * 0.08) + ')'; }
      ch.style.transform = 'translate(' + x + 'px,' + (y + bob) + 'px) rotate(' + tilt + 'deg)' + react;
      const svg = ch.firstElementChild; if (svg) { svg.setAttribute('width', w); svg.setAttribute('height', h); }
      // blink every ~3.4s, 0.12s
      const bl = (t + s.start * 0.37) % 3.4; ch.classList.toggle('blink', bl > 3.1 && bl < 3.22 && !['laugh','fear','surprise','rage'].includes(s.expr));
      // portrait layers parallax with camera
      ch.querySelectorAll('.layer').forEach(l => { const d = +l.dataset.depth; l.style.transform = 'translate(' + ((d - 3) * Math.sin(t * 0.5) * 2.2) + 'px,' + ((d - 3) * Math.cos(t * 0.45) * 1.4) + 'px)'; });
      // props
      for (const slot of ['pback','pfront']) { const el = $(slot); const a = el.dataset.anim; let tr = '';
        if (a === 'float') tr = 'translateY(' + Math.sin(t * 1.8 + 1) * 14 + 'px) rotate(' + Math.sin(t * 1.1) * 2 + 'deg)';
        else if (a === 'pulse') tr = 'scale(' + (1 + Math.sin(t * 1.6) * 0.03) + ')';
        else if (a === 'rise') tr = 'translateY(' + (-((t * 60) % 240)) + 'px)';
        else if (a === 'flap') tr = 'scaleX(' + (0.92 + Math.abs(Math.sin(t * 9)) * 0.12) + ') translateY(' + Math.sin(t * 3) * 10 + 'px)';
        else if (a === 'stampdown') { const k = (t % 1.1) / 1.1; tr = 'translateY(' + (k < .15 ? -120 + k / .15 * 120 : 0) + 'px)'; }
        else if (a === 'strum') tr = 'rotate(' + Math.sin(t * 6) * 2.5 + 'deg)';
        else if (a === 'spin') tr = 'rotate(' + (t * 40) + 'deg)';
        else if (a === 'ghostly') { tr = 'translateY(' + Math.sin(t * 1.4) * 24 + 'px)'; el.style.opacity = 0.75 + Math.sin(t * 2.3) * 0.2; }
        else if (a === 'sway') tr = 'rotate(' + Math.sin(t * 1.2) * 1.5 + 'deg)';
        else if (a === 'walk') tr = 'translate(' + ((lt * 70) % 500 - 100) + 'px,' + Math.abs(Math.sin(t * 6)) * -16 + 'px)';
        else if (a === 'roll') tr = 'translate(' + ((lt * 90) % 700 - 200) + 'px,0) rotate(' + (t * 120) + 'deg)';
        if (a === 'blink') { const b = (t * 1.3 + 0.5) % 2.9; el.classList.toggle('blink', b > 2.6 && b < 2.75); }
        if (a === 'roll') el.style.transformOrigin = '300px 1180px'; else el.style.transformOrigin = '';
        el.style.transform = tr; if (a !== 'ghostly') el.style.opacity = 1; }
      // fx overlays
      $('dark').style.opacity = s.fx === 'dark' ? 0.8 : 0;
      $('flash').style.opacity = s.fx === 'flash' ? Math.max(0, 1 - lt / 0.7) : 0;
    }
    // scene fade in/out
    const fin = clamp(lt / 0.25, 0, 1), fout = clamp((s.end - t) / 0.25, 0, 1);
    $('fade').style.opacity = 1 - Math.min(fin, fout);
    // captions (not on cards)
    const cap = $('cap');
    if (s.type === 'title' || s.type === 'end' || !s.words) { cap.innerHTML = ''; }
    else { const key = 'w' + s.start; if (cap.dataset.key !== key) { cap.dataset.key = key; cap.innerHTML = s.words.map(w => '<span>' + w.w + '</span>').join(''); }
      const spans = cap.children; s.words.forEach((w, i) => { const sp = spans[i]; sp.className = t >= w.t1 ? 'done' : t >= w.t0 ? 'on' : ''; }); }
  };
})();
</script></body></html>`;
}
