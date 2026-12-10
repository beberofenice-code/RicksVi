// Procedural PBR texture (albedo, roughness, normal) & PMREM environment generators
// for RicksVi's realistic 3D worlds. ZERO cartoon outlines on 3D surfaces!
import * as THREE from "three";

export interface PBRMaterialMaps {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildNormalFromHeight(height: Float32Array, w: number, h: number, strength = 2.0): THREE.CanvasTexture {
  const [c, g] = makeCanvas(w, h);
  const img = g.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const ym = (y - 1 + h) % h;
      const yp = (y + 1) % h;
      const dx = (height[y * w + xp] - height[y * w + xm]) * strength;
      const dy = (height[yp * w + x] - height[ym * w + x]) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;
      const idx = (y * w + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function finishTex(c: HTMLCanvasElement, repeatX: number, repeatY: number, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural London asphalt road with subtle aggregate grain & tire sheen. */
export function createAsphaltMaps(repeatX = 4, repeatY = 8): PBRMaterialMaps {
  const sz = 256;
  const [ac, ag] = makeCanvas(sz, sz);
  const [rc, rg] = makeCanvas(sz, sz);
  const h = new Float32Array(sz * sz);
  const rnd = seededRand(101);

  ag.fillStyle = "#353940";
  ag.fillRect(0, 0, sz, sz);
  rg.fillStyle = "#c8c8c8";
  rg.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 4500; i++) {
    const x = Math.floor(rnd() * sz);
    const y = Math.floor(rnd() * sz);
    const v = rnd();
    const shade = Math.round(40 + v * 36);
    ag.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    ag.fillRect(x, y, 2, 2);
    const rShade = Math.round(165 + (1 - v) * 65);
    rg.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
    rg.fillRect(x, y, 2, 2);
    h[y * sz + x] = v;
  }

  const normalMap = buildNormalFromHeight(h, sz, sz, 1.8);
  normalMap.repeat.set(repeatX, repeatY);
  return {
    map: finishTex(ac, repeatX, repeatY, true),
    roughnessMap: finishTex(rc, repeatX, repeatY, false),
    normalMap,
  };
}

/** Procedural London flagstone sidewalk paving tiles. */
export function createPavementMaps(repeatX = 5, repeatY = 5): PBRMaterialMaps {
  const sz = 256;
  const [ac, ag] = makeCanvas(sz, sz);
  const [rc, rg] = makeCanvas(sz, sz);
  const h = new Float32Array(sz * sz).fill(0.7);
  const rnd = seededRand(202);

  ag.fillStyle = "#a8a39a";
  ag.fillRect(0, 0, sz, sz);
  rg.fillStyle = "#c0c0c0";
  rg.fillRect(0, 0, sz, sz);

  const tiles = 4;
  const tw = sz / tiles;
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const tint = Math.round((rnd() - 0.5) * 18);
      ag.fillStyle = `rgb(${168 + tint},${163 + tint},${154 + tint})`;
      ag.fillRect(tx * tw + 2, ty * tw + 2, tw - 4, tw - 4);
      const rVal = Math.round(170 + rnd() * 45);
      rg.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rg.fillRect(tx * tw + 2, ty * tw + 2, tw - 4, tw - 4);
    }
  }
  // Grout lines
  ag.strokeStyle = "#5c5852";
  ag.lineWidth = 3;
  for (let i = 0; i <= tiles; i++) {
    const p = i * tw;
    ag.beginPath();
    ag.moveTo(p, 0);
    ag.lineTo(p, sz);
    ag.moveTo(0, p);
    ag.lineTo(sz, p);
    ag.stroke();
    for (let k = 0; k < sz; k++) {
      const idx1 = Math.min(sz - 1, Math.round(p)) + k * sz;
      const idx2 = k + Math.min(sz - 1, Math.round(p)) * sz;
      h[idx1] = 0.1;
      h[idx2] = 0.1;
    }
  }
  const normalMap = buildNormalFromHeight(h, sz, sz, 2.2);
  normalMap.repeat.set(repeatX, repeatY);
  return {
    map: finishTex(ac, repeatX, repeatY, true),
    roughnessMap: finishTex(rc, repeatX, repeatY, false),
    normalMap,
  };
}

/** Procedural warm London brick storefront wall. */
export function createBrickMaps(repeatX = 3, repeatY = 2): PBRMaterialMaps {
  const sz = 256;
  const [ac, ag] = makeCanvas(sz, sz);
  const [rc, rg] = makeCanvas(sz, sz);
  const h = new Float32Array(sz * sz).fill(0.2);
  const rnd = seededRand(303);

  ag.fillStyle = "#b5aba0";
  ag.fillRect(0, 0, sz, sz);
  rg.fillStyle = "#dcdcdc";
  rg.fillRect(0, 0, sz, sz);

  const rows = 8;
  const cols = 4;
  const rh = sz / rows;
  const cw = sz / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off + 2;
      const y = r * rh + 2;
      const v = Math.round((rnd() - 0.5) * 28);
      ag.fillStyle = `rgb(${152 + v},${84 + Math.round(v * 0.6)},${62 + Math.round(v * 0.5)})`;
      ag.fillRect(x, y, cw - 4, rh - 4);
      const rv = Math.round(180 + rnd() * 45);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(x, y, cw - 4, rh - 4);
      for (let yy = Math.max(0, Math.floor(y)); yy < Math.min(sz, Math.floor(y + rh - 4)); yy++) {
        for (let xx = Math.max(0, Math.floor(x)); xx < Math.min(sz, Math.floor(x + cw - 4)); xx++) {
          h[yy * sz + xx] = 0.8 + rnd() * 0.12;
        }
      }
    }
  }
  const normalMap = buildNormalFromHeight(h, sz, sz, 2.6);
  normalMap.repeat.set(repeatX, repeatY);
  return {
    map: finishTex(ac, repeatX, repeatY, true),
    roughnessMap: finishTex(rc, repeatX, repeatY, false),
    normalMap,
  };
}

