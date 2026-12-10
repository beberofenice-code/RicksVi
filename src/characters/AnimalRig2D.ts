// Three.js 3D container for a RicksVi high-DPI 2D articulated animal character rig.
// Composites SVG body parts (tail, legs, torso, arms, 16 expression heads) onto a crisp
// 900x1350 2D canvas, faces the camera as an upright cylindrical billboard, writes exact
// alpha-tested silhouette depth for Thin-Lens Bokeh DOF, and casts REAL 3D shadows onto
// the PBR 3D world via a light-aligned shadow proxy + soft contact shadow!
import * as THREE from "three";
import { getLoadedCastRig, LoadedCastRig } from "./castLoader";
import { AnimalFrameState, CastId, RIG_CANVAS as C } from "./types";

let sharedContactTex: THREE.CanvasTexture | null = null;
function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedContactTex) return sharedContactTex;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, "rgba(12,10,14,0.52)");
  grad.addColorStop(0.55, "rgba(12,10,14,0.22)");
  grad.addColorStop(1, "rgba(12,10,14,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  sharedContactTex = new THREE.CanvasTexture(canvas);
  sharedContactTex.needsUpdate = true;
  return sharedContactTex;
}

/** Optional small 2D comic props drawn cleanly in the character's hand. */
function drawHeldProp(ctx: CanvasRenderingContext2D, prop: AnimalFrameState["heldProp"], flip: boolean) {
  if (!prop || prop === "none") return;
  ctx.save();
  // Position near the front hand in SVG 380x780 space
  ctx.translate(flip ? 115 : 265, 510);
  if (flip) ctx.scale(-1, 1);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (prop === "frying_pan") {
    // Handle
    ctx.fillStyle = "#2b2b32";
    ctx.strokeStyle = "#141418";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-24, -6, 48, 12, 5);
    ctx.fill();
    ctx.stroke();
    // Pan body
    ctx.fillStyle = "#363842";
    ctx.beginPath();
    ctx.ellipse(52, 0, 42, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Sizzling fried egg
    ctx.fillStyle = "#fffdf6";
    ctx.beginPath();
    ctx.ellipse(52, -1, 26, 13, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffb820";
    ctx.beginPath();
    ctx.ellipse(54, -2, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === "baguette") {
    ctx.rotate(-0.35);
    ctx.fillStyle = "#d99b43";
    ctx.strokeStyle = "#141418";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-12, -16, 108, 30, 15);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#8a5616";
    ctx.lineWidth = 3;
    for (const sx of [10, 34, 58, 78]) {
      ctx.beginPath();
      ctx.moveTo(sx, -12);
      ctx.lineTo(sx - 8, 10);
      ctx.stroke();
    }
  } else if (prop === "pointer") {
    ctx.rotate(-0.65);
    ctx.fillStyle = "#8c5a32";
    ctx.strokeStyle = "#141418";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-8, -4, 135, 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.arc(128, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === "cash_stack") {
    ctx.rotate(-0.18);
    ctx.fillStyle = "#4fa866";
    ctx.strokeStyle = "#141418";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-10, -24, 68, 42, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e6d28a";
    ctx.fillRect(18, -24, 14, 42);
    ctx.fillStyle = "#141418";
    ctx.font = "900 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("£", 25, 5);
  } else if (prop === "mirror_chunk") {
    ctx.fillStyle = "#1b3a2e";
    ctx.strokeStyle = "#141418";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.quadraticCurveTo(28, -22, 42, -6);
    ctx.quadraticCurveTo(46, 16, 26, 28);
    ctx.quadraticCurveTo(16, 44, 10, 22);
    ctx.quadraticCurveTo(-12, 16, -8, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === "resume") {
    ctx.rotate(-0.14);
    ctx.fillStyle = "#faf8f2";
    ctx.strokeStyle = "#141418";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-14, -44, 62, 82, 5);
    ctx.fill();
    ctx.stroke();
    // Header bar
    ctx.fillStyle = "#3b2d6b";
    ctx.fillRect(-4, -34, 42, 10);
    // Resume lines
    ctx.fillStyle = "#2b2b34";
    ctx.fillRect(-4, -16, 36, 5);
    ctx.fillRect(-4, -5, 42, 5);
    ctx.fillRect(-4, 6, 30, 5);
    ctx.fillStyle = "#e05a3a";
    ctx.fillRect(-4, 20, 26, 7);
  } else if (prop === "coffee_mug") {
    ctx.fillStyle = "#f4f6fa";
    ctx.strokeStyle = "#141418";
    ctx.lineWidth = 4;
    // Handle
    ctx.beginPath();
    ctx.arc(38, 0, 14, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    // Cup body
    ctx.beginPath();
    ctx.roundRect(-6, -24, 46, 50, 8);
    ctx.fill();
    ctx.stroke();
    // Coffee top
    ctx.fillStyle = "#4b2e1b";
    ctx.fillRect(0, -20, 34, 8);
    ctx.fillStyle = "#141418";
    ctx.font = "900 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("HR", 17, 10);
  } else if (prop === "ceo_trophy") {
    ctx.rotate(-0.1);
    ctx.fillStyle = "#f5c542";
    ctx.strokeStyle = "#141418";
    ctx.lineWidth = 4;
    // Cup
    ctx.beginPath();
    ctx.roundRect(-8, -42, 52, 42, [6, 6, 20, 20]);
    ctx.fill();
    ctx.stroke();
    // Stem + base
    ctx.fillRect(12, 0, 12, 16);
    ctx.strokeRect(12, 0, 12, 16);
    ctx.fillStyle = "#4a2e18";
    ctx.beginPath();
    ctx.roundRect(-4, 14, 44, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#141418";
    ctx.font = "900 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CEO", 18, -16);
  } else if (prop === "laser_pointer") {
    ctx.rotate(-0.45);
    ctx.fillStyle = "#cfd6e0";
    ctx.strokeStyle = "#141418";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-8, -6, 68, 12, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff2424";
    ctx.beginPath();
    ctx.arc(62, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export class AnimalRig2D {
  readonly group = new THREE.Group();
  readonly id: CastId;
  readonly heightMeters: number;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private texture: THREE.CanvasTexture;
  private cardMesh: THREE.Mesh;
  private shadowProxy: THREE.Mesh;
  private contactBlob: THREE.Mesh;
  private depthMat: THREE.MeshDepthMaterial;
  private cardMat: THREE.MeshBasicMaterial;
  private worldPerCanvasPx: number;
  private worldW: number;
  private worldH: number;
  private lastKey = "";

  constructor(id: CastId, overrideHeightMeters?: number) {
    this.id = id;
    this.group.name = `animal_${id}`;

    const loaded = getLoadedCastRig(id);
    this.heightMeters = overrideHeightMeters ?? loaded?.meta.heightMeters ?? 1.65;

    // SVG character height from crown (~115) to feet (716) is ~600 SVG units -> ~936 canvas px
    const standingCanvasPx = 600 * C.SCALE;
    this.worldPerCanvasPx = this.heightMeters / standingCanvasPx;
    this.worldW = C.WIDTH * this.worldPerCanvasPx;
    this.worldH = C.HEIGHT * this.worldPerCanvasPx;

    this.canvas = document.createElement("canvas");
    this.canvas.width = C.WIDTH;
    this.canvas.height = C.HEIGHT;
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error(`AnimalRig2D(${id}): failed to create 2D canvas context`);
    this.ctx = ctx;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;

    const geo = new THREE.PlaneGeometry(this.worldW, this.worldH);

    // Opaque alphaTest cutout writes exact silhouette depth into EffectComposer depth buffer
    // so ThinLensBokehEffect keeps foreground animal characters razor sharp!
    this.cardMat = new THREE.MeshBasicMaterial({
      map: this.texture,
      color: new THREE.Color(1.04, 1.04, 1.04),
      transparent: false,
      alphaTest: 0.35,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
    });

    this.depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this.texture,
      alphaTest: 0.35,
    });

    this.cardMesh = new THREE.Mesh(geo, this.cardMat);
    this.cardMesh.castShadow = true;
    this.cardMesh.receiveShadow = false;
    this.cardMesh.customDepthMaterial = this.depthMat;
    this.cardMesh.renderOrder = 2;

    // Position plane so canvas ANCHOR_Y (feet) rests cleanly at local y = 0
    const planeCenterY = (C.ANCHOR_Y - C.HEIGHT * 0.5) * this.worldPerCanvasPx;
    this.cardMesh.position.y = planeCenterY;
    this.group.add(this.cardMesh);

    // Light-aligned invisible shadow proxy casts full-width anatomically accurate 3D shadows
    const proxyMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.shadowProxy = new THREE.Mesh(geo, proxyMat);
    this.shadowProxy.castShadow = true;
    this.shadowProxy.receiveShadow = false;
    this.shadowProxy.customDepthMaterial = this.depthMat;
    this.shadowProxy.position.y = planeCenterY;
    this.shadowProxy.renderOrder = -10;
    this.group.add(this.shadowProxy);

    // Subtle soft radial contact shadow directly beneath feet
    const blobMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.contactBlob = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.48), blobMat);
    this.contactBlob.rotation.x = -Math.PI / 2;
    this.contactBlob.position.y = 0.008;
    this.contactBlob.renderOrder = 1;
    this.group.add(this.contactBlob);
  }

  setPosition(x: number, y: number, z: number): this {
    this.group.position.set(x, y, z);
    return this;
  }

  private redrawCanvas(loaded: LoadedCastRig, state: AnimalFrameState) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, C.WIDTH, C.HEIGHT);

    const view = state.view ?? "front";
    const vm = loaded.meta.views[view] ?? loaded.meta.views.front;
    const flip = state.flip ?? false;
    const arms = state.armsDeg ?? [0, 0];
    const legs = state.legsDeg ?? [0, 0];
    const headTilt = state.headTiltDeg ?? 0;
    const lean = state.leanDeg ?? 0;
    const bob = state.bobPx ?? 0;
    const squash = state.squashY ?? 1.0;

    ctx.save();
    // Transform into SVG 380x780 space anchored at feet (190, 716) -> canvas (450, 1215)
    ctx.translate(C.ANCHOR_X, C.ANCHOR_Y);
    ctx.scale(flip ? -C.SCALE : C.SCALE, C.SCALE * squash);
    ctx.rotate((lean * Math.PI) / 180);
    ctx.translate(-C.FEET_X, -C.FEET_Y + bob);

    let armIdx = 0;
    let legIdx = 0;
    for (const part of vm.parts) {
      const img = loaded.images.get(part.file);
      if (!img) continue;

      ctx.save();
      if (part.kind === "arm") {
        let ang = arms[armIdx] ?? 0;
        if (view !== "side" && armIdx === 1) ang = -ang;
        armIdx++;
        if (Math.abs(ang) > 0.05) {
          ctx.translate(part.pivot[0], part.pivot[1]);
          ctx.rotate((ang * Math.PI) / 180);
          ctx.translate(-part.pivot[0], -part.pivot[1]);
        }
      } else if (part.kind === "leg") {
        const ang = legs[legIdx] ?? 0;
        legIdx++;
        if (Math.abs(ang) > 0.05) {
          ctx.translate(part.pivot[0], part.pivot[1]);
          ctx.rotate((ang * Math.PI) / 180);
          ctx.translate(-part.pivot[0], -part.pivot[1]);
        }
      }
      ctx.drawImage(img, 0, 0, C.SVG_W, C.SVG_H);
      ctx.restore();
    }

    // Draw held prop if any
    drawHeldProp(ctx, state.heldProp, false);

    // Draw head (layer 6) with expression swap & neck-pivot tilt
    const expr = state.expression ?? "neutral";
    const headFile = view !== "side" && vm.heads[expr] ? vm.heads[expr] : vm.heads.default;
    const headImg = loaded.images.get(headFile);
    if (headImg) {
      ctx.save();
      if (Math.abs(headTilt) > 0.05) {
        ctx.translate(vm.neck[0], vm.neck[1]);
        ctx.rotate((headTilt * Math.PI) / 180);
        ctx.translate(-vm.neck[0], -vm.neck[1]);
      }
      ctx.drawImage(headImg, 0, 0, C.SVG_W, C.SVG_H);
      ctx.restore();
    }
    ctx.restore();

    // Subtle scene-light integration (tint + directional rim highlight clipped to character alpha)
    const light = state.light;
    if (light) {
      ctx.save();
      ctx.globalCompositeOperation = "source-atop";

      if (light.tintColor && (light.tintStrength ?? 0.08) > 0.005) {
        ctx.globalAlpha = light.tintStrength ?? 0.08;
        ctx.fillStyle = light.tintColor;
        ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
      }

      if (light.rimColor && (light.rimStrength ?? 0.2) > 0.005) {
        const side = light.rimSide ?? 1;
        const grad =
          side === 0
            ? ctx.createLinearGradient(0, 120, 0, 520)
            : side > 0
              ? ctx.createLinearGradient(C.WIDTH * 0.78, 0, C.WIDTH * 0.42, 0)
              : ctx.createLinearGradient(C.WIDTH * 0.22, 0, C.WIDTH * 0.58, 0);
        grad.addColorStop(0, light.rimColor);
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = light.rimStrength ?? 0.22;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
      }
      ctx.restore();
    }

    this.texture.needsUpdate = true;
  }

  update(
    camera: THREE.Camera,
    state: AnimalFrameState,
    keyLightPos?: THREE.Vector3,
    yawBias = 0
  ) {
    const loaded = getLoadedCastRig(this.id);
    if (!loaded) return;

    const q = (v: number | undefined, step = 10) => Math.round((v ?? 0) * step);
    const key = [
      state.view ?? "front",
      state.expression ?? "neutral",
      state.flip ? 1 : 0,
      q(state.armsDeg?.[0], 4),
      q(state.armsDeg?.[1], 4),
      q(state.legsDeg?.[0], 4),
      q(state.legsDeg?.[1], 4),
      q(state.headTiltDeg, 4),
      q(state.leanDeg, 4),
      q(state.bobPx, 4),
      q(state.squashY, 40),
      state.heldProp ?? "none",
      state.light?.tintColor ?? "",
      q(state.light?.tintStrength, 20),
      state.light?.rimColor ?? "",
      state.light?.rimSide ?? 1,
      q(state.light?.rimStrength, 20),
    ].join("|");

    if (key !== this.lastKey) {
      this.lastKey = key;
      this.redrawCanvas(loaded, state);
    }

    const br = Math.min(1.08, state.light?.brightness ?? 1.03);
    this.cardMat.color.setRGB(br, br, br);

    // Apply vertical hop cleanly in world space while keeping contact shadow on ground
    const hop = Math.max(0, state.hopMeters ?? 0);
    const baseCenterY = (C.ANCHOR_Y - C.HEIGHT * 0.5) * this.worldPerCanvasPx;
    this.cardMesh.position.y = baseCenterY + hop;
    this.shadowProxy.position.y = baseCenterY + hop;
    const blobScale = Math.max(0.45, 1.0 - hop * 0.9);
    this.contactBlob.scale.set(blobScale, blobScale, 1);

    // Cylindrical billboard facing camera
    const camPos = new THREE.Vector3();
    camera.getWorldPosition(camPos);
    const dx = camPos.x - this.group.position.x;
    const dz = camPos.z - this.group.position.z;
    const camYaw = Math.atan2(dx, dz) + yawBias;
    this.cardMesh.rotation.set(0, camYaw, 0);

    // Orient invisible shadow proxy toward key directional light
    if (keyLightPos) {
      const lx = keyLightPos.x - this.group.position.x;
      const lz = keyLightPos.z - this.group.position.z;
      const lightYaw = Math.atan2(lx, lz);
      this.shadowProxy.rotation.set(0, lightYaw, 0);
      this.shadowProxy.visible = true;
      const yawDiff = Math.abs(Math.atan2(Math.sin(lightYaw - camYaw), Math.cos(lightYaw - camYaw)));
      this.cardMesh.castShadow = yawDiff < 0.35;
    } else {
      this.shadowProxy.visible = false;
      this.cardMesh.castShadow = true;
    }
  }

  dispose() {
    this.cardMesh.geometry.dispose();
    this.cardMat.dispose();
    this.depthMat.dispose();
    (this.shadowProxy.material as THREE.Material).dispose();
    this.contactBlob.geometry.dispose();
    (this.contactBlob.material as THREE.Material).dispose();
    this.texture.dispose();
  }
}