/** Procedural glass skyscraper curtain wall with crisp mullions & reflective panes. */
export function createGlassFacadeMaps(repeatX = 4, repeatY = 8): PBRMaterialMaps {
  const sz = 256;
  const [ac, ag] = makeCanvas(sz, sz);
  const [rc, rg] = makeCanvas(sz, sz);
  const h = new Float32Array(sz * sz).fill(0.5);

  ag.fillStyle = "#86b4d6";
  ag.fillRect(0, 0, sz, sz);
  rg.fillStyle = "#181818"; // mirror-smooth glass
  rg.fillRect(0, 0, sz, sz);

  // Subtle floor slab shadows behind glass
  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    const grad = ag.createLinearGradient(0, y, 0, y + 64);
    grad.addColorStop(0, "#4b6f8c");
    grad.addColorStop(0.25, "#9ec9e6");
    grad.addColorStop(0.85, "#6b99bd");
    grad.addColorStop(1, "#385066");
    ag.fillStyle = grad;
    ag.fillRect(0, y, sz, 64);
  }
  // Metallic mullions
  ag.strokeStyle = "#cbd4dc";
  ag.lineWidth = 4;
  rg.strokeStyle = "#a0a0a0";
  rg.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    const p = i * 64;
    ag.beginPath();
    ag.moveTo(p, 0);
    ag.lineTo(p, sz);
    ag.moveTo(0, p);
    ag.lineTo(sz, p);
    ag.stroke();
    rg.beginPath();
    rg.moveTo(p, 0);
    rg.lineTo(p, sz);
    rg.moveTo(0, p);
    rg.lineTo(sz, p);
    rg.stroke();
  }

  const normalMap = buildNormalFromHeight(h, sz, sz, 1.0);
  normalMap.repeat.set(repeatX, repeatY);
  return {
    map: finishTex(ac, repeatX, repeatY, true),
    roughnessMap: finishTex(rc, repeatX, repeatY, false),
    normalMap,
  };
}

/** Procedural sunlit travertine pool deck tile for Vegas Vdara scene. */
export function createPoolDeckMaps(repeatX = 6, repeatY = 6): PBRMaterialMaps {
  const sz = 256;
  const [ac, ag] = makeCanvas(sz, sz);
  const [rc, rg] = makeCanvas(sz, sz);
  const h = new Float32Array(sz * sz).fill(0.75);
  const rnd = seededRand(404);

  ag.fillStyle = "#e6d8be";
  ag.fillRect(0, 0, sz, sz);
  rg.fillStyle = "#a8a8a8";
  rg.fillRect(0, 0, sz, sz);

  const tiles = 4;
  const tw = sz / tiles;
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const v = Math.round((rnd() - 0.5) * 16);
      ag.fillStyle = `rgb(${232 + v},${216 + v},${190 + v})`;
      ag.fillRect(tx * tw + 2, ty * tw + 2, tw - 4, tw - 4);
    }
  }
  ag.strokeStyle = "#b8a688";
  ag.lineWidth = 3;
  for (let i = 0; i <= tiles; i++) {
    const p = i * tw;
    ag.beginPath();
    ag.moveTo(p, 0);
    ag.lineTo(p, sz);
    ag.moveTo(0, p);
    ag.lineTo(sz, p);
    ag.stroke();
  }
  const normalMap = buildNormalFromHeight(h, sz, sz, 1.6);
  normalMap.repeat.set(repeatX, repeatY);
  return {
    map: finishTex(ac, repeatX, repeatY, true),
    roughnessMap: finishTex(rc, repeatX, repeatY, false),
    normalMap,
  };
}

/** Procedural warm walnut/oak wood planks for corporate office floors & conference tables. */
export function createWoodMaps(repeatX = 4, repeatY = 4, dark = false): PBRMaterialMaps {
  const sz = 256;
  const [ac, ag] = makeCanvas(sz, sz);
  const [rc, rg] = makeCanvas(sz, sz);
  const h = new Float32Array(sz * sz).fill(0.5);
  const rnd = seededRand(dark ? 505 : 606);

  const baseR = dark ? 72 : 124;
  const baseG = dark ? 44 : 84;
  const baseB = dark ? 28 : 54;
  ag.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ag.fillRect(0, 0, sz, sz);
  rg.fillStyle = dark ? "#585858" : "#787878";
  rg.fillRect(0, 0, sz, sz);

  const planks = 6;
  const ph = sz / planks;
  for (let p = 0; p < planks; p++) {
    const shade = Math.round((rnd() - 0.5) * 18);
    ag.fillStyle = `rgb(${baseR + shade},${baseG + Math.round(shade * 0.7)},${baseB + Math.round(shade * 0.5)})`;
    ag.fillRect(0, p * ph + 1, sz, ph - 2);
    for (let g = 0; g < 18; g++) {
      const y = p * ph + rnd() * ph;
      ag.fillStyle = `rgba(24,14,8,${(0.06 + rnd() * 0.1).toFixed(2)})`;
      ag.fillRect(0, y, sz, 1.5);
    }
    // Plank seam
    ag.fillStyle = "rgba(18,10,6,0.45)";
    ag.fillRect(0, p * ph, sz, 2);
    for (let x = 0; x < sz; x++) {
      const yi = Math.min(sz - 1, Math.floor(p * ph));
      h[yi * sz + x] = 0.15;
    }
  }
  const normalMap = buildNormalFromHeight(h, sz, sz, 1.5);
  normalMap.repeat.set(repeatX, repeatY);
  return {
    map: finishTex(ac, repeatX, repeatY, true),
    roughnessMap: finishTex(rc, repeatX, repeatY, false),
    normalMap,
  };
}

/** Procedural polished dark executive marble tile for the 40th-floor CEO boardroom. */
export function createMarbleMaps(repeatX = 5, repeatY = 5): PBRMaterialMaps {
  const sz = 256;
  const [ac, ag] = makeCanvas(sz, sz);
  const [rc, rg] = makeCanvas(sz, sz);
  const h = new Float32Array(sz * sz).fill(0.7);
  const rnd = seededRand(707);

  ag.fillStyle = "#262c38";
  ag.fillRect(0, 0, sz, sz);
  rg.fillStyle = "#363636";
  rg.fillRect(0, 0, sz, sz);

  // Subtle gold/cream marble veining
  for (let v = 0; v < 22; v++) {
    ag.strokeStyle = v % 3 === 0 ? "rgba(218,192,140,0.16)" : "rgba(165,180,205,0.12)";
    ag.lineWidth = 1 + rnd() * 2.2;
    ag.beginPath();
    let x = rnd() * sz;
    let y = rnd() * sz;
    ag.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rnd() - 0.35) * 70;
      y += (rnd() - 0.35) * 70;
      ag.lineTo(x, y);
    }
    ag.stroke();
  }
  // Subtle tile grout lines
  ag.strokeStyle = "rgba(12,14,20,0.45)";
  ag.lineWidth = 2;
  for (const p of [0, 128]) {
    ag.beginPath();
    ag.moveTo(p, 0);
    ag.lineTo(p, sz);
    ag.moveTo(0, p);
    ag.lineTo(sz, p);
    ag.stroke();
  }
  const normalMap = buildNormalFromHeight(h, sz, sz, 1.1);
  normalMap.repeat.set(repeatX, repeatY);
  return {
    map: finishTex(ac, repeatX, repeatY, true),
    roughnessMap: finishTex(rc, repeatX, repeatY, false),
    normalMap,
  };
}

export type EnvPreset =
  | "london_sunny"
  | "london_overcast"
  | "science_studio"
  | "vegas_pool"
  | "office_sunset"
  | "boardroom_gold";

/** Build a procedural PMREM environment texture for glossy clearcoat cars, glass towers, and water. */
export function createProceduralEnvMap(gl: THREE.WebGLRenderer, preset: EnvPreset): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(gl);
  const envScene = new THREE.Scene();

  const configs: Record<EnvPreset, { sky: string; ground: string; sun: string; sunPos: [number, number, number] }> = {
    london_sunny: { sky: "#94c4f0", ground: "#696256", sun: "#fff4cf", sunPos: [8, 12, -6] },
    london_overcast: { sky: "#7e8fa3", ground: "#4a4e54", sun: "#d6e0eb", sunPos: [2, 10, 4] },
    science_studio: { sky: "#203459", ground: "#181d2b", sun: "#ffdf99", sunPos: [6, 8, 6] },
    vegas_pool: { sky: "#5ab0f5", ground: "#d6be96", sun: "#fff6cc", sunPos: [-7, 13, -5] },
    office_sunset: { sky: "#a8c7e8", ground: "#544032", sun: "#ffe7bd", sunPos: [9, 10, -8] },
    boardroom_gold: { sky: "#2b3e64", ground: "#221d1a", sun: "#ffd480", sunPos: [-8, 9, -9] },
  };
  const cfg = configs[preset];

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16),
    new THREE.MeshBasicMaterial({ color: cfg.sky, side: THREE.BackSide })
  );
  envScene.add(dome);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({ color: cfg.ground })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4;
  envScene.add(floor);

  // Bright emissive sun disc for crisp specular reflections on car clearcoat & glass skyscraper
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 16, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(cfg.sun).multiplyScalar(3.2) })
  );
  sunDisc.position.set(...cfg.sunPos);
  envScene.add(sunDisc);

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  dome.geometry.dispose();
  (dome.material as THREE.Material).dispose();
  floor.geometry.dispose();
  (floor.material as THREE.Material).dispose();
  sunDisc.geometry.dispose();
  (sunDisc.material as THREE.Material).dispose();
  return rt.texture;
}
